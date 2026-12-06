import { createElement } from "react";
import { isoDay } from "~/lib/plan";
import { colors } from "~/theme";

/** Web stand-in for the calendar: the browser's own date field. */
export function DayPicker({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  return createElement("input", {
    type: "date",
    value: isoDay(value),
    min: isoDay(new Date()),
    onChange: (e: { target: { value: string } }) => {
      const [y, m, d] = e.target.value.split("-").map(Number);
      if (y && m && d) onChange(new Date(y, m - 1, d));
    },
    style: {
      height: 52, borderRadius: 14, border: "none", padding: "0 16px", fontSize: 17, fontFamily: "FunnelSans_500Medium",
      color: colors.ink, background: colors.card,
    },
  });
}
