import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "dark" | "ghost" | "outline";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-medium transition-[background-color,opacity,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
const variants: Record<Variant, string> = {
  primary: "bg-cream text-black hover:bg-white",
  dark: "bg-white/10 text-white hover:bg-white/15",
  ghost: "text-current underline-offset-4 hover:underline min-h-11 px-2",
  outline: "border border-white/15 text-white hover:bg-white/[0.06]",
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
