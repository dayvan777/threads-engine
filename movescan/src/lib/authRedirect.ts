/**
 * Where the magic-link callback may send a signed-in user: only the admin and firm areas of a known locale,
 * matched exactly (no prefixes, no query, no other origin), so the `next` parameter cannot become an open redirect.
 */
const ALLOWED = /^\/(de|en)\/(admin|firma)$/;

export function safeAuthNext(next: string | null): string {
  return next && ALLOWED.test(next) ? next : "/de/admin";
}
