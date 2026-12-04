"use client";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

export function Field({
  id, label, hint, error, children,
}: { id: string; label: string; hint?: string; error?: string | false; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">{label}</label>
      {hint && <span className="ml-2 text-sm text-white/55">{hint}</span>}
      <div className="mt-1.5">{children}</div>
      <p id={`${id}-err`} className="mt-1 min-h-5 text-sm text-danger">{error || ""}</p>
    </div>
  );
}

export function inputClass(invalid?: boolean) {
  return clsx(
    "min-h-12 w-full rounded-xl border bg-night-800 px-4 text-base outline-none transition-colors focus:border-sand/60",
    invalid ? "border-danger" : "border-white/10",
  );
}

export function Input({ invalid, ...p }: ComponentProps<"input"> & { invalid?: boolean }) {
  return <input aria-invalid={invalid} aria-describedby={p.id ? `${p.id}-err` : undefined} className={inputClass(invalid)} {...p} />;
}

export function Select({ invalid, ...p }: ComponentProps<"select"> & { invalid?: boolean }) {
  return <select aria-invalid={invalid} aria-describedby={p.id ? `${p.id}-err` : undefined} className={inputClass(invalid)} {...p} />;
}

export function Checkbox({ id, label, error, ...p }: ComponentProps<"input"> & { id: string; label: string; error?: string | false }) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <input id={id} type="checkbox" aria-invalid={!!error} aria-describedby={`${id}-err`} className="mt-0.5 size-5 shrink-0 accent-sand" {...p} />
        <span className="leading-snug text-white/55">{label}</span>
      </label>
      <p id={`${id}-err`} className="mt-1 min-h-5 text-sm text-danger">{error || ""}</p>
    </div>
  );
}

/** Blur-first validation helper: errors show after a field is left once, or after a submit attempt. */
export function visibleErrors(fieldsWithErrors: Set<string>, touched: Set<string>, submitted: boolean) {
  return (f: string) => fieldsWithErrors.has(f) && (submitted || touched.has(f));
}
