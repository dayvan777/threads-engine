import { ImageResponse } from "next/og";
import { funFacts } from "@/domain/funFacts";
import { formatNumber, getDictionary } from "@/lib/i18n";
import { loadPublicScan } from "@/server/publicScan";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Movescan";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const scan = await loadPublicScan(slug);
  const locale = scan?.locale ?? "de";
  const t = getDictionary(locale);
  const volume = scan ? `${formatNumber(scan.totals.volumeM3, locale)} m³` : "— m³";
  const fact = scan ? funFacts(scan.items, scan.totals, locale)[0] : undefined;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#111111", color: "white", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 700 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "#e8bd8c", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 16, height: 16, borderRadius: 3, background: "#111111" }} />
          </div>
          {t.brand}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: "#e8bd8c" }}>{t.result.title}</div>
          <div style={{ fontSize: 180, fontWeight: 800, letterSpacing: -6, lineHeight: 1 }}>{volume}</div>
          <div style={{ fontSize: 36, color: "#cbd5e1", marginTop: 16 }}>
            {scan ? `${scan.totals.itemCount} ${t.result.items} · ${t.result.vehicles[scan.totals.vehicle]}` : ""}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 30 }}>
          <div style={{ display: "flex", color: "#e2e8f0", maxWidth: 760 }}>{fact ?? ""}</div>
          <div style={{ display: "flex", background: "#e8bd8c", color: "#111111", padding: "14px 28px", borderRadius: 999, fontWeight: 700 }}>
            {t.share.cta}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
