import type { TextStyle } from "react-native";

/**
 * Warm white and objects: the warm grouped background, white cards, near-black ink, readable warm greys for
 * secondary text, and one accent, kraft brown (cardboard). Glass is for system chrome only; cards are plain white.
 */
export const colors = {
  /** Grouped background (screens behind cards). */
  bg: "#F2F1EE",
  card: "#FFFFFF",
  ink: "#151413",
  /** Secondary text: 6.4:1 on white, 5.8:1 on bg. */
  ink2: "#5E5953",
  /** Only for large, non-essential text (3.6:1). */
  ink3: "#8C867F",
  sep: "rgba(40,30,20,0.11)",
  /** iOS tertiary fill, warmed: steppers, secondary buttons, segmented tracks. */
  fill: "rgba(118,112,104,0.12)",
  fillPressed: "rgba(118,112,104,0.22)",
  /** The one accent: cardboard. */
  kraft: "#9C6230",
  kraftTrack: "rgba(156,98,48,0.18)",
  /** Plan step circles and the line joining them. */
  stepBg: "#F4F2EE",
  stepLine: "#E7E3DD",
  /** Empty frame tile. */
  tile: "#EDEBE7",
  green: "#34C759",
  red: "#D7442E",
  rec: "#FF453A",
  white: "#FFFFFF",
  chevron: "#B8B2AA",
  backdrop: "rgba(21,20,19,0.32)",
} as const;

/** Camera chrome stays dark over the viewfinder. */
export const camera = {
  bg: "#000000",
  text: "#FFFFFF",
  soft: "rgba(255,255,255,0.85)",
  muted: "rgba(255,255,255,0.72)",
  glass: "rgba(30,28,26,0.38)",
  scrim: "rgba(0,0,0,0.55)",
} as const;

/**
 * Rooms on the load bar, largest first: the kraft family from dark to light, then four in-between tones for
 * larger flats. Past eight rooms they repeat.
 */
export const roomPalette = ["#9C6230", "#B97E45", "#D3A777", "#E7CBA8", "#7E4C22", "#C8925A", "#DDB88E", "#F0DDC4"] as const;

/** 4/8 pt rhythm. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40, x5: 48 } as const;

export const radius = { sm: 9, md: 12, lg: 16, card: 26, sheet: 38, pill: 999 } as const;

/** Minimum touch target. */
export const hit = 44;

/** Family names as registered by `useFonts` in app/_layout.tsx (one family per weight; iOS ignores fontWeight on custom fonts). */
export const fonts = {
  display600: "FunnelDisplay_600SemiBold",
  display700: "FunnelDisplay_700Bold",
  sans400: "FunnelSans_400Regular",
  sans500: "FunnelSans_500Medium",
  sans600: "FunnelSans_600SemiBold",
} as const;

export const tabular = ["tabular-nums"] as TextStyle["fontVariant"];

/** Funnel Display for titles and big numbers, Funnel Sans for UI and body; nothing below 400, body ≥ 15, labels ≥ 13. */
export const type = {
  largeTitle: { fontFamily: fonts.display700, fontSize: 34, lineHeight: 41, letterSpacing: -0.7, color: colors.ink },
  title: { fontFamily: fonts.display700, fontSize: 33, lineHeight: 36, letterSpacing: -1, color: colors.ink },
  title2: { fontFamily: fonts.display700, fontSize: 30, lineHeight: 34, letterSpacing: -0.75, color: colors.ink },
  section: { fontFamily: fonts.display700, fontSize: 22, lineHeight: 27, letterSpacing: -0.44, color: colors.ink },
  /** Big numbers (m³). */
  number: { fontFamily: fonts.display700, color: colors.ink, fontVariant: tabular },
  stat: { fontFamily: fonts.display600, fontSize: 24, lineHeight: 28, letterSpacing: -0.48, color: colors.ink, fontVariant: tabular },
  headline: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.ink },
  body: { fontFamily: fonts.sans400, fontSize: 17, lineHeight: 22, color: colors.ink },
  bodyMedium: { fontFamily: fonts.sans500, fontSize: 17, lineHeight: 21, color: colors.ink },
  lead: { fontFamily: fonts.sans400, fontSize: 17, lineHeight: 23, color: colors.ink2 },
  sub: { fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.ink2, fontVariant: tabular },
  rowSub: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: colors.ink2, fontVariant: tabular },
  caption: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 17, color: colors.ink2, fontVariant: tabular },
  button: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22 },
} as const satisfies Record<string, TextStyle>;

/** Calm, functional motion (ms). */
export const motion = { fast: 150, sheet: 250, fill: 600 } as const;
