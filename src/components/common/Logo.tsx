export function Logo({ size = 46 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="Dynameis"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="logo-gold" x1="8" y1="6" x2="40" y2="42">
          <stop offset="0%" stopColor="#f8de9c" />
          <stop offset="52%" stopColor="#e0b458" />
          <stop offset="100%" stopColor="#c9983d" />
        </linearGradient>
        <linearGradient id="logo-bg" x1="0" y1="0" x2="48" y2="48">
          <stop offset="0%" stopColor="#3a171b" />
          <stop offset="100%" stopColor="#17090b" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="45" height="45" rx="13" fill="url(#logo-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="45"
        height="45"
        rx="13"
        stroke="url(#logo-gold)"
        strokeWidth="1.4"
      />
      <rect
        x="5.5"
        y="5.5"
        width="37"
        height="37"
        rx="9.5"
        stroke="rgba(226,188,110,.28)"
        strokeWidth="0.9"
      />
      <path
        d="M24 8.5l3 3-3 3-3-3 3-3z"
        fill="url(#logo-gold)"
        opacity="0.85"
      />
      <text
        x="24"
        y="33.5"
        textAnchor="middle"
        fontFamily="Cinzel, Georgia, serif"
        fontSize="25"
        fontWeight="700"
        fill="url(#logo-gold)"
      >
        D
      </text>
    </svg>
  );
}
