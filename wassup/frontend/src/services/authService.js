import apiClient from './apiClient';

export const authService = {
  async register(payload) {
    const { data } = await apiClient.post('/accounts/register/', payload);
    return data;
  },
  async login(identifier, password) {
    const { data } = await apiClient.post('/accounts/login/', { identifier, password });
    return data;
  },
  async logout(refresh) {
    const { data } = await apiClient.post('/accounts/logout/', { refresh });
    return data;
  },
  async getMe() {
    const { data } = await apiClient.get('/accounts/me/');
    return data;
  },
  async updateMe(payload) {
    const isFormData = payload instanceof FormData;
    const { data } = await apiClient.patch('/accounts/me/', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },
  async changePassword(payload) {
    const { data } = await apiClient.post('/accounts/change-password/', payload);
    return data;
  },
  async searchUsers(q = '') {
    const { data } = await apiClient.get('/accounts/users/', { params: { q } });
    return data.results ?? data;
  },
  async getBlockedUsers() {
    const { data } = await apiClient.get('/contacts/blocks/');
    return data.results ?? data;
  },
  async blockUser(userId) {
    const { data } = await apiClient.post('/contacts/blocks/', { user_id: userId });
    return data;
  },
  async unblockUser(userId) {
    await apiClient.delete(`/contacts/blocks/${userId}/`);
  },
};
