import { Image } from "react-native";

type AssetModule = number | { uri: string };

/** Stand-ins for a user's frames in the web demo build: the web's rendered sample room. Never bundled otherwise. */
export function demoFrames(): string[] {
  const modules: AssetModule[] = [require("../../../public/scan/room.webp"), require("../../../public/scan/room-wide.webp")];
  // Native gives an asset id, the web build an object with the URL.
  return modules.map((m) => (typeof m === "number" ? (Image.resolveAssetSource(m)?.uri ?? "") : m.uri));
}
