const COLORS = [
  'bg-[#4361EE]',
  'bg-[#027A48]',
  'bg-[#6941C6]',
  'bg-[#B54708]',
  'bg-[#175CD3]',
  'bg-[#C11574]',
];

function pickColor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

function getInitials(name = '?') {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

const DOT_SIZE = {
  xs: 'w-2 h-2',
  sm: 'w-2.5 h-2.5',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
  xl: 'w-3.5 h-3.5',
};

export function Avatar({
  src,
  name = 'User',
  size = 'md',
  isOnline,
  showStatus = false,
  className = '',
}) {
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;
  const dotClass = DOT_SIZE[size] || DOT_SIZE.md;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`${sizeClass} rounded-full object-cover border border-[#EAECF0] dark:border-[#1D2939]`}
        />
      ) : (
        <div
          aria-label={name}
          className={`${sizeClass} ${pickColor(name)} rounded-full text-white font-semibold flex items-center justify-center select-none`}
        >
          {getInitials(name)}
        </div>
      )}
      {showStatus && (
        <span
          title={isOnline ? 'Online' : 'Offline'}
          className={`absolute bottom-0 right-0 ${dotClass} rounded-full ring-2 ring-white dark:ring-[#101828] ${
            isOnline ? 'bg-[#12B76A]' : 'bg-[#98A2B3]'
          }`}
        />
      )}
    </div>
  );
}
