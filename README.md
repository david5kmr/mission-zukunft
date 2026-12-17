# Azubi Finder Ehingen

Handy-App (PWA) mit Ausbildungsplätzen im Umkreis von ca. 30 km um Ehingen (Donau).
Läuft ohne Konto; Merkliste und Bewerbungsstand bleiben auf dem Handy.

- App: `docs/` (wird über GitHub Pages ausgeliefert)
- Stellen: `data/firms.json`, `data/jobs.json` → `node tools/merge.mjs [recherche.json …]` erzeugt `docs/data.json`
- Aktualisieren: in Claude Code `/azubi-update` (siehe `.claude/skills/azubi-update/SKILL.md`), danach committen und pushen.
