import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from './App';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';

describe('Wassup Phase 3 Auth & Dashboard UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isHydrating: false,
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

  it('hydrates authenticated session and renders three-column dashboard', async () => {
    window.localStorage.setItem('wassup_access_token', 'test-jwt-token');
    useAuthStore.setState({ isAuthenticated: true, isHydrating: true });
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      id: 'demo-user-me',
      username: 'raja_dev',
      display_name: 'Raja Ehtasham',
      email: 'raja@wassup.app',
      is_online: true,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Conversation Info')).toBeInTheDocument();
    expect(screen.getByText('Wassup')).toBeInTheDocument();
    expect(screen.getAllByText('Sara Khan').length).toBeGreaterThan(0);
  });

  it('toggles theme between light and dark mode', async () => {
    window.localStorage.setItem('wassup_access_token', 'test-jwt-token');
    useAuthStore.setState({ isAuthenticated: true, isHydrating: true });
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      id: 'demo-user-me',
      username: 'raja_dev',
      display_name: 'Raja Ehtasham',
      is_online: true,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    await screen.findByText('Conversation Info');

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

  it('renders registration page with Wassup tagline', () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText('Create your Wassup account')).toBeInTheDocument();
    expect(
      screen.getByText('Your people. Your conversations. One place.')
    ).toBeInTheDocument();
  });
});
