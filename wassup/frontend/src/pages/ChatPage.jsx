import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '@/features/sidebar/Sidebar';
import { NewConversationModal } from '@/features/sidebar/NewConversationModal';
import { ChatArea } from '@/features/chat/ChatArea';
import { InfoPanel } from '@/features/info-panel/InfoPanel';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDemoChatStore } from '@/stores/useDemoChatStore';
import { useToastStore } from '@/stores/useToastStore';

export function ChatPage() {
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [mobileView, setMobileView] = useState('chat');
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const { user: authUser, logout } = useAuthStore();

  const {
    isDemoMode,
    currentUser: demoUser,
    users,
    conversations,
    activeConversationId,
    activeFilter,
    sidebarSearch,
    chatSearchQuery,
    isChatSearchOpen,
    isInfoPanelOpen,
    notifications,
    replyingTo,
    editingMessage,
    setActiveConversation,
    setActiveFilter,
    setSidebarSearch,
    setChatSearchQuery,
    toggleChatSearch,
    toggleInfoPanel,
    setInfoPanelOpen,
    setReplyingTo,
    setEditingMessage,
    sendMessage,
    deleteMessage,
    toggleReaction,
    togglePin,
    toggleMute,
    toggleArchive,
    startConversationWithUser,
    createGroupConversation,
    markNotificationRead,
    markAllNotificationsRead,
  } = useDemoChatStore();

  const activeUser = authUser || demoUser;
  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId
  );

  const handleSelectConversation = (id) => {
    setActiveConversation(id);
    setMobileView('chat');
  };

  const handleLogout = async () => {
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
          currentUser={activeUser}
          conversations={conversations}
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
          isDemoMode={isDemoMode}
        />
      </div>

      <div
        className={`${
          mobileView === 'chat' ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 h-full`}
      >
        <ChatArea
          conversation={activeConversation}
          currentUserId={activeUser?.id || demoUser.id}
          isSearchOpen={isChatSearchOpen}
          searchQuery={chatSearchQuery}
          isInfoPanelOpen={isInfoPanelOpen}
          replyingTo={replyingTo}
          editingMessage={editingMessage}
          onBackMobile={() => setMobileView('list')}
          onToggleSearch={toggleChatSearch}
          onSearchChange={setChatSearchQuery}
          onToggleInfoPanel={toggleInfoPanel}
          onSendMessage={sendMessage}
          onReply={setReplyingTo}
          onEdit={setEditingMessage}
          onDelete={deleteMessage}
          onToggleReaction={toggleReaction}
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
            onClose={() => setInfoPanelOpen(false)}
            onTogglePin={(id) => {
              togglePin(id);
              addToast({ type: 'success', title: 'Updated pin status' });
            }}
            onToggleMute={(id) => {
              toggleMute(id);
              addToast({ type: 'success', title: 'Updated mute preference' });
            }}
            onToggleArchive={(id) => {
              toggleArchive(id);
              addToast({ type: 'info', title: 'Updated archive state' });
            }}
          />
        </div>
      )}

      <NewConversationModal
        isOpen={isNewChatOpen}
        onClose={() => setIsNewChatOpen(false)}
        users={users}
        onStartDirect={(user) => {
          startConversationWithUser(user);
          setMobileView('chat');
        }}
        onCreateGroup={(name, memberIds) => {
          createGroupConversation(name, memberIds);
          setMobileView('chat');
          addToast({
            type: 'success',
            title: `Group "${name}" created`,
          });
        }}
      />
    </div>
  );
}
