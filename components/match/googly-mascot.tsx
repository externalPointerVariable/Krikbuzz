export function GooglyMascot({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Googly, the Match AI mascot"
      className="block shrink-0"
    >
      <path d="M50 16 L50 7" stroke="#EEF2F8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="7" r="5" fill="#C6F24E" />
      <circle cx="50" cy="55" r="40" fill="#C4202B" />
      <path d="M17 36 Q50 16 83 36" fill="none" stroke="#F4E9D0" strokeWidth="2.5" strokeDasharray="4 4" />
      <path d="M20 42 Q50 23 80 42" fill="none" stroke="#F4E9D0" strokeWidth="2.5" strokeDasharray="4 4" />
      <rect x="23" y="43" width="54" height="34" rx="17" fill="#0B1220" />
      <ellipse cx="39" cy="57" rx="5" ry="7" fill="#C6F24E" />
      <ellipse cx="61" cy="57" rx="5" ry="7" fill="#C6F24E" />
      <path d="M43 68 Q50 74 57 68" fill="none" stroke="#C6F24E" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="31" cy="37" rx="7" ry="4" fill="#FF8A7A" transform="rotate(-35 31 37)" />
    </svg>
  );
}
