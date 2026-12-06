import { Host, Picker, Text } from "@expo/ui/swift-ui";
import { pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import type { StyleProp, ViewStyle } from "react-native";

/** The system segmented control (SwiftUI Picker, segmented style). */
export function Segmented<T extends string>({ options, value, label, onChange, style }: {
  options: { value: T; label: string }[];
  value: T;
  label: string;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Host matchContents={{ vertical: true }} style={style}>
      <Picker<string> label={label} selection={value} onSelectionChange={(v) => onChange(v as T)} modifiers={[pickerStyle("segmented")]}>
        {options.map((o) => (
          <Text key={o.value} modifiers={[tag(o.value)]}>{o.label}</Text>
        ))}
      </Picker>
    </Host>
  );
}
