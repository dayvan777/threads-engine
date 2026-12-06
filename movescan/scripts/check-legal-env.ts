import { checkLegalEnv } from "./legal-env";

const missing = checkLegalEnv(process.env);
// LEGAL_ALLOW_INCOMPLETE=1: test-phase escape hatch. Remove before public launch.
const allowIncomplete = process.env.LEGAL_ALLOW_INCOMPLETE === "1";
if (missing.length && process.env.VERCEL_ENV === "production" && !allowIncomplete) {
  console.error(`Impressum incomplete — set these env vars before a production build:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}
if (missing.length) console.warn(`[legal] Impressum fields missing (ok outside production): ${missing.join(", ")}`);
