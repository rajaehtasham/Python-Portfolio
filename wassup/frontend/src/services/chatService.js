import apiClient from './apiClient';

export const chatService = {
  async listConversations(params = {}) {
    const { data } = await apiClient.get('/conversations/', { params });
    return data.results ?? data;
  },

  async startDirectConversation(userId) {
    const { data } = await apiClient.post('/conversations/direct/', { user_id: userId });
    return data;
  },

  async getConversation(conversationId) {
    const { data } = await apiClient.get(`/conversations/${conversationId}/`);
    return data;
  },

  async getMessages(conversationId, page = 1, q = '') {
    const { data } = await apiClient.get(
      `/messaging/conversations/${conversationId}/messages/`,
      { params: { page, ...(q ? { q } : {}) } }
    );
    return data;
  },

  async sendMessageRest(conversationId, payload) {
    const { data } = await apiClient.post(
      `/messaging/conversations/${conversationId}/messages/`,
      payload
    );
    return data;
  },
};
