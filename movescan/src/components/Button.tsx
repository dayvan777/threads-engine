import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "dark" | "ghost" | "outline";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition-[background-color,opacity,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
const variants: Record<Variant, string> = {
  primary: "bg-lime text-ink-900 hover:bg-lime-600",
  dark: "bg-ink-900 text-white hover:bg-ink-800",
  ghost: "text-current underline-offset-4 hover:underline min-h-11 px-2",
  outline: "border border-ink-200 bg-white text-text hover:bg-paper",
};

export function buttonClass(variant: Variant = "primary", extra?: string) {
  return clsx(base, variants[variant], extra);
}

export function Button({ variant = "primary", className, ...p }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" className={buttonClass(variant, className)} {...p} />;
}

export function ButtonLink({
  variant = "primary", className, children, ...p
}: ComponentProps<typeof Link> & { variant?: Variant; children: ReactNode }) {
  return (
    <Link className={buttonClass(variant, className)} {...p}>
      {children}
    </Link>
  );
}
