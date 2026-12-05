import type { TextStyle } from "react-native";

/**
 * "Colour blocks": white and off-white surfaces, near-black ink, one yellow hero block per screen, the rooms in
 * strong solid colours, black pills for the main action. Text is ink or a dark grey, never light grey.
 */
export const colors = {
  paper: "#FFFFFF",
  /** Secondary surfaces: cards, the secondary button, fields. */
  mist: "#F1F1EE",
  /** Pressed state of a mist surface; tracks. */
  mistDeep: "#E4E3DE",
  ink: "#111114",
  /** Secondary text (10:1 on white). */
  inkSoft: "#3D3D42",
  /** Tertiary text, still 6:1 on white and on mist. */
  inkMuted: "#5A5A62",
  line: "rgba(17,17,20,0.10)",
  yellow: "#FFD23F",
  /** The van's shadow on the yellow block. */
  yellowDeep: "#F0BE1A",
  /** Round controls and chips sitting on the yellow block or a room colour. */
  onColor: "rgba(17,17,20,0.10)",
  danger: "#D4251A",
  white: "#FFFFFF",
  backdrop: "rgba(17,17,20,0.45)",
} as const;

/** Camera chrome stays dark: it sits over the viewfinder. The accent is the hero yellow. */
export const camera = {
  bg: "#0b0a09",
  panel: "#12100e",
  raised: "#24201c",
  text: "#f2efea",
  soft: "rgba(255,255,255,0.78)",
  muted: "rgba(255,255,255,0.6)",
  line: "rgba(255,255,255,0.12)",
  scrim: "rgba(11,10,9,0.6)",
  accent: colors.yellow,
} as const;

/**
 * Room colours, in size order (the largest room first): violet, coral, green, sky, then pink, lime, clay and
 * slate for larger flats. Ink text reads on all of them. Past eight rooms they repeat.
 */
export const roomPalette = ["#8B6CFF", "#FF6A4D", "#2FCB7A", "#4FB2FF", "#FF7EB9", "#B4D93A", "#D9A066", "#9AA6BD"] as const;

/** 4/8 pt rhythm. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40, x5: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, block: 36, pill: 999 } as const;

/** Minimum touch target. */
export const hit = 44;

/** Family names as registered by `useFonts` in app/_layout.tsx (one family per weight; iOS ignores fontWeight on custom fonts). */
export const fonts = {
  display600: "FunnelDisplay_600SemiBold",
  display700: "FunnelDisplay_700Bold",
  display800: "FunnelDisplay_800ExtraBold",
  sans400: "FunnelSans_400Regular",
  sans500: "FunnelSans_500Medium",
  sans600: "FunnelSans_600SemiBold",
  sans700: "FunnelSans_700Bold",
} as const;

const tabular = ["tabular-nums"] as TextStyle["fontVariant"];

/** Funnel Display for titles and numbers, Funnel Sans for UI and body; nothing below 400, body ≥ 15, labels ≥ 13. */
export const type = {
  title: { fontFamily: fonts.display800, fontSize: 38, lineHeight: 40, letterSpacing: -1.2, color: colors.ink },
  heading: { fontFamily: fonts.display800, fontSize: 30, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  sheetTitle: { fontFamily: fonts.display800, fontSize: 26, lineHeight: 30, letterSpacing: -0.7, color: colors.ink },
  section: { fontFamily: fonts.display800, fontSize: 22, lineHeight: 26, letterSpacing: -0.5, color: colors.ink },
  /** The big numbers (m³, timers, counts). */
  number: { fontFamily: fonts.display800, letterSpacing: -2, color: colors.ink, fontVariant: tabular },
  timer: { fontFamily: fonts.display600, fontSize: 20, lineHeight: 24, fontVariant: tabular, color: camera.text },
  lead: { fontFamily: fonts.sans500, fontSize: 18, lineHeight: 25, color: colors.inkSoft },
  body: { fontFamily: fonts.sans400, fontSize: 17, lineHeight: 23, color: colors.ink },
  bodySoft: { fontFamily: fonts.sans500, fontSize: 16, lineHeight: 22, color: colors.inkSoft },
  button: { fontFamily: fonts.sans700, fontSize: 18, lineHeight: 23 },
  ui: { fontFamily: fonts.sans600, fontSize: 16, lineHeight: 21, color: colors.ink },
  label: { fontFamily: fonts.sans500, fontSize: 14, lineHeight: 19, color: colors.inkMuted },
} as const satisfies Record<string, TextStyle>;

/** Calm, functional motion (ms). */
export const motion = { fast: 150, sheet: 250 } as const;
