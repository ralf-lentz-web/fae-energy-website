// Zugangsseite: prüft das Passwort im Browser (PBKDF2) und merkt sich den Zugang 30 Tage.
(() => {
  const SALZ = "f4e7c2a19b3d5e60718293a4b5c6d7e8", RUNDEN = 600000, PRUEF = "4f970f2eaf54a2664b2e6f5ab53ca7154619ecd31b014a2cf9a59cbbf059cd27", SCHLUESSEL = "fae-website-vorschau", TAGE = 30, PRE = "/fae-energy-website";
  const form = document.getElementById("zugang"), feld = document.getElementById("passwort"), fehler = document.getElementById("fehler"), knopf = form.querySelector("button");
  const ziel = (() => { const z = new URLSearchParams(location.search).get("ziel") || PRE + "/"; return z.startsWith(PRE + "/") && !z.startsWith(PRE + "/zugang") ? z : PRE + "/"; })();
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); fehler.textContent = ""; knopf.disabled = true;
    try {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey("raw", enc.encode(feld.value), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SALZ), iterations: RUNDEN }, key, 256);
      if (hex(bits) === PRUEF) {
        try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ p: PRUEF, bis: Date.now() + TAGE * 864e5 })); } catch {}
        // Vorlader vor dem ersten Seitenaufruf anmelden, dann holt er die Filmbilder schon beim ersten Besuch voraus
        try { if ("serviceWorker" in navigator) { await navigator.serviceWorker.register(PRE + "/vorlader.js", { scope: PRE + "/" });
          await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 3000))]); } } catch {}
        location.replace(ziel); return;
      }
      fehler.textContent = "Das Passwort stimmt nicht."; feld.select();
    } catch { fehler.textContent = "Der Browser konnte das Passwort nicht prüfen."; }
    knopf.disabled = false;
  });
})();
