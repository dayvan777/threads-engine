import { describe, expect, it } from "vitest";
import { parseServerConfig } from "@/lib/config";

const REQUIRED = {
  NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  ANTHROPIC_API_KEY: "sk-test",
  TURNSTILE_SECRET_KEY: "ts",
  IP_HASH_SALT: "salt",
  CRON_SECRET: "cron",
  NEXT_PUBLIC_APP_URL: "https://movescan.example",
};

describe("parseServerConfig", () => {
  it("applies defaults", () => {
    const c = parseServerConfig(REQUIRED);
    expect(c.scanModel).toBe("claude-opus-5-5");
    expect(c.dailyAiBudgetEur).toBe(50);
    expect(c.usdPerEur).toBe(1.08);
    expect(c.scansPerDevice).toBe(3);
    expect(c.scansPerIp).toBe(20);
  });
  it("rejects unknown models", () => {
    expect(() => parseServerConfig({ ...REQUIRED, SCAN_MODEL: "gpt-4" })).toThrow();
  });
  it("reads numeric overrides", () => {
    expect(parseServerConfig({ ...REQUIRED, DAILY_AI_BUDGET_EUR: "120" }).dailyAiBudgetEur).toBe(120);
  });
  it("starts without an Anthropic key (AI scan unavailable, rest of the app works)", () => {
    const { ANTHROPIC_API_KEY: _omit, ...rest } = REQUIRED;
    expect(parseServerConfig(rest).anthropicApiKey).toBeUndefined();
  });
});
