import { Image } from "react-native";

type AssetModule = number | { uri: string };

/**
 * Stand-ins for a user's frames in the web demo build: nine rendered example rooms (hallway, living room, kitchen,
 * bedroom; see demoFrameRooms). Never bundled otherwise.
 */
export function demoFrames(): string[] {
  const modules: AssetModule[] = [
    require("./stills/f1.webp"), require("./stills/f2.webp"), require("./stills/f3.webp"),
    require("./stills/f4.webp"), require("./stills/f5.webp"), require("./stills/f6.webp"),
    require("./stills/f7.webp"), require("./stills/f8.webp"), require("./stills/f9.webp"),
  ];
  return modules.map(uriOf);
}

/** The example living room the demo camera "films". */
export function demoViewfinder(): string {
  return uriOf(require("./stills/living.webp"));
}

// Native gives an asset id, the web build an object with the URL.
const uriOf = (m: AssetModule) => (typeof m === "number" ? (Image.resolveAssetSource(m)?.uri ?? "") : m.uri);
