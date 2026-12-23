import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-md' }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#101828]/45 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-modal="true"
            className={`relative z-10 w-full ${maxWidth} bg-white dark:bg-[#101828] border border-[#EAECF0] dark:border-[#1D2939] rounded-2xl shadow-xl overflow-hidden`}
          >
            <div className="flex items-start justify-between px-5 py-4 border-b border-[#EAECF0] dark:border-[#1D2939]">
              <div>
                <h2 className="text-base font-semibold text-[#101828] dark:text-white">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-[#667085] dark:text-[#98A2B3] mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#667085] hover:text-[#101828] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1D2939] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
