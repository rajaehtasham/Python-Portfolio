import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import PublicLayout from "./layouts/PublicLayout";
import LandingPage from "./pages/public/LandingPage";
import BrowseJobsPage from "./pages/public/BrowseJobsPage";
import BrowseCompaniesPage from "./pages/public/BrowseCompaniesPage";
import LoginPage from "./pages/public/LoginPage";
import RegisterPage from "./pages/public/RegisterPage";
import ForgotPasswordPage from "./pages/public/ForgotPasswordPage";
import ResetPasswordPage from "./pages/public/ResetPasswordPage";
import VerifyEmailPage from "./pages/public/VerifyEmailPage";
import { AboutPage, ContactPage } from "./pages/public/StaticInfoPages";
import RoleDashboardStarter from "./pages/dashboard/RoleDashboardStarter";

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <PublicLayout>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/jobs" element={<BrowseJobsPage />} />
              <Route path="/companies" element={<BrowseCompaniesPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />

              {/* Auth routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              {/* Role-protected workspaces */}
              <Route
                path="/seeker/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["job_seeker"]}>
                    <RoleDashboardStarter />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/employer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["employer"]}>
                    <RoleDashboardStarter />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <RoleDashboardStarter />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<LandingPage />} />
            </Routes>
          </PublicLayout>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
