import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  Settings,
  ShieldAlert,
  Sparkles,
  User,
  UserPen,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import NotificationBell from "../components/notifications/NotificationBell";

const MENU_BY_ROLE = {
  job_seeker: [
    { label: "Dashboard", to: "/seeker/dashboard", icon: LayoutDashboard },
    { label: "Recommended", to: "/seeker/recommended", icon: Sparkles },
    { label: "My Applications", to: "/seeker/applications", icon: ClipboardList },
    { label: "Interviews", to: "/seeker/interviews", icon: Calendar },
    { label: "Messages", to: "/seeker/messages", icon: MessageSquare },
    { label: "Saved Jobs", to: "/seeker/saved-jobs", icon: Bookmark },
    { label: "My Profile", to: "/seeker/profile", icon: User },
    { label: "Edit Profile & CV", to: "/seeker/profile/edit", icon: UserPen },
    { label: "Account Settings", to: "/seeker/settings", icon: Settings },
  ],
  employer: [
    { label: "Dashboard", to: "/employer/dashboard", icon: LayoutDashboard },
    { label: "Post a Job", to: "/employer/jobs/new", icon: PlusCircle },
    { label: "Manage Jobs", to: "/employer/jobs", icon: Briefcase },
    { label: "Applicants", to: "/employer/applicants", icon: Users },
    { label: "Interviews", to: "/employer/interviews", icon: Calendar },
    { label: "Messages", to: "/employer/messages", icon: MessageSquare },
    { label: "Company Profile", to: "/employer/company", icon: Building2 },
    { label: "Account Settings", to: "/employer/settings", icon: Settings },
  ],
  admin: [
    { label: "Admin Console", to: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Moderation", to: "/admin/moderation", icon: ShieldAlert },
    { label: "Account Settings", to: "/admin/settings", icon: Settings },
  ],
};

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const items = MENU_BY_ROLE[user?.role] || MENU_BY_ROLE.job_seeker;

  async function handleLogout() {
    await logout();
    showToast("Signed out successfully.", "info");
    navigate("/");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-4 py-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 text-white">
              <Briefcase className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-navy-900">WeJob</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-2 space-y-1 px-3" aria-label="Workspace navigation">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-navy-800 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-slate-200 px-3 pt-4">
          <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Marketplace
          </p>
          <div className="mt-2 space-y-1">
            <Link
              to="/jobs"
              className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-navy-900"
            >
              Browse Jobs
            </Link>
            <Link
              to="/companies"
              className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-navy-900"
            >
              Browse Companies
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 p-4">
        <div className="mb-3 px-1">
          <p className="truncate text-sm font-semibold text-navy-900">{user?.full_name}</p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-bg">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white shadow-xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="text-base font-bold text-navy-900">
              WeJob
            </Link>
          </div>
          <div className="hidden text-xs font-medium text-slate-500 lg:block">
            Workspace · {user?.full_name}
          </div>
          <NotificationBell align="right" />
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
