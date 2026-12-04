export function Logo({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-[17px] font-medium tracking-tight">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3.2" className="fill-sand" />
      </svg>
      <span>{label}</span>
    </span>
  );
}
