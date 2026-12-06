import { Host, Toggle } from "@expo/ui/swift-ui";
import { labelsHidden, tint } from "@expo/ui/swift-ui/modifiers";
import { colors } from "~/theme";

/** The system switch (SwiftUI Toggle); the row carries the visible label. */
export function Switch({ value, label, onChange }: { value: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <Host matchContents>
      <Toggle isOn={value} label={label} onIsOnChange={onChange} modifiers={[labelsHidden(), tint(colors.green)]} />
    </Host>
  );
}
