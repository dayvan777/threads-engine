# Deal Trainer — Verhandlungstrainer (Konzept-Prototyp)

Sprach-Rollenspiel für Vermittler: Der Nutzer telefoniert per Stimme (oder Text) mit einem KI-Gegenüber,
das eigene, verdeckte Interessen hat. Danach gibt es eine Auswertung nach sechs Kriterien,
eine bessere Formulierung für den schwächsten Satz und die Auflösung, was das Gegenüber wirklich wollte.

Unabhängiger Prototyp, kein offizielles DEAL111-Produkt. Alle Personen und Firmen in den Szenarien sind erfunden.

## Was drin ist

- **3 Szenarien:** skeptischer Hersteller (Provisionsvereinbarung bekommen), Einkäuferin in Dubai (Käufer qualifizieren), Umgehungsversuch (Provision verteidigen).
- **3 Schwierigkeitsstufen.** In „Leicht“ gibt es Tipps während des Gesprächs.
- **Live-Anzeigen:** Vertrauen, Abschlusschance, Stimmung des Gegenübers.
- **Stimme:** Spracheingabe und Sprachausgabe über den Browser (Chrome, Edge, Safari). Tippen geht immer.
- **Sprachen:** Deutsch, Englisch, Russisch.
- **KI:** Claude API (`claude-opus-5-5`). Gesprächsrunden mit niedrigem Aufwand für schnelle Antworten, Auswertung mit mittlerem.

## Lokal starten

```bash
npm install
export ANTHROPIC_API_KEY=...   # Claude-API-Schlüssel aus console.anthropic.com
npm run dev                    # http://localhost:3111
```

Ohne Schlüssel: `npm run mock` startet einen Demo-Modus mit Platzhalter-Antworten (nur zum Testen der Oberfläche).

UI-Test (Server im Demo-Modus muss laufen): `NODE_PATH=$(npm root -g) npm test`

## Auf Vercel veröffentlichen

1. Diesen Ordner als Projekt importieren (Root Directory: `deal-trainer`).
2. Unter *Settings → Environment Variables* `ANTHROPIC_API_KEY` setzen.
3. Deploy. Die Funktionen in `api/` laufen serverseitig; der Schlüssel erreicht nie den Browser.

## Aufbau

| Datei | Inhalt |
|---|---|
| `lib/scenarios.js` | Szenarien: öffentliche Texte pro Sprache + verdecktes Briefing des Gegenübers |
| `lib/coach.js` | Claude-Aufrufe: Gesprächsrunde und Auswertung (strukturierte JSON-Ausgabe) |
| `lib/handlers.js` | Gemeinsame Request-Handler, Fehlerbehandlung |
| `api/*.js` | Vercel-Funktionen |
| `server.js` | Lokaler Server mit denselben Handlern |
| `public/` | Oberfläche (ohne Build, ohne externe Abhängigkeiten) |

## Grenzen des Prototyps

- Keine Anmeldung, keine Begrenzung der Aufrufe pro Nutzer: vor einem öffentlichen Start ein Limit einbauen.
- Gespräche werden nicht gespeichert.
- Die Sprachqualität hängt von den Stimmen des Browsers ab; für Produktion wäre eine echte TTS-/Realtime-Sprach-API der nächste Schritt.
