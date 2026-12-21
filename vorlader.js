// Vorlader der Vorschau (nur GitHub-Vorschau, nicht im Original): holt alle Bilder eines Scroll-Films voraus.
const PRE = "/fae-energy-website/", SPEICHER = "bilder-20261221013443", PARALLEL = 12;
const RE = /^(.*)\/(\d{3,4})\.(avif|jpg|webp)$/;
let karte = null;
const karteDa = fetch(PRE + "zugang/bilder.json").then((r) => r.json()).then((k) => (karte = k)).catch(() => (karte = {}));
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(karteDa); });
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("bilder-") && k !== SPEICHER) await caches.delete(k);
  await self.clients.claim();
})()));
let ablage = null; const speicher = () => (ablage ??= caches.open(SPEICHER));
const laufend = new Map(), ordner = new Map(); let aktiv = 0, allesFertig = null, fertigMelden = null;
const adresse = (o, i) => { const e = typeof o.k.e === "string" ? o.k.e : o.k.e[i]; return e ? self.registration.scope + o.dir + "/" + String(i).padStart(o.k.w, "0") + "." + e : null; };
function holen(u) {
  if (laufend.has(u)) return laufend.get(u);
  const p = (async () => { const s = await speicher(); if (await s.match(u)) return;
    const r = await fetch(u); if (r.ok) await s.put(u, r); })().catch(() => {});
  laufend.set(u, p); p.finally(() => laufend.delete(u)); return p;
}
function reihe(o, i) {   // ab der angefragten Stelle vorwärts, dann rückwärts
  const n = o.k.n, r = [];
  for (let j = i; j < n; j++) if (!o.fertig.has(j)) r.push(j);
  for (let j = i - 1; j >= 0; j--) if (!o.fertig.has(j)) r.push(j);
  o.liste = r; o.stelle = i;
}
function anstossen(dir, i) {
  let o = ordner.get(dir);
  if (!o) { const k = karte[dir]; if (!k) return; o = { dir, k, fertig: new Set(), liste: [], stelle: i, zeit: 0 }; ordner.set(dir, o); reihe(o, i); }
  else if (Math.abs(i - o.stelle) > 24) reihe(o, i);
  o.zeit = performance.now(); pumpen();
}
function naechste() {
  const alle = [...ordner.values()].filter((o) => o.liste.length).sort((a, b) => b.zeit - a.zeit);
  for (const o of alle) { while (o.liste.length) { const j = o.liste.shift(); if (o.fertig.has(j)) continue; o.fertig.add(j); const u = adresse(o, j); if (u) return u; } }
  return null;
}
function pumpen() {
  while (aktiv < PARALLEL) { const u = naechste(); if (!u) break; aktiv++; holen(u).finally(() => { aktiv--; pumpen(); }); }
  if (!aktiv && fertigMelden) { fertigMelden(); fertigMelden = null; allesFertig = null; }
}
self.addEventListener("fetch", (e) => {
  const u = e.request.url; if (e.request.method !== "GET" || !u.startsWith(self.registration.scope)) return;
  const m = u.slice(self.registration.scope.length).split(/[?#]/)[0].match(RE); if (!m) return;
  e.respondWith((async () => {
    if (!karte) await karteDa;
    if (karte[m[1]]) { anstossen(m[1], +m[2]);
      // Startseite: Mit dem Tunnel gleich den Drohnenflug im selben Satz mitholen (danach, Tunnel zuerst)
      const t = m[1].match(/^hero\/tunnel\/(.+)$/); if (t && karte["hero/drohne/" + t[1]] && !ordner.has("hero/drohne/" + t[1])) { anstossen("hero/drohne/" + t[1], 0); ordner.get("hero/drohne/" + t[1]).zeit = 0; } if (!allesFertig) allesFertig = new Promise((r) => (fertigMelden = r)); }
    const s = await speicher(); const sauber = u.split(/[?#]/)[0];
    let r = await s.match(sauber); if (r) return r;
    if (laufend.has(sauber)) { await laufend.get(sauber); r = await s.match(sauber); if (r) return r; }
    const netz = await fetch(e.request); if (netz.ok) s.put(sauber, netz.clone()).catch(() => {}); return netz;
  })());
  if (allesFertig) e.waitUntil(allesFertig);
});
