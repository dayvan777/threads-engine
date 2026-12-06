# App Store metadata

Primary localisation **de-DE**, secondary **en-GB**. Source: ASO research (patterns §9), adjusted to what the app ships
today (the PDF export is live, so it is named). Limits checked with the snippet at the end: title ≤ 30, subtitle ≤ 30,
keywords ≤ 100 including commas, promotional text ≤ 170, description ≤ 4000.

Rules for every field: no ratings, reviews, awards, user counts, "Nr. 1" claims or server-location claims. "KI" at most
once in the whole listing: the value is the m³ and the van, not the AI. du-form, no exclamation marks.

Screenshots: `node store/screenshots.js <demo web export> [outDir] [de,en]` (see the header of that file), seven frames
at 1320 × 2868 per language.

## de-DE

**Name (23)**

```
Movescan: Umzugsrechner
```

**Untertitel (30)**

```
Möbel filmen, Kubikmeter sehen
```

**Keywords (98)**

```
umzug,umzugskarton,umzugskosten,transporter,umzugshelfer,umzugsplaner,volumen,umziehen,lkw,kartons
```

No word from the name or subtitle repeats here. German compounds are not split by the store, so "umzug" is listed even
though "Umzugsrechner" is in the name.

**Werbetext (≤ 170)**

```
Film deine Wohnung einmal durch und sieh, wie viele Kubikmeter es sind und ob ein Transporter 3,5 t reicht. Kostenlos, ohne Anmeldung.
```

**Beschreibung**

```
Wie viel Umzug steckt in deiner Wohnung? Film einmal durch alle Räume. Movescan zählt die Möbel und rechnet aus, wie viele Kubikmeter es sind und welches Fahrzeug passt.

So geht's
1. Wohnung filmen: einmal langsam durch jeden Raum, meist 1–2 Minuten.
2. Movescan erkennt Möbel und Kartons auf den Bildern.
3. Du bekommst dein Ergebnis und kannst jedes Teil anpassen.

Was du bekommst
– Umzugsvolumen in m³ und Gewicht in kg
– Welches Fahrzeug passt: PKW, Transporter 3,5 t oder LKW 7,5 t, mit Auslastung der Ladefläche
– Kubikmeter für jeden Raum einzeln
– Wie viele Helfer und wie viele Stunden ungefähr
– Einen Preisrahmen für Deutschland, mit der Rechnung dahinter
– Eine Inventarliste nach Räumen, die du bearbeiten, als Bild teilen und als PDF verschicken kannst

Ehrlich gesagt
Alle Werte sind Schätzungen aus deinen Bildern, keine verbindlichen Angebote. Prüf die Liste kurz, bevor du sie an Helfer oder eine Umzugsfirma schickst.

Deine Daten
Das Video bleibt auf deinem Handy. Nur einzelne Bilder werden zur Analyse an einen KI-Anbieter übertragen und nach 24 Stunden gelöscht. Keine Anmeldung nötig. Details in der Datenschutzerklärung.
```

The data paragraph mirrors the in-app copy (`src/lib/i18n/de.ts`: consent, privacy, FAQ). Keep it in sync if the flow
changes.

**Screenshot-Texte**

| # | Datei | Text | Bild |
|---|---|---|---|
| 1 | 01-umzug | Film deine Wohnung. Wir rechnen den Rest. | Mein Umzug: 11,6 m³, beladener Transporter, 73 %, Preisrahmen |
| 2 | 02-filmen | Raum antippen, weiterfilmen · „Beispielbilder“ | Kamera bei 0:42 mit Raum-Chips (Beispielzimmer) |
| 3 | 03-zaehlen | Einmal filmen. Wir zählen. · „Beispielbilder“ | Analyse: die Einzelbilder, Zeit, getaggte Räume |
| 4 | 04-inventar | Jedes Teil prüfen und anpassen | Inventar mit Filtern, Steppern und Summenleiste |
| 5 | 05-preis | Helfer, Stunden, Preisrahmen | „So rechnen wir“ über Mein Umzug |
| 6 | 06-plan | Alles bis zum Umzugstag | „Bis zum Umzug“: gescannt, prüfen, Helfer, Umzugstag |
| 7 | 07-teilen | Als Bild teilen oder als PDF | Teilen: Bild, Story, PDF-Liste |

Shots 2 and 3 show rendered example rooms, not a real flat, and say so on the frame („Beispielbilder“ / "Sample
images"). The camera in shot 2 is the web demo's stand-in (a still of the example living room); replace it with a
simulator or device capture once one exists.

## en-GB

**Name (27)**

```
Movescan: Moving Calculator
```

**Subtitle (30)**

```
Film your home, get the volume
```

**Keywords (100)**

```
move,van,boxes,cubic,meter,inventory,removals,movers,relocation,packing,estimate,furniture,truck,cbm
```

**Promotional text (≤ 170)**

```
Film your flat once and see how many cubic metres you're moving and whether a 3.5 t van is enough. Free, no sign-up.
```

**Description**

```
How much move is in your flat? Film one walk through every room. Movescan counts the furniture and works out how many cubic metres you're moving and which vehicle fits.

How it works
1. Film your flat: walk slowly through each room, usually 1–2 minutes.
2. Movescan spots furniture and boxes in the frames.
3. You get your result and can adjust every item.

What you get
– Moving volume in m³ and weight in kg
– Which vehicle fits: car, 3.5 t van or 7.5 t truck, with how full the load space is
– Cubic metres for each room
– Roughly how many helpers and how many hours
– A price range for Germany, with the maths shown
– A room-by-room inventory you can edit, share as an image and send as a PDF

To be honest
All values are estimates from your photos, not binding quotes. Check the list before you send it to helpers or a removals company.

Your data
The video stays on your phone. Only single frames are sent to an AI provider for analysis and deleted after 24 hours. No sign-up needed. Details in the privacy policy.
```

**Screenshot captions**

| # | File | Caption |
|---|---|---|
| 1 | 01-umzug | Film your flat. We work out the rest. |
| 2 | 02-filmen | Tap the room, keep filming · "Sample images" |
| 3 | 03-zaehlen | Film once. We count. · "Sample images" |
| 4 | 04-inventar | Check and adjust every item |
| 5 | 05-preis | Helpers, hours, price range |
| 6 | 06-plan | Everything until moving day |
| 7 | 07-teilen | Share an image or a PDF |

## Before upload

- Every number in the screenshots comes from the demo scan (`?demo=result`): 11,6 m³, 40 Teile, 802 kg, 73 %,
  3 Helfer, ≈ 3,5 h, 430–700 €. They match `computeTotals` and `priceGuideDE`.
- Check in App Store Connect whether a second size class (1206 × 2622) is required; the master set is 1320 × 2868.
- Run captions and copy past a native speaker for tone.

## Length check

```sh
node -e '
const f = require("fs").readFileSync("store/metadata.md", "utf8");
const blocks = [...f.matchAll(/\*\*([^*]+)\*\*\n\n```\n([\s\S]*?)\n```/g)];
for (const [, k, v] of blocks) console.log(String([...v].length).padStart(5), k);
'
```
