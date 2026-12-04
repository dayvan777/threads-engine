import { Funnel_Display, Funnel_Sans } from "next/font/google";

// Deliberately not Geist / Inter / Instrument Serif: those read as generated-site defaults.
export const display = Funnel_Display({ variable: "--font-funnel-display", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
export const sans = Funnel_Sans({ variable: "--font-funnel-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
export const fontClasses = `${display.variable} ${sans.variable}`;
