import type { Dict } from "@/lib/i18n";

/** Pure-CSS phone showing a scan in progress over a result sheet — the product in one picture. */
export function PhoneMock({ t }: { t: Dict }) {
  const pos = [
    { x: "12%", y: "30%" },
    { x: "52%", y: "18%" },
    { x: "40%", y: "52%" },
  ];
  const tags = t.landing.mockTags.map((label, i) => ({ label, ...pos[i % pos.length]! }));
  return (
    <div className="relative mx-auto w-[min(300px,80vw)]" aria-hidden="true">
      <div className="rounded-[2.75rem] border border-ink-700 bg-ink-950 p-2.5 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]">
        <div className="relative overflow-hidden rounded-[2.2rem] bg-ink-800">
          {/* viewfinder */}
          <div className="relative h-72 overflow-hidden bg-[linear-gradient(180deg,#1d2d47_0%,#16243a_60%,#121e31_100%)]">
            <div className="absolute inset-x-6 bottom-10 h-20 rounded-xl bg-ink-700/80" />
            <div className="absolute bottom-24 left-10 h-24 w-20 rounded-lg bg-ink-700/60" />
            <div className="absolute bottom-24 right-8 h-32 w-16 rounded-lg bg-ink-700/70" />
            <div className="ms-scanline absolute inset-x-0 top-0 h-full">
              <div className="h-0.5 w-full bg-lime shadow-[0_0_24px_4px_rgba(163,230,53,0.6)]" />
            </div>
            {["left-4 top-4 border-l-2 border-t-2", "right-4 top-4 border-r-2 border-t-2", "bottom-4 left-4 border-b-2 border-l-2", "bottom-4 right-4 border-b-2 border-r-2"].map((c) => (
              <span key={c} className={`absolute size-7 rounded-sm border-lime ${c}`} />
            ))}
            {tags.map((tag) => (
              <span
                key={tag.label}
                className="absolute rounded-md bg-ink-950/90 px-2 py-1 font-mono text-[11px] text-lime"
                style={{ left: tag.x, top: tag.y }}
              >
                {tag.label}
              </span>
            ))}
          </div>
          {/* result sheet */}
          <div className="relative -mt-6 rounded-t-3xl bg-white px-5 pb-6 pt-5 text-text">
            <p className="text-xs text-ink-500">{t.landing.mockRooms}</p>
            <p className="tabular mt-1 text-4xl font-semibold tracking-tight">{t.landing.mockVolume}</p>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between border-t border-ink-200 pt-2">
                <span className="text-ink-500">{t.result.vehicle}</span>
                <span className="font-medium">{t.landing.mockVehicle}</span>
              </div>
              <div className="flex justify-between border-t border-ink-200 pt-2">
                <span className="text-ink-500">{t.result.crew}</span>
                <span className="font-medium">{t.landing.mockCrew}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
