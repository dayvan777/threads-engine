import type { SymbolName } from "./symbols";

export type MenuItem = { label: string; icon?: SymbolName; destructive?: boolean; onPress: () => void };
export type HeaderAction =
  | { icon: SymbolName; label: string; onPress: () => void; menu?: undefined }
  | { icon: SymbolName; label: string; menu: MenuItem[]; cancel: string; onPress?: undefined };

export type HeaderSearch = { placeholder: string; label: string; cancel: string; onChange: (text: string) => void };
