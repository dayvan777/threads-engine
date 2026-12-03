"use client";
import { createBrowserClient } from "@supabase/ssr";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Field, Input } from "@/components/form";

export function LoginForm({ locale }: { locale: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  return state === "sent" ? (
    <p role="status" className="rounded-2xl bg-ink-900 p-4 text-white">Check your inbox for the sign-in link.</p>
  ) : (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
        const { error } = await sb.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/api/auth/callback?next=/${locale}/admin` },
        });
        setState(error ? "error" : "sent");
      }}
    >
      <Field id="admin-email" label="Email" error={state === "error" && "Couldn't send the link. Try again."}>
        <Input id="admin-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Button type="submit" variant="dark" className="w-full" disabled={state === "sending"}>Send sign-in link</Button>
    </form>
  );
}
