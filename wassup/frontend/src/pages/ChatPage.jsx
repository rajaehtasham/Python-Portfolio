import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '@/features/sidebar/Sidebar';
import { NewConversationModal } from '@/features/sidebar/NewConversationModal';
import { ChatArea } from '@/features/chat/ChatArea';
import { InfoPanel } from '@/features/info-panel/InfoPanel';
import { useAuthStore } from '@/stores/useAuthStore';
import { useChatStore } from '@/stores/useChatStore';
import { useToastStore } from '@/stores/useToastStore';
import { extractApiError } from '@/services/apiClient';

export function ChatPage() {
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [mobileView, setMobileView] = useState('list');
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const { user: authUser, logout } = useAuthStore();

  const {
    conversations,
    messagesByConv,
    typingByConv,
    activeConversationId,
    isLoadingConversations,
    activeFilter,
    sidebarSearch,
    chatSearchQuery,
    isChatSearchOpen,
    isInfoPanelOpen,
    replyingTo,
    editingMessage,
    wsConnected,
    fetchConversations,
    selectConversation,
    startDirectConversation,
    createGroupConversation,
    sendMessage,
    sendTyping,
    updateGroupConversation,
    removeGroupMember,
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
    const cleanup = initWebSocketListeners(authUser?.id);
    return () => cleanup?.();
  }, [fetchConversations, initWebSocketListeners, authUser?.id]);

  const rawActiveConv = conversations.find((c) => c.id === activeConversationId);
  const activeConversation = rawActiveConv
    ? {
        ...rawActiveConv,
        typing_users: typingByConv[rawActiveConv.id] || [],
        messages: messagesByConv[rawActiveConv.id] || [],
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
          notifications={[]}
          onSelectConversation={handleSelectConversation}
          onFilterChange={setActiveFilter}
          onSearchChange={setSidebarSearch}
          onOpenNewChat={() => setIsNewChatOpen(true)}
          onMarkNotificationRead={() => {}}
          onMarkAllNotificationsRead={() => {}}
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
          replyingTo={replyingTo}
          editingMessage={editingMessage}
          onBackMobile={() => setMobileView('list')}
          onToggleSearch={toggleChatSearch}
          onSearchChange={setChatSearchQuery}
          onToggleInfoPanel={toggleInfoPanel}
          onSendMessage={async (text) => {
            try {
              await sendMessage(text);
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
          onDelete={() => {}}
          onToggleReaction={() => {}}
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
            onTogglePin={() => {}}
            onToggleMute={() => {}}
            onToggleArchive={() => {}}
            onUpdateGroup={async (id, payload) => {
              try {
                await updateGroupConversation(id, payload);
                addToast({ type: 'success', title: 'Group updated' });
              } catch (err) {
                addToast({ type: 'error', title: 'Update failed', description: extractApiError(err) });
              }
            }}
            onRemoveMember={async (id, uid) => {
              try {
                await removeGroupMember(id, uid);
                addToast({ type: 'info', title: 'Member updated' });
              } catch (err) {
                addToast({ type: 'error', title: 'Action failed', description: extractApiError(err) });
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
