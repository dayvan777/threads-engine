#!/usr/bin/env node
/**
 * App Store screenshots (1320 × 2868, the 6.9" class) from the real app.
 *
 * 1. Build the demo web export:   EXPO_PUBLIC_DEMO=1 npx expo export --platform web --output-dir /tmp/movescan-web
 * 2. Run:                         node store/screenshots.js /tmp/movescan-web [outDir] [de,en]
 *
 * Every frame shows real screens of the demo build (the sample flat: 11,6 m³, 73 %, 3 Helfer, 3,5 h, 430–700 €),
 * captured at 390 × 844 and set on a colour block with a short caption. The phone is a plain CSS outline, not an
 * Apple device image. Output: <outDir>/<lang>/01-….png (default outDir: ../shots/store, git-ignored).
 * Playwright comes from the web app's node_modules (movescan/node_modules).
 */
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const MOBILE = path.resolve(__dirname, "..");
const { chromium } = require(require.resolve("playwright", { paths: [MOBILE, path.resolve(MOBILE, "..")] }));

const webDir = process.argv[2];
const outRoot = path.resolve(process.argv[3] ?? path.resolve(MOBILE, "../shots/store"));
const langs = (process.argv[4] ?? "de,en").split(",");
if (!webDir || !fs.existsSync(path.join(webDir, "index.html"))) {
  console.error("usage: node store/screenshots.js <demo web export dir> [outDir] [de,en]");
  process.exit(1);
}

const W = 1320;
const H = 2868;
/** The app is laid out at 390 pt and captured at 3×, like an iPhone. */
const VIEW = { width: 390, height: 844 };
const DPR = 3;
/** Room colours and the hero yellow from src/theme.ts. */
const C = { ink: "#111114", yellow: "#FFD23F", violet: "#8B6CFF", coral: "#FF6A4D", green: "#2FCB7A", sky: "#4FB2FF", pink: "#FF7EB9" };

/** Labels the shots tap, per app language (from src/lib/i18n). */
const L = {
  de: { how: "So rechnen wir", share: /^(Ergebnis teilen)$/, room: /^Schlafzimmer,/, more: "Mehr: Umzugskarton (Bücher)" },
  en: { how: "How we calculate", share: /^(Share result)$/, room: /^Bedroom,/, more: "More: Moving box (books)" },
};

/** The storyboard (research patterns §9). `screen` names a capture below, `kind` the layout. */
const FRAMES = [
  { file: "01-ergebnis", bg: C.yellow, screen: "result", kind: "phone",
    de: "Wohnung filmen. Kubikmeter sehen.", en: "Film your flat. See the volume." },
  { file: "02-transporter", bg: C.violet, screen: "result", kind: "callout",
    de: "Passt das in einen Transporter?", en: "Will it fit in a van?",
    subDe: "Mit Auslastung der Ladefläche", subEn: "With how full the load space is" },
  { file: "03-filmen", bg: C.sky, screen: "analysing", kind: "phone",
    de: "Einmal filmen. Wir zählen.", en: "Film once. We count." },
  { file: "04-raeume", bg: C.coral, screen: "rooms", kind: "phone",
    de: "Jeder Raum einzeln gerechnet", en: "Every room counted" },
  { file: "05-aufwand", bg: C.green, screen: "how", kind: "phone",
    de: "Helfer, Stunden, Preisrahmen", en: "Helpers, hours, price range" },
  { file: "06-anpassen", bg: C.pink, screen: "edit", kind: "phone",
    de: "Liste prüfen und anpassen", en: "Check and adjust the list" },
  { file: "07-teilen", bg: C.yellow, screen: "share", kind: "phone",
    de: "Liste teilen oder als PDF", en: "Share it or send a PDF" },
];

/** How each app screen is reached in the demo build. */
const SCREENS = {
  result: { url: "/scan/result?demo=result", wait: 3200 },
  analysing: { url: "/scan/progress?demo=progress", wait: 3600 },
  rooms: {
    url: "/scan/result?demo=result", wait: 3000,
    act: async (p, l) => {
      // Scroll the result so the room cards sit at the top.
      const box = await p.getByRole("button", { name: l.room }).boundingBox();
      await p.mouse.move(195, 600);
      await p.mouse.wheel(0, Math.max(0, box.y - 14));
      await p.waitForTimeout(700);
    },
  },
  how: { url: "/scan/result?demo=result", wait: 2600, act: async (p, l) => { await p.getByText(l.how, { exact: true }).dispatchEvent("click"); await p.waitForTimeout(700); } },
  edit: {
    url: "/scan/edit?demo=edit", wait: 1600,
    act: async (p, l) => {
      const more = p.getByRole("button", { name: l.more });
      if (await more.count()) { await more.first().click(); await p.waitForTimeout(500); }
    },
  },
  share: { url: "/scan/result?demo=result", wait: 2600, act: async (p, l) => { await p.getByRole("button", { name: l.share }).click(); await p.waitForTimeout(800); } },
};

