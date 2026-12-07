"use client";
import { Check, Copy, Download, Link2, QrCode, Share, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fmt, type Dict } from "@/lib/i18n";
import { Card, pillClass } from "@/components/mk/ui";

type Props = { t: Dict["firma"]; url: string; firmName: string; slug: string; scans: number; month: string };

function download(name: string, href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
}

/** "Dein Kundenlink": the firm's own scan link, a QR code made locally for flyers, and how often it was used this month. */
export function LinkStrip({ t, url, firmName, slug, scans, month }: Props) {
  const L = t.link;
  const [copied, setCopied] = useState<"url" | "share" | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [svg, setSvg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const display = url.replace(/^https?:\/\//, "");
  const cut = display.lastIndexOf("/") + 1;

  const copy = async (which: "url" | "share") => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(which);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 1800);
    } catch {
      /* clipboard blocked: the link stays visible to copy by hand */
    }
  };

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: firmName, text: fmt(L.shareText, { firm: firmName }), url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    await copy("share");
  };

  useEffect(() => {
    if (!qrOpen || svg) return;
    let live = true;
    void import("qrcode").then((QR) =>
      QR.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#151413", light: "#ffffff" } }).then((s) => {
        if (live) setSvg(s);
      }),
    );
    return () => {
      live = false;
    };
  }, [qrOpen, svg, url]);

  const png = async () => {
    const QR = await import("qrcode");
    download(`movescan-${slug}.png`, await QR.toDataURL(url, { width: 1200, margin: 2, color: { dark: "#151413", light: "#ffffff" } }));
  };
  const svgFile = () => {
    if (!svg) return;
    const href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    download(`movescan-${slug}.svg`, href);
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  };

  return (
    <Card aria-label={L.title}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 min-[1100px]:h-[72px] min-[1100px]:flex-nowrap min-[1100px]:py-0 min-[1100px]:pl-[18px] min-[1100px]:pr-3.5">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mk-soft text-mk-kraft">
          <Link2 size={21} strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1 text-base font-semibold leading-5 min-[1100px]:flex-none">
          {L.title}
          <span className="block text-sm font-normal text-mk-ink2">{L.lead}</span>
        </div>
        <div className="flex h-10 w-full min-w-0 items-center gap-1 rounded-xl bg-mk-soft pl-3.5 pr-1 text-[15px] font-medium min-[1100px]:ml-auto min-[1100px]:w-auto">
          <span className="min-w-0 truncate">
            <span className="text-mk-ink3">{display.slice(0, cut)}</span>
            {display.slice(cut)}
          </span>
          <button
            type="button"
            onClick={() => copy("url")}
            aria-label={copied === "url" ? L.copied : L.copy}
            title={copied === "url" ? L.copied : L.copy}
            className="ml-auto flex size-8 shrink-0 items-center justify-center rounded-lg text-mk-ink2 transition-colors hover:bg-white hover:text-mk-ink"
          >
            {copied === "url" ? <Check size={16} strokeWidth={2.4} className="text-mk-booked" /> : <Copy size={16} strokeWidth={2} />}
          </button>
        </div>
        <div className="flex w-full gap-2 min-[1100px]:contents">
          <button type="button" className={pillClass("secondary") + " flex-1 min-[1100px]:flex-none"} aria-expanded={qrOpen} onClick={() => setQrOpen((v) => !v)}>
            <QrCode size={17} strokeWidth={2} />
            {L.qr}
          </button>
          <button type="button" className={pillClass("primary") + " flex-1 min-[1100px]:flex-none"} onClick={share}>
            {copied === "share" ? <Check size={17} strokeWidth={2.4} /> : <Share size={17} strokeWidth={2} />}
            <span aria-live="polite">{copied === "share" ? L.copied : L.share}</span>
          </button>
        </div>
        <p className="text-sm leading-[18px] text-mk-ink2 min-[1100px]:ml-1 min-[1100px]:flex min-[1100px]:h-10 min-[1100px]:flex-col min-[1100px]:justify-center min-[1100px]:whitespace-nowrap min-[1100px]:border-l-[0.5px] min-[1100px]:border-mk-sep min-[1100px]:pl-2.5 min-[1100px]:pr-1.5">
          <span>
            <b className="font-semibold text-mk-ink">{scans === 1 ? L.scansOne : fmt(L.scans, { n: scans })}</b> {fmt(L.inMonth, { month })}
          </span>{" "}
          <span>{L.via}</span>
        </p>
      </div>
      {qrOpen && (
        <div className="flex flex-wrap items-center gap-5 border-t-[0.5px] border-mk-sep px-4 py-4 min-[1100px]:px-[18px]">
          <div
            className="size-[132px] shrink-0 overflow-hidden rounded-xl bg-white p-1 shadow-[inset_0_0_0_1px_var(--color-mk-sep)] [&>svg]:size-full"
            role="img"
            aria-label={url}
            dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
          />
          <div className="min-w-0 flex-1 basis-60">
            <p className="font-semibold">{L.qrTitle}</p>
            <p className="mt-0.5 max-w-md text-sm text-mk-ink2">{L.qrLead}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={pillClass("secondary")} onClick={svgFile} disabled={!svg}>
                <Download size={16} strokeWidth={2} />
                {L.svg}
              </button>
              <button type="button" className={pillClass("secondary")} onClick={png}>
                <Download size={16} strokeWidth={2} />
                {L.png}
              </button>
            </div>
          </div>
          <button type="button" onClick={() => setQrOpen(false)} aria-label={L.close} title={L.close}
            className="flex size-9 items-center justify-center self-start rounded-full text-mk-ink2 hover:bg-mk-fill">
            <X size={18} strokeWidth={2} />
          </button>
        </div>
      )}
    </Card>
  );
}
