import type { ReactElement } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import type { Action } from "./dialogs";
import type { SymbolName } from "./symbols";

/** The web has no long-press menu; the row's tap opens the same actions as a sheet. */
export function RowMenu({ children, style }: { actions: (Action & { icon?: SymbolName })[]; children: ReactElement; style?: StyleProp<ViewStyle> }) {
  return <View style={style}>{children}</View>;
}
