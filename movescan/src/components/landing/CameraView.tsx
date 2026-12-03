/**
 * The phone's camera view during a scan: a living room drawn in SVG with the AI's detection boxes on top.
 * Decorative — the page says the same in text.
 */
export type Detection = { label: string; x: number; y: number; w: number; h: number; labelBelow?: boolean };

const W = 360;
const H = 600;

function Corner({ x, y, w, h }: Pick<Detection, "x" | "y" | "w" | "h">) {
  const c = 14;
  return (
    <g fill="none" stroke="#a3e635" strokeWidth="2.5" strokeLinecap="round">
      <path d={`M${x} ${y + c}V${y}h${c}`} />
      <path d={`M${x + w - c} ${y}h${c}v${c}`} />
      <path d={`M${x + w} ${y + h - c}v${c}h-${c}`} />
      <path d={`M${x + c} ${y + h}h-${c}v-${c}`} />
    </g>
  );
}

export function CameraView({ detections, live, frame }: { detections: Detection[]; live: string; frame: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-full w-full" role="presentation" aria-hidden="true">
      <defs>
        <linearGradient id="cv-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9e3d8" />
          <stop offset="1" stopColor="#cfc6b8" />
        </linearGradient>
        <linearGradient id="cv-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9b7a5c" />
          <stop offset="1" stopColor="#6f5440" />
        </linearGradient>
        <radialGradient id="cv-light" cx="0.85" cy="0.1" r="0.9">
          <stop offset="0" stopColor="#fff7e6" stopOpacity="0.75" />
          <stop offset="0.6" stopColor="#fff7e6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cv-vignette" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id="cv-sofa" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d6b7d" />
          <stop offset="1" stopColor="#424e5e" />
        </linearGradient>
        <linearGradient id="cv-cushion" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6e7c8f" />
          <stop offset="1" stopColor="#56637a" />
        </linearGradient>
        <linearGradient id="cv-oak" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3efe8" />
          <stop offset="1" stopColor="#dcd5c9" />
        </linearGradient>
        <linearGradient id="cv-box" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c99c66" />
          <stop offset="1" stopColor="#a87c4b" />
        </linearGradient>
        <filter id="cv-soft" x="-20%" y="-20%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* room */}
      <rect width={W} height="392" fill="url(#cv-wall)" />
      <rect y="392" width={W} height={H - 392} fill="url(#cv-floor)" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${-40 + i * 90} ${H}L${60 + i * 52} 392`} stroke="#5b4433" strokeOpacity="0.35" strokeWidth="1" />
      ))}
      <rect y="386" width={W} height="8" fill="#f4f0e9" />

      {/* window light + picture */}
      <rect x="236" y="40" width="96" height="70" rx="2" fill="#f7f4ee" stroke="#b9b0a2" strokeWidth="3" />
      <rect x="244" y="48" width="80" height="54" fill="#9fb0a1" />
      <path d="M244 92l22-18 18 14 14-10 26 16v8h-80z" fill="#7d907f" />

      {/* floor lamp */}
      <path d="M210 386V150" stroke="#2f2f2f" strokeWidth="3" />
      <path d="M190 150h40l-8-34h-24z" fill="#efe7d6" />
      <ellipse cx="210" cy="388" rx="16" ry="4" fill="#2f2f2f" />

      {/* shelf 4×4 */}
      <ellipse cx="78" cy="392" rx="70" ry="10" fill="#000" opacity="0.25" filter="url(#cv-soft)" />
      <rect x="16" y="168" width="124" height="222" rx="3" fill="url(#cv-oak)" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`${r}${c}`} x={22 + c * 29.5} y={174 + r * 53.5} width="24.5" height="48" fill="#cbc3b5" />
        )),
      )}
      {/* books and things in the cubes */}
      {[
        [24, 186, 4, 36, "#8b3a3a"], [29, 190, 4, 32, "#2f4858"], [34, 184, 5, 38, "#c49a45"],
        [56, 240, 18, 36, "#3f5e4b"], [82, 186, 4, 36, "#5b5f97"], [87, 188, 4, 34, "#e0e0e0"],
        [111, 294, 20, 26, "#a17c5b"], [26, 300, 18, 20, "#64748b"], [84, 352, 4, 34, "#7a4e3a"],
        [89, 350, 4, 36, "#2f4858"], [94, 354, 4, 32, "#c49a45"],
      ].map(([x, y, w, h, fill]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill={fill as string} rx="0.5" />
      ))}
      <circle cx="120" cy="208" r="9" fill="#5f8a5a" />
      <rect x="114" y="212" width="12" height="10" fill="#b6643f" />

      {/* sofa */}
      <ellipse cx="270" cy="404" rx="105" ry="12" fill="#000" opacity="0.3" filter="url(#cv-soft)" />
      <rect x="158" y="262" width="210" height="80" rx="16" fill="url(#cv-sofa)" />
      <rect x="170" y="300" width="96" height="58" rx="10" fill="url(#cv-cushion)" />
      <rect x="270" y="300" width="96" height="58" rx="10" fill="url(#cv-cushion)" />
      <rect x="150" y="296" width="28" height="92" rx="12" fill="#4a5668" />
      <rect x="164" y="350" width="210" height="40" rx="8" fill="#465264" />
      <rect x="196" y="278" width="44" height="34" rx="9" fill="#d8c3a0" transform="rotate(-8 218 295)" />
      <path d="M176 390v8M352 390v8" stroke="#2b2b2b" strokeWidth="4" />

      {/* coffee table */}
      <ellipse cx="236" cy="488" rx="84" ry="12" fill="#000" opacity="0.28" filter="url(#cv-soft)" />
      <path d="M160 436h150l14 22H146z" fill="#e4dccf" />
      <path d="M146 458h178v8H146z" fill="#c4b9a7" />
      <path d="M156 466v18M314 466v18" stroke="#8d7a62" strokeWidth="5" />
      <rect x="196" y="430" width="34" height="8" rx="1" fill="#2f4858" />
      <circle cx="270" cy="438" r="7" fill="#f4f1ea" stroke="#b9b0a2" />

      {/* stacked moving boxes */}
      <ellipse cx="72" cy="560" rx="70" ry="10" fill="#000" opacity="0.3" filter="url(#cv-soft)" />
      {[
        [10, 494, 62, 58], [74, 494, 62, 58], [24, 438, 62, 58], [86, 446, 50, 50],
      ].map(([x, y, w, h]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width={w} height={h} rx="2" fill="url(#cv-box)" />
          <rect x={x! + w! / 2 - 5} y={y} width="10" height={h} fill="#d8c29e" opacity="0.7" />
          <path d={`M${x} ${y! + 6}h${w}`} stroke="#8f6a40" strokeOpacity="0.5" />
        </g>
      ))}

      {/* light & lens */}
      <rect width={W} height={H} fill="url(#cv-light)" />
      <rect width={W} height={H} fill="url(#cv-vignette)" />

      {/* AI overlay */}
      {detections.map((d, i) => (
        <g key={d.label} className="ms-detect" style={{ animationDelay: `${0.4 + i * 0.5}s` }}>
          <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="6" fill="#a3e635" fillOpacity="0.08" stroke="#a3e635" strokeOpacity="0.5" />
          <Corner x={d.x} y={d.y} w={d.w} h={d.h} />
          <g transform={`translate(${d.x + 6} ${d.labelBelow ? d.y + d.h + 6 : Math.max(6, d.y - 30)})`}>
            <rect width={d.label.length * 7.2 + 26} height="24" rx="7" fill="#0a1220" fillOpacity="0.88" />
            <circle cx="12" cy="12" r="3.5" fill="#a3e635" />
            <text x="21" y="16.5" fill="#fff" fontSize="12" fontFamily="var(--font-geist-mono), monospace">
              {d.label}
            </text>
          </g>
        </g>
      ))}

      {/* camera UI */}
      <g transform="translate(16 42)">
        <rect width={live.length * 7.4 + 34} height="28" rx="14" fill="#0a1220" fillOpacity="0.8" />
        <circle cx="15" cy="14" r="4.5" fill="#ef4444">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite" />
        </circle>
        <text x="27" y="18.5" fill="#fff" fontSize="12.5" fontWeight="600" fontFamily="var(--font-geist-sans), sans-serif">
          {live}
        </text>
      </g>
      <g transform={`translate(${W - 16 - (frame.length * 7 + 24)} 42)`}>
        <rect width={frame.length * 7 + 24} height="28" rx="14" fill="#0a1220" fillOpacity="0.8" />
        <text x="12" y="18.5" fill="#cbd5e1" fontSize="12" fontFamily="var(--font-geist-mono), monospace">
          {frame}
        </text>
      </g>
    </svg>
  );
}

/** Where each detected object sits in the drawing above. */
export const DETECTION_BOXES = {
  shelf: { x: 10, y: 162, w: 136, h: 234 },
  sofa: { x: 144, y: 256, w: 210, h: 146 },
  table: { x: 140, y: 424, w: 190, h: 66 },
  boxes: { x: 6, y: 432, w: 136, h: 126, labelBelow: true },
} as const;
