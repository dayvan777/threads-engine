"use client";
import clsx from "clsx";
import { Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

/** One grouped-list row: label (and hint) on the left, the control on the right. */
export function Row({ label, hint, htmlFor, children, className }: { label: ReactNode; hint?: ReactNode; htmlFor?: string; children: ReactNode; className?: string }) {
  const L = htmlFor ? "label" : "span";
  return (
    <div className={clsx("flex min-h-[60px] items-center justify-between gap-3 py-2 [&+&]:border-t-[0.5px] [&+&]:border-mk-sep", className)}>
      <L {...(htmlFor ? { htmlFor } : {})} className="min-w-0 font-medium leading-[19px]">
        {label}
        {hint && <span className="mt-0.5 block text-[13px] font-normal text-mk-ink2">{hint}</span>}
      </L>
      {children}
    </div>
  );
}

const round = "grid size-11 shrink-0 place-items-center rounded-full bg-mk-fill text-mk-ink transition-[background-color,opacity] hover:bg-[rgb(118_112_104/0.2)] disabled:opacity-35";

/** − value + with 44 px targets; the value itself is not editable (small integer ranges). */
export function Stepper({ value, min, max, onChange, label, unit }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string; unit?: string }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5" role="group" aria-label={label}>
      <button type="button" className={round} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`${label}: weniger`}>
        <Minus size={18} strokeWidth={2.2} aria-hidden />
      </button>
      <output aria-live="polite" className="tabular min-w-[3ch] text-center text-[17px] font-semibold">
        {value}
        {unit && <span className="sr-only"> {unit}</span>}
      </output>
      <button type="button" className={round} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`${label}: mehr`}>
        <Plus size={18} strokeWidth={2.2} aria-hidden />
      </button>
    </span>
  );
}

/**
 * Whole-number field: typing is free, the parsed value goes up only when it is a number in range;
 * on blur an out-of-range entry snaps back to the last valid value.
 */
export function NumberField({ id, value, min, max, unit, onChange }: { id: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setText(String(value));
  }
  const parse = (s: string) => {
    const n = Number(s.replace(/\s/g, ""));
    return s.trim() !== "" && Number.isInteger(n) && n >= min && n <= max ? n : null;
  };
  const bad = parse(text) === null;
  return (
    <span
      className={clsx(
        "flex h-11 w-[128px] shrink-0 items-center justify-end gap-1.5 rounded-xl bg-mk-soft px-3 font-semibold transition-shadow",
        "focus-within:bg-white focus-within:shadow-[0_0_0_2px_var(--color-mk-kraft)]",
        bad && "shadow-[0_0_0_1.5px_var(--color-mk-error)]",
      )}
    >
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={text}
        aria-invalid={bad}
        aria-describedby={`${id}-range`}
        onChange={(e) => {
          setText(e.target.value);
          const n = parse(e.target.value);
          if (n !== null) onChange(n);
        }}
        onBlur={() => setText(String(value))}
        className="mk-bare w-full min-w-0 bg-transparent text-right text-[17px] outline-none"
      />
      <span className="text-[14px] font-normal text-mk-ink2">{unit}</span>
      <span id={`${id}-range`} className="sr-only">{min} bis {max} {unit}</span>
    </span>
  );
}

/** Two-way choice as an iOS-style segmented control (radio group). */
export function Segmented<K extends string>({ name, value, options, onChange, label }: { name: string; value: K; options: [K, string][]; onChange: (v: K) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 rounded-full bg-mk-fill p-[3px]">
      {options.map(([k, text]) => (
        <label
          key={k}
          className={clsx(
            "flex h-10 cursor-pointer items-center justify-center rounded-full text-[15px] font-semibold transition-[background-color,box-shadow] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-mk-kraft",
            value === k ? "bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)]" : "text-mk-ink2",
          )}
        >
          <input type="radio" name={name} value={k} checked={value === k} onChange={() => onChange(k)} className="sr-only" />
          {text}
        </label>
      ))}
    </div>
  );
}
