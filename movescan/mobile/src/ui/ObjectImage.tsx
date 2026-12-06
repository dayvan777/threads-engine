import { Image } from "expo-image";
import type { StyleProp } from "react-native";
import type { ImageStyle } from "expo-image";
import type { ObjectKey } from "~/lib/objects";

type Key = ObjectKey | "van-empty";

/**
 * The base file is cut at 2× (what the web build and 2× screens load), @3x for 3× iPhones; both have an alpha taken
 * against white, so no halo.
 */
const SOURCES: Record<Key, number> = {
  van: require("../../assets/objects/van.webp"),
  "van-empty": require("../../assets/objects/van-empty.webp"),
  boxes: require("../../assets/objects/boxes.webp"),
  sofa: require("../../assets/objects/sofa.webp"),
  wardrobe: require("../../assets/objects/wardrobe.webp"),
  kitchen: require("../../assets/objects/kitchen.webp"),
  fragile: require("../../assets/objects/fragile.webp"),
  tools: require("../../assets/objects/tools.webp"),
  gloves: require("../../assets/objects/gloves.webp"),
  flat: require("../../assets/objects/flat.webp"),
};

/** Width ÷ height of each object as cut. */
export const OBJECT_RATIO: Record<Key, number> = {
  van: 540 / 441, "van-empty": 144 / 114, boxes: 144 / 145, sofa: 144 / 97, wardrobe: 144 / 188, kitchen: 144 / 135,
  fragile: 144 / 140, tools: 144 / 119, gloves: 144 / 129, flat: 975 / 922,
};

/** One object of the rendered family. Decorative: the text next to it carries the meaning. */
export function ObjectImage({ name, width, height, style }: { name: Key; width: number; height?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={SOURCES[name]}
      style={[{ width, height: height ?? width / OBJECT_RATIO[name] }, style]}
      contentFit="contain"
      accessible={false}
      transition={0}
    />
  );
}
