import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Camera, ShieldBan, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuthStore } from '@/stores/useAuthStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { useToastStore } from '@/stores/useToastStore';
import { authService } from '@/services/authService';
import { extractApiError } from '@/services/apiClient';

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const addToast = useToastStore((s) => s.addToast);
  const fileRef = useRef(null);

  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState([]);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || '');
      setUsername(user.username || '');
      setBio(user.bio || '');
    }
  }, [user]);

  useEffect(() => {
    authService
      .getBlockedUsers()
      .then(setBlockedUsers)
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({
        display_name: displayName.trim(),
        username: username.trim(),
        bio: bio.trim(),
        theme_preference: theme,
      });
      addToast({ type: 'success', title: 'Profile saved' });
    } catch (err) {
      addToast({ type: 'error', title: 'Update failed', description: extractApiError(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    try {
      await updateProfile(formData);
      addToast({ type: 'success', title: 'Avatar updated' });
    } catch (err) {
      addToast({ type: 'error', title: 'Avatar upload failed', description: extractApiError(err) });
    } finally {
      e.target.value = '';
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authService.changePassword(passwords);
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
      addToast({ type: 'success', title: 'Password updated' });
    } catch (err) {
      addToast({ type: 'error', title: 'Password update failed', description: extractApiError(err) });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleUnblock = async (userId) => {
    try {
      await authService.unblockUser(userId);
      setBlockedUsers((prev) => prev.filter((b) => b.blocked_user.id !== userId));
      addToast({ type: 'info', title: 'User unblocked' });
    } catch (err) {
      addToast({ type: 'error', title: 'Could not unblock user', description: extractApiError(err) });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B1120] text-[#101828] dark:text-white">
      <header className="bg-white dark:bg-[#101828] border-b border-[#EAECF0] dark:border-[#1D2939] px-4 sm:px-6 py-3.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="p-2 rounded-lg text-[#667085] hover:text-[#101828] dark:hover:text-white hover:bg-[#F7F8FC] dark:hover:bg-[#1D2939] cursor-pointer"
              aria-label="Back to chat"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Logo size="sm" />
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Profile */}
        <section className="bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl p-6">
          <h1 className="text-lg font-semibold mb-1">Profile & Account</h1>
          <p className="text-xs text-[#667085] dark:text-[#98A2B3] mb-5">
            Manage your Wassup identity and profile picture.
          </p>

          <div className="flex items-center gap-4 mb-6">
            <div className="relative">
              <Avatar
                src={user?.avatar_url}
                name={displayName || user?.username || 'User'}
                isOnline={user?.is_online ?? true}
                showStatus
                size="xl"
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleAvatarChange}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Upload avatar"
                className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-[#4361EE] text-white shadow-sm hover:bg-[#3651D4] cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div>
              <p className="text-sm font-semibold">{displayName || user?.username}</p>
              <p className="text-xs text-[#667085] dark:text-[#98A2B3]">
                @{username} · {user?.email}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">Display name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Bio / Status</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-2 rounded-xl bg-[#4361EE] hover:bg-[#3651D4] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save changes
              </button>
            </div>
          </form>
        </section>

        {/* Security / Change Password */}
        <section className="bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl p-6">
          <h2 className="text-base font-semibold mb-1">Password & Security</h2>
          <p className="text-xs text-[#667085] dark:text-[#98A2B3] mb-4">
            Update your password to keep your account secure.
          </p>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <input
              type="password"
              placeholder="Current password"
              value={passwords.current_password}
              onChange={(e) => setPasswords((p) => ({ ...p, current_password: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="password"
                placeholder="New password"
                value={passwords.new_password}
                onChange={(e) => setPasswords((p) => ({ ...p, new_password: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939]"
              />
              <input
                type="password"
                placeholder="Confirm new password"
                value={passwords.confirm_password}
                onChange={(e) => setPasswords((p) => ({ ...p, confirm_password: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingPassword}
                className="px-4 py-2 rounded-xl border border-[#EAECF0] dark:border-[#1D2939] hover:bg-[#F7F8FC] dark:hover:bg-[#182230] text-sm font-medium cursor-pointer"
              >
                Update password
              </button>
            </div>
          </form>
        </section>

        {/* Appearance & Blocked Users */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <section className="bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl p-6">
            <h2 className="text-base font-semibold mb-1">Appearance</h2>
            <p className="text-xs text-[#667085] dark:text-[#98A2B3] mb-4">
              Choose light or dark mode.
            </p>
            <div className="flex gap-3">
              {['light', 'dark'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={`px-4 py-2 rounded-xl border text-xs font-medium capitalize cursor-pointer ${
                    theme === mode
                      ? 'border-[#4361EE] bg-[#4361EE]/10 text-[#4361EE]'
                      : 'border-[#EAECF0] dark:border-[#1D2939] text-[#667085] dark:text-[#98A2B3]'
                  }`}
                >
                  {mode} mode
                </button>
              ))}
            </div>
          </section>

          <section className="bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl p-6">
            <h2 className="text-base font-semibold mb-1 inline-flex items-center gap-2">
              <ShieldBan className="w-4 h-4 text-[#667085]" />
              Blocked Users
            </h2>
            <p className="text-xs text-[#667085] dark:text-[#98A2B3] mb-4">
              Users you have blocked cannot message you.
            </p>
            {blockedUsers.length === 0 ? (
              <p className="text-xs text-[#667085] dark:text-[#98A2B3]">
                No blocked users.
              </p>
            ) : (
              <div className="space-y-2">
                {blockedUsers.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-[#F7F8FC] dark:bg-[#182230]"
                  >
                    <span className="text-xs font-medium">
                      @{entry.blocked_user.username}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUnblock(entry.blocked_user.id)}
                      className="text-xs font-medium text-[#4361EE] hover:underline cursor-pointer"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
