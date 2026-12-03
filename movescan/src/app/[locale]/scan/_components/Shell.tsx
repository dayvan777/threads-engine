import clsx from "clsx";
import type { ReactNode } from "react";

/** Full-height mobile-first frame. `dark` for capture/progress steps, light for results and forms. */
export function Shell({ dark, children, footer }: { dark?: boolean; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className={clsx("flex min-h-dvh flex-col", dark ? "bg-ink-900 text-white" : "bg-paper text-text")}>
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-6 pt-4 sm:px-6">{children}</div>
      {footer && (
        <div
          className={clsx(
            "sticky bottom-0 border-t",
            dark ? "border-ink-700 bg-ink-900" : "border-ink-200 bg-white",
          )}
        >
          <div className="mx-auto w-full max-w-lg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">{footer}</div>
        </div>
      )}
    </div>
  );
}
