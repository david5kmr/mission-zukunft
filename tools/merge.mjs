#!/usr/bin/env node
// Führt Recherche-Dateien (JSON mit {firms, jobs}) mit dem Bestand in data/ zusammen,
// prüft Pflichtfelder, wirft abgelaufene Stellen raus
// und schreibt data.json für die App.
//
//   node tools/merge.mjs [recherche1.json recherche2.json ...]
//   node tools/merge.mjs --remove-firm liebherr-ehingen
// Recherche-Datei mit "replaceFirms": [ids] ersetzt alle Stellen dieser Firmen.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const D = p => path.join(root, "data", p);
const read = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };

const firms = read(D("firms.json"), {});
const jobs = read(D("jobs.json"), {});
const args = process.argv.slice(2);
const removed = new Set();

const i = args.indexOf("--remove-firm");
if (i >= 0) {
  const id = args.splice(i, 2)[1];
  delete firms[id];
  for (const [k, j] of Object.entries(jobs)) if (j.firmaId === id) { delete jobs[k]; removed.add(k); }
  removed.add("firm:" + id);
}

const slug = s => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
  .replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
const https = u => (typeof u === "string" && u.startsWith("https://")) ? u : null;
const problems = [];

for (const file of args) {
  const r = read(file, null);
  if (!r) { problems.push(`${file}: nicht lesbar`); continue; }
  // replaceFirms: diese Firmen wurden vollständig neu erfasst -> alte Stellen vorher entfernen
  for (const fid of r.replaceFirms || []) {
    const id = slug(fid);
    if (!(r.jobs || []).some(j => slug(j.firmaId) === id)) { problems.push(`replaceFirms ${id}: keine neuen Stellen, Bestand bleibt`); continue; }
    for (const [k, j] of Object.entries(jobs)) if (j.firmaId === id) { delete jobs[k]; removed.add(k); }
  }
  for (const f of r.firms || []) {
    if (!f.id || !f.name) { problems.push(`Firma ohne id/name in ${file}`); continue; }
    const id = slug(f.id);
    firms[id] = { name: f.name, branche: f.branche || "", ort: f.ort || "", adresse: f.adresse || "",
      lat: +f.lat || null, lng: +f.lng || null, karriereUrl: https(f.karriereUrl), kurz: f.kurz || "" };
  }
  for (const j of r.jobs || []) {
    if (!j.id || !j.titel || !j.firmaId) { problems.push(`Stelle ohne id/titel/firmaId in ${file}`); continue; }
    const id = slug(j.id);
    const gehalt = Array.isArray(j.gehalt) ? j.gehalt.map(n => (typeof n === "number" && n > 0 ? n : null)) : null;
    jobs[id] = { firmaId: slug(j.firmaId), titel: j.titel, art: j.art || "Ausbildung", bereich: j.bereich || "Sonstiges",
      beginn: j.beginn || "", dauer: j.dauer || "", schulabschluss: j.schulabschluss || "",
      gehalt: gehalt && gehalt.some(Boolean) ? gehalt : null, gehaltQuelle: j.gehaltQuelle || "",
      beschreibung: j.beschreibung || "", anforderungen: j.anforderungen || [], unterlagen: j.unterlagen || [],
      deadline: /^\d{4}-\d{2}-\d{2}$/.test(j.deadline || "") ? j.deadline : null, deadlineText: j.deadlineText || "",
      bewerbungsUrl: https(j.bewerbungsUrl) || https(j.quelleUrl), quelleUrl: https(j.quelleUrl), stand: j.stand || "" };
  }
}

// abgelaufene Fristen und Stellen ohne Firma entfernen
const d = new Date(); const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
for (const [k, j] of Object.entries(jobs)) {
  if (j.deadline && j.deadline < today) { delete jobs[k]; removed.add(k); }
  else if (!firms[j.firmaId]) { problems.push(`Stelle ${k}: Firma ${j.firmaId} fehlt`); delete jobs[k]; removed.add(k); }
}

fs.writeFileSync(D("firms.json"), JSON.stringify(firms, null, 1));
fs.writeFileSync(D("jobs.json"), JSON.stringify(jobs, null, 1));


const byB = {}; for (const j of Object.values(jobs)) byB[j.bereich] = (byB[j.bereich] || 0) + 1;
console.log(`Firmen: ${Object.keys(firms).length}  Stellen: ${Object.keys(jobs).length}  Entfernt: ${[...removed].filter(k => !k.startsWith("firm:") && !jobs[k]).length}`);
console.log("Bereiche:", byB);
if (problems.length) console.log("Hinweise:\n - " + problems.join("\n - "));

// Datendatei für die App (wird mit publish_files als data.json neben index.html hochgeladen)
// Einstufung A/B/C aus data/tiers.json ({id:{tier,mitarbeiter,tarif,grund,quelle}}) an die Firmen hängen
const tiers = read(D("tiers.json"), {});
const outFirms = Object.fromEntries(Object.entries(firms).map(([id, f]) => {
  const t = tiers[id];
  return [id, t ? { ...f, tier: t.tier, mitarbeiter: t.mitarbeiter, tarif: t.tarif, tierGrund: t.grund } : f];
}));
const untiered = Object.keys(firms).filter(id => !tiers[id]);
if (untiered.length) console.log(`Ohne Einstufung (${untiered.length}): ${untiered.join(", ")}`);
fs.writeFileSync(path.join(root, "docs", "data.json"), JSON.stringify({ stand: today, firms: outFirms, jobs }));
console.log(`data.json geschrieben (${Math.round(fs.statSync(path.join(root, "docs", "data.json")).size / 1024)} KB)`);
