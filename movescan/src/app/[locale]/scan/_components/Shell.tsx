import type { CSSProperties, ReactNode } from "react";
import { Logo } from "@/components/Logo";

/** Full-height mobile-first frame for every scan step: black, logo, a thin three-part progress bar. */
export function Shell({
  step, bar = true, children, footer, footerHiddenOnPhone = false,
}: { dark?: boolean; step?: 1 | 2 | 3; bar?: boolean; children: ReactNode; footer?: ReactNode; footerHiddenOnPhone?: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col bg-night text-text">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 pb-6 pt-3 sm:px-6">
        {bar && (
          <div className="flex h-12 items-center justify-between">
            <Logo label="Movescan" />
            {step && (
              <div className="flex items-center gap-2.5" aria-hidden="true">
                <span className="tabular text-xs text-white/45">{step}/3</span>
                <div className="flex gap-1">
                  {[1, 2, 3].map((i) => (
                    <span key={i} className="h-0.5 w-6 overflow-hidden rounded-full bg-white/12">
                      {i <= step && (
                        <span className="ms-bar block h-full bg-sand" style={{ "--rd": i === step ? "150ms" : "0ms" } as CSSProperties} />
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <div className="ms-enter flex flex-1 flex-col">{children}</div>
      </div>
      {footer && (
        <div className={`sticky bottom-0 border-t border-white/[0.07] bg-night/85 backdrop-blur-xl${footerHiddenOnPhone ? " max-sm:hidden" : ""}`}>
          <div className="mx-auto w-full max-w-lg px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">{footer}</div>
        </div>
      )}
    </div>
  );
}
