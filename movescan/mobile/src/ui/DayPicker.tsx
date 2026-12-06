import { DatePicker, Host } from "@expo/ui/swift-ui";
import { datePickerStyle } from "@expo/ui/swift-ui/modifiers";

/** The system calendar (graphical date picker), from today on. */
export function DayPicker({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  return (
    <Host matchContents={{ vertical: true }}>
      <DatePicker selection={value} range={{ start: new Date() }} displayedComponents={["date"]} onDateChange={onChange} modifiers={[datePickerStyle("graphical")]} />
    </Host>
  );
}
