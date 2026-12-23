import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToastStore } from '@/stores/useToastStore';

const ICONS = {
  success: <CheckCircle2 className="w-4 h-4 text-[#12B76A]" />,
  error: <AlertCircle className="w-4 h-4 text-[#F04438]" />,
  info: <Info className="w-4 h-4 text-[#4361EE]" />,
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToastStore();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto bg-white dark:bg-[#182230] border border-[#EAECF0] dark:border-[#1D2939] rounded-xl shadow-lg p-3.5 flex items-start gap-3"
          >
            <div className="mt-0.5 shrink-0">{ICONS[toast.type] || ICONS.info}</div>
            <div className="flex-1 min-w-0">
              {toast.title && (
                <p className="text-sm font-semibold text-[#101828] dark:text-white">
                  {toast.title}
                </p>
              )}
              {toast.description && (
                <p className="text-xs text-[#667085] dark:text-[#98A2B3] mt-0.5">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#667085] hover:text-[#101828] dark:hover:text-white p-0.5 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
