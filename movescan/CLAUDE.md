@AGENTS.md

# Design rules (from the owner — binding)

The owner rejected two designs as looking "AI-generated" ("шрифты аишные, вообще не нравится").
Treat every visual decision with suspicion: if it is what a site generator would produce by default, it is wrong here.

## Never use these fonts
Instrument Serif, Geist / Geist Mono, Inter / Inter Tight, Space Grotesk, Fraunces, Playfair Display,
DM Sans / DM Serif, Manrope, Plus Jakarta Sans, Outfit, Sora, Satoshi, General Sans, Clash Display,
Cabinet Grotesk, Bricolage Grotesque, Poppins, Montserrat, Roboto. No serif display faces at all.

Current type: **Funnel Display** (headlines, big numbers) + **Funnel Sans** (UI, body) — see `src/app/fonts.ts`.
Changing it requires a side-by-side specimen on real Movescan copy (headline, lead, button, metric tiles),
shown to the owner before it goes into the code.

## Never use these patterns (generated-site tells)
- Serif or italic "accent" words inside a sans headline; a headline whose second half is greyed out.
- Gradient text, rainbow/conic glowing borders, glassmorphism cards, blurred colour blobs / auroras, film grain.
- Tiny UPPERCASE letter-spaced labels everywhere; eyebrow labels with a dot or line in front.
- Monospace "01 / 02 / 03" numerals as decoration.
- Ultra-thin (100–300 weight) giant numbers; light-grey thin body text.
- "Breathing" halos, floating cards, decorative motion that carries no meaning.

## How to work on design
1. Start from real references (Appllama, the owner's examples such as Ultrahuman / Oura), not from taste defaults.
   Show the references and describe the plan before building; don't burn Appllama credits needlessly.
2. Before claiming anything looks good, take screenshots (desktop 1440 and mobile 390) and critique them
   against this file. Say plainly what is still weak.
3. Motion must be calm and purposeful: count-ups for real numbers, gauges filling, step transitions.
   Always keep `prefers-reduced-motion` and no-JS fallbacks (final values visible).
4. Don't present a design as "trendy 2026" without evidence; show, don't assert.
