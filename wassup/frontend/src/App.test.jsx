import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

describe('App foundation', () => {
  it('renders Wassup brand and tagline', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByText('Wassup')).toBeInTheDocument();
    expect(
      screen.getByText('Your people. Your conversations. One place.')
    ).toBeInTheDocument();
  });
});
