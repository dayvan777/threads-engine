#!/usr/bin/env node
/**
 * App Store screenshots (1320 × 2868, the 6.9" class) from the real app.
 *
 * 1. Build the demo web export:   EXPO_PUBLIC_DEMO=1 npx expo export --platform web --output-dir /tmp/movescan-web
 * 2. Run:                         node store/screenshots.js /tmp/movescan-web [outDir] [de,en]
 *
 * Every frame shows real screens of the demo build (the sample flat: 11,6 m³, 73 %, 3 Helfer, 3,5 h, 430–700 €),
 * captured at 390 × 844 and set on warm white or light kraft with a Funnel Display caption. Frames that show the
 * rendered example rooms say "Beispielbilder". The phone is a plain CSS outline, not an Apple device image. Output: <outDir>/<lang>/01-….png (default outDir: ../shots/store, git-ignored).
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
/** V4 colours from src/theme.ts: warm white, ink, and kraft (the one accent) in its light tone for every other frame. */
const C = { ink: "#151413", ink2: "#5E5953", bg: "#F2F1EE", kraft: "#E7CBA8" };

/** Labels the shots tap, per app language (from src/lib/i18n). */
const L = {
  de: { price: /^Preisrahmen,/, share: "Teilen" },
  en: { price: /^Price range,/, share: "Share" },
};

/**
 * The storyboard. `screen` names a capture below. `sample: true` marks frames that show the rendered example rooms
 * (not a real flat): they carry a visible "Beispielbilder" line.
 */
const FRAMES = [
  { file: "01-umzug", bg: C.bg, screen: "mein",
    de: "Film deine Wohnung. Wir rechnen den Rest.", en: "Film your flat. We work out the rest." },
  { file: "02-filmen", bg: C.kraft, screen: "capture", sample: true,
    de: "Raum antippen, weiterfilmen", en: "Tap the room, keep filming" },
  { file: "03-zaehlen", bg: C.bg, screen: "analysing", sample: true,
    de: "Einmal filmen. Wir zählen.", en: "Film once. We count." },
  { file: "04-inventar", bg: C.kraft, screen: "inventar",
    de: "Jedes Teil prüfen und anpassen", en: "Check and adjust every item" },
  { file: "05-preis", bg: C.bg, screen: "how",
    de: "Helfer, Stunden, Preisrahmen", en: "Helpers, hours, price range" },
  { file: "06-plan", bg: C.kraft, screen: "plan",
    de: "Alles bis zum Umzugstag", en: "Everything until moving day" },
  { file: "07-teilen", bg: C.bg, screen: "share",
    de: "Als Bild teilen oder als PDF", en: "Share an image or a PDF" },
];

const SAMPLE = { de: "Beispielbilder", en: "Sample images" };

/** How each app screen is reached in the demo build. */
const SCREENS = {
  mein: { url: "/?demo=result", wait: 3200 },
  capture: { url: "/scan/capture?demo=capture", wait: 2600 },
  analysing: { url: "/scan/progress?demo=progress", wait: 4200 },
  inventar: { url: "/inventar?demo=result", wait: 2600 },
  how: { url: "/?demo=result", wait: 2600, act: async (p, l) => { await p.getByRole("button", { name: l.price }).click(); await p.waitForTimeout(900); } },
  plan: {
    url: "/?demo=result", wait: 2600,
    act: async (p) => { await p.mouse.move(195, 500); await p.mouse.wheel(0, 470); await p.waitForTimeout(700); },
  },
  share: { url: "/?demo=result", wait: 2600, act: async (p, l) => { await p.getByRole("button", { name: l.share, exact: true }).click(); await p.waitForTimeout(1200); } },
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
const FONTS = font("Display", "funnel-display/700Bold/FunnelDisplay_700Bold.ttf")
  + font("Sans", "funnel-sans/500Medium/FunnelSans_500Medium.ttf");

/** The phone: a plain ink outline with the app screen inside; it runs off the bottom edge. */
const PHONE = { width: 1092, bezel: 26, radius: 150, top: 742, safe: 52 };

function html(frame, lang, shot) {
  const caption = frame[lang];
  const img = `data:image/png;base64,${shot.png.toString("base64")}`;
  const inner = PHONE.width - 2 * PHONE.bezel;
  const k = inner / VIEW.width;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${FONTS}
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:${W}px;height:${H}px;overflow:hidden;background:${frame.bg}}
    .cap{position:absolute;left:96px;right:96px;top:176px;font-family:"Display";font-size:128px;line-height:1.02;letter-spacing:-4px;color:${C.ink};text-wrap:balance}
    .sample{position:absolute;left:96px;top:${PHONE.top - 96}px;font-family:"Sans";font-size:44px;line-height:1.2;color:${C.ink2}}
    .phone{position:absolute;background:${C.ink}}
    .screen{position:relative;overflow:hidden;height:${H}px}
    .island{position:absolute;left:50%;transform:translateX(-50%);background:${C.ink};border-radius:999px;z-index:2}
  </style></head><body>
    <div class="cap">${caption}</div>
    ${frame.sample ? `<div class="sample">${SAMPLE[lang]}</div>` : ""}
    <div class="phone" style="top:${PHONE.top}px;left:${(W - PHONE.width) / 2}px;width:${PHONE.width}px;border-radius:${PHONE.radius}px;padding:${PHONE.bezel}px">
      <div class="screen" style="border-radius:${PHONE.radius - PHONE.bezel}px">
        <div class="island" style="width:${122 * k}px;height:${35 * k}px;top:${12 * k}px"></div>
        <img src="${img}" style="display:block;width:${inner}px;margin-top:${PHONE.safe * k}px" />
      </div>
    </div>
  </body></html>`;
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
