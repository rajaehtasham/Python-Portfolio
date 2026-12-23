import { create } from 'zustand';
import { authService } from '@/services/authService';
import { tokenStorage } from '@/services/apiClient';

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: Boolean(tokenStorage.getAccess()),
  isHydrating: Boolean(tokenStorage.getAccess()),

  hydrate: async () => {
    const access = tokenStorage.getAccess();
    if (!access) {
      set({ user: null, isAuthenticated: false, isHydrating: false });
      return null;
    }
    set({ isHydrating: true });
    try {
      const user = await authService.getMe();
      set({ user, isAuthenticated: true, isHydrating: false });
      return user;
    } catch {
      tokenStorage.clear();
      set({ user: null, isAuthenticated: false, isHydrating: false });
      return null;
    }
  },

  register: async (payload) => {
    const data = await authService.register(payload);
    tokenStorage.setTokens(data.tokens.access, data.tokens.refresh);
    set({ user: data.user, isAuthenticated: true, isHydrating: false });
    return data.user;
  },

  login: async (identifier, password) => {
    const data = await authService.login(identifier, password);
    tokenStorage.setTokens(data.tokens.access, data.tokens.refresh);
    set({ user: data.user, isAuthenticated: true, isHydrating: false });
    return data.user;
  },

  logout: async () => {
    const refresh = tokenStorage.getRefresh();
    try {
      if (tokenStorage.getAccess()) {
        await authService.logout(refresh);
      }
    } catch {
      // Clear local session even if server logout fails
    } finally {
      tokenStorage.clear();
      set({ user: null, isAuthenticated: false, isHydrating: false });
    }
  },

  updateProfile: async (payload) => {
    const updated = await authService.updateMe(payload);
    set({ user: updated });
    return updated;
  },

  setSessionExpired: () => {
    tokenStorage.clear();
    set({ user: null, isAuthenticated: false, isHydrating: false });
  },
}));
