import api from "./api";

export async function fetchConversations() {
  const { data } = await api.get("/messages/conversations/");
  return data;
}

export async function startOrGetConversation(applicationId) {
  const { data } = await api.post("/messages/conversations/", {
    application_id: applicationId,
  });
  return data;
}

export async function fetchConversationDetail(id) {
  const { data } = await api.get(`/messages/conversations/${id}/`);
  return data;
}

export async function sendConversationMessage(id, body) {
  const { data } = await api.post(`/messages/conversations/${id}/send/`, { body });
  return data;
}
