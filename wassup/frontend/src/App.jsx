import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ChatPage } from '@/pages/ChatPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { useAuthStore } from '@/stores/useAuthStore';

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const setSessionExpired = useAuthStore((s) => s.setSessionExpired);

  useEffect(() => {
    hydrate();
    const handleExpired = () => setSessionExpired();
    window.addEventListener('wassup:auth-expired', handleExpired);
    return () => window.removeEventListener('wassup:auth-expired', handleExpired);
  }, [hydrate, setSessionExpired]);

  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
    </>
  );
}
