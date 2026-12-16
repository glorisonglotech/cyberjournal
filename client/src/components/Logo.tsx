interface LogoProps {
  size?: number;
  withWordmark?: boolean;
  className?: string;
}

export function OwlMark({ size = 34, className = "" }: { size?: number; className?: string }) {
  return <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
    style={{ color: "var(--color-bone)", display: "block", flexShrink: 0 }}
  >
    {/* Ears - intentionally uneven */}
    <path
      d="M10.5 12.5 L7.2 5.8 L14.8 9.4"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path
      d="M29.5 11.8 L33.4 6 L26.2 8.6"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    />

    {/* Head */}
    <path
      d="M8.8 16.2 C8.8 11.4 13.4 8.2 20 8.2 C26.8 8.2 31.2 11.6 31.2 16.4 L31.2 23.4 C31.2 29.2 26.4 32.8 20 32.8 C13.6 32.8 8.8 29.2 8.8 23.4 Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />

    {/* Eyes */}
    <circle cx="15.8" cy="18.6" r="3.4" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="24.6" cy="18.6" r="3.1" stroke="currentColor" strokeWidth="1.4" />

    {/* Pupils — theme token */}
    <circle cx="16.4" cy="18.8" r="1.55" style={{ fill: "var(--color-signal)" }} />
    <circle cx="25" cy="18.8" r="1.4" style={{ fill: "var(--color-signal)" }} />

    {/* Eye highlights */}
    <circle cx="16.9" cy="18.2" r="0.5" fill="#ffffff" />
    <circle cx="25.5" cy="18.2" r="0.45" fill="#ffffff" />

    {/* Beak */}
    <path d="M20.2 22.8 L18.6 25.6 L21.8 25.4 Z" style={{ fill: "var(--color-signal)" }} />

    {/* Feet */}
    <path
      d="M14.5 32.4 L14.5 35 M25.5 32.4 L25.5 35"
      stroke="currentColor"
      strokeOpacity="0.5"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>;
}

export function Logo({ size = 32, withWordmark = true, className = "" }: LogoProps) {
  return <span className={`flex items-center gap-2.5 ${className}`}>
    <OwlMark size={size} />
    {withWordmark && (
      <span className="flex items-baseline gap-2 leading-none whitespace-nowrap">
        <span className="font-serif text- font-semibold tracking-[-0.01em] text-bone">
          Glorison
        </span>
        <span className="hidden text- font-medium uppercase tracking-[0.14em] text-dim sm:block">
          Cyber Journal
        </span>
      </span>
    )}
  </span>;
}