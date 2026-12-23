import { create } from 'zustand';
import { notificationService } from '@/services/notificationService';

export const useNotificationStore = create((set) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const data = await notificationService.listNotifications();
      const items = data.results ?? data;
      set({
        notifications: items,
        unreadCount:
          typeof data.unread_count === 'number'
            ? data.unread_count
            : items.filter((n) => !n.is_read).length,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  pushRealtimeNotification: (notif) =>
    set((state) => {
      if (state.notifications.some((n) => n.id === notif.id)) return state;
      return {
        notifications: [notif, ...state.notifications],
        unreadCount: state.unreadCount + (notif.is_read ? 0 : 1),
      };
    }),

  markRead: async (id) => {
    set((state) => {
      const next = state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      );
      return {
        notifications: next,
        unreadCount: next.filter((n) => !n.is_read).length,
      };
    });
    await notificationService.markRead(id).catch(() => {});
  },

  markAllRead: async () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    }));
    await notificationService.markAllRead().catch(() => {});
  },
}));
