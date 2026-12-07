import { DatePicker, Host } from "@expo/ui/swift-ui";
import { datePickerStyle, labelsHidden, tint } from "@expo/ui/swift-ui/modifiers";
import { colors } from "~/theme";

const toDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The system compact date picker (a date pill that opens the calendar), limited to `min`…`max` (YYYY-MM-DD). */
export function DateField({ value, min, max, label, onChange }: {
  value: string;
  min: string;
  max: string;
  label: string;
  onChange: (iso: string) => void;
}) {
  return (
    <Host matchContents>
      <DatePicker
        title={label}
        selection={toDate(value || min)}
        range={{ start: toDate(min), end: toDate(max) }}
        displayedComponents={["date"]}
        onDateChange={(d) => onChange(toIso(d))}
        modifiers={[datePickerStyle("compact"), labelsHidden(), tint(colors.kraft)]}
      />
    </Host>
  );
}
