/** Paras Roadlines mark: a small truck over a dashed road stripe on an accent square. Decorative. */
export function BrandMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      className={`brand-mark ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="brand-mark__tile" width="32" height="32" rx="8" />
      <g className="brand-mark__glyph">
        <rect x="5" y="9" width="13.5" height="9.5" rx="1.6" />
        <path d="M19.8 12h3.9c.5 0 .9.2 1.2.6l2.3 3c.2.3.3.6.3.9v2h-7.7z" />
        <circle cx="10" cy="20" r="2.6" className="brand-mark__wheel" />
        <circle cx="23" cy="20" r="2.6" className="brand-mark__wheel" />
        <rect x="4" y="25" width="6" height="1.8" rx="0.9" />
        <rect x="13" y="25" width="6" height="1.8" rx="0.9" />
        <rect x="22" y="25" width="6" height="1.8" rx="0.9" />
      </g>
    </svg>
  );
}
