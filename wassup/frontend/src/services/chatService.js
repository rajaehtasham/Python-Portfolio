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

  async createGroupConversation(payload) {
    const isFormData = payload instanceof FormData;
    const { data } = await apiClient.post('/conversations/groups/', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },

  async updateConversation(conversationId, payload) {
    const isFormData = payload instanceof FormData;
    const { data } = await apiClient.patch(`/conversations/${conversationId}/`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },

  async updatePreferences(conversationId, prefs) {
    const { data } = await apiClient.patch(`/conversations/${conversationId}/preferences/`, prefs);
    return data;
  },

  async addGroupMembers(conversationId, memberIds) {
    const { data } = await apiClient.post(`/conversations/${conversationId}/members/`, {
      member_ids: memberIds,
    });
    return data;
  },

  async removeGroupMember(conversationId, userId) {
    await apiClient.delete(`/conversations/${conversationId}/members/${userId}/`);
  },

  async markConversationRead(conversationId) {
    const { data } = await apiClient.post(`/conversations/${conversationId}/read/`);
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

  async getSharedMedia(conversationId) {
    const { data } = await apiClient.get(`/messaging/conversations/${conversationId}/media/`);
    return data;
  },

  async sendMessageRest(conversationId, payload) {
    const isFormData = payload instanceof FormData;
    const { data } = await apiClient.post(
      `/messaging/conversations/${conversationId}/messages/`,
      payload,
      { headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined }
    );
    return data;
  },

  async editMessage(messageId, content) {
    const { data } = await apiClient.patch(`/messaging/messages/${messageId}/`, { content });
    return data;
  },

  async deleteMessage(messageId) {
    const { data } = await apiClient.delete(`/messaging/messages/${messageId}/`);
    return data;
  },

  async toggleReaction(messageId, emoji) {
    const { data } = await apiClient.post(`/messaging/messages/${messageId}/react/`, { emoji });
    return data;
  },
};
