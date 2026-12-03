import { checkLegalEnv } from "./legal-env";

const missing = checkLegalEnv(process.env);
if (missing.length && process.env.VERCEL_ENV === "production") {
  console.error(`Impressum incomplete — set these env vars before a production build:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}
if (missing.length) console.warn(`[legal] Impressum fields missing (ok outside production): ${missing.join(", ")}`);
