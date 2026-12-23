import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { Logo } from '@/components/ui/Logo';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isHydrating } = useAuthStore();
  const location = useLocation();

  if (isHydrating) {
    return (
      <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B1120] flex flex-col items-center justify-center gap-4">
        <Logo size="lg" />
        <p className="text-xs text-[#667085] dark:text-[#98A2B3] animate-pulse">
          Verifying your session...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
