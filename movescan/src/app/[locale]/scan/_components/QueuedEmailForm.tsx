"use client";
import { Clock } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import type { Dict } from "@/lib/i18n";
import { Shell } from "./Shell";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function QueuedEmailForm({ t, onSubmit }: { t: Dict; onSubmit: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const invalid = !EMAIL.test(email.trim());
  const showErr = touched && invalid;

  return (
    <Shell>
      <Clock className="mt-10 size-10 text-white/55" aria-hidden="true" />
      <h1 className="mt-4 font-display font-semibold text-5xl leading-[1.02] tracking-[-0.035em]">{t.scan.queuedTitle}</h1>
      <p className="mt-3 text-lg leading-relaxed text-white/55">{t.scan.queuedText}</p>
      {state === "done" ? (
        <p role="status" className="mt-8 rounded-2xl bg-ink-900 p-4 text-white">{t.scan.emailSaved}</p>
      ) : (
        <form
          className="mt-8"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            setTouched(true);
            if (invalid) return;
            setState("sending");
            try {
              await onSubmit(email.trim());
              setState("done");
            } catch {
              setState("error");
            }
          }}
        >
          <label htmlFor="q-email" className="font-medium">{t.scan.emailLabel}</label>
          <input id="q-email" type="email" autoComplete="email" value={email}
            onChange={(e) => { setEmail(e.target.value); if (state === "error") setState("idle"); }}
            onBlur={() => setTouched(true)} aria-invalid={showErr} aria-describedby="q-email-err"
            className={`mt-2 min-h-12 w-full rounded-xl border bg-night-800 px-4 text-base ${showErr ? "border-danger" : "border-white/10"}`} />
          <p id="q-email-err" className="mt-1 min-h-5 text-sm text-danger">
            {showErr ? t.errors.email : state === "error" ? t.errors.generic : ""}
          </p>
          <Button type="submit" className="mt-2 w-full" disabled={state === "sending"}>{t.scan.emailCta}</Button>
        </form>
      )}
    </Shell>
  );
}
