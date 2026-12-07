/**
 * Absolute base for the sitemap. A sitemap needs absolute URLs, so a production build without NEXT_PUBLIC_APP_URL
 * fails loudly here (the sitemap is prerendered at build time) instead of publishing localhost links.
 * Previews and local builds fall back to the deployment URL or localhost.
 */
export function siteBase(env: Record<string, string | undefined> = process.env): string {
  const url = env.NEXT_PUBLIC_APP_URL?.trim();
  if (url) return url.replace(/\/$/, "");
  if (env.VERCEL_ENV === "production") throw new Error("NEXT_PUBLIC_APP_URL must be set for a production build (sitemap.xml needs absolute URLs)");
  return env.VERCEL_URL ? `https://${env.VERCEL_URL}` : "http://localhost:3000";
}
