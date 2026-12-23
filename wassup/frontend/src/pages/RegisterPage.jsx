import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { useToastStore } from '@/stores/useToastStore';

export function RegisterPage() {
  const [form, setForm] = useState({
    displayName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.email.trim() || form.password.length < 8) {
      setError('Please complete all fields (password must be at least 8 characters).');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    addToast({
      type: 'info',
      title: 'UI Preview Mode',
      description: 'Account registration API connects in Phase 3.',
    });
    navigate('/');
  };

  return (
    <AuthLayout
      title="Create your Wassup account"
      subtitle="Your people. Your conversations. One place."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 rounded-xl bg-[#F04438]/10 border border-[#F04438]/20 text-xs text-[#F04438]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="reg-display"
              className="block text-xs font-medium text-[#101828] dark:text-white mb-1"
            >
              Full name
            </label>
            <input
              id="reg-display"
              type="text"
              value={form.displayName}
              onChange={handleChange('displayName')}
              placeholder="Alex Rivera"
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
            />
          </div>

          <div>
            <label
              htmlFor="reg-username"
              className="block text-xs font-medium text-[#101828] dark:text-white mb-1"
            >
              Username
            </label>
            <input
              id="reg-username"
              type="text"
              value={form.username}
              onChange={handleChange('username')}
              placeholder="alex_dev"
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="block text-xs font-medium text-[#101828] dark:text-white mb-1"
          >
            Email address
          </label>
          <input
            id="reg-email"
            type="email"
            value={form.email}
            onChange={handleChange('email')}
            placeholder="alex@company.com"
            autoComplete="email"
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="block text-xs font-medium text-[#101828] dark:text-white mb-1"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={handleChange('password')}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              className="w-full pl-3.5 pr-10 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828] dark:hover:text-white cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-confirm"
            className="block text-xs font-medium text-[#101828] dark:text-white mb-1"
          >
            Confirm password
          </label>
          <input
            id="reg-confirm"
            type={showPassword ? 'text' : 'password'}
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            placeholder="Re-enter password"
            autoComplete="new-password"
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F7F8FC] dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] text-[#101828] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE]"
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 px-4 rounded-xl bg-[#4361EE] hover:bg-[#3651D4] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          Create account
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#667085] dark:text-[#98A2B3]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#4361EE] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
