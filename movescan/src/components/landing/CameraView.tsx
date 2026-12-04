/**
 * The camera view during a scan: a rendered living room (public/scan/room.webp) with the
 * AI's detection frames on top. Decorative — the page says the same in text.
 * Box coordinates come from the 3D scene the image was rendered from (360×600 space);
 * image and overlay are both cropped "cover"-style, so any container aspect stays aligned.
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
  const c = 10;
  return (
    <g fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round">
      <path d={`M${x} ${y + c}V${y}h${c}`} />
      <path d={`M${x + w - c} ${y}h${c}v${c}`} />
      <path d={`M${x + w} ${y + h - c}v${c}h-${c}`} />
      <path d={`M${x + c} ${y + h}h-${c}v-${c}`} />
    </g>
  );
}

export function CameraView({
  detections, live, frame, chrome = true, loop = false,
}: {
  detections: Detection[]; live: string; frame: string; chrome?: boolean;
  /** Inside the looping hero demo: frames follow the demo's timeline instead of appearing once. */
  loop?: boolean;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#2a2622]" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative still, sized by its container */}
      <img src="/scan/room.webp" alt="" width={1080} height={1800} className="absolute inset-0 h-full w-full object-cover object-center" fetchPriority="high" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_50%,rgba(0,0,0,0.5))]" />
      <div className={`pointer-events-none absolute inset-0 ${loop ? "ms-demo-scan" : ""}`}>
        <div className="ms-scanline absolute inset-0">
          <div className="h-28 w-full bg-gradient-to-b from-transparent to-white/[0.07]" />
          <div className="h-px w-full bg-white/70 shadow-[0_0_14px_2px_rgba(255,255,255,0.35)]" />
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="presentation">
        {detections.map((d, i) => {
          const ly = d.labelBelow ? d.y + d.h + 6 : Math.max(52, d.y - 28);
          const lw = d.label.length * 6.4 + 26;
          // In the tall phone demo the sides of the 360-wide scene are cropped away; keep labels inside.
          const edge = loop ? 50 : 6;
          const lx = Math.max(edge, Math.min(d.x + 2, W - lw - edge));
          return (
            <g key={d.label} className={loop ? `ms-demo-d${i + 1}` : "ms-detect"} style={loop ? undefined : { animationDelay: `${0.6 + i * 0.5}s` }}>
              <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="6" fill="#fff" fillOpacity="0.04" stroke="#fff" strokeOpacity="0.28" />
              <Corners x={d.x} y={d.y} w={d.w} h={d.h} />
              <g transform={`translate(${lx} ${ly})`}>
                <rect width={lw} height="22" rx="11" fill="#000" fillOpacity="0.62" />
                <circle cx="11.5" cy="11" r="3" fill="#e8bd8c" />
                <text x="20" y="15" fill="#fff" fontSize="10.5" fontWeight="500" fontFamily="var(--font-funnel-sans), sans-serif">
                  {d.label}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
      {chrome && (
        <div className="absolute inset-x-3 top-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            <span className="size-1.5 animate-pulse rounded-full bg-red-500" />
            {live}
          </span>
          <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] tabular text-white/80 backdrop-blur-md">{frame}</span>
        </div>
      )}
    </div>
  );
}
