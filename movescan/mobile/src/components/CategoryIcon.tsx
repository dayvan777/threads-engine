// Per-icon imports, so only these icons are bundled. Same mapping as the web's CATEGORY_ICON (Result.tsx).
import Archive from "lucide-react-native/icons/archive";
import Armchair from "lucide-react-native/icons/armchair";
import BedDouble from "lucide-react-native/icons/bed-double";
import Bike from "lucide-react-native/icons/bike";
import Box from "lucide-react-native/icons/box";
import Flower2 from "lucide-react-native/icons/flower-2";
import Package from "lucide-react-native/icons/package";
import RectangleHorizontal from "lucide-react-native/icons/rectangle-horizontal";
import Refrigerator from "lucide-react-native/icons/refrigerator";
import Sofa from "lucide-react-native/icons/sofa";
import Tv from "lucide-react-native/icons/tv";
import type { Item } from "@/domain/inventory";
import { colors } from "~/theme";

const CATEGORY_ICON = {
  furniture: Armchair, appliance: Refrigerator, box: Package, bed: BedDouble, table: RectangleHorizontal, seating: Sofa,
  storage: Archive, electronics: Tv, decor: Flower2, sports: Bike, other: Box,
} satisfies Record<Item["category"], unknown>;

export function CategoryIcon({ category, size = 18, color = colors.sand }: { category: Item["category"]; size?: number; color?: string }) {
  const Icon = CATEGORY_ICON[category] ?? Box;
  return <Icon size={size} color={color} strokeWidth={1.6} accessible={false} />;
}
