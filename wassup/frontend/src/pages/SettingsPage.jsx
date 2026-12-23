import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useDemoChatStore } from '@/stores/useDemoChatStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { useToastStore } from '@/stores/useToastStore';

export function SettingsPage() {
  const navigate = useNavigate();
  const currentUser = useDemoChatStore((s) => s.currentUser);
  const { theme, setTheme } = useThemeStore();
  const addToast = useToastStore((s) => s.addToast);

  const [displayName, setDisplayName] = useState(currentUser.display_name || '');
  const [bio, setBio] = useState(currentUser.bio || '');

  const handleSave = (e) => {
    e.preventDefault();
    addToast({
      type: 'success',
      title: 'Profile preview updated',
      description: 'Persistent profile & avatar uploads connect in Phase 3.',
    });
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
        <section className="bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl p-6">
          <h1 className="text-lg font-semibold mb-1">Profile & Account</h1>
          <p className="text-xs text-[#667085] dark:text-[#98A2B3] mb-5">
            Manage how your teammates see you across Wassup.
          </p>

          <div className="flex items-center gap-4 mb-6">
            <Avatar
              name={displayName || currentUser.username}
              isOnline
              showStatus
              size="xl"
            />
            <div>
              <p className="text-sm font-semibold">{displayName || currentUser.username}</p>
              <p className="text-xs text-[#667085] dark:text-[#98A2B3]">
                @{currentUser.username} · {currentUser.email}
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">
                Display name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                Bio / Status
              </label>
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
                className="px-4 py-2 rounded-xl bg-[#4361EE] hover:bg-[#3651D4] text-white text-sm font-medium cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </form>
        </section>

        <section className="bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl p-6">
          <h2 className="text-base font-semibold mb-1">Appearance</h2>
          <p className="text-xs text-[#667085] dark:text-[#98A2B3] mb-4">
            Choose light or dark mode for Wassup.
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
      </main>
    </div>
  );
}
