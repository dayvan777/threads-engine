import type { TextStyle } from "react-native";

/** Colours copied from the web's `@theme` tokens (movescan/src/app/globals.css). */
export const colors = {
  coal950: "#0b0a09",
  coal900: "#12100e",
  coal800: "#1a1714",
  coal700: "#24201c",
  coal600: "#332d27",
  night: "#030303",
  text: "#f2efea",
  cream: "#f3eee8",
  sand: "#e8bd8c",
  sand600: "#d9a56e",
  sand700: "#a8743c",
  sand300: "#eecda7",
  sand200: "#f3dcc0",
  sand100: "#f5e6d3",
  sand50: "#faf4ec",
  danger: "#f87171",
  ink: "#15120f",
  paper50: "#fbf9f6",
  paper200: "#ebe4da",
  paper300: "#ddd3c5",
  umber: "#6b5f53",
  black: "#000000",
  /** Muted text on dark, as the web's text-white/55 and /75. */
  muted: "rgba(255,255,255,0.55)",
  soft: "rgba(255,255,255,0.75)",
  /** Hairline borders, as the web's border-white/10. */
  line: "rgba(255,255,255,0.10)",
  /** Camera chrome over the viewfinder: coal at 60 %. */
  scrim: "rgba(11,10,9,0.6)",
} as const;

/**
 * Room segments in the Laderaum bar: one sand family, strongest for the largest room, lighter for smaller ones.
 * Identity comes from the labels (and the legend), not the colour; rooms past the fifth reuse the lightest tone.
 */
export const segmentTones = [colors.sand600, colors.sand, colors.sand300, colors.sand200, colors.sand100] as const;

/** 4/8 pt rhythm. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40, x5: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

/** Minimum touch target. */
export const hit = 44;

/** Family names as registered by `useFonts` in app/_layout.tsx (one family per weight; iOS ignores fontWeight on custom fonts). */
export const fonts = {
  display500: "FunnelDisplay_500Medium",
  display600: "FunnelDisplay_600SemiBold",
  display700: "FunnelDisplay_700Bold",
  sans400: "FunnelSans_400Regular",
  sans500: "FunnelSans_500Medium",
  sans600: "FunnelSans_600SemiBold",
} as const;

/** Funnel Display for titles and numbers, Funnel Sans for UI and body; nothing below 400. */
export const type = {
  title: { fontFamily: fonts.display600, fontSize: 40, lineHeight: 42, letterSpacing: -1.4, color: colors.text },
  heading: { fontFamily: fonts.display600, fontSize: 28, lineHeight: 32, letterSpacing: -0.8, color: colors.text },
  sheetTitle: { fontFamily: fonts.display600, fontSize: 24, lineHeight: 28, letterSpacing: -0.6, color: colors.text },
  timer: { fontFamily: fonts.display500, fontSize: 20, lineHeight: 24, fontVariant: ["tabular-nums"], color: colors.cream },
  lead: { fontFamily: fonts.sans400, fontSize: 18, lineHeight: 25, color: colors.soft },
  body: { fontFamily: fonts.sans400, fontSize: 17, lineHeight: 23, color: colors.text },
  bodyMuted: { fontFamily: fonts.sans400, fontSize: 15, lineHeight: 21, color: colors.muted },
  button: { fontFamily: fonts.sans500, fontSize: 17, lineHeight: 22 },
  ui: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.cream },
  label: { fontFamily: fonts.sans500, fontSize: 13, lineHeight: 17, color: colors.muted },
} as const satisfies Record<string, TextStyle>;

/** Calm, functional motion (ms). */
export const motion = { fast: 150, sheet: 250 } as const;
