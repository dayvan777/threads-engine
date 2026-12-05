import { useMemo, useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Sheet } from "~/components/Sheet";
import { SheetHeader } from "~/components/edit/SheetHeader";
import { CARD_LAYOUT, ShareCard } from "~/components/share/ShareCard";
import { PAGE, PdfPreview } from "~/components/share/PdfPreview";
import { inventoryListModel, inventoryPdfHtml } from "~/lib/inventoryList";
import { sharePayload } from "~/lib/share";
import { CARD_FORMATS, siteHost, type CardFormat } from "~/lib/shareCard";
import { loadPdfFontCss, sharePdf, shareCardImage } from "~/native/shareFiles";
import { colors, fonts, radius, space } from "~/theme";

type Format = CardFormat | "pdf";
const FORMATS: Format[] = ["image", "story", "pdf"];
const PREVIEW_H = 300;

/**
 * Share with a live preview: "Bild" (1080 × 1350) and "Story" (1080 × 1920) for friends and helpers, "PDF" (the
 * A4 Umzugsgutliste) for a removal firm. The price is off on the image by default. Every share counts once on
 * the server (`onShare`), and the image carries the public link in its text.
 */
export function ShareSheet({ items, totals, priceGuide, shareSlug, t, locale, onShare, onClose }: {
  items: Item[];
  totals: Totals;
  priceGuide: PriceGuide | undefined;
  shareSlug: string;
  t: Dict;
  locale: Locale;
  onShare: () => void;
  onClose: () => void;
}) {
  const s = t.app.share;
  const [format, setFormat] = useState<Format>("image");
  const [price, setPrice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const host = useMemo(() => siteHost(), []);
  const list = useMemo(() => inventoryListModel(items, totals), [items, totals]);

  const size = format === "pdf" ? PAGE : CARD_LAYOUT[format];
  const scale = PREVIEW_H / size.height;

  async function share() {
    setBusy(true);
    setError(false);
    onShare();
    try {
      if (format === "pdf") {
        await sharePdf(inventoryPdfHtml(list, t, locale, { host, date: new Date(), fontCss: await loadPdfFontCss() }), s.pdf.title);
      } else {
        const { message, url } = sharePayload(fmt(t.result.shareText, { volume: formatNumber(totals.volumeM3, locale), items: totals.itemCount }), shareSlug);
        await shareCardImage(card, CARD_FORMATS[format], url ? `${message} ${url}` : message);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet onDismiss={onClose} dismissLabel={s.close}>
      <SheetHeader title={s.title} action={s.close} onAction={onClose} />

      <View style={styles.segments} accessibilityRole="radiogroup" accessibilityLabel={s.formatsLabel}>
        {FORMATS.map((f) => {
          const on = f === format;
          return (
            <Pressable
              key={f}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setFormat(f)}
              style={[styles.segment, on && styles.segmentOn]}
            >
              <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{s.formats[f]}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.preview} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={[styles.frame, { width: size.width * scale, height: PREVIEW_H }, format === "pdf" && styles.paper]}>
          <View style={[styles.scaled, { width: size.width, height: size.height, transform: [{ scale }] }]}>
            {format === "pdf" ? (
              <PdfPreview model={list} t={t} locale={locale} />
            ) : (
              <ShareCard cardRef={card} format={format} items={items} totals={totals} priceGuide={priceGuide} price={price} host={host} t={t} locale={locale} />
            )}
          </View>
        </View>
      </View>

      {format !== "pdf" && priceGuide ? (
        <View style={styles.toggle}>
          <Text style={styles.toggleText}>{s.price}</Text>
          <Switch
            value={price}
            onValueChange={setPrice}
            accessibilityLabel={s.price}
            trackColor={{ false: colors.mistDeep, true: colors.ink }}
            thumbColor={colors.white}
            ios_backgroundColor={colors.mistDeep}
          />
        </View>
      ) : null}

      {error ? <Text style={styles.error} accessibilityRole="alert">{s.error}</Text> : null}
      <Button label={format === "pdf" ? s.ctaPdf : s.cta} busy={busy} onPress={() => void share()} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: "row", padding: 4, borderRadius: radius.pill, backgroundColor: colors.mist },
  segment: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  segmentOn: { backgroundColor: colors.ink },
  segmentText: { fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: colors.ink },
  segmentTextOn: { color: colors.white },
  preview: { height: PREVIEW_H, alignItems: "center" },
  frame: { borderRadius: radius.md, overflow: "hidden" },
  paper: { borderRadius: 4, borderWidth: 1, borderColor: colors.line },
  scaled: { transformOrigin: "top left" },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  toggleText: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.ink },
  error: { fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: colors.danger },
});
