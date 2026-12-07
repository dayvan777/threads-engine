import type { MetadataRoute } from "next";
import { CALC_ORDER, calcPath } from "@/content/calculators";

/** Public, indexable pages. Firm area, admin, scan results and firm links stay out (noindex or private). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const both = (path: string) => ({
    url: `${base}/de${path}`,
    alternates: { languages: { de: `${base}/de${path}`, en: `${base}/en${path}` } },
  });
  return [
    both(""),
    both("/fuer-umzugsfirmen"),
    ...CALC_ORDER.map((s) => ({ url: `${base}${calcPath(s)}` })),
    both("/providers"),
    both("/impressum"),
    both("/datenschutz"),
  ];
}
