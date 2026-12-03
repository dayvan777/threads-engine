export const LEGAL_KEYS = ["LEGAL_NAME", "LEGAL_STREET", "LEGAL_ZIP_CITY", "LEGAL_EMAIL", "LEGAL_PHONE"] as const;

export function checkLegalEnv(env: Record<string, string | undefined>): string[] {
  return LEGAL_KEYS.filter((k) => !env[k]?.trim());
}
