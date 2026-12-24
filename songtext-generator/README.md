# Multi-LLM Songtext-Generator

Lokale Single-Page-App (React + Vite), die deutsche Songtexte blockweise über
mehrere KI-Modelle hinweg erzeugt — jeder Song-Block kann von Claude (Anthropic)
oder Gemini (Google) geschrieben werden. Ziel ist ein Text, der durch den
Modellwechsel und harte Strategie-Vorgaben weniger stereotyp ausfällt.

## Erste Schritte

### Voraussetzungen prüfen

```bash
node -v; git --version
```

Zwei Versionsnummern = alles da. Sonst: Node von [nodejs.org](https://nodejs.org)
(grüne LTS-Taste), Git bietet macOS beim ersten Aufruf selbst zum Installieren an.
Nach der Node-Installation das Terminal einmal schließen und neu öffnen.

### Einmalig einrichten

```bash
cd ~
git clone https://github.com/djsauber-tech/the-book-of-secret-knowledge.git
cd the-book-of-secret-knowledge
git checkout claude/multi-llm-songtext-generator-tjnpie
cd songtext-generator
npm install
```

Gibt `git clone` aus, der Ordner bestehe schon, ist er schon da — dann nur
hineinwechseln und mit `git pull` aktualisieren (siehe unten).

### API-Keys besorgen

Ohne mindestens einen Key kann die App nichts erzeugen.

| Anbieter | Wo | Format | Hinweis |
| --- | --- | --- | --- |
| Anthropic (Claude) | [console.anthropic.com](https://console.anthropic.com) → API Keys | `sk-ant-…` | Guthaben muss aufgeladen sein |
| Google (Gemini) | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | `AIza…` | mit Google-Konto anmelden |

Eingetragen werden sie in der App unter **SETTINGS**, danach pro Anbieter
**VERBINDUNG TESTEN** drücken. Erwartet wird `OK · Modell · Latenz`; andernfalls
steht der Grund im Klartext da (siehe *Erster Lauf und Fehlerdiagnose*).

Beide Keys braucht nur das Varianten-Duell. Mit einem Key läuft alles andere,
und die Kreuz-Kritik wird zur Selbstkritik — die Oberfläche weist darauf hin.

### Jedes Mal starten

```bash
cd ~/the-book-of-secret-knowledge/songtext-generator && npm run dev
```

Dann [localhost:5173](http://localhost:5173) im Browser. Das Terminal bleibt
offen, solange die App läuft; beendet wird mit `Strg+C`.

### Auf den neuesten Stand bringen

```bash
cd ~/the-book-of-secret-knowledge
git pull origin claude/multi-llm-songtext-generator-tjnpie
cd songtext-generator && npm install
```

Nötig, wenn hier neue Commits dazugekommen sind — ein Checkout von gestern
kennt die Änderungen von heute nicht.

### Was wo gespeichert wird

Keys und Songstand liegen im `localStorage` **des jeweiligen Browsers**, nicht
im Projekt und nicht auf einem Server. Sie wandern also nicht mit, wenn du den
Browser oder den Rechner wechselst, und ein geleerter Browser-Speicher nimmt
sie mit. Deshalb: den Projektstand regelmäßig über **.json** exportieren — der
Export enthält bewusst keine Keys und ist damit gefahrlos abzulegen.

## Start

```bash
npm install
npm run dev       # http://localhost:5173
npm run dev:lan   # zusätzlich im WLAN erreichbar (Handy, Tablet)
npm run build     # Produktions-Build nach dist/
npm run smoke     # Logik-Test ohne Netz: Prompts, Locks, Kritik, Silben, Export
npm run ui-check  # End-to-End im Browser, beide APIs gefälscht (siehe unten)
npm run diag-check # Fehlerdiagnose: gefälschte Fehlerantworten beider Anbieter
```

`ui-check` braucht einen laufenden `npm run dev` in einem zweiten Terminal und
einmalig `npx playwright install chromium`. Der Test fälscht beide Anbieter-
Antworten und prüft Streaming, Duell, Kritik, Silbenmaß und Export durch —
also alles außer den echten Endpunkten.

API-Keys werden im Settings-Panel eingetragen und liegen ausschließlich im
`localStorage` dieses Browsers. Sie gehen direkt an `api.anthropic.com` bzw.
`generativelanguage.googleapis.com` — es gibt kein Backend. Die App ist für den
**lokalen Betrieb** gedacht; nicht öffentlich deployen.

## Architektur

```
src/
  domain/          Fachwissen als Daten, keine UI, keine Netzwerkaufrufe
    strategies.js    die sechs Herangehensweisen + die drei Story-Pfade
    blockTypes.js    Block-Typen, Auto-Strategie-Zuweisung, Labels
    providers.js     welche Modelle pro Anbieter wählbar sind
  state/
    songReducer.js   reiner Reducer — einzige Stelle, die State verändert
    selectors.js     abgeleitete Werte (gelockter Kontext, Zeilenstatus …)
    persistence.js   localStorage für Song und Keys
    SongContext.jsx  Provider + Hooks
  services/
    promptBuilder.js Baut aus State + Block den Provider-neutralen Request
    generation.js    Orchestrierung: Request → Provider → Parsing → Action
    critique.js      Kreuz-Kritik: Prüfer-Wahl und JSON-Befunde
    syllables.js     Silbenheuristik und Metrik-Ableitung
    exporter.js      .txt- und .json-Export, Import mit Prüfung
    providers/
      http.js        Retry, Backoff, Abbruch, SSE-Reader (beide Anbieter)
      anthropic.js   Messages API, optional gestreamt
      gemini.js      generateContent, optional gestreamt
  components/        reine Darstellung, lösen nur Actions aus
```

Die Trennung ist bewusst streng: `promptBuilder` kennt keine HTTP-Details, die
Adapter kennen keine Songlogik, und die Komponenten kennen weder das eine noch
das andere. Ein neuer Anbieter braucht einen Eintrag in `domain/providers.js`
und ein Adapter-Modul mit der Signatur `(request, apiKey, options) => Promise<string>`.

### Datenfluss einer Generierung

```
Block + globaler State
  → buildRequest(state, block, mode)      … Prompt-Assembly
  → callProvider(request, keys)           … HTTP an Anthropic oder Google
  → parseFullResponse / parseLinePatch    … Aufräumen, Validieren
  → GENERATION_REPLACED / GENERATION_PATCHED
```

## Kernkonzepte

### Zeilen sind die Wahrheit

Ein Block hat keine Textspalte, sondern eine Liste von Zeilen
(`{ id, text, locked }`). Das Volltext-Textarea ist eine Projektion davon; beim
Tippen werden Zeilen positionsweise zurückgeschrieben, sodass Zeilen-Locks an
ihrer Position hängen bleiben. Das macht den Micro-Editor möglich, ohne einen
zweiten Zustand zu pflegen.

### Block-Lock = Kontext

Jeder Block hat eine Checkbox **Lock / Fertig**. Der Text jedes gelockten Blocks
geht bei *jedem* weiteren Aufruf als fester, unveränderbarer Kontext mit
(`FIXIERTER SONG-KONTEXT` im Prompt) — damit das Modell Bezüge herstellen kann,
statt jeden Block isoliert zu schreiben. Der Header jedes Blocks zeigt an,
welche Blöcke gerade als Kontext mitgehen.

### Zeilen-Lock = Micro-Edit

Innerhalb eines Blocks lässt sich jede Zeile einzeln locken. Sind sowohl
gelockte als auch freie Zeilen vorhanden, schaltet *Freie Zeilen generieren* auf
den Modus `lines`: Das Modell bekommt das nummerierte Zeilenraster mit den
gelockten Zeilen im Wortlaut und liefert ausschließlich `<nr>: <text>` für die
freien Nummern zurück. Antworten auf gelockte oder unbekannte Nummern werden
beim Parsen verworfen, und der Reducer schreibt grundsätzlich nie in eine
gelockte Zeile — der Lock hält also auf beiden Ebenen.

### Songwriting-Strategien

Die sechs Herangehensweisen liegen als Daten in `domain/strategies.js`. Jede hat
eine `directive` (geht wörtlich in den Prompt) und optionale `roleHints`, die je
nach Block-Rolle präzisieren — bei *Show, Don't Tell* etwa liefert eine Strophe
die Beweise und der Refrain das Urteil, aus derselben Strategie.

Pro Block gilt **AUTO** (Zuweisung nach Block-Typ aus `AUTO_STRATEGIES`) oder
manuelle Auswahl; der erste manuelle Klick schaltet automatisch auf manuell um.
Der Story-Pfad (Strategie 3) wird global gewählt, weil er den Aufbau des ganzen
Songs bestimmt; der Prompt leitet daraus die Rolle des einzelnen Blocks ab
(*Strophe 1 etabliert die Situation*, *Bridge zieht die Konsequenz* …).

Mit **Prompt prüfen** lässt sich der vollständige Payload vor dem Absenden
ansehen — System-Prompt, Vokabular-Pool, Story-Pfad, Strategien, gelockter
Kontext und Ausgabeformat.

## Design

Die Oberfläche folgt den Designregeln aus „Django – Design" (Farbpalette,
Schrift, Grundhaltung). Alle Farb- und Schriftwerte stehen in
`src/styles/theme.css` — der einzigen Datei, die Hex-Werte enthält; der Rest
des Stylesheets benutzt nur semantische Variablen.

**Grundhaltung** „kühl und aufgeräumt, aber mit Kante": die brutalistische
Struktur bleibt — keine abgerundeten Ecken (global erzwungen), keine weichen
Schatten, Monospace für Prompt-, Text- und Zeilenfelder.

**Signalfarbe.** Das warme Orange (`#d97d3a`) ist laut Regelwerk Signal- und
Warnfarbe und wird entsprechend sparsam eingesetzt: für die primäre Aktion und
für alles, was fixiert ist (gelockte Blöcke und Zeilen, aktive Strategien als
Kantenbalken). Ruhige Zustände — Beschriftungen, Fokusrahmen, Prompt-Vorschau,
die Erfolgsmeldung des Verbindungstests — tragen das helle Blaugrün. Eine
Oberfläche, die durchgehend in der Signalfarbe leuchtet, hat keine mehr.

**Zwei Töne sind abgeleitet, nicht aus der Palette**, und in `theme.css` als
solche markiert:

- Die Grundfläche (`#0f201f`) ist dunkler als der dunkelste Palettenton. Die
  Palette ist für Thumbnails gemacht: große Schrift, aus Entfernung gelesen.
  Gegen `#1a3a38` erreicht Beschriftung in 11 px nur rund 3,3:1. Gegen
  `#0f201f` liegen helles Blaugrün (4,5:1), Neutralgrau (4,8:1) und die
  Signalfarbe (5,6:1) über der Lesbarkeitsschwelle. Gleicher Farbton, nur
  dunkler — die Palettentöne selbst bleiben unangetastet.
- Ein Fehlerrot (`#e8453a`), das sich vom Rostrot der Palette unterscheiden
  lässt. Die Palette kennt keine Fehlerfarbe, und ein Fehler darf nicht
  aussehen wie ein Signal.

**Schrift:** Archivo (fette Grotesk, klare Kanten, kein Stencil). Die Regeln
lassen Roboto und Archivo offen — auf Roboto umzustellen heißt, in `theme.css`
eine Zeile zu ändern.

**Bewegung:** schneller Einstieg (0,4 s ease-out), dann steht es. Kein weiches
Fade. Wer im System reduzierte Bewegung eingestellt hat, bekommt keine.

## Varianten-Duell

*Varianten-Duell* lässt beide Modelle denselben Block schreiben — mit identischem
Prompt, identischem Kontext, identischen Strategien. Die Ergebnisse landen
**nicht** im Block, sondern nebeneinander daneben: übernommen wird per Klick,
ganz oder einzeln je Zeile. Der Vergleich ist der eigentliche Zweck der App,
deshalb entscheidet er sich sichtbar und nicht im Hintergrund.

Fällt ein Anbieter aus, bleibt die andere Variante brauchbar (`Promise.allSettled`);
der Fehler steht als Hinweis am Block.

## Kreuz-Kritik

*Kreuz-Kritik* schickt den fertigen Block an das **jeweils andere** Modell — mit
genau den Strategien, unter denen er geschrieben wurde. Der Prüfer schreibt
nichts um, sondern liefert JSON-Befunde: Zeilennummer, Schwere (`hart`/`weich`),
verletzte Strategie, Problem und ein konkreter Gegenvorschlag. Jeder Befund ist
einzeln annehmbar oder verwerfbar; eine Übernahme schreibt direkt in die Zeile
und legt vorher einen Schnappschuss ab.

Der Perspektivwechsel ist der Punkt: ein Modell erkennt die eigenen Reflexe
schlechter als die eines fremden. Ist nur ein Key hinterlegt, prüft das Modell
sich selbst — die UI kennzeichnet das als Selbstkritik, statt es zu verschweigen.

## Silben und Metrik

Der Zeilen-Editor zeigt je Zeile die Silbenzahl. Sobald Zeilen gelockt sind,
leitet sich daraus ein Zielmaß ab (Median der gelockten Zeilen), Ausreißer von
mehr als einer Silbe werden rot markiert — und der Prompt bekommt eine Zahl
(`Zielwert 10`) statt der weichen Ansage „passend zur Metrik".

Die Zählung ist eine **Heuristik** über Vokalgruppen und Diphthonge, kein
Aussprachewörterbuch. Für Songzeilen trägt das; bei Fremdwörtern und Eigennamen
kann sie danebenliegen. Die Tooltips sagen „geschätzt" dazu.

## Robustheit

- **Abbrechen**: jeder laufende Block hat einen eigenen `AbortController`,
  der Abbruch-Button steht neben dem Generieren-Button. Ein Abbruch ist kein
  Fehler und hinterlässt keinen Fehlerzustand.
- **Retry**: 429, 5xx und Netzwerkaussetzer werden bis zu viermal wiederholt,
  mit exponentiellem Backoff plus Jitter. `Retry-After` des Anbieters gewinnt.
  Die Wartezeit steht als Hinweis am Block.
- **Streaming**: beide Anbieter über SSE, die Ausgabe läuft live mit und wird
  erst am Ende in Zeilen zerlegt.
- **Verlauf**: jeder Modell-Lauf legt vorher einen Schnappschuss ab (max. 20 je
  Block). Wiederherstellen ist ein normaler Zustandswechsel und wird selbst
  wieder als Schnappschuss abgelegt — man kann sich also nicht aussperren.
- **Export**: `.txt` für den Songtext, `.json` für den Projektstand. Der
  JSON-Export enthält **keine API-Keys** und keine laufbezogenen Daten
  (Varianten, Kritik, Verlauf); der Import prüft Kennung und Version, bevor er
  den Zustand ersetzt.

## Erster Lauf und Fehlerdiagnose

Im Settings-Panel steht pro Anbieter ein **Verbindung testen**-Knopf. Er macht
einen minimalen echten Aufruf (ein Token) und meldet entweder `OK · Modell ·
Latenz` oder den Grund im Klartext. Genau ein Versuch, ohne Retry — bei einem
Test will niemand fünfzehn Sekunden auf ausgereizte Wiederholungen warten.

Die vier Fälle, an denen ein erster Lauf üblicherweise scheitert, sind
übersetzt — samt nächstem Schritt statt nackter Statuszeile:

| Was passiert ist | Woran man es erkennt |
|---|---|
| Key wird abgelehnt | 401, `authentication_error`, oder Googles `API key not valid` |
| Vom Browser blockiert | Anfrage geht gar nicht erst raus — CORS, Adblocker, Firmen-Proxy |
| Modellname unbekannt | 404 / `not_found` — passiert nach jeder Modell-Umbenennung |
| Guthaben bzw. Kontingent | `credit balance`, `quota` — bewusst getrennt vom Rate-Limit (429) |

Dieselbe Übersetzung liegt unter der Fehlerleiste jedes Blocks, damit ein
Fehler mitten im Schreiben genauso lesbar ist wie im Test.

Die Klassifizierung sitzt in `services/diagnostics.js` und arbeitet auf dem
Antwortkörper, den die Transportschicht am Fehler mitführt — nicht auf
Textvergleichen der Fehlermeldung. `npm run smoke` prüft sie gegen die echten
Nutzlasten beider Anbieter.

## Vom Handy aus benutzen

Ein iPhone oder Android-Gerät kann die App nicht selbst starten — dort läuft
kein Node. Zwei Wege führen trotzdem hin.

**Im eigenen WLAN**, ohne irgendetwas zu veröffentlichen:

```bash
npm run dev:lan
```

Vite nennt dann neben `Local:` auch eine `Network:`-Adresse wie
`http://192.168.1.42:5173/`. Diese im Handy-Browser öffnen, während Rechner und
Handy im selben WLAN sind und das Terminal offen bleibt. Dabei ist der
Dev-Server für jedes Gerät im Netz erreichbar — im Heimnetz unkritisch, in
einem fremden WLAN besser nicht.

**Als gehostete Seite.** Die App ist reines Browser-JavaScript ohne Backend,
`npm run build` erzeugt in `dist/` eine statische Seite, die jeder Webspace
ausliefern kann. `base` steht auf `'./'`, der Build läuft deshalb auch unter
einem Unterpfad wie `https://name.github.io/repo/`.

Zwei Dinge dabei im Blick behalten:

- Die Keys liegen im `localStorage` des jeweiligen Browsers, nicht auf dem
  Server — eine gehostete Seite gibt also keinen Key an Dritte weiter. Wer die
  Seite öffnet, braucht eigene Keys. Trotzdem ist eine öffentlich auffindbare
  Seite, in die man API-Keys tippt, kein schönes Muster: besser mit
  Zugriffsschutz hosten (Netlify, Cloudflare Pages und Vercel können das).
- iOS Safari räumt `localStorage` einer Seite auf, die sieben Tage nicht
  besucht wurde. Keys und Songstand können dort also verschwinden. Den
  Projektstand regelmäßig als `.json` exportieren.

**Nicht möglich** ist der Betrieb als Claude-Artifact: solche Seiten laufen in
einer Sandbox, die `fetch` zu fremden Hosts blockiert — die App käme weder an
Anthropic noch an Google.
