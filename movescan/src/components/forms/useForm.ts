"use client";
import { useCallback, useMemo, useState } from "react";
import type { z } from "zod";
import { track, type TrackEvent } from "@/lib/analytics";

export function useForm<S extends z.ZodType>(schema: S, values: unknown, endpoint: string, event?: TrackEvent) {
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [serverFields, setServerFields] = useState<string[]>([]);

  const invalid = useMemo(() => {
    const r = schema.safeParse(values);
    return new Set([...(r.success ? [] : r.error.issues.map((i) => String(i.path[0]))), ...serverFields]);
  }, [schema, values, serverFields]);

  const show = (f: string) => invalid.has(f) && (submitted || touched.has(f));
  const blur = useCallback((f: string) => () => setTouched((s) => new Set(s).add(f)), []);

  async function submit(extra: Record<string, unknown>) {
    setSubmitted(true);
    setServerFields([]);
    if (!schema.safeParse(values).success) return;
    setStatus("sending");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...(values as object), ...extra }),
      });
      if (res.ok) {
        if (event) track(event);
        return setStatus("done");
      }
      const body = (await res.json().catch(() => ({}))) as { fields?: string[] };
      if (body.fields?.length) setServerFields(body.fields);
      setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  return { show, blur, submit, status, setStatus };
}
