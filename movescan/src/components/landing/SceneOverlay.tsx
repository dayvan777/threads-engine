import type { CSSProperties } from "react";
import type { SceneName, SceneObject } from "@/content/roomScene";

/**
 * The rendered room with the AI's view drawn on top: each detected object is painted with its exact
 * outline (traced from the render's mask pass) and gets a numbered badge, optionally with a label.
 * Decorative — the page says the same in text.
 *
 * mode
 *  - "hero":   classes for the 12 s phone loop (globals.css "Hero demo"), object i ↔ .ms-h-o{i}/.ms-h-b{i}
 *  - "reveal": paints object by object once the nearest [data-play] ancestor scrolls into view
 *  - "static": everything visible, no motion
 * Base styles are always the finished state, so no-JS and reduced motion show the result.
 */
export type Mark = { name: SceneName; n: number; label?: string; anchor?: [number, number]; side?: "left" | "right" };
type Scene = { w: number; h: number; objects: Record<SceneName, SceneObject> };

/** Where the badge sits inside an object's box (fractions), chosen so badges never cover each other. */
const ANCHORS: Partial<Record<SceneName, [number, number]>> = {
  sofa: [0.62, 0.3],
  rug: [0.6, 0.8],
  table: [0.5, 0.42],
  boxes: [0.5, 0.45],
  lamp: [0.5, 0.12],
  plant: [0.45, 0.3],
};

export function SceneOverlay({
  scene, src, marks, mode, className = "", imgClassName = "", priority = false, badge = 9.5, labelSize = 10, align = "center",
}: {
  scene: Scene; src: string; marks: Mark[]; mode: "hero" | "reveal" | "static";
  className?: string; imgClassName?: string; priority?: boolean;
  /** badge radius and label font size, in scene units */
  badge?: number; labelSize?: number;
  /** which part of the render survives the cover-crop; image and overlay always crop the same way */
  align?: "center" | "bottom";
}) {
  const fs = labelSize;
  return (
    <div className={`relative overflow-hidden ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative render, sized by its container */}
      <img
        src={src} alt="" width={scene.w * 3} height={scene.h * 3}
        className={`absolute inset-0 h-full w-full object-cover ${align === "bottom" ? "object-bottom" : ""} ${imgClassName}`}
        fetchPriority={priority ? "high" : undefined} loading={priority ? undefined : "lazy"}
      />
      <div className={`absolute inset-0 bg-black ${mode === "hero" ? "ms-h-dim" : mode === "reveal" ? "ms-p-dim" : "opacity-25"}`} />
      <svg viewBox={`0 0 ${scene.w} ${scene.h}`} preserveAspectRatio={align === "bottom" ? "xMidYMax slice" : "xMidYMid slice"} className="absolute inset-0 h-full w-full" role="presentation">
        {marks.map((m, i) => {
          const o = scene.objects[m.name];
          return (
            <g key={m.name} className={mode === "hero" ? `ms-h-o${i}` : mode === "reveal" ? "ms-paint" : undefined} style={{ "--i": i } as CSSProperties}>
              <path d={o.path} fill="#e8bd8c" fillOpacity="0.38" stroke="#f7dcb8" strokeOpacity="0.95" strokeWidth={scene.w > 400 ? 1 : 1.3} strokeLinejoin="round" />
            </g>
          );
        })}
        {marks.map((m, i) => {
          const o = scene.objects[m.name];
          const [fx, fy] = m.anchor ?? ANCHORS[m.name] ?? [0.5, 0.5];
          const x = o.rect.x + o.rect.w * fx;
          const y = o.rect.y + o.rect.h * fy;
          const lw = m.label ? m.label.length * fs * 0.56 + fs * 1.6 : 0;
          const left = m.side === "left" || x + badge + 4 + lw > scene.w - 6;
          return (
            <g key={m.name} transform={`translate(${x} ${y})`}>
              <g className={mode === "hero" ? `ms-h-b${i}` : mode === "reveal" ? "ms-pop" : undefined} style={{ "--i": i } as CSSProperties}>
                {m.label && (
                  <g transform={`translate(${left ? -(badge + 4 + lw) : badge + 4} ${-fs * 1.05})`}>
                    <rect width={lw} height={fs * 2.1} rx={fs * 1.05} fill="#0b0a09" fillOpacity="0.78" />
                    <text x={fs * 0.8} y={fs * 1.42} fill="#fff" fontSize={fs} fontWeight="500" fontFamily="var(--font-funnel-sans), sans-serif">
                      {m.label}
                    </text>
                  </g>
                )}
                <circle r={badge} fill="#f3eee8" />
                <text y={badge * 0.38} textAnchor="middle" fill="#0b0a09" fontSize={badge * 1.12} fontWeight="700" fontFamily="var(--font-funnel-sans), sans-serif">
                  {m.n}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
