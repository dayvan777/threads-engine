import { Host, Stepper as SwiftStepper } from "@expo/ui/swift-ui";
import { labelsHidden } from "@expo/ui/swift-ui/modifiers";
import { haptics } from "./haptics";

/** The system stepper (− | +), label hidden; the quantity is shown next to it. */
export function Stepper({ value, min = 1, max, label, onChange }: {
  value: number;
  min?: number;
  max: number;
  /** Spoken name, e.g. "Anzahl Nachttisch". */
  label: string;
  onChange: (next: number) => void;
}) {
  return (
    <Host matchContents>
      <SwiftStepper
        label={label}
        value={value}
        min={min}
        max={max}
        step={1}
        modifiers={[labelsHidden()]}
        onValueChange={(v) => {
          if (v === value) return;
          haptics.tick();
          onChange(v);
        }}
      />
    </Host>
  );
}
