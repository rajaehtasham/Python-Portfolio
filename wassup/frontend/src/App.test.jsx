import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from './App';
import { useAuthStore } from '@/stores/useAuthStore';
import { useChatStore } from '@/stores/useChatStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { authService } from '@/services/authService';
import { chatService } from '@/services/chatService';
import { notificationService } from '@/services/notificationService';
import { wsClient } from '@/services/wsClient';

describe('Wassup Phase 6 Full Feature UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isHydrating: false,
    });
    useChatStore.setState({
      conversations: [],
      messagesByConv: {},
      mediaByConv: {},
      paginationByConv: {},
      typingByConv: {},
      activeConversationId: null,
      isLoadingConversations: false,
      isLoadingMessages: false,
      wsConnected: false,
    });
    useNotificationStore.setState({
      notifications: [],
      unreadCount: 0,
      isLoading: false,
    });
    vi.spyOn(wsClient, 'connect').mockImplementation(() => {});
    vi.spyOn(wsClient, 'disconnect').mockImplementation(() => {});
    vi.spyOn(chatService, 'markConversationRead').mockResolvedValue({});
    vi.spyOn(chatService, 'getSharedMedia').mockResolvedValue({ images: [], documents: [] });
    vi.spyOn(notificationService, 'listNotifications').mockResolvedValue({
      results: [],
      unread_count: 0,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from / to /login', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText('Welcome back')).toBeInTheDocument();
  });

  it('hydrates authenticated session and loads real conversations, messages, and notifications', async () => {
    window.localStorage.setItem('wassup_access_token', 'test-jwt-token');
    useAuthStore.setState({ isAuthenticated: true, isHydrating: true });

    vi.spyOn(authService, 'getMe').mockResolvedValue({
      id: 'u-me',
      username: 'raja_dev',
      display_name: 'Raja Ehtasham',
      full_display_name: 'Raja Ehtasham',
      email: 'raja@wassup.app',
      is_online: true,
    });

    vi.spyOn(chatService, 'listConversations').mockResolvedValue([
      {
        id: 'conv-1',
        type: 'direct',
        display_name: 'Sara Khan',
        other_user: {
          id: 'u-sara',
          username: 'sara_ux',
          display_name: 'Sara Khan',
          is_online: true,
        },
        participants: [],
        last_message: {
          id: 'm-1',
          content: 'Live API message',
          created_at: new Date().toISOString(),
        },
        unread_count: 0,
      },
    ]);

    vi.spyOn(chatService, 'getMessages').mockResolvedValue({
      results: [
        {
          id: 'm-1',
          conversation_id: 'conv-1',
          sender_id: 'u-sara',
          sender_name: 'Sara Khan',
          content: 'Live API message',
          created_at: new Date().toISOString(),
          status: 'read',
          reactions: [],
        },
      ],
      next: null,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Conversation Info')).toBeInTheDocument();
    expect(screen.getAllByText('Sara Khan').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Live API message').length).toBeGreaterThanOrEqual(2);
  });

  it('toggles theme between light and dark mode', async () => {
    window.localStorage.setItem('wassup_access_token', 'test-jwt-token');
    useAuthStore.setState({ isAuthenticated: true, isHydrating: true });
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      id: 'u-me',
      username: 'raja_dev',
      display_name: 'Raja Ehtasham',
      is_online: true,
    });
    vi.spyOn(chatService, 'listConversations').mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    await screen.findByText('Select a conversation');

    fireEvent.click(screen.getByLabelText(/Switch to dark mode/i));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByLabelText(/Switch to light mode/i));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('validates login form before submitting', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter your email or username and password.'
    );
  });

  it('renders notifications page with real store items', async () => {
    window.localStorage.setItem('wassup_access_token', 'test-jwt-token');
    useAuthStore.setState({ isAuthenticated: true, isHydrating: true });
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      id: 'u-me',
      username: 'raja_dev',
      is_online: true,
    });
    vi.spyOn(notificationService, 'listNotifications').mockResolvedValue({
      unread_count: 1,
      results: [
        {
          id: 'n-1',
          type: 'message',
          title: 'New message from Sara',
          body: 'Check the build!',
          is_read: false,
          created_at: new Date().toISOString(),
        },
      ],
    });

    render(
      <MemoryRouter initialEntries={['/notifications']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('New message from Sara')).toBeInTheDocument();
  });
});
