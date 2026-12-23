import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

describe('Wassup Phase 2 UI', () => {
  it('renders three-column dashboard with Wassup branding and demo conversation', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText('Wassup')).toBeInTheDocument();
    expect(screen.getAllByText('Sara Khan').length).toBeGreaterThan(0);
    expect(screen.getByText('Conversation Info')).toBeInTheDocument();
    expect(screen.getByText('UI Preview Mode (Demo data)')).toBeInTheDocument();
  });

  it('allows sending a new message and updates chat bubble and sidebar preview', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    const input = screen.getByLabelText('Message input');
    fireEvent.change(input, { target: { value: 'Testing Phase 2 composer!' } });
    fireEvent.click(screen.getByLabelText('Send message'));

    expect(screen.getAllByText('Testing Phase 2 composer!').length).toBeGreaterThanOrEqual(2);
  });

  it('toggles theme between light and dark mode', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    const themeBtn = screen.getByLabelText(/Switch to dark mode/i);
    fireEvent.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const lightBtn = screen.getByLabelText(/Switch to light mode/i);
    fireEvent.click(lightBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('renders login and registration screens with Wassup tagline', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText('Welcome back')).toBeInTheDocument();
    expect(
      screen.getByText('Wassup — Your people. Your conversations. One place.')
    ).toBeInTheDocument();
  });

  it('renders registration page when navigating to /register', () => {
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
