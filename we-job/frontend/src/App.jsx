import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import PublicLayout from "./layouts/PublicLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import LandingPage from "./pages/public/LandingPage";
import BrowseJobsPage from "./pages/public/BrowseJobsPage";
import BrowseCompaniesPage from "./pages/public/BrowseCompaniesPage";
import CompanyDetailsPage from "./pages/public/CompanyDetailsPage";
import LoginPage from "./pages/public/LoginPage";
import RegisterPage from "./pages/public/RegisterPage";
import ForgotPasswordPage from "./pages/public/ForgotPasswordPage";
import ResetPasswordPage from "./pages/public/ResetPasswordPage";
import VerifyEmailPage from "./pages/public/VerifyEmailPage";
import { AboutPage, ContactPage } from "./pages/public/StaticInfoPages";
import RoleDashboardStarter from "./pages/dashboard/RoleDashboardStarter";
import AccountSettingsPage from "./pages/dashboard/AccountSettingsPage";
import SeekerProfilePage from "./pages/seeker/SeekerProfilePage";
import SeekerEditProfilePage from "./pages/seeker/SeekerEditProfilePage";
import CompanyProfilePage from "./pages/employer/CompanyProfilePage";

function withPublic(element) {
  return <PublicLayout>{element}</PublicLayout>;
}

function withWorkspace(allowedRoles, element) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <DashboardLayout>{element}</DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={withPublic(<LandingPage />)} />
            <Route path="/jobs" element={withPublic(<BrowseJobsPage />)} />
            <Route path="/companies" element={withPublic(<BrowseCompaniesPage />)} />
            <Route path="/companies/:slug" element={withPublic(<CompanyDetailsPage />)} />
            <Route path="/about" element={withPublic(<AboutPage />)} />
            <Route path="/contact" element={withPublic(<ContactPage />)} />

            {/* Auth Routes */}
            <Route path="/login" element={withPublic(<LoginPage />)} />
            <Route path="/register" element={withPublic(<RegisterPage />)} />
            <Route path="/forgot-password" element={withPublic(<ForgotPasswordPage />)} />
            <Route path="/reset-password" element={withPublic(<ResetPasswordPage />)} />
            <Route path="/verify-email" element={withPublic(<VerifyEmailPage />)} />

            {/* Job Seeker Workspace */}
            <Route
              path="/seeker/dashboard"
              element={withWorkspace(["job_seeker"], <RoleDashboardStarter />)}
            />
            <Route
              path="/seeker/profile"
              element={withWorkspace(["job_seeker"], <SeekerProfilePage />)}
            />
            <Route
              path="/seeker/profile/edit"
              element={withWorkspace(["job_seeker"], <SeekerEditProfilePage />)}
            />
            <Route
              path="/seeker/settings"
              element={withWorkspace(["job_seeker"], <AccountSettingsPage />)}
            />

            {/* Employer Workspace */}
            <Route
              path="/employer/dashboard"
              element={withWorkspace(["employer"], <RoleDashboardStarter />)}
            />
            <Route
              path="/employer/company"
              element={withWorkspace(["employer"], <CompanyProfilePage />)}
            />
            <Route
              path="/employer/settings"
              element={withWorkspace(["employer"], <AccountSettingsPage />)}
            />

            {/* Admin Workspace */}
            <Route
              path="/admin/dashboard"
              element={withWorkspace(["admin"], <RoleDashboardStarter />)}
            />
            <Route
              path="/admin/settings"
              element={withWorkspace(["admin"], <AccountSettingsPage />)}
            />

            <Route path="*" element={withPublic(<LandingPage />)} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
