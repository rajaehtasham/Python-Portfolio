import { MessageSquare } from 'lucide-react';

export function Logo({ size = 'md', showTagline = false }) {
  const iconBox =
    size === 'lg'
      ? 'w-11 h-11 rounded-xl'
      : size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : 'w-9 h-9 rounded-xl';
  const iconSize = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
  const titleSize = size === 'lg' ? 'text-xl' : 'text-base';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} bg-[#4361EE] text-white flex items-center justify-center shadow-xs shrink-0`}
      >
        <MessageSquare className={iconSize} strokeWidth={2.25} />
      </div>
      <div className="leading-tight">
        <span
          className={`${titleSize} font-bold tracking-tight text-[#101828] dark:text-white block`}
        >
          Wassup
        </span>
        {showTagline && (
          <span className="text-xs text-[#667085] dark:text-[#98A2B3] block">
            Your people. Your conversations. One place.
          </span>
        )}
      </div>
    </div>
  );
}
