"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

/** Phone only: once the hero button has scrolled above the viewport, keep the main action under the thumb. */
export function StickyCta({ href, label, watchId }: { href: string; label: string; watchId: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = document.getElementById(watchId);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e) setShow(!e.isIntersecting && e.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [watchId]);

  return (
    <div
      className={`ms-sticky fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-black via-black/85 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 sm:hidden ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
      }`}
      aria-hidden={!show}
    >
      <Link
        href={href}
        tabIndex={show ? 0 : -1}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-cream text-[16px] font-medium text-black active:scale-[0.98]"
      >
        {label}
        <ArrowRight className="size-5" aria-hidden="true" />
      </Link>
    </div>
  );
}
