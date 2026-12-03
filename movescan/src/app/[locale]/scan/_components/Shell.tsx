import clsx from "clsx";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

/** Full-height mobile-first frame. `dark` for capture/progress steps, light for results and forms. */
export function Shell({
  dark, step, bar = true, children, footer,
}: { dark?: boolean; step?: 1 | 2 | 3; bar?: boolean; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className={clsx("flex min-h-dvh flex-col", dark ? "bg-ink-950 text-white" : "bg-paper text-text")}>
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-6 pt-3 sm:px-6">
        {bar && (
          <div className="flex h-12 items-center justify-between">
            <Logo label="Movescan" />
            {step && (
              <div className="flex items-center gap-2" aria-hidden="true">
                <span className={clsx("tabular font-mono text-xs", dark ? "text-ink-400" : "text-ink-500")}>{step}/3</span>
                <div className="flex gap-1">
                  {[1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={clsx("h-1 w-5 rounded-full", i <= step ? "bg-lime" : dark ? "bg-white/15" : "bg-ink-200")}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {children}
      </div>
      {footer && (
        <div
          className={clsx(
            "sticky bottom-0 border-t",
            dark ? "border-white/10 bg-ink-950/95 backdrop-blur" : "border-ink-200 bg-white/95 backdrop-blur",
          )}
        >
          <div className="mx-auto w-full max-w-lg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">{footer}</div>
        </div>
      )}
    </div>
  );
}
