import { Button, ContextMenu, Host, RNHostView } from "@expo/ui/swift-ui";
import type { ReactElement } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import type { Action } from "./dialogs";
import type { SymbolName } from "./symbols";

/** Long press on a row opens the system context menu with the row's actions. */
export function RowMenu({ actions, children, style }: {
  actions: (Action & { icon?: SymbolName })[];
  children: ReactElement;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Host matchContents={{ vertical: true }} style={style}>
      <ContextMenu>
        <ContextMenu.Items>
          {actions.map((a) => (
            <Button key={a.label} label={a.label} systemImage={a.icon} role={a.destructive ? "destructive" : "default"} onPress={a.onPress} />
          ))}
        </ContextMenu.Items>
        <ContextMenu.Trigger>
          <RNHostView matchContents={{ vertical: true }}>{children}</RNHostView>
        </ContextMenu.Trigger>
      </ContextMenu>
    </Host>
  );
}
