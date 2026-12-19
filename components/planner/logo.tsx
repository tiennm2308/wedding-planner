// Brand mark: two interlocking gold rings with twinkling sparkles (CSS animation, respects reduced motion).
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="logo-mark relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 64 64" width={size} height={size} className="drop-shadow-sm">
        <defs>
          <linearGradient id="lg-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#744152" /><stop offset="1" stopColor="#3e1f2e" /></linearGradient>
          <linearGradient id="lg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbe3a1" /><stop offset=".5" stopColor="#d9ae5f" /><stop offset="1" stopColor="#a8792f" /></linearGradient>
          <linearGradient id="lg-shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <clipPath id="lg-clip"><rect width="64" height="64" rx="16" /></clipPath>
        </defs>
        <rect width="64" height="64" rx="14" fill="url(#lg-bg)" />
        <rect x="4" y="4" width="56" height="56" rx="11" fill="none" stroke="#c8a76b" strokeWidth="1.4" />
        <g className="logo-rings">
          <circle cx="25" cy="36" r="12" fill="none" stroke="url(#lg-gold)" strokeWidth="4.5" />
          <circle cx="39" cy="36" r="12" fill="none" stroke="url(#lg-gold)" strokeWidth="4.5" />
        </g>
        <g clipPath="url(#lg-clip)"><rect className="logo-shine" x="-40" y="-10" width="28" height="90" fill="url(#lg-shine)" transform="rotate(20)" /></g>
        <path className="sparkle s1" d="M39 11l1.8 4.2 4.2 1.8-4.2 1.8L39 23l-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#fff6dc" />
        <path className="sparkle s2" d="M52 24l1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" fill="#fff6dc" />
        <circle className="sparkle s3" cx="14" cy="16" r="1.6" fill="#fff6dc" />
      </svg>
    </span>
  );
}
