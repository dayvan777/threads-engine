import { Redirect, useRouter } from "expo-router";
import { useMemo, useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { roomTotals } from "@/domain/rooms";
import { inventoryListModel, inventoryPdfHtml } from "~/lib/inventoryList";
import { sharePayload } from "~/lib/share";
import { CARD_FORMATS, shareMessage, siteHost, type CardFormat } from "~/lib/shareCard";
import { loadPdfFontCss, shareCardImage, sharePdf } from "~/native/shareFiles";
import { CARD_LAYOUT, ShareCard } from "~/components/share/ShareCard";
import { PAGE, PdfPreview } from "~/components/share/PdfPreview";
import { useDraft } from "~/scan/DraftProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, type } from "~/theme";
import { Button } from "~/ui/Button";
import { haptics } from "~/ui/haptics";
import { SFIcon } from "~/ui/SFIcon";
import { Segmented } from "~/ui/Segmented";
import { SheetScreen } from "~/ui/SheetScreen";
import { Switch } from "~/ui/Switch";

type Format = CardFormat | "pdf";
const FORMATS: Format[] = ["image", "story", "pdf"];
const PREVIEW_H = 346;

/**
 * Teilen: "Bild" (1080 × 1350) and "Story" (1080 × 1920) for friends and helpers, "PDF-Liste" (the A4
 * Umzugsgutliste) for a removal firm, each with a live preview. The price is off by default; the room list goes
 * into the message text. Every share counts once on the server.
 */
export default function ShareScreen() {
  const { state } = useScan();
  if (state.k !== "done") return <Redirect href="/" />;
  return <Share />;
}

function Share() {
  const router = useRouter();
  const { t, locale, state, share: countShare } = useScan();
  const { items, totals } = useDraft();
  const s = t.app.share;
  const [format, setFormat] = useState<Format>("image");
  const [price, setPrice] = useState(false);
  const [attachRooms, setAttachRooms] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const host = useMemo(() => siteHost(), []);
  const list = useMemo(() => inventoryListModel(items, totals), [items, totals]);
  const done = state.k === "done" ? state : null;
  const priceGuide = done?.result.priceGuide;

  const size = format === "pdf" ? PAGE : CARD_LAYOUT[format];
  const scale = PREVIEW_H / size.height;

  async function send() {
    if (!done) return;
    setBusy(true);
    setError(false);
    haptics.impact();
    countShare();
    try {
      if (format === "pdf") {
        await sharePdf(inventoryPdfHtml(list, t, locale, { host, date: new Date(), fontCss: await loadPdfFontCss() }), s.pdf.title);
      } else {
        const { url } = sharePayload("", done.scan.shareSlug);
        const text = shareMessage({ totals, rooms: roomTotals(items), attachRooms, url }, t, locale);
        await shareCardImage(card, CARD_FORMATS[format], text);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SheetScreen
      title={s.title}
      closeLabel={s.close}
      onClose={() => router.back()}
      size="large"
      footer={
        <>
          {error ? <Text style={styles.error} accessibilityRole="alert">{s.error}</Text> : null}
          <Button label={s.cta[format]} icon="square.and.arrow.up" busy={busy} onPress={() => void send()} />
        </>
      }
    >
      <Segmented
        label={s.formatsLabel}
        value={format}
        onChange={setFormat}
        options={FORMATS.map((f) => ({ value: f, label: s.formats[f] }))}
      />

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

      {format !== "pdf" ? (
        <View style={styles.options}>
          {priceGuide ? (
            <View style={styles.row}>
              <Text style={[type.body, styles.flex]}>{s.price}</Text>
              <Switch value={price} label={s.price} onChange={setPrice} />
            </View>
          ) : null}
          <View style={[styles.row, priceGuide && styles.line]}>
            <Text style={[type.body, styles.flex]}>{s.rooms}</Text>
            <Switch value={attachRooms} label={s.rooms} onChange={setAttachRooms} />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setFormat("pdf")}
            style={({ pressed }) => [styles.row, styles.line, pressed && styles.pressed]}
          >
            <SFIcon name="doc.text" size={19} color={colors.ink} />
            <Text style={[type.body, styles.flex]}>{s.pdfRow}</Text>
            <SFIcon name="chevron.right" size={13} color={colors.chevron} weight="semibold" />
          </Pressable>
        </View>
      ) : null}
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  preview: { height: PREVIEW_H, alignItems: "center", marginTop: 6 },
  frame: { borderRadius: 22, overflow: "hidden", backgroundColor: colors.card, boxShadow: "0 1px 2px rgba(0,0,0,0.05), 0 12px 32px rgba(60,40,20,0.10)" },
  paper: { borderRadius: 6 },
  scaled: { transformOrigin: "top left" },
  options: { marginTop: 6, borderRadius: 26, backgroundColor: colors.card, paddingLeft: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingRight: 16, paddingVertical: 8 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  error: { marginBottom: 10, fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.red },
});
