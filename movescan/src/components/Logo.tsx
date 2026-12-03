export function Logo({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
        <rect width="24" height="24" rx="7" className="fill-lime" />
        <path d="M6 9V6h3M15 6h3v3M18 15v3h-3M9 18H6v-3" className="stroke-ink-900" strokeWidth="2" fill="none" strokeLinecap="round" />
        <rect x="9.5" y="9.5" width="5" height="5" rx="1" className="fill-ink-900" />
      </svg>
      <span>{label}</span>
    </span>
  );
}
