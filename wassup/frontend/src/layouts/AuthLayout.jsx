import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B1120] flex flex-col justify-between p-4 sm:p-6">
      <div className="flex items-center justify-between max-w-6xl w-full mx-auto">
        <Logo size="md" />
        <ThemeToggle />
      </div>

      <main className="w-full max-w-md mx-auto my-8">
        <div className="bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl shadow-sm p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-semibold tracking-tight text-[#101828] dark:text-white">
              {title}
            </h1>
            <p className="text-sm text-[#667085] dark:text-[#98A2B3] mt-1">
              {subtitle}
            </p>
          </div>
          {children}
        </div>
      </main>

      <footer className="text-center text-xs text-[#667085] dark:text-[#98A2B3]">
        Wassup — Your people. Your conversations. One place.
      </footer>
    </div>
  );
}
