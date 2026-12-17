---
name: azubi-update
description: Aktualisiert die Ausbildungsplätze in der App "Mission Zukunft" (GitHub Pages, Repo mission-zukunft). Verwenden bei "/azubi-update", "aktualisiere die Ausbildungsplätze", "Firma X neu einlesen", "nimm Firma Y dazu", "wirf Firma Z raus", "check die Fristen".
---

# Azubi Finder aktualisieren

Die App liegt in `docs/` und wird über GitHub Pages ausgeliefert (https://david5kmr.github.io/mission-zukunft/).
Sie lädt ihre Stellen aus `docs/data.json`. Quelle der Wahrheit: `data/firms.json` und `data/jobs.json`;
`tools/merge.mjs` erzeugt daraus `docs/data.json`. Gemerkte Stellen liegen auf dem Handy des Nutzers
und bleiben bei jedem Update erhalten.

## Ablauf

1. **Was soll passieren?** Aus der Anfrage ableiten:
   - *Alles auffrischen*: jede Firma aus `data/firms.json` erneut prüfen (in Gruppen an Subagenten verteilen).
   - *Eine Firma neu einlesen / hinzufügen*: nur diese recherchieren.
   - *Firma entfernen*: `node tools/merge.mjs --remove-firm <id>`, dann Schritt 4.
   - *Nur Fristen prüfen*: `node tools/merge.mjs` (entfernt abgelaufene Stellen), dann Schritt 4.
2. **Recherchieren** (WebSearch + WebFetch / web-fetch-Agent, Karriereseite der Firma, ausbildung.de, azubiyo).
   Nicht die REST-API der Arbeitsagentur verwenden. Nichts erfinden: jede Stelle muss auf einer
   tatsächlich gelesenen Seite stehen. Gehalt fehlt → passender Tarif, `gehaltQuelle: "Tarif (Richtwert)"`.
   Beschreibung in eigenen, einfachen Worten (2–3 Sätze). Umkreis: ca. 30 km Fahrstrecke um Ehingen (Donau).
   Ergebnis als JSON in den Scratchpad schreiben, Format:
   `{"firms":[{id,name,branche,ort,adresse,lat,lng,karriereUrl,kurz}],
     "jobs":[{id,firmaId,titel,art,bereich,beginn,dauer,schulabschluss,gehalt:[€/Monat je Jahr],gehaltQuelle,
              beschreibung,anforderungen[],unterlagen[],deadline:"JJJJ-MM-TT"|null,deadlineText,bewerbungsUrl,quelleUrl,stand}]}`
   `bereich` ist einer von: Metall, Elektro, Kfz, IT, Büro, Bau, Handel, Logistik, Gesundheit, Sport, Labor, Gastro, Öffentlich.
   Wird eine Firma komplett neu eingelesen, vorher ihre alten Stellen mit `--remove-firm` entfernen, damit weggefallene Plätze verschwinden.
3. **Zusammenführen**: `node tools/merge.mjs <recherche.json ...>` – prüft Felder, entfernt abgelaufene Fristen,
   schreibt `data/firms.json`, `data/jobs.json` und `data.json`.
4. **Veröffentlichen**: `data/` und `docs/data.json` committen und auf `main` pushen. GitHub Pages ist
   nach ca. 1 Minute aktuell; Handys laden beim nächsten Öffnen die neuen Stellen.
5. Bei Änderungen an `docs/index.html` oder anderen App-Dateien die Cache-Version in `docs/sw.js` (`azubi-vN`) erhöhen.
6. **Kurz berichten** (Deutsch): wie viele Firmen/Stellen neu, geändert, entfernt.
