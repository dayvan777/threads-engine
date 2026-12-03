import { ProviderInterestSchema } from "@/domain/forms";
import { appDeps } from "@/server/deps";
import { handleForm } from "@/server/http/forms";

export function POST(req: Request) {
  return handleForm(req, ProviderInterestSchema, (v) =>
    appDeps().store.upsertProviderInterest({
      kind: v.kind, name: v.name, email: v.email, phone: v.phone, plz: v.plz, vehicle: v.vehicle,
    }),
  );
}
