import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { SupabaseStore } from "@/server/store/supabase";
import { MemoryStore } from "@/server/store/memory";
import type { Store } from "@/server/store/types";
import { claudeAnalyzer, type Analyzer } from "@/server/ai/analyzer";
import { verifyTurnstile } from "@/server/guards/turnstile";
import { supabaseFrameStorage } from "@/server/storage/supabaseFrames";
import { demoAnalyzer, demoFrameStorage } from "@/server/demo";
import { serverConfig } from "@/lib/config";
import type { ScanDeps } from "@/server/scans/service";
import { resendMailer, type Mailer } from "@/server/email/resend";

export function isDemoMode() {
  if (process.env.MOVESCAN_DEMO !== "1") return false;
  if (process.env.VERCEL_ENV === "production") throw new Error("MOVESCAN_DEMO must not be set in production");
  return true;
}

const g = globalThis as unknown as { __msDemoStore?: MemoryStore };

export type AppDeps = Omit<ScanDeps, "verifyCaptcha"> & {
  verifyCaptcha: (token: string, ip: string) => Promise<boolean>;
  ipHashSalt: string;
  appUrl: string;
  mail: Mailer;
  cronSecret: string;
};

let cached: AppDeps | undefined;

export function appDeps(): AppDeps {
  if (cached) return cached;
  if (isDemoMode()) {
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
    cached = {
      store: (g.__msDemoStore ??= new MemoryStore()),
      analyzer: demoAnalyzer,
      storage: demoFrameStorage(),
      verifyCaptcha: async () => true,
      now: () => new Date(),
      config: { scanModel: "claude-haiku-5-5", dailyAiBudgetEur: 1000, usdPerEur: 1.08, scansPerDevice: 1000, scansPerIp: 1000 },
      ipHashSalt: "demo",
      appUrl,
      mail: async (to, _l, kind, url) => console.info(`[demo mail] ${kind} → ${to}: ${url}`),
      cronSecret: process.env.CRON_SECRET ?? "demo",
    };
    return cached;
  }
  const cfg = serverConfig();
  const store = SupabaseStore.fromServiceKey(cfg.supabaseUrl, cfg.supabaseServiceKey);
  cached = {
    store,
    analyzer: cfg.anthropicApiKey
      ? claudeAnalyzer(new Anthropic({ apiKey: cfg.anthropicApiKey, timeout: 280_000 }), cfg.scanModel)
      : unavailableAnalyzer,
    storage: supabaseFrameStorage(store.client),
    verifyCaptcha: (token, ip) => verifyTurnstile(token, ip, cfg.turnstileSecret),
    now: () => new Date(),
    config: cfg,
    ipHashSalt: cfg.ipHashSalt,
    appUrl: cfg.appUrl,
    mail: resendMailer(cfg.resendApiKey, cfg.emailFrom),
    cronSecret: cfg.cronSecret,
  };
  return cached;
}

/** No ANTHROPIC_API_KEY configured: the scan fails cleanly instead of the whole server failing to start. */
const unavailableAnalyzer: Analyzer = {
  analyze: async () => {
    throw new Error("ai_unavailable: ANTHROPIC_API_KEY is not configured");
  },
};

export const storeOnly = (): Store => appDeps().store;
