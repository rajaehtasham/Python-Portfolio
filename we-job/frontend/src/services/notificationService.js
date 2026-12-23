import api from "./api";

export async function fetchNotifications(unreadOnly = false) {
  const { data } = await api.get("/notifications/", {
    params: unreadOnly ? { unread_only: "true" } : {},
  });
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await api.post(`/notifications/${id}/read/`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.post("/notifications/read-all/");
  return data;
}