/** Serves the export as a single-page app (unknown paths get index.html). */
function serve(dir) {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ttf": "font/ttf", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let f = path.join(dir, p);
    if (!f.startsWith(path.resolve(dir))) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fs.existsSync(f + ".html") ? f + ".html" : path.join(dir, "index.html");
    res.writeHead(200, { "content-type": types[path.extname(f)] ?? "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function font(family, file) {
  const b64 = fs.readFileSync(path.join(MOBILE, "node_modules/@expo-google-fonts", file)).toString("base64");
  return `@font-face{font-family:"${family}";src:url(data:font/ttf;base64,${b64}) format("truetype");}`;
}
const FONTS = font("Display", "funnel-display/800ExtraBold/FunnelDisplay_800ExtraBold.ttf")
  + font("Sans", "funnel-sans/600SemiBold/FunnelSans_600SemiBold.ttf");

/** The phone: a plain ink outline with the app screen inside; it runs off the bottom edge. */
const PHONE = { width: 1092, bezel: 26, radius: 150, top: 742, safe: 52 };

function html(frame, lang, shot) {
  const caption = frame[lang];
  const sub = frame[lang === "de" ? "subDe" : "subEn"];
  const img = `data:image/png;base64,${shot.png.toString("base64")}`;
  const inner = PHONE.width - 2 * PHONE.bezel;
  const k = inner / VIEW.width;
  let body;
  if (frame.kind === "phone") {
    body = `
      <div class="phone" style="top:${PHONE.top}px;left:${(W - PHONE.width) / 2}px;width:${PHONE.width}px;border-radius:${PHONE.radius}px;padding:${PHONE.bezel}px">
        <div class="screen" style="border-radius:${PHONE.radius - PHONE.bezel}px">
          <div class="island" style="width:${122 * k}px;height:${35 * k}px;top:${12 * k}px"></div>
          <img src="${img}" style="display:block;width:${inner}px;margin-top:${PHONE.safe * k}px" />
        </div>
      </div>`;
  } else {
    // A cropped piece of the result, larger than the phone shots: the loaded van, the fit pill and the rooms.
    // It starts where the phones start and runs off the bottom edge like them; the sub-caption sits under the caption.
    const cropY = 160;
    const s = (W - 2 * 56) / VIEW.width;
    body = `
      <div class="callout" style="top:${PHONE.top}px;left:56px;width:${VIEW.width * s}px;height:${H - PHONE.top + 40}px">
        <img src="${img}" style="display:block;width:${VIEW.width * s}px;margin-top:${-cropY * s}px" />
      </div>`;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${FONTS}
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:${W}px;height:${H}px;overflow:hidden;background:${frame.bg}}
    .cap{position:absolute;left:96px;right:96px;top:176px;font-family:"Display";font-size:132px;line-height:1.0;letter-spacing:-4.5px;color:${C.ink};text-wrap:balance}
    .phone{position:absolute;background:${C.ink}}
    .screen{position:relative;overflow:hidden;height:${H}px}
    .island{position:absolute;left:50%;transform:translateX(-50%);background:${C.ink};border-radius:999px;z-index:2}
    .callout{position:absolute;overflow:hidden;border-radius:${PHONE.radius}px;background:#fff;border:10px solid ${C.ink}}
    .sub{margin-top:40px;font-family:"Sans";font-size:64px;line-height:1.2;letter-spacing:0;color:${C.ink}}
  </style></head><body><div class="cap">${caption}${sub && frame.kind === "callout" ? `<div class="sub">${sub}</div>` : ""}</div>${body}</body></html>`;
}

async function capture(browser, base, name, lang) {
  const spec = SCREENS[name];
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR, locale: lang === "de" ? "de-DE" : "en-GB", isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.warn(name, "pageerror", e.message));
  await p.goto(base + spec.url, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(spec.wait);
  if (spec.act) await spec.act(p, L[lang]);
  const png = await p.screenshot({ type: "png" });
  await ctx.close();
  return { png };
}

(async () => {
  const server = await serve(path.resolve(webDir));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const lang of langs) {
      const out = path.join(outRoot, lang);
      fs.mkdirSync(out, { recursive: true });
      const shots = {};
      for (const name of new Set(FRAMES.map((f) => f.screen))) shots[name] = await capture(browser, base, name, lang);
      const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
      for (const frame of FRAMES) {
        await page.setContent(html(frame, lang, shots[frame.screen]), { waitUntil: "load" });
        await page.evaluate(async () => {
          await document.fonts.ready;
          // The app's top row of pixels fills the phone's status-bar area above it.
          const img = document.querySelector(".screen img");
          if (!img) return;
          await img.decode();
          const c = document.createElement("canvas");
          c.width = img.naturalWidth;
          c.height = 8;
          const g = c.getContext("2d");
          g.drawImage(img, 0, 0);
          const [r, gr, b] = g.getImageData(40, 3, 1, 1).data;
          img.parentElement.style.background = `rgb(${r},${gr},${b})`;
        });
        const file = path.join(out, `${frame.file}.png`);
        // JPEG-free and opaque: the page background covers every pixel.
        await page.screenshot({ path: file, type: "png", omitBackground: false });
        console.log(path.relative(process.cwd(), file));
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
})();
