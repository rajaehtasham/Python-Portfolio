import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MessageSquare, Send } from "lucide-react";
import {
  fetchConversationDetail,
  fetchConversations,
  sendConversationMessage,
} from "../../services/messagingService";
import { extractApiError } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { buildWebSocketUrl } from "../../utils/ws";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";

export default function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(
    searchParams.get("thread") ? Number(searchParams.get("thread")) : null
  );
  const [activeThread, setActiveThread] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchConversations()
      .then((rows) => {
        if (!active) return;
        setConversations(rows);
        if (rows.length > 0) {
          setActiveId((prev) =>
            prev && rows.some((r) => r.id === prev) ? prev : rows[0].id
          );
        }
      })
      .catch((err) => {
        if (active) showToast(extractApiError(err), "error");
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  useEffect(() => {
    if (!activeId) {
      setActiveThread(null);
      return;
    }
    let active = true;
    fetchConversationDetail(activeId)
      .then((detail) => {
        if (!active) return;
        setActiveThread(detail);
        setConversations((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, unread_count: 0 } : c))
        );
      })
      .catch((err) => {
        if (active) showToast(extractApiError(err), "error");
      });

    const wsUrl = buildWebSocketUrl(`/ws/messages/${activeId}/`);
    let socket = null;
    if (wsUrl) {
      try {
        socket = new WebSocket(wsUrl);
        socket.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload?.event === "message" && payload.message) {
              const msg = payload.message;
              setActiveThread((prev) => {
                if (!prev || prev.id !== activeId) return prev;
                if ((prev.messages || []).some((m) => m.id === msg.id)) return prev;
                return { ...prev, messages: [...(prev.messages || []), msg] };
              });
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeId ? { ...c, last_message: msg, updated_at: msg.created_at } : c
                )
              );
            }
          } catch {
            // ignore
          }
        };
      } catch {
        // fallback cleanly to REST
      }
    }

    return () => {
      active = false;
      if (socket && socket.readyState <= 1) {
        socket.close();
      }
    };
  }, [activeId, showToast]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages?.length]);

  async function handleSend(e) {
    e.preventDefault();
    const trimmed = messageText.trim();
    if (!trimmed || !activeId) return;
    setSending(true);
    try {
      const created = await sendConversationMessage(activeId, trimmed);
      setMessageText("");
      setActiveThread((prev) => {
        if (!prev) return prev;
        if ((prev.messages || []).some((m) => m.id === created.id)) return prev;
        return { ...prev, messages: [...(prev.messages || []), created] };
      });
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeId
            ? { ...c, last_message: created, updated_at: created.created_at }
            : c
        )
      );
    } catch (err) {
      showToast(extractApiError(err), "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Messages</h1>
        <p className="text-sm text-slate-600">
          Real-time direct conversations between hiring teams and candidates.
        </p>
      </div>

      {loadingList ? (
        <div className="p-8 text-sm text-slate-500">Loading conversations...</div>
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Start a conversation from an application or candidate review page to coordinate interviews and next steps."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Thread List */}
          <Card className="divide-y divide-slate-100 overflow-hidden lg:col-span-4">
            {conversations.map((conv) => {
              const isSelected = conv.id === activeId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setActiveId(conv.id);
                    setSearchParams({ thread: String(conv.id) });
                  }}
                  className={`block w-full p-4 text-left transition-colors ${
                    isSelected ? "bg-blue-50/60" : "bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-navy-900">
                      {conv.other_user?.full_name}
                    </p>
                    {conv.unread_count > 0 && (
                      <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-bold text-white">
                        {conv.unread_count}
                      </span>
                    )}
                  </div>
                  {conv.job_title && (
                    <p className="mt-0.5 truncate text-xs font-medium text-brand-700">
                      {conv.job_title}
                    </p>
                  )}
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {conv.last_message?.body || "No messages yet"}
                  </p>
                </button>
              );
            })}
          </Card>

          {/* Active Chat Pane */}
          <Card className="flex h-[540px] flex-col overflow-hidden lg:col-span-8">
            {activeThread ? (
              <>
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="text-base font-semibold text-navy-900">
                    {activeThread.other_user?.full_name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {activeThread.job_title
                      ? `${activeThread.job_title}${
                          activeThread.company_name ? ` · ${activeThread.company_name}` : ""
                        }`
                      : activeThread.other_user?.email}
                  </p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-5">
                  {(activeThread.messages || []).length === 0 ? (
                    <p className="py-12 text-center text-xs text-slate-500">
                      Send the first message to begin this conversation.
                    </p>
                  ) : (
                    activeThread.messages.map((msg) => {
                      const isMine = msg.sender_id === user?.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                              isMine
                                ? "bg-navy-800 text-white"
                                : "border border-slate-200 bg-white text-slate-800"
                            }`}
                          >
                            <p className="whitespace-pre-line">{msg.body}</p>
                          </div>
                          <span className="mt-1 px-1 text-[11px] text-slate-400">
                            {msg.sender_name} · {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-slate-100 bg-white p-4"
                >
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
                  />
                  <Button type="submit" variant="primary" size="sm" disabled={sending || !messageText.trim()}>
                    <Send className="h-4 w-4" />
                    Send
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
                Select a conversation to view messages.
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
