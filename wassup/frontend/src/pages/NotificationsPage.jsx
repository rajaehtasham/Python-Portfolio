import { useEffect } from 'react';
import { ArrowLeft, Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { EmptyState } from '@/components/ui/EmptyState';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useChatStore } from '@/stores/useChatStore';
import { formatShortRelative } from '@/utils/dateFormat';

export function NotificationsPage() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    fetchNotifications,
    markRead,
    markAllRead,
  } = useNotificationStore();
  const selectConversation = useChatStore((s) => s.selectConversation);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B1120] text-[#101828] dark:text-white">
      <header className="bg-white dark:bg-[#101828] border-b border-[#EAECF0] dark:border-[#1D2939] px-4 sm:px-6 py-3.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="p-2 rounded-lg text-[#667085] hover:text-[#101828] dark:hover:text-white hover:bg-[#F7F8FC] dark:hover:bg-[#1D2939] cursor-pointer"
              aria-label="Back to chat"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Logo size="sm" />
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-lg font-semibold">Notifications</h1>
            <p className="text-xs text-[#667085] dark:text-[#98A2B3]">
              {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] text-xs font-medium text-[#4361EE] hover:bg-[#F7F8FC] dark:hover:bg-[#182230] cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all as read
            </button>
          )}
        </div>

        <div className="bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl overflow-hidden divide-y divide-[#EAECF0] dark:divide-[#1D2939]">
          {notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications yet"
              description="New messages, mentions, and group invites will appear here."
            />
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={async () => {
                  await markRead(n.id);
                  if (n.conversation_id) {
                    await selectConversation(n.conversation_id);
                    navigate('/');
                  }
                }}
                className={`w-full text-left px-5 py-4 flex items-start gap-3 hover:bg-[#F7F8FC] dark:hover:bg-[#182230] transition-colors cursor-pointer ${
                  !n.is_read ? 'bg-[#4361EE]/[0.04]' : ''
                }`}
              >
                <span
                  className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                    n.is_read ? 'bg-[#EAECF0] dark:bg-[#1D2939]' : 'bg-[#4361EE]'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{n.title}</p>
                    <span className="text-xs text-[#667085] dark:text-[#98A2B3] shrink-0">
                      {formatShortRelative(n.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-[#667085] dark:text-[#98A2B3] mt-1">
                    {n.body}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
