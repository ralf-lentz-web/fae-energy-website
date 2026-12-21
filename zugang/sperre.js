// Sperre der Vorschau: erstes Skript im <head> jeder Seite. Ohne gespeicherten Zugang: Seite unsichtbar, weiter zur Zugangsseite.
(() => {
  const PRUEF = "4f970f2eaf54a2664b2e6f5ab53ca7154619ecd31b014a2cf9a59cbbf059cd27";
  let ok = false;
  try { const z = JSON.parse(localStorage.getItem("fae-website-vorschau") || "null"); ok = !!z && z.p === PRUEF && z.bis > Date.now(); } catch {}
  if (ok && "serviceWorker" in navigator) navigator.serviceWorker.register("/fae-energy-website/vorlader.js", { scope: "/fae-energy-website/" }).catch(() => {});
  if (!ok) {
    document.documentElement.style.visibility = "hidden";
    location.replace("/fae-energy-website/zugang/?ziel=" + encodeURIComponent(location.pathname + location.search + location.hash));
  }
})();
