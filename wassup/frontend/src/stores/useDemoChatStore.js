import { create } from 'zustand';
import {
  DEMO_CONVERSATIONS,
  DEMO_CURRENT_USER,
  DEMO_NOTIFICATIONS,
  DEMO_USERS,
} from '@/data/demoData';

export const useDemoChatStore = create((set, get) => ({
  isDemoMode: true,
  currentUser: DEMO_CURRENT_USER,
  users: DEMO_USERS,
  conversations: DEMO_CONVERSATIONS,
  activeConversationId: 'demo-conv-1',
  activeFilter: 'all', // all | direct | group | archived
  sidebarSearch: '',
  chatSearchQuery: '',
  isChatSearchOpen: false,
  isInfoPanelOpen: true,
  notifications: DEMO_NOTIFICATIONS,
  replyingTo: null,
  editingMessage: null,

  setActiveConversation: (id) =>
    set((state) => ({
      activeConversationId: id,
      replyingTo: null,
      editingMessage: null,
      chatSearchQuery: '',
      isChatSearchOpen: false,
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, unread_count: 0 } : c
      ),
    })),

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

  sendMessage: (content) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const { activeConversationId, currentUser, replyingTo, editingMessage } = get();
    if (!activeConversationId) return;

    if (editingMessage) {
      set((state) => ({
        editingMessage: null,
        conversations: state.conversations.map((conv) =>
          conv.id === activeConversationId
            ? {
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === editingMessage.id
                    ? { ...m, content: trimmed, edited: true }
                    : m
                ),
              }
            : conv
        ),
      }));
      return;
    }

    const newMsg = {
      id: `demo-msg-${Date.now()}`,
      sender_id: currentUser.id,
      sender_name: currentUser.display_name,
      content: trimmed,
      created_at: new Date().toISOString(),
      status: 'delivered',
      reply_to: replyingTo
        ? {
            id: replyingTo.id,
            sender_name: replyingTo.sender_name,
            content: replyingTo.content,
          }
        : null,
      reactions: [],
    };

    set((state) => ({
      replyingTo: null,
      conversations: state.conversations.map((conv) =>
        conv.id === activeConversationId
          ? { ...conv, messages: [...conv.messages, newMsg] }
          : conv
      ),
    }));
  },

  deleteMessage: (messageId) => {
    const { activeConversationId } = get();
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === activeConversationId
          ? {
              ...conv,
              messages: conv.messages.filter((m) => m.id !== messageId),
            }
          : conv
      ),
    }));
  },

  toggleReaction: (messageId, emoji) => {
    const { activeConversationId } = get();
    set((state) => ({
      conversations: state.conversations.map((conv) => {
        if (conv.id !== activeConversationId) return conv;
        return {
          ...conv,
          messages: conv.messages.map((msg) => {
            if (msg.id !== messageId) return msg;
            const existing = msg.reactions.find((r) => r.emoji === emoji);
            let nextReactions;
            if (existing) {
              if (existing.me) {
                nextReactions =
                  existing.count <= 1
                    ? msg.reactions.filter((r) => r.emoji !== emoji)
                    : msg.reactions.map((r) =>
                        r.emoji === emoji ? { ...r, count: r.count - 1, me: false } : r
                      );
              } else {
                nextReactions = msg.reactions.map((r) =>
                  r.emoji === emoji ? { ...r, count: r.count + 1, me: true } : r
                );
              }
            } else {
              nextReactions = [...msg.reactions, { emoji, count: 1, me: true }];
            }
            return { ...msg, reactions: nextReactions };
          }),
        };
      }),
    }));
  },

  togglePin: (convId) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, is_pinned: !c.is_pinned } : c
      ),
    })),

  toggleMute: (convId) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, is_muted: !c.is_muted } : c
      ),
    })),

  toggleArchive: (convId) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === convId ? { ...c, is_archived: !c.is_archived } : c
      ),
    })),

  startConversationWithUser: (user) => {
    const existing = get().conversations.find(
      (c) => c.type === 'direct' && c.members.some((m) => m.id === user.id)
    );
    if (existing) {
      set({ activeConversationId: existing.id, activeFilter: 'all' });
      return existing.id;
    }
    const newConv = {
      id: `demo-conv-${Date.now()}`,
      type: 'direct',
      name: user.display_name,
      handle: `@${user.username}`,
      bio: user.bio,
      is_online: user.is_online,
      last_seen: user.last_seen,
      unread_count: 0,
      is_pinned: false,
      is_muted: false,
      is_archived: false,
      typing_users: [],
      members: [get().currentUser, user],
      shared_media: [],
      shared_docs: [],
      messages: [],
    };
    set((state) => ({
      conversations: [newConv, ...state.conversations],
      activeConversationId: newConv.id,
      activeFilter: 'all',
    }));
    return newConv.id;
  },

  createGroupConversation: (name, memberIds) => {
    const selectedMembers = get().users.filter((u) => memberIds.includes(u.id));
    const newConv = {
      id: `demo-group-${Date.now()}`,
      type: 'group',
      name: name.trim(),
      handle: `${selectedMembers.length + 1} members`,
      bio: 'Team collaboration channel',
      is_online: true,
      last_seen: new Date().toISOString(),
      unread_count: 0,
      is_pinned: false,
      is_muted: false,
      is_archived: false,
      typing_users: [],
      members: [get().currentUser, ...selectedMembers],
      shared_media: [],
      shared_docs: [],
      messages: [],
    };
    set((state) => ({
      conversations: [newConv, ...state.conversations],
      activeConversationId: newConv.id,
      activeFilter: 'all',
    }));
    return newConv.id;
  },

  markNotificationRead: (notifId) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === notifId ? { ...n, is_read: true } : n
      ),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
    })),
}));
