/**
 * The phone's camera view during a scan: a rendered living room (public/scan/room.webp)
 * with the AI's detection frames on top. Decorative — the page says the same in text.
 * Box coordinates come from the 3D scene the image was rendered from (360×600 space).
 */
export type Detection = { label: string; x: number; y: number; w: number; h: number; labelBelow?: boolean };

const W = 360;
const H = 600;

/** Bounding boxes of the detected furniture, projected from the render camera. */
export const DETECTION_BOXES = {
  shelf: { x: 6, y: 202, w: 131, h: 140 },
  sofa: { x: 160, y: 252, w: 194, h: 106 },
  table: { x: 196, y: 318, w: 120, h: 80 },
  boxes: { x: 6, y: 334, w: 108, h: 160, labelBelow: true },
} as const;

function Corners({ x, y, w, h }: Pick<Detection, "x" | "y" | "w" | "h">) {
  const c = 12;
  return (
    <g fill="none" stroke="#d9f99d" strokeWidth="2.5" strokeLinecap="round">
      <path d={`M${x} ${y + c}V${y}h${c}`} />
      <path d={`M${x + w - c} ${y}h${c}v${c}`} />
      <path d={`M${x + w} ${y + h - c}v${c}h-${c}`} />
      <path d={`M${x + c} ${y + h}h-${c}v-${c}`} />
    </g>
  );
}

export function CameraView({ detections, live, frame }: { detections: Detection[]; live: string; frame: string }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#d9d2c6]" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative still, sized by its container */}
      <img src="/scan/room.webp" alt="" width={1080} height={1800} className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_55%,rgba(0,0,0,0.45))]" />
      <div className="ms-scanline pointer-events-none absolute inset-0">
        <div className="h-24 w-full bg-gradient-to-b from-transparent to-lime/10" />
        <div className="h-px w-full bg-lime shadow-[0_0_18px_3px_rgba(163,230,53,0.7)]" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" role="presentation">
        {detections.map((d, i) => {
          const ly = d.labelBelow ? d.y + d.h + 6 : Math.max(52, d.y - 28);
          const lw = d.label.length * 6.6 + 24;
          const lx = Math.min(d.x + 4, W - lw - 6);
          return (
            <g key={d.label} className="ms-detect" style={{ animationDelay: `${0.5 + i * 0.45}s` }}>
              <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="8" fill="#a3e635" fillOpacity="0.1" stroke="#d9f99d" strokeOpacity="0.55" />
              <Corners x={d.x} y={d.y} w={d.w} h={d.h} />
              <g transform={`translate(${lx} ${ly})`}>
                <rect width={lw} height="22" rx="11" fill="#0b0f14" fillOpacity="0.72" stroke="#ffffff" strokeOpacity="0.18" />
                <circle cx="11" cy="11" r="3.2" fill="#a3e635" />
                <text x="19" y="15" fill="#fff" fontSize="11" fontWeight="500" fontFamily="var(--font-geist-sans), sans-serif">
                  {d.label}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-x-3 top-9 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          <span className="size-1.5 animate-pulse rounded-full bg-red-500" />
          {live}
        </span>
        <span className="rounded-full border border-white/20 bg-black/45 px-2.5 py-1 font-mono text-[10px] text-white/80 backdrop-blur-md">{frame}</span>
      </div>
    </div>
  );
}
