import {
  Search,
  SquarePen,
  Settings,
  LogOut,
  Pin,
  VolumeX,
  Archive,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { NotificationDropdown } from '@/features/notifications/NotificationDropdown';
import { formatShortRelative } from '@/utils/dateFormat';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'direct', label: 'Direct' },
  { id: 'group', label: 'Groups' },
  { id: 'archived', label: 'Archived' },
];

export function Sidebar({
  currentUser,
  conversations,
  activeConversationId,
  activeFilter,
  searchQuery,
  notifications,
  onSelectConversation,
  onFilterChange,
  onSearchChange,
  onOpenNewChat,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onLogout,
  isDemoMode = false,
}) {
  const navigate = useNavigate();

  const filteredConversations = conversations
    .filter((c) => {
      if (activeFilter === 'archived') return c.is_archived;
      if (c.is_archived) return false;
      if (activeFilter === 'direct') return c.type === 'direct';
      if (activeFilter === 'group') return c.type === 'group';
      return true;
    })
    .filter((c) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      const lastMsg = c.messages?.[c.messages.length - 1]?.content || '';
      return (
        c.name.toLowerCase().includes(q) ||
        lastMsg.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      const aTime = a.messages?.[a.messages.length - 1]?.created_at || '';
      const bTime = b.messages?.[b.messages.length - 1]?.created_at || '';
      return bTime.localeCompare(aTime);
    });

  const archivedCount = conversations.filter((c) => c.is_archived).length;

  return (
    <aside className="w-full md:w-80 lg:w-[340px] shrink-0 h-full bg-white dark:bg-[#101828] border-r border-[#EAECF0] dark:border-[#1D2939] flex flex-col">
      {/* Brand header */}
      <div className="px-4 py-3.5 border-b border-[#EAECF0] dark:border-[#1D2939] flex items-center justify-between">
        <Logo size="sm" />
        <div className="flex items-center gap-1">
          <NotificationDropdown
            notifications={notifications}
            onMarkRead={onMarkNotificationRead}
            onMarkAllRead={onMarkAllNotificationsRead}
            onSelectConversation={onSelectConversation}
          />
          <ThemeToggle />
          <button
            type="button"
            onClick={onOpenNewChat}
            aria-label="New conversation"
            title="Start new conversation"
            className="p-2 rounded-lg bg-[#4361EE] hover:bg-[#3651D4] text-white transition-colors cursor-pointer ml-1"
          >
            <SquarePen className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isDemoMode && (
        <div className="mx-3 mt-2.5 px-3 py-1.5 rounded-lg bg-[#4361EE]/10 border border-[#4361EE]/20 flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#4361EE]">
            UI Preview Mode (Demo data)
          </span>
          <span className="text-[10px] text-[#667085] dark:text-[#98A2B3]">
            Phase 2
          </span>
        </div>
      )}

      {/* Search conversations */}
      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white placeholder:text-[#667085] focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
          />
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1 mt-2.5 overflow-x-auto pb-0.5">
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4361EE] text-white'
                    : 'text-[#667085] dark:text-[#98A2B3] hover:bg-[#F7F8FC] dark:hover:bg-[#182230]'
                }`}
              >
                {tab.label}
                {tab.id === 'archived' && archivedCount > 0 && (
                  <span className="ml-1 opacity-80">({archivedCount})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversations list */}
      <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
        {filteredConversations.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <div className="mx-auto w-10 h-10 rounded-xl bg-[#F7F8FC] dark:bg-[#182230] text-[#667085] flex items-center justify-center mb-2.5">
              {activeFilter === 'archived' ? (
                <Archive className="w-5 h-5" />
              ) : (
                <Search className="w-5 h-5" />
              )}
            </div>
            <p className="text-sm font-medium text-[#101828] dark:text-white">
              No conversations found
            </p>
            <p className="text-xs text-[#667085] dark:text-[#98A2B3] mt-1">
              {searchQuery
                ? 'Try a different keyword.'
                : 'Start a new direct or group chat.'}
            </p>
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const lastMsg = conv.messages?.[conv.messages.length - 1];
            const isTyping = conv.typing_users?.length > 0;

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv.id)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#4361EE]/10 dark:bg-[#4361EE]/15'
                    : 'hover:bg-[#F7F8FC] dark:hover:bg-[#182230]'
                }`}
              >
                <div className="relative shrink-0">
                  <Avatar
                    name={conv.name}
                    isOnline={conv.is_online}
                    showStatus={conv.type === 'direct'}
                    size="md"
                  />
                  {conv.type === 'group' && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] flex items-center justify-center">
                      <Users className="w-2.5 h-2.5 text-[#4361EE]" />
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-semibold truncate ${
                        isActive
                          ? 'text-[#4361EE] dark:text-[#7A92FF]'
                          : 'text-[#101828] dark:text-white'
                      }`}
                    >
                      {conv.name}
                    </span>
                    <span className="text-[11px] text-[#667085] dark:text-[#98A2B3] shrink-0">
                      {lastMsg ? formatShortRelative(lastMsg.created_at) : ''}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p
                      className={`text-xs truncate ${
                        isTyping
                          ? 'text-[#12B76A] font-medium'
                          : conv.unread_count > 0
                          ? 'text-[#101828] dark:text-white font-medium'
                          : 'text-[#667085] dark:text-[#98A2B3]'
                      }`}
                    >
                      {isTyping
                        ? `${conv.typing_users[0]} is typing...`
                        : lastMsg?.content || 'No messages yet'}
                    </p>

                    <div className="flex items-center gap-1 shrink-0">
                      {conv.is_muted && (
                        <VolumeX className="w-3 h-3 text-[#98A2B3]" />
                      )}
                      {conv.is_pinned && (
                        <Pin className="w-3 h-3 text-[#4361EE]" />
                      )}
                      {conv.unread_count > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-[#4361EE] text-white text-[11px] font-semibold flex items-center justify-center">
                          {conv.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Current user footer */}
      <div className="p-3 border-t border-[#EAECF0] dark:border-[#1D2939] flex items-center justify-between gap-2 bg-[#F7F8FC]/60 dark:bg-[#0B1120]/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar
            name={currentUser?.display_name || currentUser?.username}
            isOnline={currentUser?.is_online}
            showStatus
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#101828] dark:text-white truncate">
              {currentUser?.display_name || currentUser?.username}
            </p>
            <p className="text-[11px] text-[#12B76A] font-medium truncate">
              Online
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Settings"
            title="Settings"
            className="p-1.5 rounded-lg text-[#667085] dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-white dark:hover:bg-[#1D2939] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            title="Log out"
            className="p-1.5 rounded-lg text-[#667085] dark:text-[#98A2B3] hover:text-[#F04438] hover:bg-white dark:hover:bg-[#1D2939] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
