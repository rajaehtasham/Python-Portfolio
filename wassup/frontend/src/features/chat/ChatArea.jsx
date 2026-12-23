import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Search,
  PanelRight,
  MessageSquareDashed,
  X,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { MessageBubble } from './MessageBubble';
import { MessageComposer } from './MessageComposer';
import { formatDateSeparator, formatShortRelative } from '@/utils/dateFormat';

export function ChatArea({
  conversation,
  currentUserId,
  isSearchOpen,
  searchQuery,
  isInfoPanelOpen,
  hasMoreMessages = false,
  isLoadingMessages = false,
  replyingTo,
  editingMessage,
  onBackMobile,
  onToggleSearch,
  onSearchChange,
  onToggleInfoPanel,
  onLoadMoreMessages,
  onSendMessage,
  onTypingChange,
  onReply,
  onEdit,
  onDelete,
  onToggleReaction,
  onCancelReplyOrEdit,
  onOpenNewChat,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.id, conversation?.messages?.length]);

  if (!conversation) {
    return (
      <section className="flex-1 h-full bg-[#F7F8FC] dark:bg-[#0B1120] flex items-center justify-center p-6">
        <EmptyState
          icon={MessageSquareDashed}
          title="Select a conversation"
          description="Choose a chat from the sidebar or start a new direct or group conversation."
          action={
            <button
              type="button"
              onClick={onOpenNewChat}
              className="px-4 py-2 rounded-xl bg-[#4361EE] hover:bg-[#3651D4] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Start a conversation
            </button>
          }
        />
      </section>
    );
  }

  const messages = conversation.messages || [];
  const filteredMessages = searchQuery.trim()
    ? messages.filter((m) =>
        m.content.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : messages;

  let lastDateLabel = '';

  return (
    <section className="flex-1 h-full flex flex-col bg-[#F7F8FC] dark:bg-[#0B1120] min-w-0">
      {/* Header */}
      <header className="px-4 sm:px-5 py-3 bg-white dark:bg-[#101828] border-b border-[#EAECF0] dark:border-[#1D2939] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Back to conversations"
            className="md:hidden p-1.5 -ml-1 rounded-lg text-[#667085] hover:text-[#101828] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1D2939] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <Avatar
            name={conversation.name}
            isOnline={conversation.is_online}
            showStatus={conversation.type === 'direct'}
            size="md"
          />

          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#101828] dark:text-white truncate">
              {conversation.name}
            </h2>
            <p className="text-xs text-[#667085] dark:text-[#98A2B3] truncate">
              {conversation.typing_users?.length > 0 ? (
                <span className="text-[#12B76A] font-medium">
                  {conversation.typing_users[0]} is typing...
                </span>
              ) : conversation.type === 'group' ? (
                conversation.handle
              ) : conversation.is_online ? (
                <span className="text-[#12B76A] font-medium">Online</span>
              ) : (
                `Last seen ${formatShortRelative(conversation.last_seen)}`
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Search in conversation"
            title="Search messages"
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isSearchOpen
                ? 'bg-[#4361EE]/10 text-[#4361EE]'
                : 'text-[#667085] dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1D2939]'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleInfoPanel}
            aria-label="Toggle conversation info"
            title="Conversation details"
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isInfoPanelOpen
                ? 'bg-[#4361EE]/10 text-[#4361EE]'
                : 'text-[#667085] dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1D2939]'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Search within conversation bar */}
      {isSearchOpen && (
        <div className="px-4 py-2 bg-white dark:bg-[#101828] border-b border-[#EAECF0] dark:border-[#1D2939] flex items-center gap-2">
          <Search className="w-4 h-4 text-[#667085]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search messages in this conversation..."
            autoFocus
            className="flex-1 text-xs bg-transparent text-[#101828] dark:text-white placeholder:text-[#667085] focus:outline-none"
          />
          {searchQuery && (
            <span className="text-[11px] text-[#667085]">
              {filteredMessages.length} match{filteredMessages.length === 1 ? '' : 'es'}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Close message search"
            className="p-1 text-[#667085] hover:text-[#101828] dark:hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Message stream */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
        {hasMoreMessages && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onLoadMoreMessages}
              disabled={isLoadingMessages}
              className="px-3.5 py-1.5 rounded-full bg-white dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-xs font-medium text-[#4361EE] hover:bg-[#F7F8FC] dark:hover:bg-[#1D2939] disabled:opacity-50 cursor-pointer"
            >
              {isLoadingMessages ? 'Loading older messages...' : 'Load older messages'}
            </button>
          </div>
        )}
        {filteredMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <EmptyState
              icon={MessageSquareDashed}
              title={searchQuery ? 'No matching messages' : 'Say hello'}
              description={
                searchQuery
                  ? 'No messages matched your search query.'
                  : `Send the first message to ${conversation.name}.`
              }
            />
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const dateLabel = formatDateSeparator(msg.created_at);
            const showDivider = dateLabel !== lastDateLabel;
            lastDateLabel = dateLabel;

            return (
              <div key={msg.id} className="space-y-3">
                {showDivider && (
                  <div className="flex items-center justify-center my-2">
                    <span className="px-3 py-1 rounded-full bg-white dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[11px] font-medium text-[#667085] dark:text-[#98A2B3]">
                      {dateLabel}
                    </span>
                  </div>
                )}

                <MessageBubble
                  message={msg}
                  isOwn={msg.sender_id === currentUserId}
                  showSenderName={conversation.type === 'group'}
                  onReply={onReply}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleReaction={onToggleReaction}
                />
              </div>
            );
          })
        )}

        {/* Typing indicator pill */}
        {conversation.typing_users?.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-[#667085] dark:text-[#98A2B3]">
            <div className="px-3 py-2 rounded-2xl bg-white dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4361EE] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#4361EE] animate-bounce [animation-delay:120ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#4361EE] animate-bounce [animation-delay:240ms]" />
            </div>
            <span>{conversation.typing_users[0]} is typing</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <MessageComposer
        onSend={onSendMessage}
        onTypingChange={(isTyping) => onTypingChange?.(conversation.id, isTyping)}
        replyingTo={replyingTo}
        editingMessage={editingMessage}
        onCancelReplyOrEdit={onCancelReplyOrEdit}
      />
    </section>
  );
}
