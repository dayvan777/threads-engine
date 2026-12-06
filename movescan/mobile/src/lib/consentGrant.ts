/** What the consent sheet was accepted for. */
export type ConsentKind = "photos";

/**
 * One-shot, in-memory consent grants. The consent sheet grants; the screen that then uploads takes the grant
 * exactly once. A URL or route param alone is never a grant, so a deep link cannot start an upload.
 */
export function createConsentGrants() {
  const granted = new Set<ConsentKind>();
  return {
    grant(kind: ConsentKind): void {
      granted.add(kind);
    },
    /** True once per grant; false when none was given (or it was already taken). */
    take(kind: ConsentKind): boolean {
      return granted.delete(kind);
    },
    clear(): void {
      granted.clear();
    },
  };
}
