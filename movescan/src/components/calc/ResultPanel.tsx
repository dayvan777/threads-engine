import clsx from "clsx";
import type { ReactNode } from "react";
import type { Vehicle } from "@/domain/inventory";

export const VEHICLE: Record<Vehicle, string> = { car: "PKW / Kombi", van_3_5t: "3,5-t-Transporter", truck_7_5t: "7,5-t-LKW" };

/** "3,5-t-Transporter oder 7,5-t-LKW" when the low and the high end need different vehicles. */
export const vehicleRange = (a: Vehicle, b: Vehicle) => (a === b ? VEHICLE[a] : `${VEHICLE[a]} oder ${VEHICLE[b]}`);

type PanelProps = {
  img: string;
  label: string;
  big: ReactNode;
  unit?: string;
  /** one honest sentence right under the big figure */
  note?: ReactNode;
  /** the rows (dt/dd) */
  children?: ReactNode;
  /** a block after the rows, e.g. a warning or a call to action */
  after?: ReactNode;
  footer?: ReactNode;
  className?: string;
};

/** The calculator's answer: one big figure, a few rows, a quiet footnote. Updates are announced politely. */
export function ResultPanel({ img, label, big, unit, note, children, after, footer, className }: PanelProps) {
  return (
    <section aria-live="polite" className={clsx("flex flex-col self-start rounded-[26px] bg-white p-5 sm:p-6 lg:sticky lg:top-6", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-medium text-mk-ink2">{label}</p>
          <p className="tabular mt-1 font-display text-[44px] font-bold leading-[48px] tracking-[-0.035em]">
            {big}
            {/* the unit smaller, so the display face's large superscript ³ does not dominate */}
            {unit && <span className="ml-1.5 text-[24px] font-semibold tracking-[-0.01em] text-mk-ink2">{unit}</span>}
          </p>
        </div>
        {/* rendered object (generated asset) */}
        <img src={img} alt="" width={88} height={88} className="-mr-1 -mt-1 size-[88px] shrink-0 object-contain" />
      </div>
      {note && <p className="mt-2 text-[14px] leading-[20px] text-mk-ink2">{note}</p>}
      {children && <dl className="mt-4 border-t-[0.5px] border-mk-sep">{children}</dl>}
      {after}
      {footer && <p className="mt-4 text-[13px] leading-[18px] text-mk-ink2">{footer}</p>}
    </section>
  );
}

/** A quiet tinted box inside the panel: a caveat the reader must not miss, optionally with one action. */
export function PanelNotice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-3 rounded-2xl bg-mk-soft px-4 py-3 text-[14px] leading-[20px]">
      <p>{children}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ResultRow({ label, value, strong }: { label: string; value: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b-[0.5px] border-mk-sep py-3 last:border-b-0">
      <dt className="text-mk-ink2">{label}</dt>
      <dd className={clsx("tabular min-w-0 text-right font-semibold", strong && "font-display text-[24px] font-bold tracking-[-0.02em]")}>{value}</dd>
    </div>
  );
}
