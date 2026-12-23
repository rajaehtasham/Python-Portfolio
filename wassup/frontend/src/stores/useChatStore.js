import { create } from 'zustand';
import { chatService } from '@/services/chatService';
import { wsClient } from '@/services/wsClient';

function normalizeConversation(conv) {
  return {
    ...conv,
    name: conv.display_name || conv.name || 'Conversation',
    handle:
      conv.type === 'group'
        ? `${conv.participants?.length || 1} members`
        : conv.other_user
        ? `@${conv.other_user.username}`
        : '',
    bio: conv.type === 'group' ? conv.description : conv.other_user?.bio || '',
    is_online: conv.type === 'direct' ? Boolean(conv.other_user?.is_online) : true,
    last_seen: conv.other_user?.last_seen || conv.last_message_at,
    members: (conv.participants || []).map((p) => ({
      ...p.user,
      role: p.role,
    })),
    typing_users: [],
    shared_media: conv.shared_media || [],
    shared_docs: conv.shared_docs || [],
  };
}

export const useChatStore = create((set, get) => ({
  conversations: [],
  messagesByConv: {},
  paginationByConv: {},
  activeConversationId: null,
  isLoadingConversations: false,
  isLoadingMessages: false,
  activeFilter: 'all',
  sidebarSearch: '',
  chatSearchQuery: '',
  isChatSearchOpen: false,
  isInfoPanelOpen: true,
  replyingTo: null,
  editingMessage: null,
  wsConnected: false,

  setActiveFilter: (activeFilter) => set({ activeFilter }),
  setSidebarSearch: (sidebarSearch) => set({ sidebarSearch }),
  setChatSearchQuery: (chatSearchQuery) => set({ chatSearchQuery }),
  toggleChatSearch: () =>
    set((state) => ({
      isChatSearchOpen: !state.isChatSearchOpen,
      chatSearchQuery: state.isChatSearchOpen ? '' : state.chatSearchQuery,
    })),
  toggleInfoPanel: () => set((state) => ({ isInfoPanelOpen: !state.isInfoPanelOpen })),
  setInfoPanelOpen: (isInfoPanelOpen) => set({ isInfoPanelOpen }),
  setReplyingTo: (replyingTo) => set({ replyingTo, editingMessage: null }),
  setEditingMessage: (editingMessage) => set({ editingMessage, replyingTo: null }),

  fetchConversations: async () => {
    set({ isLoadingConversations: true });
    try {
      const raw = await chatService.listConversations();
      const normalized = raw.map(normalizeConversation);
      const currentActive = get().activeConversationId;
      const nextActive =
        currentActive && normalized.some((c) => c.id === currentActive)
          ? currentActive
          : normalized[0]?.id || null;

      set({
        conversations: normalized,
        activeConversationId: nextActive,
        isLoadingConversations: false,
      });

      if (nextActive) {
        await get().fetchMessages(nextActive, 1);
      }
    } catch {
      set({ isLoadingConversations: false });
    }
  },

  selectConversation: async (conversationId) => {
    set((state) => ({
      activeConversationId: conversationId,
      replyingTo: null,
      editingMessage: null,
      chatSearchQuery: '',
      isChatSearchOpen: false,
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, unread_count: 0 } : c
      ),
    }));
    wsClient.send('conversation.join', { conversation_id: conversationId });
    await get().fetchMessages(conversationId, 1);
  },

  fetchMessages: async (conversationId, page = 1) => {
    set({ isLoadingMessages: true });
    try {
      const data = await chatService.getMessages(conversationId, page);
      const results = data.results || [];
      set((state) => {
        const existing = page === 1 ? [] : state.messagesByConv[conversationId] || [];
        const merged = page === 1 ? results : [...results, ...existing];
        const deduped = Array.from(new Map(merged.map((m) => [m.id, m])).values());
        return {
          messagesByConv: {
            ...state.messagesByConv,
            [conversationId]: deduped,
          },
          paginationByConv: {
            ...state.paginationByConv,
            [conversationId]: {
              page,
              hasMore: Boolean(data.next),
            },
          },
          isLoadingMessages: false,
        };
      });
    } catch {
      set({ isLoadingMessages: false });
    }
  },

  startDirectConversation: async (userId) => {
    const raw = await chatService.startDirectConversation(userId);
    const normalized = normalizeConversation(raw);
    set((state) => {
      const exists = state.conversations.some((c) => c.id === normalized.id);
      return {
        conversations: exists
          ? state.conversations.map((c) => (c.id === normalized.id ? normalized : c))
          : [normalized, ...state.conversations],
        activeConversationId: normalized.id,
        activeFilter: 'all',
      };
    });
    wsClient.send('conversation.join', { conversation_id: normalized.id });
    await get().fetchMessages(normalized.id, 1);
    return normalized.id;
  },

  sendMessage: async (content) => {
    const trimmed = content.trim();
    const { activeConversationId, replyingTo } = get();
    if (!trimmed || !activeConversationId) return;

    const sentViaWs = wsClient.send('message.send', {
      conversation_id: activeConversationId,
      content: trimmed,
      reply_to: replyingTo?.id || null,
    });

    set({ replyingTo: null });

    if (!sentViaWs) {
      const msg = await chatService.sendMessageRest(activeConversationId, {
        content: trimmed,
        reply_to: replyingTo?.id || null,
      });
      get().receiveRealtimeMessage(msg);
    }
  },

  receiveRealtimeMessage: (msg) => {
    const convId = msg.conversation_id;
    set((state) => {
      const existing = state.messagesByConv[convId] || [];
      if (existing.some((m) => m.id === msg.id)) {
        return state;
      }
      const isCurrent = state.activeConversationId === convId;
      const hasConv = state.conversations.some((c) => c.id === convId);

      const updatedConvs = state.conversations.map((c) =>
        c.id === convId
          ? {
              ...c,
              last_message: {
                id: msg.id,
                sender_id: msg.sender_id,
                sender_name: msg.sender_name,
                content: msg.content,
                created_at: msg.created_at,
              },
              last_message_at: msg.created_at,
              unread_count: isCurrent ? 0 : (c.unread_count || 0) + 1,
            }
          : c
      );

      if (!hasConv) {
        get().fetchConversations();
      }

      return {
        messagesByConv: {
          ...state.messagesByConv,
          [convId]: [...existing, msg],
        },
        conversations: updatedConvs,
      };
    });
  },

  initWebSocketListeners: () => {
    wsClient.connect();
    const unsubs = [
      wsClient.on('ws.open', () => set({ wsConnected: true })),
      wsClient.on('ws.close', () => set({ wsConnected: false })),
      wsClient.on('message.new', (payload) => get().receiveRealtimeMessage(payload)),
      wsClient.on('conversation.updated', (payload) => {
        if (payload?.message) {
          get().receiveRealtimeMessage(payload.message);
        }
      }),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  },

  reset: () => {
    wsClient.disconnect();
    set({
      conversations: [],
      messagesByConv: {},
      paginationByConv: {},
      activeConversationId: null,
      wsConnected: false,
    });
  },
}));
