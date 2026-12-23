import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '@/features/sidebar/Sidebar';
import { NewConversationModal } from '@/features/sidebar/NewConversationModal';
import { ChatArea } from '@/features/chat/ChatArea';
import { InfoPanel } from '@/features/info-panel/InfoPanel';
import { useAuthStore } from '@/stores/useAuthStore';
import { useChatStore } from '@/stores/useChatStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useToastStore } from '@/stores/useToastStore';
import { extractApiError } from '@/services/apiClient';

export function ChatPage() {
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [mobileView, setMobileView] = useState('list');
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const { user: authUser, logout } = useAuthStore();
  const {
    notifications,
    fetchNotifications,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
  } = useNotificationStore();

  const {
    conversations,
    messagesByConv,
    mediaByConv,
    paginationByConv,
    typingByConv,
    activeConversationId,
    isLoadingConversations,
    isLoadingMessages,
    activeFilter,
    sidebarSearch,
    chatSearchQuery,
    isChatSearchOpen,
    isInfoPanelOpen,
    replyingTo,
    editingMessage,
    wsConnected,
    fetchConversations,
    fetchMessages,
    selectConversation,
    startDirectConversation,
    createGroupConversation,
    updateGroupConversation,
    updatePreferences,
    removeGroupMember,
    sendMessage,
    deleteMessage,
    toggleReaction,
    sendTyping,
    initWebSocketListeners,
    setActiveFilter,
    setSidebarSearch,
    setChatSearchQuery,
    toggleChatSearch,
    toggleInfoPanel,
    setInfoPanelOpen,
    setReplyingTo,
    setEditingMessage,
    reset,
  } = useChatStore();

  useEffect(() => {
    fetchConversations();
    fetchNotifications();
    const cleanup = initWebSocketListeners(authUser?.id);
    return () => cleanup?.();
  }, [fetchConversations, fetchNotifications, initWebSocketListeners, authUser?.id]);

  const rawActiveConv = conversations.find((c) => c.id === activeConversationId);
  const shared = rawActiveConv ? mediaByConv[rawActiveConv.id] : null;
  const pageInfo = rawActiveConv ? paginationByConv[rawActiveConv.id] : null;
  const activeConversation = rawActiveConv
    ? {
        ...rawActiveConv,
        typing_users: typingByConv[rawActiveConv.id] || [],
        messages: messagesByConv[rawActiveConv.id] || [],
        shared_media: shared?.images || [],
        shared_docs: shared?.documents || [],
      }
    : null;

  const handleSelectConversation = async (id) => {
    await selectConversation(id);
    setMobileView('chat');
  };

  const handleLogout = async () => {
    reset();
    await logout();
    addToast({
      type: 'info',
      title: 'Signed out',
      description: 'Your session has ended safely.',
    });
    navigate('/login', { replace: true });
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F7F8FC] dark:bg-[#0B1120] text-[#101828] dark:text-white">
      <div
        className={`${
          mobileView === 'list' ? 'flex w-full' : 'hidden md:flex'
        } h-full shrink-0`}
      >
        <Sidebar
          currentUser={authUser}
          conversations={conversations}
          isLoading={isLoadingConversations}
          activeConversationId={activeConversationId}
          activeFilter={activeFilter}
          searchQuery={sidebarSearch}
          notifications={notifications}
          onSelectConversation={handleSelectConversation}
          onFilterChange={setActiveFilter}
          onSearchChange={setSidebarSearch}
          onOpenNewChat={() => setIsNewChatOpen(true)}
          onMarkNotificationRead={markNotificationRead}
          onMarkAllNotificationsRead={markAllNotificationsRead}
          onLogout={handleLogout}
          wsConnected={wsConnected}
        />
      </div>

      <div
        className={`${
          mobileView === 'chat' ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 h-full`}
      >
        <ChatArea
          conversation={activeConversation}
          currentUserId={authUser?.id}
          isSearchOpen={isChatSearchOpen}
          searchQuery={chatSearchQuery}
          isInfoPanelOpen={isInfoPanelOpen}
          hasMoreMessages={Boolean(pageInfo?.hasMore)}
          isLoadingMessages={isLoadingMessages}
          replyingTo={replyingTo}
          editingMessage={editingMessage}
          onBackMobile={() => setMobileView('list')}
          onToggleSearch={toggleChatSearch}
          onSearchChange={setChatSearchQuery}
          onToggleInfoPanel={toggleInfoPanel}
          onLoadMoreMessages={() => {
            if (activeConversation && pageInfo?.hasMore) {
              fetchMessages(activeConversation.id, (pageInfo.page || 1) + 1);
            }
          }}
          onSendMessage={async (text, file) => {
            try {
              await sendMessage(text, file);
            } catch (err) {
              addToast({
                type: 'error',
                title: 'Message not sent',
                description: extractApiError(err),
              });
            }
          }}
          onTypingChange={sendTyping}
          onReply={setReplyingTo}
          onEdit={setEditingMessage}
          onDelete={async (msgId) => {
            try {
              await deleteMessage(msgId);
            } catch (err) {
              addToast({
                type: 'error',
                title: 'Could not delete message',
                description: extractApiError(err),
              });
            }
          }}
          onToggleReaction={async (msgId, emoji) => {
            try {
              await toggleReaction(msgId, emoji);
            } catch (err) {
              addToast({
                type: 'error',
                title: 'Reaction failed',
                description: extractApiError(err),
              });
            }
          }}
          onCancelReplyOrEdit={() => {
            setReplyingTo(null);
            setEditingMessage(null);
          }}
          onOpenNewChat={() => setIsNewChatOpen(true)}
        />
      </div>

      {isInfoPanelOpen && activeConversation && (
        <div className="fixed inset-0 z-40 md:static md:z-auto flex justify-end bg-[#101828]/40 md:bg-transparent">
          <InfoPanel
            conversation={activeConversation}
            currentUserId={authUser?.id}
            onClose={() => setInfoPanelOpen(false)}
            onTogglePin={(id) =>
              updatePreferences(id, { is_pinned: !activeConversation.is_pinned })
            }
            onToggleMute={(id) =>
              updatePreferences(id, { is_muted: !activeConversation.is_muted })
            }
            onToggleArchive={(id) =>
              updatePreferences(id, { is_archived: !activeConversation.is_archived })
            }
            onUpdateGroup={async (id, payload) => {
              try {
                await updateGroupConversation(id, payload);
                addToast({ type: 'success', title: 'Group updated' });
              } catch (err) {
                addToast({
                  type: 'error',
                  title: 'Update failed',
                  description: extractApiError(err),
                });
              }
            }}
            onRemoveMember={async (id, uid) => {
              try {
                await removeGroupMember(id, uid);
                addToast({ type: 'info', title: 'Member updated' });
              } catch (err) {
                addToast({
                  type: 'error',
                  title: 'Action failed',
                  description: extractApiError(err),
                });
              }
            }}
          />
        </div>
      )}

      <NewConversationModal
        isOpen={isNewChatOpen}
        onClose={() => setIsNewChatOpen(false)}
        allowGroup
        onStartDirect={async (user) => {
          try {
            await startDirectConversation(user.id);
            setMobileView('chat');
          } catch (err) {
            addToast({
              type: 'error',
              title: 'Could not open conversation',
              description: extractApiError(err),
            });
          }
        }}
        onCreateGroup={async (name, memberIds) => {
          try {
            await createGroupConversation(name, memberIds);
            setMobileView('chat');
            addToast({ type: 'success', title: `Group "${name}" created` });
          } catch (err) {
            addToast({
              type: 'error',
              title: 'Could not create group',
              description: extractApiError(err),
            });
          }
        }}
      />
    </div>
  );
}
