import { z } from "zod";

export const SCAN_MODELS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"] as const;
export type ScanModel = (typeof SCAN_MODELS)[number];

const num = (def: number) => z.coerce.number().positive().default(def);

const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  // Optional while the prototype runs without AI: scans fail with "ai_unavailable", everything else works.
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  TURNSTILE_SECRET_KEY: z.string().min(1),
  IP_HASH_SALT: z.string().min(1),
  CRON_SECRET: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.string().url(),
  SCAN_MODEL: z.enum(SCAN_MODELS).default("claude-opus-5-5"),
  DAILY_AI_BUDGET_EUR: num(50),
  USD_PER_EUR: num(1.08),
  SCANS_PER_DEVICE: num(3),
  SCANS_PER_IP: num(20),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().default("MOVESCAN <noreply@movescan.example>"),
});

export type ServerConfig = {
  supabaseUrl: string;
  supabaseServiceKey: string;
  anthropicApiKey?: string;
  turnstileSecret: string;
  ipHashSalt: string;
  cronSecret: string;
  appUrl: string;
  scanModel: ScanModel;
  dailyAiBudgetEur: number;
  usdPerEur: number;
  scansPerDevice: number;
  scansPerIp: number;
  resendApiKey?: string;
  emailFrom: string;
};

export function parseServerConfig(env: Record<string, string | undefined>): ServerConfig {
  const e = EnvSchema.parse(env);
  return {
    supabaseUrl: e.NEXT_PUBLIC_SUPABASE_URL,
    supabaseServiceKey: e.SUPABASE_SERVICE_ROLE_KEY,
    anthropicApiKey: e.ANTHROPIC_API_KEY,
    turnstileSecret: e.TURNSTILE_SECRET_KEY,
    ipHashSalt: e.IP_HASH_SALT,
    cronSecret: e.CRON_SECRET,
    appUrl: e.NEXT_PUBLIC_APP_URL,
    scanModel: e.SCAN_MODEL,
    dailyAiBudgetEur: e.DAILY_AI_BUDGET_EUR,
    usdPerEur: e.USD_PER_EUR,
    scansPerDevice: e.SCANS_PER_DEVICE,
    scansPerIp: e.SCANS_PER_IP,
    resendApiKey: e.RESEND_API_KEY,
    emailFrom: e.EMAIL_FROM,
  };
}

let cached: ServerConfig | undefined;
/** Server-only: parsed once from process.env. */
export function serverConfig(): ServerConfig {
  cached ??= parseServerConfig(process.env);
  return cached;
}
