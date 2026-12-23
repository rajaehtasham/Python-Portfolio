import apiClient from './apiClient';

export const notificationService = {
  async listNotifications() {
    const { data } = await apiClient.get('/notifications/');
    return data;
  },
  async markRead(id) {
    const { data } = await apiClient.post(`/notifications/${id}/read/`);
    return data;
  },
  async markAllRead() {
    const { data } = await apiClient.post('/notifications/read-all/');
    return data;
  },
};
