"use client";
import { createBrowserClient } from "@supabase/ssr";
import { useState } from "react";
import type { Dict } from "@/lib/i18n";
import { pillClass } from "@/components/mk/ui";

/** Supabase magic link, like the admin login; the callback sends the user back to /{locale}/firma. */
export function FirmLoginForm({ locale, t }: { locale: string; t: Dict["firma"]["login"] }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  if (state === "sent") return <p role="status" className="rounded-2xl bg-mk-soft p-4 font-medium">{t.sent}</p>;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        try {
          const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
          const { error } = await sb.auth.signInWithOtp({
            email,
            // firms sign themselves up: the first sign-in creates the account, onboarding then creates the firm
            options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}/api/auth/callback?next=/${locale}/firma` },
          });
          setState(error ? "error" : "sent");
        } catch {
          setState("error");
        }
      }}
    >
      <label htmlFor="firm-email" className="font-medium">{t.email}</label>
      <input
        id="firm-email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => { setEmail(e.target.value); if (state === "error") setState("idle"); }}
        aria-invalid={state === "error"}
        aria-describedby="firm-email-err"
        className="mt-1.5 h-12 w-full rounded-xl bg-mk-soft px-4 text-base outline-none transition-shadow focus:bg-white focus:shadow-[0_0_0_2px_var(--color-mk-kraft)]"
      />
      <p id="firm-email-err" className="mt-1 min-h-5 text-sm text-[#b3261e]">{state === "error" ? t.error : ""}</p>
      <button type="submit" className={pillClass("primary", "lg") + " mt-1 w-full"} disabled={state === "sending"}>
        {state === "sending" ? t.sending : t.send}
      </button>
    </form>
  );
}
