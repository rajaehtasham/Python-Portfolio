import { create } from 'zustand';
import { chatService } from '@/services/chatService';
import { wsClient } from '@/services/wsClient';
import { useNotificationStore } from '@/stores/useNotificationStore';

export function normalizeConversation(conv) {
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
    typing_users: conv.typing_users || [],
    shared_media: conv.shared_media || [],
    shared_docs: conv.shared_docs || [],
  };
}

export const useChatStore = create((set, get) => ({
  conversations: [],
  messagesByConv: {},
  mediaByConv: {},
  paginationByConv: {},
  typingByConv: {},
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
        get().fetchSharedMedia(nextActive);
        get().markConversationRead(nextActive);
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
    get().fetchSharedMedia(conversationId);
    get().markConversationRead(conversationId);
  },

  fetchSharedMedia: async (conversationId) => {
    try {
      const data = await chatService.getSharedMedia(conversationId);
      set((state) => ({
        mediaByConv: {
          ...state.mediaByConv,
          [conversationId]: data,
        },
      }));
    } catch {
      // Ignore silent shared media fetch errors
    }
  },

  markConversationRead: (conversationId) => {
    if (!conversationId) return;
    const sent = wsClient.send('message.read', { conversation_id: conversationId });
    if (!sent) {
      chatService.markConversationRead(conversationId).catch(() => {});
    }
  },

  sendTyping: (conversationId, isTyping) => {
    if (!conversationId) return;
    wsClient.send(isTyping ? 'typing.start' : 'typing.stop', {
      conversation_id: conversationId,
    });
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

  createGroupConversation: async (name, memberIds) => {
    const raw = await chatService.createGroupConversation({ name, member_ids: memberIds });
    const normalized = normalizeConversation(raw);
    set((state) => ({
      conversations: [normalized, ...state.conversations],
      activeConversationId: normalized.id,
      activeFilter: 'all',
    }));
    wsClient.send('conversation.join', { conversation_id: normalized.id });
    return normalized.id;
  },

  updateGroupConversation: async (conversationId, payload) => {
    const raw = await chatService.updateConversation(conversationId, payload);
    const normalized = normalizeConversation(raw);
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, ...normalized } : c
      ),
    }));
    return normalized;
  },

  updatePreferences: async (conversationId, prefs) => {
    const raw = await chatService.updatePreferences(conversationId, prefs);
    const normalized = normalizeConversation(raw);
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, ...normalized } : c
      ),
    }));
    return normalized;
  },

  addGroupMembers: async (conversationId, memberIds) => {
    const raw = await chatService.addGroupMembers(conversationId, memberIds);
    const normalized = normalizeConversation(raw);
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, ...normalized } : c
      ),
    }));
  },

  removeGroupMember: async (conversationId, userId) => {
    await chatService.removeGroupMember(conversationId, userId);
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        const members = (c.members || []).filter((m) => m.id !== userId);
        return {
          ...c,
          members,
          handle: `${members.length} members`,
        };
      }),
    }));
  },

  sendMessage: async (content, file = null) => {
    const trimmed = (content || '').trim();
    const { activeConversationId, replyingTo, editingMessage } = get();
    if ((!trimmed && !file) || !activeConversationId) return;

    if (editingMessage) {
      const updated = await chatService.editMessage(editingMessage.id, trimmed);
      set({ editingMessage: null });
      get().upsertRealtimeMessage(updated);
      return;
    }

    get().sendTyping(activeConversationId, false);

    if (file) {
      const formData = new FormData();
      if (trimmed) formData.append('content', trimmed);
      if (replyingTo?.id) formData.append('reply_to', replyingTo.id);
      formData.append('attachment', file);
      set({ replyingTo: null });
      const msg = await chatService.sendMessageRest(activeConversationId, formData);
      get().receiveRealtimeMessage(msg);
      get().fetchSharedMedia(activeConversationId);
      return;
    }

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

  deleteMessage: async (messageId) => {
    const updated = await chatService.deleteMessage(messageId);
    get().upsertRealtimeMessage(updated);
  },

  toggleReaction: async (messageId, emoji) => {
    const updated = await chatService.toggleReaction(messageId, emoji);
    get().upsertRealtimeMessage(updated);
  },

  upsertRealtimeMessage: (msg) => {
    const convId = msg.conversation_id;
    set((state) => ({
      messagesByConv: {
        ...state.messagesByConv,
        [convId]: (state.messagesByConv[convId] || []).map((m) =>
          m.id === msg.id ? msg : m
        ),
      },
    }));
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
                content: msg.is_deleted ? 'Message deleted' : msg.content || `Sent ${msg.attachment_name}`,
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
      if (isCurrent) {
        get().markConversationRead(convId);
        if (msg.attachment_type) {
          get().fetchSharedMedia(convId);
        }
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

  initWebSocketListeners: (currentUserId) => {
    wsClient.connect();
    const unsubs = [
      wsClient.on('ws.open', () => set({ wsConnected: true })),
      wsClient.on('ws.close', () => set({ wsConnected: false })),
      wsClient.on('message.new', (payload) => get().receiveRealtimeMessage(payload)),
      wsClient.on('message.updated', (payload) => get().upsertRealtimeMessage(payload)),
      wsClient.on('message.deleted', (payload) => get().upsertRealtimeMessage(payload)),
      wsClient.on('message.reaction', (payload) => get().upsertRealtimeMessage(payload)),
      wsClient.on('notification.new', (payload) => {
        if (payload) {
          useNotificationStore.getState().pushRealtimeNotification(payload);
        }
      }),
      wsClient.on('conversation.updated', (payload) => {
        if (payload?.message) {
          get().receiveRealtimeMessage(payload.message);
        }
      }),
      wsClient.on('typing.update', (payload) => {
        if (!payload || payload.user_id === currentUserId) return;
        const cid = payload.conversation_id;
        const label = payload.display_name || payload.username;
        set((state) => {
          const currentList = state.typingByConv[cid] || [];
          const nextList = payload.is_typing
            ? Array.from(new Set([...currentList, label]))
            : currentList.filter((name) => name !== label);
          return {
            typingByConv: { ...state.typingByConv, [cid]: nextList },
            conversations: state.conversations.map((c) =>
              c.id === cid ? { ...c, typing_users: nextList } : c
            ),
          };
        });
      }),
      wsClient.on('presence.update', (payload) => {
        if (!payload?.user_id) return;
        set((state) => ({
          conversations: state.conversations.map((c) => {
            const updatedOther =
              c.other_user?.id === payload.user_id
                ? { ...c.other_user, is_online: payload.is_online, last_seen: payload.last_seen }
                : c.other_user;
            const updatedMembers = (c.members || []).map((m) =>
              m.id === payload.user_id
                ? { ...m, is_online: payload.is_online, last_seen: payload.last_seen }
                : m
            );
            return {
              ...c,
              other_user: updatedOther,
              members: updatedMembers,
              is_online:
                c.type === 'direct' && updatedOther
                  ? Boolean(updatedOther.is_online)
                  : c.is_online,
              last_seen:
                c.type === 'direct' && updatedOther
                  ? updatedOther.last_seen
                  : c.last_seen,
            };
          }),
        }));
      }),
      wsClient.on('message.read_receipt', (payload) => {
        const cid = payload?.conversation_id;
        if (!cid || payload.reader_id === currentUserId) return;
        set((state) => ({
          messagesByConv: {
            ...state.messagesByConv,
            [cid]: (state.messagesByConv[cid] || []).map((m) =>
              m.sender_id === currentUserId ? { ...m, status: 'read' } : m
            ),
          },
        }));
      }),
      wsClient.on('message.delivered', (payload) => {
        const cid = payload?.conversation_id;
        if (!cid || payload.user_id === currentUserId) return;
        set((state) => ({
          messagesByConv: {
            ...state.messagesByConv,
            [cid]: (state.messagesByConv[cid] || []).map((m) =>
              m.sender_id === currentUserId && m.status === 'sent'
                ? { ...m, status: 'delivered' }
                : m
            ),
          },
        }));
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
      mediaByConv: {},
      paginationByConv: {},
      typingByConv: {},
      activeConversationId: null,
      wsConnected: false,
    });
  },
}));
