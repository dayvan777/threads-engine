import { createElement } from "react";
import { colors } from "~/theme";

/** Web stand-in for the compact date picker: the browser's date field in the same grey pill. */
export function DateField({ value, min, max, label, onChange }: {
  value: string;
  min: string;
  max: string;
  label: string;
  onChange: (iso: string) => void;
}) {
  return createElement("input", {
    type: "date",
    "aria-label": label,
    value,
    min,
    max,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    style: {
      height: 34, borderRadius: 8, border: "none", padding: "0 10px", fontSize: 17, fontFamily: "FunnelSans_400Regular",
      color: colors.ink, background: colors.fill,
    },
  });
}
