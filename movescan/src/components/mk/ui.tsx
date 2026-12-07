import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import type { ComponentProps } from "react";
import type { RowStatus } from "@/client/firm/inbox";

/** White grouped card of the light marketplace screens. */
export function Card({ className, ...p }: ComponentProps<"section">) {
  return <section className={clsx("rounded-[26px] bg-white", className)} {...p} />;
}

export function H2({ className, ...p }: ComponentProps<"h2">) {
  return <h2 className={clsx("font-display text-[22px] font-bold leading-[26px] tracking-[-0.02em]", className)} {...p} />;
}

/** Pill buttons: one dark primary per area, the rest on a quiet fill. */
export function pillClass(kind: "primary" | "secondary" | "white" | "quiet" = "secondary", size: "md" | "lg" = "md") {
  return clsx(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[background-color,opacity,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    size === "lg" ? "h-11 px-[18px] text-[15px]" : "h-10 px-4 text-[15px]",
    kind === "primary" && "bg-mk-ink text-white hover:bg-black",
    kind === "secondary" && "bg-mk-fill text-mk-ink hover:bg-[rgb(118_112_104/0.18)]",
    kind === "white" && "bg-white text-mk-ink hover:bg-white/70",
    kind === "quiet" && "px-3 text-mk-ink2 hover:bg-mk-fill hover:text-mk-ink",
  );
}

const PILL: Record<RowStatus, string> = {
  new: "bg-mk-ink text-white",
  sent: "bg-mk-fill text-mk-ink",
  booked: "bg-[rgb(52_199_89/0.16)] text-mk-booked",
  lost: "text-mk-ink3 shadow-[inset_0_0_0_1px_var(--color-mk-sep)]",
  declined: "text-mk-ink3 shadow-[inset_0_0_0_1px_var(--color-mk-sep)]",
  expired: "text-mk-ink3 shadow-[inset_0_0_0_1px_var(--color-mk-sep)]",
  closed: "text-mk-ink3 shadow-[inset_0_0_0_1px_var(--color-mk-sep)]",
};

export function StatusPill({ status, label }: { status: RowStatus; label: string }) {
  return (
    <span className={clsx("inline-flex h-6 items-center whitespace-nowrap rounded-full px-[9px] text-[12.5px] font-semibold", PILL[status])}>
      {label}
    </span>
  );
}

/** iOS-style switch. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx(
        "relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200",
        checked ? "bg-mk-green" : "bg-[rgb(120_120_128/0.18)]",
      )}
    >
      <span
        aria-hidden
        className={clsx(
          "absolute left-0.5 top-0.5 size-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_1px_1px_rgba(0,0,0,0.08)] transition-transform duration-200",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}

/** Room → one of the rendered object images (public/mk), so each inventory group has its picture. */
export function roomImage(room: string): string {
  const r = room.toLowerCase();
  if (/schlaf|bed|kinder|child/.test(r)) return "/mk/wardrobe.webp";
  if (/wohn|living|lounge/.test(r)) return "/mk/sofa.webp";
  if (/küche|kueche|kitchen|ess|dining/.test(r)) return "/mk/kitchen.webp";
  if (/arbeit|büro|buero|office|study|werk|keller|cellar|garage/.test(r)) return "/mk/tools.webp";
  return "/mk/boxes.webp";
}

/**
 * "Weserstr. → Florapromenade". The arrow is an icon: the web subsets of Funnel have no U+2192,
 * and a fallback-font arrow looks heavy next to the display face.
 */
export function Route({ from, to, weight = 2 }: { from: string; to: string; weight?: number }) {
  return (
    <>
      {from}
      <ArrowRight aria-label="→" role="img" strokeWidth={weight} className="mx-[0.28em] inline-block size-[0.72em] align-[-0.02em]" />
      {to}
    </>
  );
}
