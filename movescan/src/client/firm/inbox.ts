import type { FirmInboxRow } from "@/client/marketTypes";

/** What the firm sees in the status column; one value per row. */
export type RowStatus = "new" | "sent" | "booked" | "lost" | "declined" | "expired" | "closed";
export const INBOX_FILTERS = ["all", "new", "sent", "booked"] as const;
export type InboxFilterKey = (typeof INBOX_FILTERS)[number];

export function rowStatus(r: Pick<FirmInboxRow, "offerStatus" | "requestStatus">): RowStatus {
  if (r.offerStatus === "accepted") return "booked";
  if (r.requestStatus === "booked") return "lost";
  if (r.offerStatus === "declined") return "declined";
  if (r.offerStatus === "expired") return "expired";
  if (r.requestStatus === "closed") return "closed";
  if (r.offerStatus === "sent") return "sent";
  return "new";
}

export const matchesFilter = (r: FirmInboxRow, f: InboxFilterKey) => f === "all" || rowStatus(r) === f;

export function filterCounts(rows: FirmInboxRow[]): Record<InboxFilterKey, number> {
  const c = { all: rows.length, new: 0, sent: 0, booked: 0 };
  for (const r of rows) {
    const s = rowStatus(r);
    if (s === "new" || s === "sent" || s === "booked") c[s]++;
  }
  return c;
}


/** Street without the house number, for titles (the inbox already gets it that way). */
export const streetName = (s: string) => s.replace(/\s*\d+\s*[a-zA-Z]?(\s*[-–/]\s*\d+\s*[a-zA-Z]?)?\s*$/, "").trim();
