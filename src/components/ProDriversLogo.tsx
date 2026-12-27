interface ProDriversLogoProps {
  className?: string;
  size?: 'sm' | 'md';
}

export function ProDriversLogo({
  className = '',
  size = 'md',
}: ProDriversLogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <span
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="var(--pd-primary)" />
        {/* Stylized M monogram */}
        <path
          d="M8.5 22.5V10L16 17.5L23.5 10V22.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="22" r="1.7" fill="#F59E0B" />
      </svg>
      <span
        className={`font-display ${textSize} font-extrabold tracking-tight text-[var(--pd-ink)]`}
      >
        Moura
      </span>
    </span>
  );
}

export { ProDriversLogo as MouraLogo };
