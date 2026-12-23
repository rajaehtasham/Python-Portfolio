import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { formatShortRelative } from '@/utils/dateFormat';

export function NotificationDropdown({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onSelectConversation,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative p-2 rounded-lg text-[#667085] dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1D2939] transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#4361EE] text-white text-[10px] font-semibold flex items-center justify-center leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-xl shadow-xl z-40 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#EAECF0] dark:border-[#1D2939]">
              <span className="text-sm font-semibold text-[#101828] dark:text-white">
                Notifications
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4361EE] hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-[#EAECF0] dark:divide-[#1D2939]">
              {notifications.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#667085] dark:text-[#98A2B3]">
                  You&apos;re all caught up.
                </p>
              ) : (
                notifications.slice(0, 5).map((notif) => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => {
                      onMarkRead(notif.id);
                      if (notif.conversation_id) {
                        onSelectConversation?.(notif.conversation_id);
                      }
                      setOpen(false);
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-[#F7F8FC] dark:hover:bg-[#182230] transition-colors flex items-start gap-2.5 cursor-pointer ${
                      !notif.is_read ? 'bg-[#4361EE]/[0.04]' : ''
                    }`}
                  >
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        notif.is_read ? 'bg-transparent' : 'bg-[#4361EE]'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#101828] dark:text-white truncate">
                          {notif.title}
                        </p>
                        <span className="text-[11px] text-[#667085] dark:text-[#98A2B3] shrink-0">
                          {formatShortRelative(notif.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[#667085] dark:text-[#98A2B3] line-clamp-2 mt-0.5">
                        {notif.body}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-[#EAECF0] dark:border-[#1D2939] bg-[#F7F8FC] dark:bg-[#0B1120] text-center">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/notifications');
                }}
                className="text-xs font-medium text-[#4361EE] hover:underline cursor-pointer"
              >
                View all notifications
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
