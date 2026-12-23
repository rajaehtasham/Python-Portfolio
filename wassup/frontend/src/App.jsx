import { MessageSquare } from 'lucide-react';

export default function App() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F7F8FC] text-[#101828] p-6">
      <div className="max-w-md w-full bg-white border border-[#EAECF0] rounded-2xl p-8 shadow-sm text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-[#4361EE] text-white flex items-center justify-center mb-4">
          <MessageSquare className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Wassup</h1>
        <p className="mt-2 text-sm text-[#667085]">
          Your people. Your conversations. One place.
        </p>
        <div className="mt-6 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#12B76A]/10 text-[#12B76A] text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-[#12B76A]" />
          Phase 1 Foundation Ready
        </div>
      </div>
    </main>
  );
}
