import { WaitlistSchema } from "@/domain/forms";
import { appDeps } from "@/server/deps";
import { handleForm } from "@/server/http/forms";

export function POST(req: Request) {
  return handleForm(req, WaitlistSchema, (v) =>
    appDeps().store.upsertWaitlist({
      email: v.email, country: v.country, plz: v.plz, moveMonth: v.moveMonth ?? null, locale: v.locale, scanId: v.scanId ?? null,
    }),
  );
}
