/* Coach Tikismikis — app web instalable. Datos en Supabase; análisis y sincronización en la función "coach". */
(() => {
const SUPA_URL = "https://iglbakcgsahqmoepkoyc.supabase.co";
const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlnbGJha2Nnc2FocW1vZXBrb3ljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5Mjc0NzAsImV4cCI6MjExMDUwMzQ3MH0.XENiPTNHvEWkva0agvbGRHrbmGGKt40dEQ8ZTgNMWz4";
const VAPID = "BJJQBXNoM0RiUnLaiZx4BxfKxSCGfNpkIIH_PTa-48WnvwrwTADD_mzZ1dJOuUkXvBCDKbndtNUaIZKFNEfvPDA";
const FN = SUPA_URL + "/functions/v1/coach";
const VERSION = "1.25.1";

const sb = supabase.createClient(SUPA_URL, SUPA_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "coach-auth" } });
const $ = (s, e = document) => e.querySelector(s);
const root = $("#root");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const DAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"], MON = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const pd = d => { const [y, m, dd] = d.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, dd); };
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const hrs = m => { const r = /(\d+)h(\d+)/.exec(m || ""); return r ? (+r[1]) + (+r[2]) / 60 : 0; };
const fmtH = h => Math.floor(h) + " h " + String(Math.round((h % 1) * 60)).padStart(2, "0");
const nf = n => Math.round(n).toLocaleString("es-ES");
const dec = (n, d = 2) => (+n).toFixed(d).replace(".", ",");
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const store = { get(k, f) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch { return f; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);
// Android/Chrome ofrece su propio aviso de instalación: lo guardamos para lanzarlo desde un botón.
let installEvt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; const b = document.getElementById("inst"); if (b) b.hidden = false; });
const standalone = window.navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

const S = Object.assign({ rides: [], weeks: {}, plan: null, profile: null, strength: [], other: [] }, store.get("coach-cache", {}));
let session = null, tab = store.get("coach-tab", "semana"), channel = null;

const ICON = {
  semana: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><rect x="5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="7" width="3" height="11" rx="1"/><rect x="16" y="4" width="3" height="14" rx="1"/></svg>',
  salidas: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="16.5" r="3.6"/><circle cx="19" cy="16.5" r="3.6"/><path d="M5 16.5L8.6 9h7.6L19 16.5"/><path d="M8.6 9l3.6 7.5 4-7.5"/><path d="M7 6h3.4M16.2 9l-1-3.2h2.6"/><circle cx="12.2" cy="16.5" r=".9" fill="currentColor"/></svg>',
  trophy: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4.5v1.5A3 3 0 0 0 7.5 10.5M17 6h2.5v1.5a3 3 0 0 1-3 3"/><path d="M12 14v3.5M8.5 20.5h7M9.5 20.5l.8-3h3.4l.8 3"/></svg>',
  grupeta: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.4.2 4 1.7 4.5 4.4"/></svg>',
  plan: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M9 14l2 2 4-4"/></svg>',
  share: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.3 15.4A8 8 0 1 1 18 6.7"/><path d="M19.6 3.4v4.9h-4.9"/></svg>',
  chev: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  run: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="14.5" cy="4.2" r="1.9"/><path d="M7.5 21.5l2.8-5.2 3 2.2-.6 3"/><path d="M10.3 16.3l1.4-5.1"/><path d="M5.5 11l3.2-2.6 3.6.3 2.2 3.4 3.5.9"/></svg>',
  hike: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="1.9"/><path d="M9.6 8.3l-1.6 6.2 3 2.5.8 4.5"/><path d="M8 14.5L6.2 21"/><path d="M9.6 8.3l3.3 3 2.4.6"/><path d="M17.5 9.5L19 21.5"/><path d="M9 8.6L6.5 7.4 5 11.5l2.5.9"/></svg>',
  dumbbell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/></svg>',
  lock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  alert: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.5M12 17.2v.1"/></svg>',
  upload: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  invite: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"/></svg>',
  mic: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
};

/* ---------- Puerta: instalación y acceso ---------- */

/* ---------- Fondo de entrada con la foto del club ----------
   La primera vez: foto con escudo y lema; el lema se desvanece, el escudo sube y se hace pequeño,
   la cámara se acerca a la grupeta y aparece el contenido. Las siguientes veces, directamente el final. */
const HERO = { ar: 1100 / 2311, logo: { x: 372 / 1193, y: 175 / 2506, w: 450 / 1193 }, riders: 0.718, zoom: 1.35 };
function heroHTML() {
  return `<div class="hero-bg" id="hero" aria-hidden="true"><img class="hb-img" id="hb-clean" src="img/bg.jpg" alt=""><img class="hb-img" id="hb-full" src="img/splash.jpg" alt=""><div class="hb-shade" id="hb-shade"></div><img class="hb-logo" id="hb-logo" src="img/shield.png" alt=""></div>`;
}
function heroGeom() {
  const vw = innerWidth, vh = innerHeight, Hd = Math.max(vh, vw / HERO.ar), Wd = Hd * HERO.ar, left = (vw - Wd) / 2, top = (vh - Hd) / 2;
  const s = HERO.zoom, ty = Math.min(0, vh * 0.34 - top - s * HERO.riders * Hd);
  const lw = Math.min(96, vw * 0.24), st = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--st")) || 0;
  return { Wd, Hd, left, top, end: `translateY(${ty}px) scale(${s})`,
    logoStart: { l: left + HERO.logo.x * Wd, t: top + HERO.logo.y * Hd, w: HERO.logo.w * Wd },
    logoEnd: { l: (vw - lw) / 2, t: Math.max(st, 20) + 18, w: lw } };
}
function heroPlace(g, final) {
  for (const id of ["hb-clean", "hb-full"]) Object.assign($("#" + id).style, { width: g.Wd + "px", height: g.Hd + "px", left: g.left + "px", top: g.top + "px", transform: final ? g.end : "none" });
  const L = final ? g.logoEnd : g.logoStart;
  Object.assign($("#hb-logo").style, { left: L.l + "px", top: L.t + "px", width: L.w + "px" });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function heroRun(content) {
  const g = heroGeom(), full = $("#hb-full"), logo = $("#hb-logo"), shade = $("#hb-shade");
  const first = !store.get("coach-splash", 0) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const end = () => { heroPlace(heroGeom(), true); full.style.opacity = 0; logo.style.opacity = 1; shade.style.opacity = 1; content.style.opacity = 1; content.style.transform = "none"; };
  if (!first) { end(); return; }
  store.set("coach-splash", 1);
  heroPlace(g, false);
  full.style.opacity = 1; logo.style.opacity = 0; shade.style.opacity = 0; content.style.opacity = 0; content.style.transform = "translateY(24px)";
  let skipped = false; const hero = $("#hero");
  const skip = () => { skipped = true; hero.getAnimations({ subtree: true }).forEach(a => a.finish()); content.getAnimations().forEach(a => a.finish()); end(); };
  root.addEventListener("pointerdown", skip, { once: true });
  const E = "cubic-bezier(.65,0,.35,1)";
  await Promise.all([full, $("#hb-clean")].map(el => el.animate([{ opacity: 0, transform: "scale(1.08)" }, { opacity: 1, transform: "none" }], { duration: 1400, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" }).finished)).catch(() => {});
  if (skipped) return;
  await sleep(1300); if (skipped) return;
  // El escudo real tapa al de la foto; la foto pasa a la versión sin escudo ni lema.
  logo.style.opacity = 1;
  full.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: "forwards" });
  await sleep(250); if (skipped) return;
  const a = [];
  for (const el of [full, $("#hb-clean")]) a.push(el.animate([{ transform: "none" }, { transform: g.end }], { duration: 1700, easing: E, fill: "forwards" }));
  a.push(logo.animate([{ left: g.logoStart.l + "px", top: g.logoStart.t + "px", width: g.logoStart.w + "px" }, { left: g.logoEnd.l + "px", top: g.logoEnd.t + "px", width: g.logoEnd.w + "px" }], { duration: 1300, easing: E, fill: "forwards" }));
  a.push(shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 300, fill: "forwards" }));
  a.push(content.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 1100, easing: "cubic-bezier(.2,.7,.2,1)", fill: "forwards" }));
  await Promise.all(a.map(x => x.finished)).catch(() => {});
  if (!skipped) { root.removeEventListener("pointerdown", skip); end(); hero.getAnimations({ subtree: true }).forEach(x => x.cancel()); content.getAnimations().forEach(x => x.cancel()); }
}
addEventListener("orientationchange", () => setTimeout(() => { if ($("#hero")) heroPlace(heroGeom(), true); }, 300));

function showInstall() {
  root.innerHTML = heroHTML() + `<div class="gate hero" id="gc">
    <div><span class="beta">Beta</span><h1 style="margin-top:10px">Instala tu coach</h1><p style="margin-top:8px">Añádelo a la pantalla de inicio: se abrirá como una app, a pantalla completa y con avisos cuando termines una salida.</p></div>
    ${isAndroid ? `<button class="btn primary block" id="inst" ${installEvt ? "" : "hidden"}>Instalar la app</button>
    <div class="card"><ol class="steps">
      <li><span class="n">1</span><p>En <strong>Chrome</strong>, pulsa el menú <strong>⋮</strong> arriba a la derecha.</p></li>
      <li><span class="n">2</span><p>Elige <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</p></li>
      <li><span class="n">3</span><p>Confirma con <strong>Instalar</strong> y abre <strong>Coach</strong> desde tu pantalla de inicio.</p></li>
    </ol></div>` : `<div class="card"><ol class="steps">
      <li><span class="n">1</span><p>Pulsa <strong>Compartir</strong> ${ICON.share} en la barra de Safari.</p></li>
      <li><span class="n">2</span><p>Elige <strong>Añadir a pantalla de inicio</strong> ${ICON.plus}.</p></li>
      <li><span class="n">3</span><p>Pulsa <strong>Añadir</strong> y abre <strong>Coach</strong> desde tu pantalla de inicio.</p></li>
    </ol></div>`}
    <button class="link" id="skip">Seguir en el navegador</button>
  </div>`;
  $("#skip").onclick = () => { store.set("coach-skip-install", 1); showLogin(); };
  const ib = $("#inst");
  if (ib) ib.onclick = async () => { if (!installEvt) return; installEvt.prompt(); const r = await installEvt.userChoice.catch(() => null); installEvt = null; ib.hidden = true; if (r?.outcome === "accepted") toast("Listo: abre Coach desde tu pantalla de inicio"); };
  heroRun($("#gc"));
}

function showLogin(step = "email", email = store.get("coach-email", "")) {
  if (step === "email") {
    root.innerHTML = heroHTML() + `<div class="gate hero" id="gc">
      <h1 class="sr">Coach Tikismikis</h1>
      <div class="row" style="gap:10px;align-items:center"><span class="beta">Beta</span><p>Tu coach: cada salida, su lectura y tu semana.</p></div>
      <form class="card" id="f" novalidate>
        <label for="email">Tu email</label>
        <input id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="tu@email.com" value="${esc(email)}" required>
        <p class="err" id="err" role="alert"></p>
        <button class="btn primary block" id="go" type="submit">Enviarme un código</button>
        <p style="font-size:13px">Te llega un código por email. Sin contraseñas.</p>
      </form>
    </div>`;
    const f = $("#f"), inp = $("#email"), err = $("#err"), go = $("#go");
    heroRun($("#gc"));
    inp.oninput = () => (err.textContent = "");
    f.onsubmit = async e => {
      e.preventDefault();
      const v = inp.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { err.textContent = "Escribe un email válido."; inp.focus(); return; }
      go.disabled = true; go.textContent = "Enviando…";
      const { error } = await sb.auth.signInWithOtp({ email: v, options: { shouldCreateUser: true } });
      if (error) { go.disabled = false; go.textContent = "Enviarme un código"; err.textContent = /rate|seconds/i.test(error.message) ? "Espera un minuto antes de pedir otro código." : /database|saving new user|not_invited/i.test(error.message) ? "Este email no tiene invitación. El coach es solo para el grupo de pruebas: pídele acceso a Manu." : "No se pudo enviar el código. Revisa el email e inténtalo de nuevo."; return; }
      store.set("coach-email", v); store.set("coach-otp-at", Date.now());
      showLogin("code", v);
    };
    return;
  }
  root.innerHTML = `<div class="gate">
    <div class="brand"><img class="logo" src="icons/icon-192.png" alt=""><span class="beta">Beta</span></div>
    <div><h1>Revisa tu correo</h1><p style="margin-top:8px">Te hemos enviado un código a <strong style="color:#fff">${esc(email)}</strong>.</p></div>
    <form class="card" id="f" novalidate>
      <label for="code">Código del email</label>
      <input id="code" class="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="8" placeholder="········">
      <p class="err" id="err" role="alert"></p>
      <button class="btn primary block" id="go" type="submit">Entrar</button>
    </form>
    <div class="row between"><button class="link" id="change">Cambiar email</button><button class="link" id="resend"></button></div>
  </div>`;
  const inp = $("#code"), err = $("#err"), go = $("#go"), resend = $("#resend");
  setTimeout(() => inp.focus(), 300);
  const tick = () => { const left = 60 - Math.floor((Date.now() - store.get("coach-otp-at", 0)) / 1000); resend.disabled = left > 0; resend.textContent = left > 0 ? `Reenviar en ${left} s` : "Reenviar código"; if (left > 0) setTimeout(tick, 1000); };
  tick();
  const verify = async () => {
    const t = inp.value.replace(/\D/g, "");
    if (t.length < 6) { err.textContent = "Escribe el código completo del email."; return; }
    go.disabled = true; go.textContent = "Comprobando…";
    const { error } = await sb.auth.verifyOtp({ email, token: t, type: "email" });
    if (error) { go.disabled = false; go.textContent = "Entrar"; err.textContent = "Ese código no vale: revísalo o pide uno nuevo (caduca en una hora y solo sirve el último)."; inp.select(); return; }
  };
  inp.oninput = () => { err.textContent = ""; inp.value = inp.value.replace(/\D/g, "").slice(0, 8); if (inp.value.length === 8) verify(); };
  $("#f").onsubmit = e => { e.preventDefault(); verify(); };
  $("#change").onclick = () => showLogin("email", email);
  resend.onclick = async () => { resend.disabled = true; await sb.auth.signInWithOtp({ email }); store.set("coach-otp-at", Date.now()); tick(); toast("Código reenviado"); };
}

function showNoAccess() {
  root.innerHTML = `<div class="gate"><img class="logo" src="icons/icon-192.png" alt="">
    <div><h1>Aún no tienes acceso</h1><p style="margin-top:8px">Tu cuenta está creada, pero el coach todavía no está activado para ti. Pídeselo a Manu y vuelve a entrar.</p></div>
    <button class="btn ghost block" id="out">Salir</button></div>`;
  $("#out").onclick = () => sb.auth.signOut();
}

/* ---------- Bienvenida, ficha y conexión con intervals.icu ---------- */
const WSTEPS = [
  { t: "Tú", sub: "Lo básico para que el coach te conozca.", f: [
    { k: "nombre", l: "¿Cómo te llamas?", type: "text", ph: "Nombre", req: 1 },
    { k: "edad", l: "Edad", type: "num", ph: "años", half: 1 },
    { k: "peso", l: "Peso", type: "num", ph: "kg", half: 1 },
    { k: "anos_bici", l: "¿Cuánto llevas en bici?", type: "chips", o: ["Menos de 1 año", "1-3 años", "3-10 años", "Más de 10"] },
    { k: "lesiones", l: "Lesiones o molestias que deba tener en cuenta", type: "area", ph: "Ej.: rodilla derecha si fuerzo mucho. Déjalo vacío si nada." },
  ] },
  { t: "Tu bici y tus datos", sub: "Si no sabes algún dato, déjalo: el coach lo saca de tus salidas.", f: [
    { k: "bici", l: "¿Qué bici usas más?", type: "chips", o: ["Carretera", "MTB", "Gravel", "Varias"] },
    { k: "potenciometro", l: "¿Tienes potenciómetro?", type: "chips", o: ["Sí", "No"] },
    { k: "ftp", l: "FTP", type: "num", ph: "W", half: 1 },
    { k: "fcmax", l: "FC máxima", type: "num", ph: "ppm", half: 1 },
    { k: "fuerza", l: "¿Haces fuerza?", type: "chips", o: ["No", "A veces", "1 vez/semana", "2 o más/semana"] },
  ] },
  { t: "Tu objetivo y tu vida", sub: "Con esto decide qué toca en cada hueco.", f: [
    { k: "objetivo", l: "¿Qué quieres conseguir?", type: "area", ph: "Ej.: aguantar con la grupeta del sábado sin quedarme en las subidas.", req: 1 },
    { k: "prueba", l: "¿Alguna prueba en el horizonte?", type: "text", ph: "Opcional" },
    { k: "fecha_prueba", l: "Fecha de la prueba", type: "date" },
    { k: "dias", l: "Días que sueles salir", type: "multi", o: ["L", "M", "X", "J", "V", "S", "D"] },
    { k: "horas", l: "Horas a la semana, más o menos", type: "num", ph: "h" },
    { k: "disponibilidad", l: "Tu disponibilidad", type: "chips", o: ["Fija", "Variable", "Imprevisible"] },
    { k: "grupo", l: "¿Cómo sueles salir?", type: "chips", o: ["Solo", "En grupo", "Mitad y mitad"] },
  ] },
];
let W = null;
function wField(x) {
  const v = W[x.k];
  if (x.type === "chips" || x.type === "multi") {
    const sel = x.type === "multi" ? (v || []) : [v];
    return `<div class="field w"><span class="lab">${x.l}</span><div class="chips" data-k="${x.k}" data-multi="${x.type === "multi" ? 1 : ""}">${x.o.map(o => `<button type="button" class="chip ${sel.includes(o) ? "on" : ""}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>`;
  }
  if (x.type === "area") return `<label class="field w"><span class="lab">${x.l}</span><textarea data-k="${x.k}" rows="3" placeholder="${esc(x.ph || "")}">${esc(v || "")}</textarea></label>`;
  const t = x.type === "num" ? `type="text" inputmode="decimal"` : x.type === "date" ? `type="date"` : `type="text" autocapitalize="words"`;
  return `<label class="field w ${x.half ? "half" : ""}"><span class="lab">${x.l}</span><input ${t} data-k="${x.k}" value="${esc(v ?? "")}" placeholder="${esc(x.ph || "")}"></label>`;
}
function showWelcome(i = 0, editing = false) {
  if (!W) W = Object.assign({ nombre: S.profile?.name || "" }, S.profile?.context?.answers ? fromAnswers(S.profile.context.answers) : {}, store.get("coach-ficha", {}));
  const st = WSTEPS[i], last = i === WSTEPS.length - 1;
  const intro = i === 0 && !editing ? `<div><span class="beta" style="margin-bottom:10px;display:inline-block">Versión beta</span><h1>Bienvenido al coach</h1><p style="margin-top:8px">Tres pantallas sobre ti y luego conectamos tus salidas. Te lleva dos minutos.</p></div>` : `<div><p class="eyebrow" style="color:rgba(255,255,255,.6)">Paso ${i + 1} de ${WSTEPS.length + (editing ? 0 : 1)}</p><h1>${st.t}</h1><p style="margin-top:6px">${st.sub}</p></div>`;
  root.innerHTML = `<div class="gate wel">
    <div class="dots">${[...WSTEPS, ...(editing ? [] : [0])].map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</div>
    ${intro}
    ${i === 0 && !editing ? `<p class="eyebrow" style="color:rgba(255,255,255,.6)">Paso 1 de ${WSTEPS.length + 1} · ${st.t}</p>` : ""}
    <form class="card" id="wf" novalidate><div class="wgrid">${st.f.map(wField).join("")}</div><p class="err" id="werr" role="alert"></p></form>
    <div class="row" style="gap:10px">${i > 0 ? `<button class="btn ghost" id="wback" type="button">Atrás</button>` : editing ? `<button class="btn ghost" id="wcancel" type="button">Cancelar</button>` : ""}<button class="btn primary" id="wnext" type="button" style="flex:1">${last ? (editing ? "Guardar ficha" : "Guardar y seguir") : "Siguiente"}</button></div>
  </div>`;
  const f = $("#wf");
  const save = () => store.set("coach-ficha", W);
  f.addEventListener("input", e => { const k = e.target.dataset.k; if (k) { W[k] = e.target.value; save(); } });
  f.addEventListener("click", e => {
    const c = e.target.closest(".chip"); if (!c) return;
    const box = c.parentElement, k = box.dataset.k;
    if (box.dataset.multi) { const a = new Set(W[k] || []); a.has(c.dataset.v) ? a.delete(c.dataset.v) : a.add(c.dataset.v); W[k] = WSTEPS.flatMap(s => s.f).find(x => x.k === k).o.filter(o => a.has(o)); c.classList.toggle("on"); }
    else { W[k] = W[k] === c.dataset.v ? "" : c.dataset.v; box.querySelectorAll(".chip").forEach(b => b.classList.toggle("on", b.dataset.v === W[k])); }
    save();
  });
  const back = $("#wback"); if (back) back.onclick = () => showWelcome(i - 1, editing);
  const cancel = $("#wcancel"); if (cancel) cancel.onclick = () => { W = null; entered = false; enter(); };
  $("#wnext").onclick = async () => {
    const miss = st.f.find(x => x.req && !String(W[x.k] || "").trim());
    if (miss) { $("#werr").textContent = "Falta: " + miss.l.replace(/^¿|\?$/g, "").toLowerCase() + "."; return; }
    if (!last) { showWelcome(i + 1, editing); $(".gate").scrollTop = 0; return; }
    const b = $("#wnext"); b.disabled = true; b.textContent = "Guardando…";
    const res = await callFn("profile", toAnswers(W));
    if (!res.ok) { b.disabled = false; b.textContent = "Reintentar"; $("#werr").textContent = res.error === "red" ? "Sin conexión. No pierdes nada: vuelve a intentarlo." : "No se pudo guardar ahora. Inténtalo otra vez."; return; }
    store.del("coach-ficha"); W = null;
    try { await loadAll(); } catch {}
    if (editing || S.profile?.intervals_connected) { entered = false; enter(); toast("Ficha guardada"); } else showConnect();
  };
}
function toAnswers(w) {
  const n = x => { const v = parseFloat(String(x || "").replace(",", ".")); return isFinite(v) && v > 0 ? v : null; };
  return { nombre: w.nombre, edad: n(w.edad), peso: n(w.peso), anos_bici: w.anos_bici, bici: w.bici, potenciometro: w.potenciometro === "Sí", ftp: n(w.ftp), fcmax: n(w.fcmax),
    objetivo: w.objetivo, prueba: w.prueba, fecha_prueba: w.fecha_prueba, dias: (w.dias || []).join(", "), horas: n(w.horas), disponibilidad: w.disponibilidad, grupo: w.grupo, lesiones: w.lesiones, fuerza: w.fuerza };
}
function fromAnswers(a) {
  return { ...a, potenciometro: a.potenciometro ? "Sí" : "No", dias: a.dias ? String(a.dias).split(/,\s*/).filter(Boolean) : [], edad: a.edad ?? "", peso: a.peso ?? "", ftp: a.ftp ?? "", fcmax: a.fcmax ?? "", horas: a.horas ?? "" };
}

let pollT = null;
function showConnect() {
  root.innerHTML = `<div class="gate wel">
    <div class="dots">${[...WSTEPS, 0].map(() => `<i class="on"></i>`).join("")}</div>
    <div><p class="eyebrow" style="color:rgba(255,255,255,.6)">Último paso</p><h1>Conecta tus salidas</h1>
    <p style="margin-top:8px">El coach lee tus salidas de <strong style="color:#fff">intervals.icu</strong>, una web gratuita que recoge lo que graba tu Garmin, Karoo, Wahoo o Strava.</p></div>
    <section class="card"><ol class="steps">
      <li><span class="n">1</span><span>¿No tienes cuenta? Créala gratis en intervals.icu y conecta allí tu dispositivo o Strava. <a href="https://intervals.icu" target="_blank" rel="noopener" style="color:var(--mint)">Abrir intervals.icu</a></span></li>
      <li><span class="n">2</span><span>Pulsa <strong style="color:#fff">Conectar</strong> y acepta el permiso. Solo lee tus actividades y tu forma, y guarda en tu calendario la fuerza que registres aquí.</span></li>
      <li><span class="n">3</span><span>Vuelve a esta app: el coach importa tus últimas 8 semanas para conocerte.</span></li>
    </ol></section>
    <p class="err" id="cerr" role="alert"></p>
    <button class="btn primary block" id="cgo">Conectar intervals.icu</button>
    <button class="link" id="clater" style="align-self:center">Ahora no</button>
  </div>`;
  $("#cgo").onclick = () => startConnect($("#cgo"));
  $("#clater").onclick = () => { store.set("coach-connect-later", Date.now()); entered = false; enter(); };
  watchConnected();
}
async function startConnect(btn) {
  btn.disabled = true; const t = btn.textContent; btn.textContent = "Abriendo…";
  const res = await callFn("oauth_start");
  if (!res.ok) { btn.disabled = false; btn.textContent = t; const e = $("#cerr"); if (e) e.textContent = "No se pudo abrir la conexión. Inténtalo otra vez."; else toast("No se pudo abrir la conexión."); return; }
  store.set("coach-oauth-at", Date.now());
  watchConnected();
  location.href = res.url;
}
// En el iPhone, intervals.icu se abre en una hoja de Safari aparte; la app sigue aquí y comprueba cuándo queda conectada.
function watchConnected() {
  clearInterval(pollT);
  const t0 = Date.now();
  pollT = setInterval(async () => {
    if (Date.now() - t0 > 15 * 60e3) { clearInterval(pollT); return; }
    if (document.visibilityState !== "visible" || !session) return;
    const { data } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
    if (data?.intervals_connected) { clearInterval(pollT); S.profile = data; saveCache(); showConnected(data); }
  }, 3000);
}
function showConnected(p) {
  root.innerHTML = `<div class="gate wel" style="justify-content:center;text-align:center;align-items:center">
    <div class="okmark">${ICON.check || "✓"}</div>
    <div><h1>¡Conectado!</h1><p style="margin-top:8px">Estoy importando tus últimas 8 semanas. En unos minutos verás tu semana y tus salidas.</p></div>
    <button class="btn primary block" id="cin">Entrar</button></div>`;
  $("#cin").onclick = () => { entered = false; enter(); };
}
// Vuelta desde intervals.icu (?code=…&state=…). Puede abrirse en Safari, sin sesión: el servidor reconoce al ciclista por el state.
async function handleOAuthReturn() {
  const q = new URLSearchParams(location.search);
  if (!q.get("state") || !(q.get("code") || q.get("error"))) return false;
  const code = q.get("code"), state = q.get("state");
  history.replaceState(null, "", location.pathname);
  root.innerHTML = `<div class="gate wel" style="justify-content:center;text-align:center;align-items:center"><img class="logo" src="icons/icon-192.png" alt=""><h1>Conectando…</h1></div>`;
  let res = { ok: false, error: "cancelado" };
  if (code) {
    try { const r = await fetch(`${FN}?a=oauth_callback`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPA_KEY }, body: JSON.stringify({ code, state }) }); res = await r.json(); }
    catch { res = { ok: false, error: "red" }; }
  }
  const { data } = await sb.auth.getSession();
  const inApp = !!data.session;
  const msg = res.ok
    ? `<h1>¡Conectado!</h1><p style="margin-top:8px">${res.athlete ? `Hola, ${esc(res.athlete.split(" ")[0])}. ` : ""}${inApp ? "Ya puedes seguir." : "Ya puedes cerrar esta ventana y volver a la app del coach."}</p>`
    : `<h1>No se ha conectado</h1><p style="margin-top:8px">${{ cancelado: "Has cancelado el permiso.", caducado: "El enlace ha caducado.", red: "Sin conexión." }[res.error] || "Algo ha fallado."} Vuelve a la app y pulsa Conectar otra vez.</p>`;
  root.innerHTML = `<div class="gate wel" style="justify-content:center;text-align:center;align-items:center"><div class="okmark ${res.ok ? "" : "bad"}">${res.ok ? "✓" : "!"}</div><div>${msg}</div>${inApp ? `<button class="btn primary block" id="cin">${res.ok ? "Entrar" : "Volver"}</button>` : ""}</div>`;
  if (inApp) $("#cin").onclick = () => { session = data.session; entered = true; enter(); };
  return true;
}
function importCard() {
  const p = S.profile; if (!p) return "";
  if (!p.intervals_connected) return `<section class="card"><h3>Conecta tus salidas</h3><p class="muted">Sin intervals.icu el coach no ve lo que haces en la bici.</p><button class="btn primary" data-connect>Conectar intervals.icu</button></section>`;
  if (p.import_status === "importando") return `<section class="card"><h3>Importando tu historial…</h3><p class="muted">Estoy leyendo tus últimas 8 semanas para ajustar tu objetivo. Tarda unos minutos.</p></section>`;
  if (p.import_status === "error") return `<section class="card"><h3>No pude importar tu historial</h3><p class="muted">Lo reintentaré. Tus salidas nuevas sí llegarán.</p></section>`;
  return "";
}

/* ---------- Datos ---------- */
function saveCache() { store.set("coach-cache", { rides: S.rides, weeks: S.weeks, plan: S.plan, profile: S.profile, strength: S.strength, other: S.other }); }
async function loadAll() {
  const uid = session.user.id;
  const [p, r, w, pl, st, av, ot] = await Promise.all([
    sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
    sb.from("rides").select("id,date,title,status,metrics,climbs,insights,plan,intervals_url,feedback,analysis").order("date", { ascending: false }).limit(120),
    sb.from("weeks").select("*").order("week_start", { ascending: true }),
    sb.from("plans").select("data,updated_at").maybeSingle(),
    sb.from("strength_sessions").select("*").order("date", { ascending: false }).limit(120),
    sb.from("availability").select("*").gte("week_start", iso(new Date(Date.now() - 70 * 864e5))),
    sb.from("other_activities").select("id,date,start_time,kind,title,moving_s,distance_m,elev_m,load,manual,from_app,rpe,note").order("date", { ascending: false }).limit(120),
  ]);
  if (p.error || r.error) throw p.error || r.error;
  sb.from("ride_chats").select("ride_id,questions").then(({ data }) => { if (!data) return; S.chatted = new Set(data.filter(x => x.questions > 0).map(x => x.ride_id)); if (tab === "salidas" && $("#content") && !location.hash) render(); });
  S.profile = p.data; S.rides = r.data || []; S.weeks = {}; (w.data || []).forEach(x => (S.weeks[x.week_start] = x)); S.plan = pl.data?.data || null; S.strength = st.data || []; S.other = ot?.data || []; S.avail = {}; (av?.data || []).forEach(x => (S.avail[x.week_start] = x));
  saveCache();
  pauseCheck();
}
// «Coach en pausa»: el servidor dice si Claude no responde. No bloquea la carga.
function pauseCheck() {
  callFn("status").then(j => { if (!j?.ok) return; const was = !!S.paused; S.paused = !!j.paused; if (was !== S.paused) render(); }).catch(() => {});
}
const CLOCK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg>';
function subscribe() {
  if (channel) sb.removeChannel(channel);
  const uid = session.user.id;
  let t = null;
  const later = () => { clearTimeout(t); t = setTimeout(async () => { try { await loadAll(); render(); } catch {} }, 400); };
  channel = sb.channel("coach-" + uid)
    .on("postgres_changes", { event: "*", schema: "public", table: "rides", filter: "user_id=eq." + uid }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "weeks", filter: "user_id=eq." + uid }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "plans", filter: "user_id=eq." + uid }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "strength_sessions", filter: "user_id=eq." + uid }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "other_activities", filter: "user_id=eq." + uid }, later)
    .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: "id=eq." + uid }, later)
    .subscribe();
}
async function callFn(action, body) {
  const { data } = await sb.auth.getSession();
  const tok = data.session?.access_token;
  const base = ["community", "share", "admin", "seen", "view"].includes(action) ? SUPA_URL + "/functions/v1/social" : ["replan", "broadcast", "workout_push", "workout_remove"].includes(action) ? SUPA_URL + "/functions/v1/planner" : action.startsWith("club_") ? SUPA_URL + "/functions/v1/club" : action.startsWith("cweek_") ? SUPA_URL + "/functions/v1/clubweek" : action.startsWith("talk") ? SUPA_URL + "/functions/v1/talk" : action.startsWith("other_") ? SUPA_URL + "/functions/v1/other" : FN;
  const r = await fetch(`${base}?a=${action}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok, apikey: SUPA_KEY }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({ ok: false, error: "red" }));
  return j;
}

/* ---------- Lógica de semana ---------- */
function target() { return Object.assign({ load: 500, rides: 3, min_rides: 2, long_min_h: 2.5, long_min_kj: 1300, quality_if: 0.85, strength: 1 }, S.profile?.context?.week_target || {}); }
const LEG_ZONES = ["cuadriceps", "isquios", "gluteos", "gemelos", "aductores", "tibiales"];
const legsLevel = x => Math.max(0, ...LEG_ZONES.map(k => (x.zones || {})[k] || 0));
const isLong = r => { const m = r.metrics || {}, t = target(); return hrs(m.moving) >= t.long_min_h || (m.kj || 0) >= t.long_min_kj; };
const isHard = r => { const m = r.metrics || {}; return (m.if || 0) >= 0.82 || (m.load || 0) >= 150; };
const isQuality = r => { const m = r.metrics || {}; return (m.if || 0) >= target().quality_if && hrs(m.moving) >= 0.75; };
// Carrera y senderismo (v1.18): llegan de intervals solo como resumen; suman carga, no son salidas.
const OTH = { run: "Carrera", hike: "Senderismo" };
// Icono por tipo de actividad (v1.19.1): mismo icono y color en Salidas y en el calendario.
const BIKE_IC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="16.5" r="3.6"/><circle cx="19" cy="16.5" r="3.6"/><path d="M5 16.5L8.6 9h7.6L19 16.5"/><path d="M8.6 9l3.6 7.5 4-7.5"/><path d="M7 6h3.4M16.2 9l-1-3.2h2.6"/></svg>';
const tyIc = k => `<span class="tyi ty-${k}" role="img" aria-label="${{ bike: "Bici", run: "Carrera", hike: "Senderismo", gym: "Fuerza" }[k]}">${k === "bike" ? BIKE_IC : k === "gym" ? ICON.dumbbell : ICON[k]}</span>`;
const othIn = (a, b) => (S.other || []).filter(x => { const d = pd(x.date); return d >= a && d < b; });
const othLoad = k => { const a = pd(k), b = new Date(a); b.setDate(b.getDate() + 7); return othIn(a, b).reduce((s, x) => s + (Number(x.load) || 0), 0); };
const othMeta = x => [x.moving_s ? (x.moving_s < 3600 ? Math.round(x.moving_s / 60) + " min" : fmtH(x.moving_s / 3600)) : null, x.distance_m ? dec(x.distance_m / 1000, 1) + " km" : null, x.elev_m ? Math.round(x.elev_m) + " m" : null, x.manual ? "a mano" : null].filter(Boolean).join(" · ");
function weekState() {
  const t = target(), mon = monday(today()), key = iso(mon), end = new Date(mon); end.setDate(end.getDate() + 7);
  const inW = S.rides.filter(r => { const d = pd(r.date); return d >= mon && d < end; });
  const load = inW.reduce((a, r) => a + (r.metrics?.load || 0), 0), h = inW.reduce((a, r) => a + hrs(r.metrics?.moving), 0);
  const left = 6 - ((today().getDay() + 6) % 7);
  const strW = (S.strength || []).filter(x => { const d = pd(x.date); return d >= mon && d < end; });
  const othW = othIn(mon, end), oLoad = othW.reduce((a, x) => a + (Number(x.load) || 0), 0);
  return { key, mon, inW, strW, othW, oLoad, load, h, pct: Math.round((load + oLoad) / t.load * 100), long: inW.some(isLong), quality: inW.some(isQuality), left, t };
}
function nextAdvice(w) {
  const s = [...S.rides].sort((a, b) => b.date.localeCompare(a.date)), last = s[0], prev = s[1], out = [];
  const recentLegs = (S.strength || []).find(x => Math.round((today() - pd(x.date)) / 864e5) <= 1 && legsLevel(x) >= 2);
  if (recentLegs) out.push({ warn: 1, t: `Trabajaste piernas en fuerza ${pd(recentLegs.date).getTime() === today().getTime() ? "hoy" : "ayer"}. Nada de series ni calidad en bici hasta pasado mañana: rodaje suave o descanso.` });
  if (!w.strW.length && w.left <= 3 && target().strength > 0) out.push({ t: "Esta semana aún no has hecho fuerza. Una sesión corta de piernas y core suma, lejos de tu día de calidad." });
  if (!last) return out;
  const since = Math.round((today() - pd(last.date)) / 864e5), tsb = last.metrics?.fitness?.tsb;
  const twoHard = prev && isHard(last) && isHard(prev) && Math.round((pd(last.date) - pd(prev.date)) / 864e5) <= 1;
  if (since <= 1 && twoHard) out.push({ warn: 1, t: "Llevas dos días seguidos con carga. Descansa hoy o rueda muy suave menos de 1 h 30." });
  else if (since <= 1 && isHard(last)) out.push({ warn: 1, t: `La última salida fue exigente (IF ${dec(last.metrics.if)}). Deja un día suave o de descanso antes de la siguiente dura.` });
  if (!w.long) out.push({ t: "Falta la tirada larga: guarda el primer hueco de 3 h o más para ella, suave y comiendo desde el minuto 30." });
  if (!w.quality && (tsb === undefined || tsb > -15) && !(since <= 1 && isHard(last))) out.push({ t: "Falta la sesión de calidad. Hazla un día que llegues fresco, nunca justo después de un día duro." });
  if (w.inW.length < w.t.min_rides) out.push({ t: `Mínimo viable: ${w.t.min_rides} salidas esta semana, aunque sean cortas. Llevas ${w.inW.length}.` });
  if (w.pct >= 100) out.push({ t: "Objetivo de carga cumplido. Lo que añadas, que sea suave." });
  else if (w.left === 0 && w.pct < 70) out.push({ t: "La semana se queda corta. No la compenses de golpe: la constancia rinde más." });
  if (tsb !== undefined && tsb <= -20) out.push({ warn: 1, t: `Tu forma está en ${tsb}: vas muy cargado. Prioriza descanso.` });
  return out;
}

/* ---------- Vistas ---------- */
// ---------- Entrenos estructurados ----------
// El coach los manda como bloques en % del FTP. Aquí se dibujan, se listan y se convierten en un .FIT de entreno.
const ZN = p => (p < 56 ? 1 : p < 76 ? 2 : p < 91 ? 3 : p < 106 ? 4 : 5);
const woFtp = () => Number(S.profile?.context?.athlete?.ftp) || 200;
const woW = p => Math.round(woFtp() * p / 100);
const woHr = p => { const mx = Number(S.profile?.context?.athlete?.max_hr); if (!mx) return ""; const r = [[0, .68], [.68, .78], [.78, .86], [.86, .93], [.93, 1]][ZN(p) - 1]; return r[0] ? `${Math.round(mx * r[0])}–${Math.round(mx * r[1])} ppm` : `< ${Math.round(mx * r[1])} ppm`; };
const woFlat = e => (e?.bloques || []).flatMap(b => (b.repetir ? Array.from({ length: b.repetir }, () => b.bloques).flat() : [b]));
const woMin = e => woFlat(e).reduce((a, b) => a + b.min, 0);
const woDur = m => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + String(Math.round(m % 60)).padStart(2, "0") : ""}` : `${Math.round(m)} min`);
const woRange = b => (b.pct[0] === b.pct[1] ? `${woW(b.pct[0])} W` : b.rampa ? `${woW(b.pct[0])} → ${woW(b.pct[1])} W` : `${woW(b.pct[0])}–${woW(b.pct[1])} W`);
function woChart(e, mini) {
  const max = 120, ftpLine = mini ? "" : `<span class="ftp" style="bottom:${100 / max * 100}%"><span>FTP ${woFtp()} W</span></span>`;
  return `<div class="wo${mini ? " mini" : ""}" role="img" aria-label="Sesión de ${woDur(woMin(e))} por bloques">${woFlat(e).map(b => { const p = (b.pct[0] + b.pct[1]) / 2; return `<i style="flex:${b.min} 0 0;height:${Math.max(8, Math.round(p / max * 100))}%;background:var(--z${ZN(p)})"></i>`; }).join("")}${ftpLine}</div>`;
}
function woKey(e) {
  const r = (e?.bloques || []).find(b => b.repetir);
  if (!r) return "";
  const s = r.bloques.reduce((a, b) => (b.pct[1] > a.pct[1] ? b : a), r.bloques[0]);
  return `${r.repetir}×${String(s.min).replace(".", ",")} min a <b>${woW(s.pct[0])}–${woW(s.pct[1])} W</b>`;
}
function woMeta(e) {
  const load = Math.round(woFlat(e).reduce((a, b) => { const f = (b.pct[0] + b.pct[1]) / 200; return a + b.min / 60 * f * f * 100; }, 0));
  const k = woKey(e);
  return `<div class="wmeta"><span><b>${woDur(woMin(e))}</b></span><span>carga ≈ <b>${load}</b></span>${k ? `<span>${k}</span>` : ""}</div>`;
}
function woList(e) {
  const row = (b, ind) => { const p = (b.pct[0] + b.pct[1]) / 2, hr = woHr(p);
    return `<li${ind ? ' class="ind"' : ""}><span class="zc" style="background:var(--z${ZN(p)})"></span><span><span class="tt">${esc(b.nombre || "Bloque")}</span><br><span class="tg">${woRange(b)}${hr ? " · " + hr : ""}</span></span><span class="du">${String(b.min).replace(".", ",")}′</span></li>`; };
  return `<ul class="wsteps">${(e?.bloques || []).map(b => (b.repetir ? `<li class="rep">${b.repetir} veces</li>${b.bloques.map(x => row(x, 1)).join("")}` : row(b))).join("")}</ul>`;
}
function woAxis(e) { const t = Math.round(woMin(e)); return `<div class="woax"><span>0′</span><span>${Math.round(t / 3)}′</span><span>${Math.round(2 * t / 3)}′</span><span>${t}′</span></div>`; }
// s = { date, tipo, entreno, icu_event, week }
function woActions(s) {
  const ref = `data-wd="${s.date}"${s.week ? ` data-wk="${s.week}"` : ""}`;
  return `<button class="btn primary block wshare" data-woshare ${ref}>${ICON.share}Enviar al ciclocomputador</button>` + (s.icu_event?.id
    ? `<div class="wsent"><span class="ck">✓</span><span>En tu calendario de intervals.icu. Llegará a tu ciclocomputador si lo tienes sincronizado con intervals. <button class="link inline" data-woicu="off" ${ref}>Quitar</button></span></div>`
    : S.profile?.intervals_connected ? `<p class="muted small wcal">¿Tu ciclocomputador se sincroniza con intervals.icu? <button class="link inline" data-woicu="on" ${ref}>Ponla en tu calendario</button></p>` : "");
}
// Busca una sesión con entreno por fecha: el plan vigente o un día del plan semanal.
function woFind(date) {
  if (S.plan?.date === date && S.plan.entreno) return { date, tipo: S.plan.tipo, entreno: S.plan.entreno, icu_event: S.plan.icu_event, detalle: S.plan.resumen };
  for (const [wk, av] of Object.entries(S.avail || {})) { const d = av.plan?.dias?.find(x => x.fecha === date && x.entreno); if (d) return { date, tipo: d.tipo, entreno: d.entreno, icu_event: d.icu_event, detalle: d.detalle, week: wk }; }
  return null;
}
function woDetail(s) {
  const d = pd(s.date);
  return `<header><p class="eyebrow">${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} · ${woDur(woMin(s.entreno))}</p><h1>${esc(s.tipo)}</h1></header>
  <section class="card">${woChart(s.entreno)}${woAxis(s.entreno)}${woMeta(s.entreno)}${s.detalle ? `<p class="muted small" style="margin-top:8px">${md(s.detalle)}</p>` : ""}${woList(s.entreno)}<div style="margin-top:14px">${woActions(s)}</div></section>`;
}

// .FIT de entreno (file_id + workout + workout_step), escrito a mano para no cargar el SDK de Garmin.
function woFIT(e, name) {
  const bytes = [], u8 = v => bytes.push(v & 255), u16 = v => { u8(v); u8(v >> 8); }, u32 = v => { u16(v & 65535); u16(v >>> 16); };
  const str = (s, n) => { const b = new TextEncoder().encode(s || ""); for (let i = 0; i < n; i++) u8(i < n - 1 && i < b.length ? b[i] : 0); };
  const def = (local, global, fields) => { u8(0x40 | local); u8(0); u8(0); u16(global); u8(fields.length); fields.forEach(([n, s, t]) => { u8(n); u8(s); u8(t); }); };
  def(0, 0, [[0, 1, 0], [1, 2, 0x84], [2, 2, 0x84], [3, 4, 0x8c], [4, 4, 0x86]]);
  u8(0); u8(5); u16(255); u16(1); u32(1); u32(Math.round(Date.now() / 1000) - 631065600);
  const steps = [];
  for (const b of e.bloques) {
    if (b.repetir) { const start = steps.length; b.bloques.forEach(x => steps.push(x)); steps.push({ repeat: start, times: b.repetir }); }
    else steps.push(b);
  }
  def(1, 26, [[8, 32, 7], [4, 1, 0], [6, 2, 0x84]]);
  u8(1); str(name, 32); u8(2); u16(steps.length);
  def(2, 27, [[254, 2, 0x84], [0, 24, 7], [1, 1, 0], [2, 4, 0x86], [3, 1, 0], [4, 4, 0x86], [5, 4, 0x86], [6, 4, 0x86], [7, 1, 0]]);
  steps.forEach((s, i) => {
    u8(2); u16(i);
    if (s.repeat != null) { str("", 24); u8(6); u32(s.repeat); u8(2); u32(s.times); u32(0); u32(0); u8(0); return; }
    const lo = Math.min(s.pct[0], s.pct[1]), hi = Math.max(s.pct[0], s.pct[1]), nm = (s.nombre || "").toLowerCase();
    const intensity = /calent/.test(nm) ? 2 : /calma|enfri/.test(nm) ? 3 : hi < 65 ? 4 : 0;
    str(s.nombre, 24); u8(0); u32(Math.round(s.min * 60000)); u8(4); u32(0); u32(woW(lo) + 1000); u32(woW(hi) + 1000); u8(intensity);
  });
  const crc = arr => { const T = [0, 0xCC01, 0xD801, 0x1400, 0xF001, 0x3C00, 0x2800, 0xE401, 0xA001, 0x6C00, 0x7800, 0xB401, 0x5000, 0x9C01, 0x8801, 0x4400]; let c = 0; for (const b of arr) { let t = T[c & 15]; c = (c >> 4) & 0x0FFF; c = c ^ t ^ T[b & 15]; t = T[c & 15]; c = (c >> 4) & 0x0FFF; c = c ^ t ^ T[(b >> 4) & 15]; } return c; };
  const h = [14, 0x20, 2132 & 255, 2132 >> 8, bytes.length & 255, (bytes.length >> 8) & 255, (bytes.length >> 16) & 255, bytes.length >>> 24, 46, 70, 73, 84];
  const hc = crc(h); h.push(hc & 255, hc >> 8);
  const all = h.concat(bytes), c = crc(all); all.push(c & 255, c >> 8);
  return new Uint8Array(all);
}
async function woShare(s) {
  const name = `${s.tipo} ${s.date}`.replace(/[\\/:*?"<>|]/g, "").slice(0, 60);
  const file = new File([woFIT(s.entreno, s.tipo)], `${name}.fit`, { type: "application/octet-stream" });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: s.tipo }); return; } } catch (e) { if (e?.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast("Entreno descargado: ábrelo con la app de tu ciclocomputador");
}
document.addEventListener("click", async e => {
  const sh = e.target.closest?.("[data-woshare]"), ic = e.target.closest?.("[data-woicu]");
  const el = sh || ic; if (!el) return;
  const s = woFind(el.dataset.wd); if (!s) return;
  trackView(sh ? "accion:ciclocomputador" : "accion:calendario_intervals");
  if (sh) return woShare(s);
  ic.disabled = true;
  const res = ic.dataset.woicu === "on"
    ? await callFn("workout_push", { date: s.date, name: s.tipo, entreno: s.entreno, week_start: s.week || iso(monday(pd(s.date))) })
    : await callFn("workout_remove", { date: s.date, event_id: s.icu_event?.id, week_start: s.week || iso(monday(pd(s.date))) });
  if (!res.ok) { ic.disabled = false; toast(res.error === "sin_intervals" ? "Conecta intervals.icu en Ajustes para usar el calendario." : "No se ha podido. Inténtalo en un rato."); return; }
  try { await loadAll(); } catch {} render();
  toast(ic.dataset.woicu === "on" ? "Sesión en tu calendario de intervals" : "Sesión quitada del calendario");
});

// ---------- Qué días puedes entrenar ----------
const DL = ["L", "M", "X", "J", "V", "S", "D"], LVN = ["No puedo", "Corta · ≤1 h", "Media · 1,5–2 h", "Larga · 3 h+"], LVT = ["No", "≤1 h", "1,5–2 h", "3 h+"];
const GRP = '<svg viewBox="0 0 30 14" width="30" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><g opacity=".45"><circle cx="3.2" cy="10" r="2.4"/><circle cx="9.8" cy="10" r="2.4"/><path d="M3.2 10l2.2-4h3l1.4 4M5.4 6l1.9 4"/></g><g opacity=".7" transform="translate(5.6 -1)"><circle cx="3.2" cy="10" r="2.4"/><circle cx="9.8" cy="10" r="2.4"/><path d="M3.2 10l2.2-4h3l1.4 4M5.4 6l1.9 4"/></g><g transform="translate(11.2 0)"><circle cx="3.2" cy="10" r="2.4"/><circle cx="9.8" cy="10" r="2.4"/><path d="M3.2 10l2.2-4h3l1.4 4M5.4 6l1.9 4"/></g></svg>';
function daysHTML(w0) {
  // Una sola tira de 14 días (esta semana y la siguiente) que se desliza con el dedo, como la previsión del Tiempo.
  const td = iso(today()), wk = S.availWk || 0;
  const cells = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(w0.mon); d.setDate(d.getDate() + i);
    const k = iso(d), key = iso(monday(d)), x = S.avail?.[key]?.days?.[k] || {}, l = DL[i % 7], sep = i === 7 ? " mon2" : "";
    if (k < td) { const rode = w0.inW.some(r => r.date === k); return `<div class="day past${sep}"><div class="dbtn"><span class="d">${l}</span><span class="n">${d.getDate()}</span><span class="ok">${rode ? "✓" : "–"}</span></div><span class="dt"></span><span class="grp"></span></div>`; }
    const lv = x.lv, cls = lv == null ? "unset" : lv === 0 ? "off" : "l" + lv;
    return `<div class="day ${cls}${k === td ? " today" : ""}${sep}"><button class="dbtn" data-day="${k}" aria-label="${["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"][i % 7]} ${d.getDate()}: ${lv == null ? "sin indicar" : LVN[lv]}"><span class="d">${l}</span><span class="n">${d.getDate()}</span><span class="lv"><i></i><i></i><i></i></span></button><span class="dt">${lv == null ? "–" : LVT[lv]}</span><button class="grp ${x.g && lv > 0 ? "on" : ""}" data-grp="${k}" ${lv > 0 ? "" : "disabled"} aria-pressed="${!!(x.g && lv > 0)}" aria-label="Con la grupeta">${GRP}<span>Grupeta</span></button></div>`;
  }).join("");
  return `<div class="avail"><p class="eyebrow" style="margin:0">Qué días puedes entrenar</p>
    <div id="avwk">${weekPart(w0, wk)}</div>
    <div class="dstrip" id="dstrip">${cells}</div>
    <div class="wdots" aria-hidden="true"><i class="${wk ? "" : "on"}"></i><i class="${wk ? "on" : ""}"></i></div>
    <div id="avact">${weekAct(w0, wk)}</div>
  </div>`;
}
function weekPart(w0, wk) {
  const a = new Date(w0.mon); a.setDate(a.getDate() + 7 * wk); const e = new Date(a); e.setDate(e.getDate() + 6);
  return `<div class="whead"><span class="wl">${wk ? "Próxima semana" : "Esta semana"}</span><span class="wr">${a.getDate()}${a.getMonth() !== e.getMonth() ? " " + MON[a.getMonth()] : ""}–${e.getDate()} ${MON[e.getMonth()]}</span></div>
`;
}
function weekAct(w0, wk) {
  const m = new Date(w0.mon); m.setDate(m.getDate() + 7 * wk);
  const key = iso(m), av = S.avail?.[key], days = av?.days || {}, td = iso(today());
  const dirty = av && (!av.planned_at || av.updated_at > av.planned_at) && Object.entries(days).some(([k, x]) => k >= td && x.lv > 0);
  const plan = av?.plan?.dias?.filter(d => d.fecha >= td) || [];
  if (dirty) return `<button class="btn primary block" id="replan" data-wk="${key}">${ICON.refresh}Replanificar ${wk ? "la próxima semana" : "semana"}</button>`;
  if (plan.length) return `<div class="wplan"><p class="eyebrow">Plan del coach</p>${av.plan.resumen ? `<p>${md(av.plan.resumen)}</p>` : ""}<ul>${plan.map(d => { const dd = pd(d.fecha); return `<li><span class="wd">${DL[(dd.getDay() + 6) % 7]} ${dd.getDate()}</span><span><b>${d.from === "hecho" ? "✓ " : ""}${esc(d.tipo)}</b>${d.duracion ? ` · ${esc(d.duracion)}` : ""}${d.grupeta ? ` · <span class="gtag">grupeta</span>` : ""}${d.detalle ? `<br><span class="muted small">${esc(d.detalle)}</span>` : ""}</span>${d.entreno ? `<button class="wobtn" data-wo="${d.fecha}" aria-label="Ver la sesión">${woChart(d.entreno, true)}</button>` : ""}</li>`; }).join("")}</ul></div>`;
  return wk ? `<p class="muted small" style="margin-top:12px">Marca tus días de la semana que viene y el coach te la planifica.</p>` : "";
}
// La tira conserva su posición entre repintados y actualiza título, puntos y plan según la semana que se ve.
function wireStrip() {
  const st = $("#dstrip"); if (!st) return;
  st.scrollLeft = S.availScroll || 0;
  st.addEventListener("scroll", () => {
    S.availScroll = st.scrollLeft;
    const first = st.querySelector(".day"), cw = first.getBoundingClientRect().width + 5;
    const wk = st.scrollLeft + st.clientWidth / 2 > cw * 7 + 5 ? 1 : 0;
    if (wk !== (S.availWk || 0)) {
      S.availWk = wk; const w0 = weekState();
      $("#avwk").innerHTML = weekPart(w0, wk); $("#avact").innerHTML = weekAct(w0, wk);
      st.closest(".avail").querySelectorAll(".wdots i").forEach((el, i) => el.classList.toggle("on", i === wk));
    }
  }, { passive: true });
}
let availTimer = null;
document.addEventListener("click", async e => {
  const b = e.target.closest?.("#bcast"); if (!b) return;
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "¿Seguro? Pulsa otra vez para enviar"; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = "Enviar aviso a todos"; } }, 5000); return; }
  b.disabled = true; b.textContent = "Enviando…";
  const res = await callFn("broadcast", { title: $("#bc-t").value.trim(), body: $("#bc-b").value.trim() });
  b.disabled = false; delete b.dataset.sure; b.textContent = "Enviar aviso a todos";
  toast(res.ok ? `Aviso enviado a ${res.sent} móvil${res.sent === 1 ? "" : "es"} (${res.people} persona${res.people === 1 ? "" : "s"})` : "No se ha podido enviar el aviso.");
});
async function saveAvail(key) {
  const av = S.avail[key], uid = session.user.id, now = new Date().toISOString();
  av.updated_at = now;
  const q = av.exists ? sb.from("availability").update({ days: av.days, updated_at: now }).eq("user_id", uid).eq("week_start", key)
    : sb.from("availability").insert({ user_id: uid, week_start: key, days: av.days, updated_at: now });
  const { error } = await q; if (error) { toast("No se ha guardado. Revisa la conexión."); return; }
  av.exists = true;
}
function changeDay(k, fn) {
  const key = iso(monday(pd(k)));
  S.avail ||= {}; const av = S.avail[key] ||= { week_start: key, days: {}, exists: false };
  if (av.exists === undefined) av.exists = true;
  const x = av.days[k] ||= {}; fn(x); av.updated_at = new Date().toISOString();
  render(); clearTimeout(availTimer); availTimer = setTimeout(() => saveAvail(key), 500);
}
document.addEventListener("click", async e => {
  const wob = e.target.closest?.("[data-wo]"); if (wob) { openSheet("wo-" + wob.dataset.wo); return; }
  const d = e.target.closest?.("[data-day]"), g = e.target.closest?.("[data-grp]"), rp = e.target.closest?.("#replan");
  if (d) changeDay(d.dataset.day, x => { x.lv = x.lv == null ? 1 : x.lv === 3 ? 0 : x.lv + 1; if (!x.lv) x.g = false; });
  else if (g && !g.disabled) changeDay(g.dataset.grp, x => { x.g = !x.g; });
  else if (rp) {
    clearTimeout(availTimer); const key = rp.dataset.wk || weekState().key, label = rp.innerHTML; if (S.avail[key]) await saveAvail(key);
    rp.disabled = true; rp.innerHTML = `<span class="spin"></span> El coach está planificando tu semana…`;
    const res = await callFn("replan", { week_start: key, today: iso(today()) });
    if (!res.ok) { rp.disabled = false; rp.innerHTML = label; toast(limitMsg(res, "pregunta") || (res.error === "red" ? "Sin conexión." : "No se ha podido planificar. Inténtalo en un rato.")); return; }
    try { await loadAll(); } catch {} S.selDay = null; if (location.hash === "#dias") history.back(); render(); toast("Semana replanificada"); setTimeout(() => $("#next")?.scrollIntoView({ behavior: "smooth", block: "start" }), 450);
  }
});
function weekView() {
  const w = weekState(), t = w.t, adv = nextAdvice(w), coach = S.weeks[w.key]?.advice;
  const past = Object.keys(S.weeks).filter(k => k < w.key).sort().slice(-7).map(k => ({ k, load: S.weeks[k].load || 0, o: othLoad(k) }));
  past.push({ k: w.key, load: w.load, o: w.oLoad, cur: 1 });
  const mx = Math.max(t.load * 1.15, ...past.map(p => p.load)), e = new Date(w.mon); e.setDate(e.getDate() + 6);
  const pushCard = standalone && "PushManager" in window && Notification.permission === "default"
    ? `<section class="card"><h3>Activa los avisos</h3><p class="muted">Te aviso cuando sincronices una salida, para que me cuentes cómo fue.</p><button class="btn primary" id="push-on">Activar avisos</button></section>` : "";
  return `<header><p class="eyebrow">${w.mon.getDate()} ${MON[w.mon.getMonth()]} – ${e.getDate()} ${MON[e.getMonth()]}</p><h1>Coach</h1></header>
  ${importCard()}${pushCard}
  <section class="card"><h3>Tu semana</h3>
    <div class="row between" style="align-items:baseline"><p><span class="num" style="font-size:44px">${w.pct} %</span> <span class="muted">del objetivo</span></p><p class="muted small">${nf(w.load)} / ${nf(t.load)} de carga</p></div>
    <div class="meter" role="img" aria-label="Carga ${w.pct} % del objetivo"><div style="width:${Math.min(100, w.pct)}%"></div></div>
    <p class="muted small">${fmtH(w.h)} · ${w.inW.length} salida${w.inW.length == 1 ? "" : "s"}${w.strW.length ? ` · ${w.strW.length} de fuerza` : ""} · quedan ${w.left} día${w.left == 1 ? "" : "s"}</p>
    <div class="checks">
      <div class="check ${w.inW.length >= t.rides ? "done" : ""}"><span class="d">${w.inW.length >= t.rides ? "✓" : ""}</span>${w.inW.length} de ${t.rides} salidas</div>
      <div class="check ${w.long ? "done" : ""}"><span class="d">${w.long ? "✓" : ""}</span>Tirada larga</div>
      <div class="check ${w.quality ? "done" : ""}"><span class="d">${w.quality ? "✓" : ""}</span>Calidad</div>
      <div class="check ${w.strW.length >= t.strength ? "done" : ""}"><span class="d">${w.strW.length >= t.strength ? "✓" : ""}</span>Fuerza${w.strW.length ? ` (${w.strW.length})` : ""}</div>
    </div>
    ${daysHTML(w)}
  </section>
  ${askCard()}
  <section class="card"><h3>Qué toca</h3>
    ${coach ? `<div class="advice"><p class="eyebrow">Del coach</p><p>${md(coach)}</p></div>` : ""}
    ${adv.map(a => `<div class="advice ${a.warn ? "warn" : ""}"><p>${md(a.t)}</p></div>`).join("") || `<p class="muted">Vas bien. Sigue con el plan.</p>`}
  </section>
  <div id="next">${planCard(true) || `<section class="card"><h3>Próxima sesión</h3><p class="muted">¿Tienes salida a la vista? Pega arriba la convocatoria y el coach te dice cómo afrontarla.</p></section>`}</div>
  <section class="card"><h3>Carga por semana</h3>
    <div class="weeks" role="img" aria-label="Carga de las últimas semanas frente al objetivo de ${t.load}">
      <div class="target" style="bottom:${t.load / mx * 96 + 18}px"></div>
      ${past.map(p => { const d = pd(p.k); return `<div class="wk ${p.cur ? "cur" : ""}"><span>${nf(p.load + (p.o || 0))}</span>${p.o ? `<div class="bo" style="height:${Math.max(2, p.o / mx * 96)}px"></div>` : ""}<div class="b" style="height:${Math.max(2, p.load / mx * 96)}px"></div><span>${d.getDate()}/${d.getMonth() + 1}</span></div>`; }).join("")}
    </div>
    <p class="legend"><span><i style="border-top:2px dashed var(--muted);height:0;width:14px;border-radius:0"></i>Objetivo ${nf(t.load)}</span></p>
  </section>`;
}
function planCard(compact) {
  const p = S.plan;
  if (!p || !p.tipo || pd(p.date) < today()) return compact ? "" : `<div class="empty">No hay sesión propuesta. Pega la convocatoria en <button class="link inline" data-tab="semana">Pregúntale al coach</button> y te la prepara.</div>`;
  const lab = k => { const s = k.replace(/_w$/, " (W)").replace(/_/g, " ").replace(/^if max$/, "IF máximo"); return s.charAt(0).toUpperCase() + s.slice(1); };
  const items = Object.entries(p.objetivos || {}).map(([k, v]) => `<li><strong>${esc(lab(k))}:</strong> ${esc(v)}</li>`).join("");
  const d = pd(p.date), when = iso(d) === iso(today()) ? "Hoy" : (d - today()) / 864e5 === 1 ? "Mañana" : `${["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"][d.getDay()]} ${d.getDate()}`;
  const pasos = (p.pasos || []).map((x, i) => `<li><span class="n">${i + 1}</span><span>${md(x)}</span></li>`).join("");
  const e = p.entreno, s = e ? { date: p.date, tipo: p.tipo, entreno: e, icu_event: p.icu_event } : null;
  if (compact) return `<section class="card"><h3>Próxima sesión · ${when}</h3>
    <p class="wtitle">${esc(p.tipo)}</p>${e ? woChart(e) + woMeta(e) : p.duracion ? `<p class="muted">${esc(p.duracion)}</p>` : ""}${p.resumen ? `<p class="muted small" style="margin-top:8px">${md(p.resumen)}</p>` : ""}
    ${e ? `<div style="margin-top:14px">${woActions(s)}</div>` : ""}
    <button class="link" style="color:var(--pine);text-align:left;margin-top:10px" data-tab="plan">Ver ${e ? "la sesión" : "el plan"} paso a paso ›</button></section>`;
  return `<section class="card"><h3>Próxima sesión · ${when}</h3>
    <p class="wtitle">${esc(p.tipo)}</p>${e ? woChart(e) + woAxis(e) + woMeta(e) : p.duracion ? `<p class="muted">${esc(p.duracion)}</p>` : ""}
    ${e ? woList(e) + `<div style="margin-top:14px">${woActions(s)}</div>` : ""}
    ${p.resumen ? `<p>${md(p.resumen)}</p>` : ""}${p.texto ? `<p class="muted">${esc(p.texto)}</p>` : ""}
    ${pasos ? `<ol class="steps-l">${pasos}</ol>` : ""}${items ? `<ul class="ins">${items}</ul>` : ""}
    ${p.alargar ? `<div class="advice"><p class="eyebrow">¿Alargar?</p><p>${md(p.alargar)}</p></div>` : ""}
    ${p.si_no_estas_fresco ? `<div class="advice warn"><p class="eyebrow">Si no llegas fresco</p><p>${md(p.si_no_estas_fresco)}</p></div>` : ""}
    ${p.semana ? `<div class="advice"><p class="eyebrow">Tu semana</p><p>${md(p.semana)}</p></div>` : ""}
    ${p.pregunta ? `<p class="small muted"><strong>Lo que le dijiste:</strong> ${esc(p.pregunta)}</p>` : ""}</section>`;
}
function askCard() {
  return `<section class="card" id="ask"><h3>Pregúntale al coach</h3>
    <p class="muted small">Pega la convocatoria de la grupeta o cuéntale qué tienes previsto, y te dice cómo afrontarla.</p>
    <textarea id="ask-text" class="convo" rows="9" placeholder="*SALIDA MTB SÁBADO*&#10;🚴🏼‍♂️🚴🏼‍♂️🚴🏼‍♂️🚴🏼‍♂️🚴🏼‍♂️&#10;✅ *Hora*: 9.30 horas&#10;✅ *Lugar*: Cines El Tablero&#10;✅ *Ruta*: Assuán-Trassierra-Artafi&#10;✅ *Duración y desnivel*: 2h 800+&#10;✅ *Ritmo*: Z2&#10;_Asistentes_&#10;✔️ …"></textarea>
    <button class="btn primary" id="ask-send">Preguntar</button>
    <p class="ferr" id="ask-err" role="alert"></p><div id="ask-live" aria-live="polite"></div></section>`;
}
function wireAsk() {
  const ta = $("#ask-text"), btn = $("#ask-send"), err = $("#ask-err"), live = $("#ask-live");
  if (!ta) return;
  ta.value = store.get("coach-ask-draft", "");
  ta.oninput = () => { err.textContent = ""; store.set("coach-ask-draft", ta.value); };
  btn.onclick = () => {
    const text = ta.value.trim();
    if (text.length < 2) { err.textContent = "Cuéntale algo al coach."; ta.focus(); return; }
    ta.value = ""; store.del("coach-ask-draft"); ta.blur();
    openSheet("coach"); talkSend(text);
  };
}
/* ---------- Salidas bloqueadas (entran en intervals desde Strava) y subida a mano ---------- */
const blocked = () => (S.profile?.sync_issue?.kind === "strava" && S.profile.sync_issue.items) || [];
const hm = t => String(t || "").replace(/^0(\d)/, "$1");
function blockedCard() {
  const iss = S.profile?.sync_issue, n = blocked().length;
  if (!n || store.get("coach-blk-hide", "") === iss.activity_id) return "";
  const last = blocked()[0], d = last.date ? pd(last.date) : null, when = d ? (last.date === todayISO() ? "de hoy" : `del ${d.getDate()} de ${MON[d.getMonth()]}`) : "";
  return `<section class="card blkcard"><h3>${ICON.alert}${n === 1 ? "Una salida no me llega" : `${n} salidas no me llegan`}</h3>
    <p class="muted">${n === 1 ? `Tu salida ${when} está` : `La última, ${when}, está`} en intervals.icu pero entró desde Strava, y Strava no deja que otras apps lean esos datos.</p>
    <div class="row" style="gap:8px"><button class="btn primary" data-open="bloqueada">Cómo arreglarlo</button><button class="btn" data-blk-hide>Ahora no</button></div></section>`;
}
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
function blockedView(h) {
  const x = h.startsWith("b-") ? blocked().find(y => y.id === h.slice(2)) : null, n = blocked().length;
  const d = x?.date ? pd(x.date) : null;
  const head = x ? `<header><p class="eyebrow">${d ? `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}` : ""}${x.time ? " · " + esc(hm(x.time)) : ""}</p><h1>Esta salida no me llega</h1></header>
      <p class="muted">Está en intervals.icu, pero entró desde Strava y Strava no deja que otras apps la lean. Pásame el archivo y la analizo.</p>`
    : n ? `<header><h1>${n === 1 ? "Una salida no me llega" : `${n} salidas no me llegan`}</h1></header>
      <p class="muted">Están en intervals.icu, pero entraron desde Strava y Strava no deja que otras apps las lean. Pásame el archivo de cada una y las analizo.</p>`
    : `<header><h1>Sube una salida</h1></header><p class="muted">Si una salida no te aparece aquí, pásame su archivo y la analizo.</p>`;
  const tip = isAndroid ? "En Android, más rápido: en la app de tu aparato toca Compartir en la salida y elige Coach."
    : isIOS ? "En iPhone: en la app de tu aparato toca Compartir en la salida y «Guardar en Archivos»; después súbelo desde aquí." : "";
  return `${head}
    <div class="card" style="gap:10px"><div id="up-live"></div>
      <button class="btn primary block" id="up-pick">${ICON.upload} Subir el archivo .FIT</button>
      <input type="file" id="up-file" accept=".fit,.FIT,.tcx,.gpx,.gz,application/octet-stream" hidden>
      ${tip ? `<p class="muted small">${tip}</p>` : ""}<p class="err" id="up-err" role="alert"></p></div>
    <section class="card"><h3>Para que no vuelva a pasar</h3>
      <p class="muted">Si tu ciclocomputador es Garmin, Wahoo, Hammerhead (Karoo), iGPSPORT, Magene, Sigma, Coros, Polar o Suunto, conéctalo directamente a intervals.icu y tus salidas llegarán solas.</p>
      <a class="btn" href="https://intervals.icu/settings" target="_blank" rel="noopener">Abrir ajustes de intervals.icu ↗</a>
      <p class="muted small">Abajo, toca «Conexiones» («Connections» si lo tienes en inglés) y luego el logo de tu marca.</p></section>`;
}
let upBusy = false;
function wireUpload() {
  const pick = $("#up-pick"), inp = $("#up-file"); if (!pick || !inp) return;
  pick.onclick = () => { if (!upBusy) inp.click(); };
  inp.onchange = () => { const f = inp.files?.[0]; inp.value = ""; if (f) uploadFit(f); };
  if (upBusy) upPaint(true);
}
function upPaint(on, err) {
  const live = $("#up-live"), pick = $("#up-pick"), e = $("#up-err");
  if (live) live.innerHTML = on ? `<div class="thinking"><i></i><i></i><i></i><span>Subiendo tu salida y preparando sus datos…</span></div>` : "";
  if (pick) pick.disabled = !!on;
  if (e) e.textContent = err || "";
}
const UP_ERR = { formato: "Ese archivo no es de una salida. Tiene que ser .FIT, .TCX o .GPX.", grande: "El archivo es demasiado grande.", duplicada: "Esa salida ya estaba subida en intervals.icu.", no_bici: "Ese archivo no es de una salida en bici.", limite_dia: "Has llegado a las subidas de hoy. Prueba mañana.", sin_intervals: "Conecta antes tu cuenta de intervals.icu en Ajustes.", no_autorizado: "Tu cuenta aún no está activada.", red: "Sin conexión. Prueba otra vez." };
async function uploadFit(file) {
  if (upBusy) return;
  upBusy = true; upPaint(true);
  let res;
  try {
    const { data } = await sb.auth.getSession();
    const fd = new FormData(); fd.append("file", file, file.name || "salida.fit");
    const r = await fetch(SUPA_URL + "/functions/v1/upload", { method: "POST", headers: { Authorization: "Bearer " + data.session?.access_token, apikey: SUPA_KEY }, body: fd });
    res = await r.json().catch(() => ({ ok: false, error: "error" }));
  } catch { res = { ok: false, error: "red" }; }
  upBusy = false;
  if (!res.ok) { upPaint(false, UP_ERR[res.error] || "No he podido subirla ahora. Prueba otra vez en un rato."); return; }
  upPaint(false);
  try { await loadAll(); } catch {}
  if (S.profile && "sync_issue" in res) S.profile.sync_issue = res.sync_issue;
  saveCache(); render();
  toast("Salida desbloqueada");
  goFb = res.ride_id; history.replaceState({ s: "r-" + res.ride_id, app: 1 }, "", "#r-" + res.ride_id); renderSheet();
}
// Archivo compartido desde otra app (Android): el service worker lo deja en caché y abre #subir.
async function consumeShare() {
  try {
    const c = await caches.open("coach-share"), t = await c.match("text");
    if (t) {
      await c.delete("text");
      const txt = (await t.text()).trim(); if (!txt) return;
      store.set("coach-ask-draft", txt); S.askOpen = true;
      if (location.hash) history.replaceState(null, "", location.pathname);
      go("semana");
      setTimeout(() => { const a = $("#ask"); if (a) { a.classList.add("open"); a.scrollIntoView({ behavior: "smooth", block: "center" }); const ta = $("#ask-text"); if (ta) { ta.value = txt; ta.focus(); } } }, 300);
      return;
    }
    const m = await c.match("file"); if (!m) return;
    await c.delete("file");
    const name = decodeURIComponent(m.headers.get("x-name") || "salida.fit"), blob = await m.blob();
    if (location.hash !== "#subir") { history.pushState({ s: "subir", app: 1 }, "", "#subir"); }
    renderSheet();
    uploadFit(new File([blob], name, { type: blob.type || "application/octet-stream" }));
  } catch {}
}

const CHATB = '<svg class="rchat" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Con conversación"><path d="M4 5h16v11H9l-5 4z"/></svg>';
const PILL = { en_cola: ["cola", CLOCK + "En cola"], pendiente: ["pend", "Pendiente"], analizada: ["ok", "Analizada"], historial: ["hist", "Historial"] };
function ridesView() {
  const pend = S.rides.filter(r => r.status === "pendiente").length;
  const items = [...S.rides.map(r => ({ k: "r", d: r.date, x: r })), ...(S.strength || []).map(x => ({ k: "f", d: x.date, x })), ...blocked().filter(x => x.date).map(x => ({ k: "b", d: x.date, x })), ...(S.other || []).map(x => ({ k: "o", d: x.date, x }))].sort((a, b) => b.d.localeCompare(a.d) || (a.k === "b" ? -1 : b.k === "b" ? 1 : a.k === "f" ? 1 : -1));
  const row = it => {
    const d = pd(it.d), dt = `<div class="date"><b>${d.getDate()}</b><span>${MON[d.getMonth()]} · ${DAYS[d.getDay()]}</span></div>`;
    if (it.k === "b") { const x = it.x; return `<button class="ride blocked" data-blocked="${esc(x.id)}">${dt}<div style="min-width:0"><p class="t">${ICON.lock}${x.time ? "Salida de las " + esc(hm(x.time)) : "Salida"}</p><p class="m">No me llega · toca para desbloquear</p></div><span class="pill blk">${ICON.alert}Bloqueada</span></button>`; }
    if (it.k === "o") { const x = it.x, tag = x.from_app ? "button" : "div"; return `<${tag} class="ride ty${x.from_app ? "" : " othr"}"${x.from_app ? ` data-other="${esc(x.id)}"` : ""}>${dt}${tyIc(x.kind)}<div style="min-width:0"><p class="t">${esc(x.title || OTH[x.kind])}</p><p class="m">${esc(othMeta(x))}</p></div><span></span></${tag}>`; }
    if (it.k === "f") { const x = it.x, z = topZones(x.zones); return `<button class="ride ty" data-strength="${esc(x.id)}">${dt}${tyIc("gym")}<div style="min-width:0"><p class="t">Fuerza · ${esc(x.kind)}</p><p class="m">${x.minutes} min · ${x.rpe ? "esfuerzo " + x.rpe : "del reloj"}${z ? " · " + esc(z) : ""}</p></div><span></span></button>`; }
    const r = it.x, m = r.metrics || {}, st = PILL[r.status] || PILL.pendiente;
    return `<button class="ride ty" data-ride="${esc(r.id)}">${dt}${tyIc("bike")}<div style="min-width:0"><p class="t">${esc(r.title || "Salida")}</p><p class="m">${m.km ?? "–"} km · ${m.elev_m ?? "–"} m · ${esc(m.moving || "")}</p></div><span class="rtail">${S.chatted?.has(r.id) ? CHATB : ""}<span class="pill ${st[0]}">${st[1]}</span></span></button>`;
  };
  return `<header class="row between" style="align-items:flex-end"><div><p class="eyebrow">${pend ? pend + " pendiente" + (pend > 1 ? "s" : "") + " de feedback" : "Todo analizado"}</p><h1>Salidas</h1></div></header>
  ${S.paused ? `<p class="pausebar">${CLOCK}<span>Coach en pausa. Analizará tus salidas al volver.</span></p>` : ""}${blockedCard()}${items.length ? `<div class="list">${items.map(row).join("")}</div>` : `<div class="empty">Aún no hay salidas. Sincroniza una desde el Karoo y tira hacia abajo para buscarla.</div>`}`;
}
function planView() {
  return `<header><p class="eyebrow">Lo que te propone el coach</p><h1>Plan</h1></header>${planCard(false)}
  <section class="card"><h3>Objetivo semanal</h3><ul class="ins">
    <li>${nf(target().load)} de carga a la semana.</li><li>${target().rides} salidas (mínimo ${target().min_rides}).</li>
    <li>Una tirada larga: ${dec(target().long_min_h, 1)} h o ${nf(target().long_min_kj)} kJ.</li><li>Una sesión de calidad: IF de ${dec(target().quality_if)} o más.</li></ul>
    <p class="muted small">Si quieres cambiarlo, díselo al coach en tu próximo feedback.</p></section>`;
}

function climbsHTML(r) {
  const ca = r.metrics?.climbs_auto || []; if (!ca.length) return "";
  const cap = +(r.plan?.objetivos?.techo_subidas_w) || 0, mx = Math.max(220, ...ca.map(c => c.w));
  return `<section class="card"><h3>Subidas</h3>
  ${cap ? `<div class="legend"><span><i style="background:var(--pine)"></i>Dentro del plan</span><span><i style="background:var(--hot)"></i>Por encima</span><span><i style="border-left:2px dashed var(--muted);width:0;border-radius:0"></i>Techo ${cap} W</span></div>` : ""}
  <div class="bars">${ca.map((c, i) => `<div class="bar"><span>Subida ${i + 1}<small>${Math.round(c.min)} min · ${c.gain_m} m</small></span><div class="track"><div class="fill ${cap && c.w > cap + 1 ? "hot" : ""}" style="width:${c.w / mx * 100}%"></div>${cap ? `<div class="cap" style="left:${cap / mx * 100}%"></div>` : ""}</div><span class="v">${c.w} W</span></div>`).join("")}</div>
  <p class="small muted">Porcentaje de tu FTP: ${ca.map(c => c.pct_ftp + " %").join(" · ")}.</p></section>`;
}
function refHTML(r) {
  return (r.climbs || []).filter(c => c.median_time).map(c => `<section class="card"><h3>${esc(c.label)}</h3>
  <div class="cmp"><div class="me"><span>Hoy</span><b>${c.time}</b><span>${c.w ?? "–"} W · ${c.hr ?? "–"} ppm</span></div><div><span>Mediana</span><b>${c.median_time}</b><span>${c.median_w ?? "–"} W</span></div><div><span>Mejor</span><b>${c.best_time}</b><span>${c.rank} de ${c.of}</span></div></div>
  ${c.eff_vs_median_pct != null ? `<p class="small">Vatios por pulsación <strong>${c.eff_vs_median_pct > 0 ? "+" : ""}${dec(c.eff_vs_median_pct, 1)} %</strong> frente a tu mediana${c.w_halves ? ` · por mitades ${c.w_halves[0]} → ${c.w_halves[1]} W` : ""}.</p>` : ""}</section>`).join("");
}
// ---------- Análisis (formato 2): veredicto, titular, hasta 3 puntos, módulo del entreno y próxima sesión ----------
const IC = {
  bien: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  corregir: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 7v6M12 17h.01"/></svg>',
  tip: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
  chat: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/></svg>',
  send: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9 22 2z"/></svg>',
  avatar: '<span class="cav" role="img" aria-label="Coach"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M10 2h4M12 2v3"/></svg></span>',
  seen: '<svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 6l3 3 6-7M6 9l1 1 6-8"/></svg>',
};
const whenTxt = f => { const d = pd(f), n = Math.round((d - today()) / 864e5); return n === 0 ? "Hoy" : n === 1 ? "Mañana" : `${["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"][d.getDay()]} ${d.getDate()}`; };
function seriesHTML(ss) {
  const lo = Math.min(...ss.flatMap(s => [s.w, s.rango[0]])) - 15, hi = Math.max(...ss.flatMap(s => [s.w, s.rango[1]])) + 15, x = v => ((v - lo) / (hi - lo) * 100).toFixed(1);
  return `<div class="series"><div class="legend"><span><i style="background:var(--pine-soft)"></i>Rango previsto</span><span><i style="background:var(--pine);border-radius:50%"></i>Media de la serie</span></div>
  ${ss.map(s => { const out = s.w < s.rango[0] || s.w > s.rango[1]; return `<div class="sr"><span>${esc(s.nombre)}</span><div class="tr"><i class="band" style="left:${x(s.rango[0])}%;width:${x(s.rango[1]) - x(s.rango[0])}%"></i><i class="dot${out ? " hot" : ""}" style="left:${x(s.w)}%"></i></div><span class="v${out ? " hot" : ""}">${s.w} W</span></div>`; }).join("")}</div>`;
}
function entrenoHTML(e) {
  return `<section class="card wmod"><div class="row between" style="align-items:baseline"><p class="eyebrow">Tu entreno</p><span class="muted small">${esc(e.nombre)}</span></div>
  ${e.cifra ? `<div class="big"><div><p class="muted small">${esc(e.cifra.texto)}</p><p class="num bn">${esc(e.cifra.valor)}</p></div>${e.chip || e.detalle ? `<div class="bside">${e.chip ? `<span class="verd ok">${esc(e.chip)}</span>` : ""}${e.detalle ? `<p class="muted small">${esc(e.detalle)}</p>` : ""}</div>` : ""}</div>` : ""}
  ${e.datos?.length ? `<div class="cmp two">${e.datos.map(d => `<div><span>${esc(d.etiqueta)}</span><b>${esc(d.valor)}</b>${d.nota ? `<span>${esc(d.nota)}</span>` : ""}</div>`).join("")}</div>` : ""}
  ${e.series?.length ? seriesHTML(e.series) : ""}
  ${e.bloques?.length ? `<div class="blq"><p class="small"><strong>Previsto frente a hecho</strong></p>${e.bloques.map(b => `<div class="bl"><span class="st ${b.estado}">${b.estado === "ok" ? IC.bien : b.estado === "medio" ? "–" : "✕"}</span><div><b>${esc(b.nombre)}</b>${b.hecho ? `<span>${esc(b.hecho)}</span>` : ""}</div></div>`).join("")}</div>` : ""}
  ${e.aviso ? `<div class="note"><p><strong>${esc(e.aviso.titulo)}</strong></p><p>${md(e.aviso.texto)}</p></div>` : ""}</section>`;
}
function analysisHTML(r) {
  const a = r.analysis; if (!a) return "";
  if (a.v !== 2) return analysisV1(r);
  const tone = { bien: "ok", medio: "mid", mal: "bad" }[a.veredicto?.tono] || "ok", p = a.proximo;
  return `<section class="card an"><div class="row"><span class="verd ${tone}">${esc(a.veredicto?.etiqueta || "Analizada")}</span><span class="muted small">Lectura del coach · ${a.at ? new Date(a.at).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : ""}</span></div>
    <h2 class="tit">${md(a.titular)}</h2>
    <div class="pts">${(a.puntos || []).map(x => `<div class="pt"><span class="ic ${esc(x.tipo)}">${IC[x.tipo] || IC.bien}</span><p>${x.tipo === "tip" ? "<strong>Tip:</strong> " : ""}${md(x.texto)}</p></div>`).join("")}</div></section>
  <div id="chatentry" data-rid="${esc(r.id)}">${chatEntry(r)}</div>
  ${a.entreno ? entrenoHTML(a.entreno) : ""}
  ${p?.tipo ? `<button class="nextln" data-gosem><span><span class="eyebrow">${p.fecha ? whenTxt(p.fecha) : "Próxima sesión"}</span><b>${esc(p.tipo)}${p.duracion ? ` · ${esc(p.duracion)}` : ""}</b>${p.detalle ? `<span class="muted small">${esc(p.detalle)}</span>` : ""}</span><span class="go">Tu semana ›</span></button>` : ""}
  ${r.feedback?.text ? `<p class="small muted"><strong>Lo que contaste:</strong> ${esc(r.feedback.text)}</p>` : ""}`;
}

// Entrada al chat en la salida: sin conversación, botón; con conversación, fila tipo WhatsApp con el último mensaje.
const plainTxt = t => String(t || "").replace(/\*\*|__|[*_`#>]/g, "").replace(/\s+/g, " ").trim();
function chatWhen(iso) {
  if (!iso) return "";
  const d = new Date(iso), n = Math.round((today() - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return n === 0 ? hhmm(iso) : n === 1 ? "ayer" : n < 7 ? DAYS[d.getDay()] + " " + d.getDate() : d.getDate() + " " + MON[d.getMonth()];
}
function chatEntry(r) {
  const c = CHAT[r.id], ms = (c?.messages || []).filter(m => !m.failed), last = ms[ms.length - 1];
  if (!last) return `<button class="btn block chatbtn" data-chat="${esc(r.id)}">${IC.chat}Habla con el Coach</button>`;
  const closed = (c.questions || 0) >= chatMax();
  const seen = store.get("chat-seen-" + r.id, ""), unread = last.role === "assistant" && seen && last.at > seen;
  const lock = closed ? '<svg class="crlock" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Cerrada"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>' : "";
  return `<button class="chatrow2${closed ? " closed" : ""}${unread ? " unread" : ""}" data-chat="${esc(r.id)}" aria-label="Abrir tu conversación con el Coach${unread ? ", respuesta sin leer" : ""}">
    <span class="av2" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15 3h6v4.5h-3.5l-2 2v-2H15z"/></svg></span>
    <span class="crt"><span class="cr1"><span class="crn"><b>Coach</b>${lock}</span><span class="crtm">${chatWhen(last.at)}</span></span>
    <span class="crpv">${last.role === "user" ? '<span class="crwho">Tú:</span> ' : ""}${esc(plainTxt(last.content))}</span></span>
    ${unread ? '<span class="crdot" aria-hidden="true"></span>' : `<svg class="crgo" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`}</button>`;
}
// Mira si la salida ya tiene conversación (sin abrir el chat) y cambia el botón por la fila.
async function peekChat(r) {
  if (!r.analysis || CHAT[r.id]?.loaded || CHAT[r.id]?.peeked) return;
  const { data } = await sb.from("ride_chats").select("messages,questions").eq("ride_id", r.id).maybeSingle();
  const c = CHAT[r.id] ||= { messages: [], questions: 0 };
  c.peeked = true;
  if (data && !c.busy && !c.loaded) { c.messages = data.messages || []; c.questions = data.questions || 0; }
  const el = $("#chatentry"); if (el && el.dataset.rid === r.id) el.innerHTML = chatEntry(r);
}

// ---------- Chat con el coach sobre una salida ----------
// Pocas preguntas por salida; el servidor lleva la cuenta. Al acabarse, se cierra con «Me interesa, avísame».
const CHAT = {}; // ride_id -> { messages, questions, max, busy, err }
const chatMax = () => S.chatMax || 5;
async function loadChat(r) {
  const { data } = await sb.from("ride_chats").select("messages,questions").eq("ride_id", r.id).maybeSingle();
  const c = CHAT[r.id] ||= { messages: [], questions: 0 };
  if (data && !c.busy) { c.messages = data.messages || []; c.questions = data.questions || 0; }
  c.loaded = true; paintChat(r);
}
const hhmm = iso => { const d = iso ? new Date(iso) : new Date(); return d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }); };
const dayChip = iso => { const d = iso ? new Date(iso) : new Date(), n = Math.round((today() - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return n === 0 ? "Hoy" : n === 1 ? "Ayer" : d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }); };
function chatHead(r, busy) {
  const d = pd(r.date);
  return `${IC.avatar}<span class="cnm"><b>Coach</b><span${S.paused && !busy ? ' class="amb"' : ""}>${busy ? "escribiendo…" : S.paused ? "En pausa" : `Tu salida del ${DAYS[d.getDay()].toLowerCase()} ${d.getDate()}`}</span></span>`;
}
function chatView(r) { return `<div class="chatlog" id="chatlog" aria-live="polite"></div><div id="chatfoot"></div>`; }
function paintChat(r) {
  const log = $("#chatlog"), foot = $("#chatfoot"); if (!log || !foot) return;
  const c = CHAT[r.id] ||= { messages: [], questions: 0 }, max = chatMax(), left = Math.max(0, max - c.questions);
  $("#st").innerHTML = chatHead(r, c.busy);
  const d = pd(r.date), first = (c.messages || [])[0]?.at;
  const bub = (m) => `<div class="msg ${m.role === "user" ? "me" : "co"}">${m.role === "user" ? esc(m.content).replace(/\n/g, "<br>") : md(m.content).replace(/\n/g, "<br>")}<span class="tm">${m.failed ? '<span class="noans">Sin respuesta</span>' : hhmm(m.at) + (m.role === "user" ? IC.seen : "")}</span></div>`;
  log.innerHTML = `<span class="sys">${dayChip(first)}</span>
    <span class="sys warn">Hablamos de tu ${esc(r.title || "salida")} del ${DAYS[d.getDay()].toLowerCase()} ${d.getDate()}. Cada salida incluye ${max} preguntas al Coach.</span>`
    + bub({ role: "assistant", content: "Pregúntame lo que quieras de esta salida: cómo la hiciste, qué cambiarías o cómo encaja en tu semana.", at: first })
    + (c.messages || []).map(bub).join("")
    + (c.failed && !c.busy ? `<div class="pausebox">${CLOCK}<span>El coach no puede responder ahora.</span></div><div class="retryw"><button class="btn" id="chat-retry">Reintentar</button></div>` : "")
    + (c.busy ? `<div class="msg co typing" aria-label="El Coach está escribiendo"><i></i><i></i><i></i></div>` : "")
    + (!c.busy && c.questions && left > 0 && left <= 2 ? `<span class="sys">Te ${left === 1 ? "queda 1 pregunta" : `quedan ${left} preguntas`} sobre esta salida</span>` : "");
  if (left === 0 && !c.busy) {
    const done = store.get("coach-interest", 0);
    foot.innerHTML = `<section class="card limit"><h3>Has usado las ${max} preguntas de esta salida</h3>
      <p>Cada respuesta del Coach tiene un coste, y durante la fase Beta cada salida incluye ${max}. Estamos preparando un plan para quien quiera conversar más con él.</p>
      ${done ? `<p class="okmsg">${IC.bien} Apuntado. Te avisaremos.</p>` : `<button class="btn primary block" id="interest">Me interesa, avísame</button>`}
      <p class="muted small">Podrás volver a hablar con el Coach en tu próxima salida.</p></section>`;
    const ib = $("#interest"); if (ib) ib.onclick = async () => { ib.disabled = true; const res = await callFn("interest"); if (res.ok) { store.set("coach-interest", 1); paintChat(r); } else { ib.disabled = false; toast("No se pudo guardar. Inténtalo otra vez."); } };
  } else if (!foot.querySelector("#chat-text")) {
    foot.innerHTML = `<div class="chatin">${c.questions ? "" : `<div class="chips"><button class="chip" data-q="¿Qué hice bien?">¿Qué hice bien?</button><button class="chip" data-q="¿Qué cambiarías?">¿Qué cambiarías?</button><button class="chip" data-q="Cuéntame más">Cuéntame más</button></div>`}
      <p class="ferr" id="chat-err" role="alert"></p>
      <div class="chatrow"><textarea id="chat-text" rows="1" aria-label="Tu mensaje al Coach" placeholder="Mensaje" enterkeyhint="send"></textarea><button class="sendb" id="chat-send" aria-label="Enviar">${IC.send}</button></div></div>`;
    wireChat(r);
  } else {
    const ch = foot.querySelector(".chips"); if (ch && c.questions) ch.remove();
    $("#chat-send").disabled = !!c.busy; $("#chat-text").readOnly = !!c.busy;
  }
  const rb = $("#chat-retry"); if (rb) rb.onclick = () => { const t = c.failed; c.messages = (c.messages || []).filter(m => !m.failed); c.failed = null; const box = $("#chat-text"); if (box && t) { box.value = t; $("#chat-send").click(); } else paintChat(r); };
  const lastAt = (c.messages || []).filter(m => !m.failed).slice(-1)[0]?.at; if (lastAt && !c.busy) store.set("chat-seen-" + r.id, lastAt);
  const sc = $("#sscroll"); requestAnimationFrame(() => sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" }));
}
function wireChat(r) {
  const ta = $("#chat-text"), btn = $("#chat-send"), err = $("#chat-err"); if (!ta) return;
  const key = "coach-chat-draft-" + r.id;
  ta.value = store.get(key, "");
  const grow = () => { ta.style.height = "auto"; ta.style.height = Math.min(140, ta.scrollHeight) + "px"; };
  ta.oninput = () => { err.textContent = ""; store.set(key, ta.value); grow(); }; grow();
  $("#chatfoot").querySelectorAll("[data-q]").forEach(b => (b.onclick = () => { ta.value = b.dataset.q; send(); }));
  const send = async () => {
    const c = CHAT[r.id] ||= { messages: [], questions: 0 }, text = ta.value.trim();
    if (c.busy) return;
    if (text.length < 2) { err.textContent = "Escribe tu pregunta."; ta.focus(); return; }
    if (c.failed) { c.messages = (c.messages || []).filter(m => !m.failed); c.failed = null; }
    c.busy = true; c.messages = [...(c.messages || []), { role: "user", content: text, at: new Date().toISOString() }]; ta.value = ""; store.del(key); grow(); ta.blur(); paintChat(r);
    const res = await callFn("chat", { ride_id: r.id, text });
    c.busy = false;
    if (res.ok) { c.messages.push({ role: "assistant", content: res.reply, at: new Date().toISOString() }); c.questions = res.questions; if (res.max) S.chatMax = res.max; (S.chatted ||= new Set()).add(r.id); }
    else if (res.error === "pausa") { c.messages[c.messages.length - 1].failed = true; c.failed = text; S.paused = true; }
    else {
      c.messages.pop();
      if (res.error === "limite_chat") { c.questions = res.questions || chatMax(); if (res.max) S.chatMax = res.max; }
      else { const box = $("#chat-text"); if (box) { box.value = text; store.set(key, text); } }
    }
    paintChat(r);
    if (!res.ok && res.error !== "limite_chat" && res.error !== "pausa") { const e2 = $("#chat-err"); if (e2) e2.textContent = limitMsg(res, "mensajes al Coach") || { no_autorizado: "Tu cuenta aún no está activada.", red: "Sin conexión. Tu pregunta sigue escrita." }[res.error] || `El Coach no ha podido responder ahora (${res.error || "error"}). Inténtalo otra vez.`; }
  };
  btn.onclick = send;
  ta.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !isIOS && !isAndroid) { e.preventDefault(); send(); } };
}

function analysisV1(r) {
  const a = r.analysis; if (!a) return "";
  return `<section class="card"><div class="row between"><h3>Lectura del coach</h3><span class="muted small">${a.at ? new Date(a.at).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : ""}</span></div>
  ${a.lectura ? `<p>${md(a.lectura)}</p>` : ""}
  ${a.conclusiones?.length ? `<ul class="ins">${a.conclusiones.map(c => `<li>${md(c)}</li>`).join("")}</ul>` : ""}
  ${a.bien ? `<div class="advice"><p class="eyebrow">Lo que hiciste bien</p><p>${md(a.bien)}</p></div>` : ""}
  ${a.proximo ? `<div class="advice"><p class="eyebrow">Próximo hueco</p><p><strong>${esc(a.proximo.tipo || "")}</strong>${a.proximo.duracion ? ` · ${esc(a.proximo.duracion)}` : ""}${a.proximo.cuando ? ` · ${esc(a.proximo.cuando)}` : ""}</p>${a.proximo.objetivos ? `<p class="muted small">${esc(a.proximo.objetivos)}</p>` : ""}</div>` : ""}
  ${a.semana ? `<div class="advice"><p class="eyebrow">Resto de la semana</p><p>${md(a.semana)}</p></div>` : ""}
  ${r.feedback?.text ? `<p class="small muted"><strong>Lo que contaste:</strong> ${esc(r.feedback.text)}</p>` : ""}</section>`;
}
function feedbackHTML(r) {
  if (r.status === "analizada") return "";
  if (r.status === "en_cola") return `<section class="card"><p class="pausebox">${CLOCK}<span>En cola. El coach la analizará en cuanto vuelva.</span></p>${r.feedback?.text ? `<p class="small muted"><strong>Lo que contaste:</strong> ${esc(r.feedback.text)}</p>` : ""}</section>`;
  const pend = r.status !== "analizada";
  const hist = r.status === "historial";
  const qs = ["¿Solo o en grupo? Si fue en grupo, ¿quién marcó el ritmo?", "Piernas y cabeza de 1 a 5, y esfuerzo de 1 a 10.", "¿Algo fuera de lo normal? Catarro, dolor, mal sueño, estrés, poca comida, calor."];
  if (r.plan?.tipo && r.plan.date === r.date) qs.push(`¿Pudiste hacer lo planeado (${r.plan.tipo})?`);
  const canSpeak = "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
  return `<section class="card" id="fb"><h3>${hist ? "¿Quieres que la analice?" : pend ? "Cuéntame qué tal" : "Añadir algo más"}</h3>${hist ? `<p class="muted small">Es de antes de que te unieras. Si te acuerdas de cómo fue, cuéntamelo y la analizo.</p>` : ""}
  ${pend && !hist ? `<div class="q">${qs.map(q => `<span>· ${esc(q)}</span>`).join("")}</div>` : ""}
  <textarea id="fb-text" placeholder="Ej.: con David a nuestro ritmo, piernas 4, cabeza 4, esfuerzo 6. Comí cada media hora." enterkeyhint="send"></textarea>
  <div class="row">${canSpeak ? `<button class="btn" id="mic" type="button">${ICON.mic} Dictar</button>` : ""}<button class="btn primary" id="send" type="button" style="flex:1">${pend ? "Enviar y analizar" : "Reanalizar"}</button></div>
  ${canSpeak ? "" : `<p class="small muted">Para dictar, usa el micrófono del teclado.</p>`}
  <p class="ferr" id="ferr" role="alert"></p><div id="live" aria-live="polite"></div></section>`;
}
// Mapa de la ruta (Leaflet + teselas de OpenStreetMap; en oscuro se invierten con un filtro). La ruta solo la ve su dueño.
let leafletP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  return leafletP ||= new Promise((ok, ko) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"; document.head.appendChild(css);
    const js = document.createElement("script"); js.src = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"; js.onload = () => ok(window.L); js.onerror = e => { leafletP = null; ko(e); }; document.head.appendChild(js);
  });
}
function baseMap(L, el) {
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  const map = L.map(el, { zoomControl: false, attributionControl: true, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, tap: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, className: dark ? "osm-dark" : "", attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  map.attributionControl.setPrefix(false);
  return { map, dark };
}
// Segmento de una subida del club: la subida entera en gris y, encima, el tramo que se compara.
const spanOf = t => !t ? [0, 4] : /segunda mitad/.test(t) ? [2, 4] : /central/.test(t) ? [1, 3] : (m => m ? [+m[1] / 25, +m[2] / 25] : [0, 4])(/del (\d+) % al (\d+) %/.exec(t));
async function toggleSegment(btn) {
  const box = btn.closest(".card").querySelector(".segmap");
  const open = box.hidden;
  box.hidden = !open; btn.setAttribute("aria-expanded", String(open)); btn.textContent = open ? "Ocultar segmento" : "Ver segmento";
  if (!open || box.dataset.done) return;
  box.innerHTML = `<div class="segm"></div><p class="muted small segleg"><span><span class="dot g"></span> Empieza a contar</span><span><span class="dot r"></span> Termina</span><span><span class="ln"></span> Resto de la subida</span></p>`;
  try {
    if (!S.refClimbs) { const { data } = await sb.from("ref_climbs").select("key,name,checkpoints,path"); S.refClimbs = Object.fromEntries((data || []).map(x => [x.key, x])); }
    const c = S.refClimbs[btn.dataset.seg]; if (!c) throw 0;
    const cps = c.checkpoints || [], path = c.path?.length > 1 ? c.path : cps, [a, b] = spanOf(btn.dataset.tramo);
    const near = p => path.reduce((bi, q, i) => ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < (path[bi][0] - p[0]) ** 2 + (path[bi][1] - p[1]) ** 2 ? i : bi), 0);
    const i0 = cps[a] ? near(cps[a]) : 0, i1 = cps[b] ? Math.max(i0 + 1, near(cps[b])) : path.length - 1;
    const L = await loadLeaflet(), { map, dark } = baseMap(L, box.querySelector(".segm"));
    L.polyline(path, { color: dark ? "#9aa5a1" : "#6b7773", weight: 4, opacity: .7, dashArray: "6 6" }).addTo(map);
    const seg = L.polyline(path.slice(i0, i1 + 1), { color: dark ? "#ff7a3d" : "#e85d1f", weight: 5, opacity: .95, lineJoin: "round" }).addTo(map);
    L.circleMarker(path[i0], { radius: 6, color: "#fff", weight: 2, fillColor: "#2fb36b", fillOpacity: 1 }).addTo(map).bindTooltip("Empieza a contar", { direction: "top" });
    L.circleMarker(path[i1], { radius: 6, color: "#fff", weight: 2, fillColor: "#d64545", fillOpacity: 1 }).addTo(map).bindTooltip("Termina", { direction: "top" });
    map.fitBounds(L.polyline(path).getBounds(), { padding: [16, 16] });
    box.dataset.done = 1;
  } catch { box.innerHTML = `<p class="muted small">No he podido cargar el mapa del segmento.</p>`; }
}
document.addEventListener("click", e => { const b = e.target.closest?.("[data-seg]"); if (b) { e.preventDefault(); if (b.getAttribute("aria-expanded") !== "true") trackView("accion:ver_segmento"); toggleSegment(b); } });
async function drawRoute(r) {
  const el = $("#rmap"), pts = r.metrics?.route; if (!el || !(pts?.length > 1)) return;
  try {
    const L = await loadLeaflet(); if (!el.isConnected) return;
    const { map, dark } = baseMap(L, el);
    const line = L.polyline(pts, { color: dark ? "#ff7a3d" : "#e85d1f", weight: 4, opacity: .95, lineJoin: "round" }).addTo(map);
    L.circleMarker(pts[0], { radius: 5, color: "#fff", weight: 2, fillColor: "#2fb36b", fillOpacity: 1 }).addTo(map);
    L.circleMarker(pts[pts.length - 1], { radius: 5, color: "#fff", weight: 2, fillColor: "#d64545", fillOpacity: 1 }).addTo(map);
    map.fitBounds(line.getBounds(), { padding: [18, 18] });
  } catch { el.closest(".map")?.remove(); }
}
function detailView(r) {
  const m = r.metrics || {}, d = pd(r.date), pend = r.status !== "analizada", p = r.plan && r.plan.date === r.date ? r.plan : null;
  const ifOver = p?.objetivos?.if_max && m.if > p.objetivos.if_max;
  const others = (r.insights || []).filter(x => !(r.climbs || []).some(c => x.includes(c.climb))).filter(x => !(m.pacing_meaningful === false && x.startsWith("**Resistencia")));
  const q = m.quarters_np || [], qmx = Math.max(...q, 200);
  return `<header style="display:flex;flex-direction:column;gap:6px"><p class="eyebrow">${DAYS[d.getDay()]} ${d.getDate()} de ${MON[d.getMonth()]} · ${m.discipline === "mtb" ? "MTB" : "Carretera"}</p>
    <h1>${esc(r.title || "Salida")}</h1><div class="row"><span class="pill ${(PILL[r.status] || PILL.pendiente)[0]}">${{ pendiente: "Pendiente de feedback", en_cola: CLOCK + "En cola", analizada: "Analizada", historial: "Historial" }[r.status] || "Pendiente de feedback"}</span>${p ? `<span class="muted small">Plan: ${esc(p.tipo)}</span>` : ""}</div></header>
  ${m.route?.length > 1 ? `<section class="card map"><div id="rmap" role="img" aria-label="Mapa de la ruta"></div></section>` : ""}
  <div class="stats">
    <div class="stat"><b>${m.km ?? "–"} km</b><span>distancia</span></div><div class="stat"><b>${m.elev_m ?? "–"} m</b><span>desnivel</span></div>
    <div class="stat"><b>${esc(m.moving || "–")}</b><span>en movimiento</span></div><div class="stat"><b style="${ifOver ? "color:var(--hot)" : ""}">${m.if != null ? dec(m.if) : "–"}</b><span>IF${p?.objetivos?.if_max ? ` · plan ≤ ${dec(p.objetivos.if_max)}` : ""}</span></div>
    <div class="stat"><b>${m.np_w ?? "–"} W</b><span>potencia normalizada</span></div><div class="stat"><b>${m.load ?? "–"}</b><span>carga</span></div>
    <div class="stat"><b>${m.avg_hr ?? "–"}</b><span>ppm de media · máx ${m.max_hr ?? "–"}</span></div><div class="stat"><b>${m.kj ? nf(m.kj) : "–"}</b><span>kJ de trabajo</span></div>
  </div>
  ${m.fitness ? `<p class="small muted">Tras la salida: fitness ${m.fitness.ctl}, fatiga ${m.fitness.atl}, forma ${m.fitness.tsb}.</p>` : ""}
  ${pend ? feedbackHTML(r) : analysisHTML(r)}
  ${climbsHTML(r)}${refHTML(r)}
  ${others.length ? `<section class="card"><h3>Lo que ve el robot</h3><ul class="ins">${others.map(x => `<li>${md(x)}</li>`).join("")}</ul></section>` : ""}
  ${q.length ? `<section class="card"><h3>Ritmo por cuartos</h3><div class="bars">${q.map((v, i) => `<div class="bar"><span>${i + 1}.º cuarto</span><div class="track"><div class="fill" style="width:${v / qmx * 100}%"></div></div><span class="v">${v} W</span></div>`).join("")}</div><p class="small muted">Potencia normalizada.${m.pacing_meaningful === false ? " El último cuarto incluye la vuelta o la bajada." : ""}</p></section>` : ""}
  ${!pend ? feedbackHTML(r) : ""}
  ${r.intervals_url ? `<p class="small"><a href="${esc(r.intervals_url)}" target="_blank" rel="noopener">Ver en intervals.icu ›</a></p>` : ""}`;
}
function settingsView() {
  const perm = "Notification" in window ? Notification.permission : "unsupported";
  return `<header><h1>Ajustes</h1></header>
  <section class="card settings">
    <div class="rowi"><span>Cuenta</span><span class="muted small">${esc(session.user.email)}</span></div>
    <div class="rowi"><span>Avisos tras cada salida</span>${perm === "unsupported" || !standalone ? `<span class="muted small">${standalone ? "No disponibles" : "Instala la app para activarlos"}</span>` : `<button class="switch ${perm === "granted" && store.get("coach-push", 0) ? "on" : ""}" id="push-toggle" aria-label="Avisos"></button>`}</div>
    <div class="rowi"><span>intervals.icu</span>${S.profile?.intervals_connected ? `<span class="muted small">Conectado${S.profile.import_status === "importando" ? " · importando" : ""}</span>` : `<button class="btn" id="icu-connect" style="min-height:36px;padding:6px 12px">Conectar</button>`}</div>
    <div class="rowi"><span>Tu ficha</span><button class="btn" id="edit-profile" style="min-height:36px;padding:6px 12px">Editar</button></div>
    <div class="rowi"><span>Qué ve la grupeta</span><button class="btn" data-open="compartir" style="min-height:36px;padding:6px 12px">Elegir</button></div>
    ${S.profile?.athlete_key === "manu" ? `<div class="rowi"><span>Uso de la fase Beta</span><button class="btn" data-open="uso" style="min-height:36px;padding:6px 12px">Ver</button></div>` : ""}
    <div class="rowi"><span>Versión</span><span class="muted small">${VERSION} <span class="beta sm">Beta</span></span></div>
  </section>
  <button class="btn block" id="logout" style="color:var(--hot)">Cerrar sesión</button>`;
}


/* ---------- Grupeta: comunidad de la fase Beta ---------- */
function avatarHTML(name, url, size = 40) {
  const ini = esc(String(name || "?").trim()[0]?.toUpperCase() || "?");
  return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px">${url ? `<img src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}<span>${ini}</span></span>`;
}
function markSeen() { if (Date.now() - store.get("coach-seen", 0) > 30 * 60e3) { store.set("coach-seen", Date.now()); callFn("seen"); } }
let commBusy = false;
async function loadCommunity(force = false) {
  if (commBusy || (!force && S.community && Date.now() - (S.communityAt || 0) < 120e3)) return;
  commBusy = true;
  const res = await callFn("community");
  commBusy = false;
  if (res.ok) { S.community = res; S.communityAt = Date.now(); if (tab === "grupeta" && $("#content")) { $("#content").innerHTML = groupView(); wireGroup(); } if (/^#(m-|subidas)/.test(location.hash)) renderSheet(); }
}
const SHARE_OPTS = [
  ["semana", "Tu semana", "Salidas, horas y % de tu objetivo de carga."],
  ["salidas", "Tus últimas salidas", "Fecha, distancia, desnivel y tiempo."],
  ["subidas", "Tus tiempos en las subidas del club", "Para la tabla de cada subida."],
];
function shareCard(full) {
  const cur = S.community?.share || { semana: true, salidas: true, subidas: true };
  return `<section class="card share" id="share-card">
    <p class="muted small">Todos los de la fase Beta aparecéis en la grupeta con nombre, foto y bici. Tú eliges qué más se ve de ti. Nunca se comparten tu objetivo, tu salud, lo que le cuentas al coach ni sus análisis.</p>
    ${SHARE_OPTS.map(([k, t, d]) => `<div class="rowi"><div><div>${t}</div><div class="muted small">${d}</div></div><button class="switch ${cur[k] ? "on" : ""}" data-share="${k}" aria-label="${t}"></button></div>`).join("")}
    <button class="btn primary block" id="share-save">Guardar</button>
  </section>`;
}
function wireShare() {
  const card = $("#share-card"); if (!card) return;
  card.onclick = async e => {
    const sw = e.target.closest("[data-share]");
    if (sw) { sw.classList.toggle("on"); return; }
    if (e.target.closest("#share-save")) {
      const b = $("#share-save"), body = {}; card.querySelectorAll("[data-share]").forEach(x => (body[x.dataset.share] = x.classList.contains("on")));
      b.disabled = true; b.textContent = "Guardando…";
      const res = await callFn("share", body);
      if (!res.ok) { b.disabled = false; b.textContent = "Reintentar"; return; }
      toast("Guardado");
      await loadCommunity(true);
      if (location.hash === "#compartir") sheetBack(); else if (tab === "grupeta") { $("#content").innerHTML = groupView(); wireGroup(); }
    }
  };
}
function wireGroup() { wireShare(); wireClub(); }
const dshort = d => { const x = pd(d); return `${DAYS[x.getDay()]} ${x.getDate()} ${MON[x.getMonth()]}`; };
function lastRide(m) {
  const r = m.salidas?.[0];
  return r ? `${esc(dshort(r.date))} · ${esc(r.title || "Salida")}` : m.salidas ? "Sin salidas recientes" : "Prefiere no mostrar sus salidas";
}
function memberRow(m) {
  return `<button class="mrow${m.me ? " me" : ""}" data-member="${esc(m.id)}">${avatarHTML(m.name, m.avatar, 44)}<div class="mtxt"><p class="t">${esc(m.name)}${m.me ? ` <span class="youtag">Tú</span>` : ""}</p><p class="m">${lastRide(m)}</p></div><span class="chev">›</span></button>`;
}
function memberDetail(m) {
  const w = m.semana, c = S.community;
  const climbs = (c?.subidas || []).map(x => { const i = x.riders.findIndex(r => r.id === m.id); return i < 0 ? null : { ...x.riders[i], name: x.name, disc: x.disc, pos: i + 1, of: x.riders.length }; }).filter(Boolean);
  return `<header class="mhero">${avatarHTML(m.name, m.avatar, 84)}<h1>${esc(m.name)}</h1>${m.bici ? `<p class="muted">${esc(m.bici)}</p>` : ""}</header>
  ${w ? `<section class="card"><h3>Esta semana</h3><div class="mweek"><div><b>${w.salidas}</b><span>salidas</span></div><div><b>${String(w.horas).replace(".", ",")}</b><span>horas</span></div>${w.pct != null ? `<div style="flex:1"><b>${w.pct} %</b><span>de su objetivo de carga</span><i class="pbar"><i style="width:${Math.min(100, w.pct)}%"></i></i></div>` : ""}</div></section>` : ""}
  ${m.salidas?.length ? `<section class="card"><h3>Últimas salidas</h3><div class="mrides">${m.salidas.map(r => `<div><span class="muted small">${esc(dshort(r.date))}</span><span class="tt">${esc(r.title || "Salida")}</span><span class="muted small">${r.km ?? "–"} km · ${r.elev ?? "–"} m</span></div>`).join("")}</div></section>` : ""}
  ${climbs.length ? `<section class="card"><h3>Subidas del club</h3><div class="mrides">${climbs.map(x => `<div><span class="muted small">${x.pos}.º de ${x.of}</span><span class="tt">${esc(x.name)}${x.disc ? ` · ${x.disc === "mtb" ? "MTB" : "carretera"}` : ""}</span><span><b>${esc(x.best)}</b></span></div>`).join("")}</div><button class="link" data-open="subidas" style="margin-top:10px;color:var(--pine)">Ver las tablas completas ›</button></section>` : ""}
  ${!w && !m.salidas && !climbs.length ? `<div class="empty">${esc(m.name.split(" ")[0])} prefiere no mostrar más datos.</div>` : ""}`;
}
function climbCard(c) {
  return `<section class="card climb"><h3>${esc(c.name)} <span class="pill">${c.disc === "mtb" ? "MTB" : "Carretera"}</span></h3><p class="muted small">${c.tramo ? `Se compara ${esc(c.tramo)}: es el tramo que se mide igual en todas las pasadas. ` : ""}<button class="link inline" data-seg="${esc(c.key)}" data-tramo="${esc(c.tramo || "")}" aria-expanded="false">Ver segmento</button></p><div class="segmap" hidden></div>
    <ol class="rank">${c.riders.map((r, i) => `<li class="${r.me ? "me" : ""}"><span class="pos">${i + 1}</span>${i === 0 ? `<span class="first" title="Mejor tiempo">${ICON.trophy}</span>` : ""}${avatarHTML(r.name, r.avatar, 30)}<span class="nm"><span class="who">${esc(r.me ? "Tú" : r.name.split(" ")[0])}</span><span class="muted small">última ${esc(r.last)} · ${esc(dshort(r.last_date))}${r.passes ? ` · ${r.passes} ${r.passes === 1 ? "vez" : "veces"}` : ""}</span></span><b class="tm">${esc(r.best)}</b></li>`).join("")}</ol></section>`;
}
function groupView() {
  if (clubOn()) return clubView();
  const c = S.community;
  if (!c) return `<header><p class="eyebrow">Tikismikis</p><h1>Grupeta</h1></header><div class="empty">Cargando la grupeta…</div>`;
  // Todos en un solo listado (tú incluido), por la salida más reciente.
  const all = [...c.members].sort((a, b) => String(b.salidas?.[0]?.date || "").localeCompare(String(a.salidas?.[0]?.date || "")));
  // Subidas del club arriba, con tu mejor puesto como gancho.
  let best = null;
  (c.subidas || []).forEach(x => { const i = x.riders.findIndex(r => r.me); if (i >= 0 && (!best || i < best.pos - 1)) best = { pos: i + 1, name: x.name }; });
  const climbs = c.subidas?.length ? `<button class="card clubc" data-open="subidas"><span class="ico">${ICON.trophy}</span><span class="mtxt"><span class="t">Subidas del club</span><span class="m">${best ? `Eres <b>${best.pos}.º</b> en ${esc(best.name)}` : `${c.subidas.length} subida${c.subidas.length === 1 ? "" : "s"} con tiempos de la grupeta`}</span></span><span class="chev">›</span></button>` : "";
  return `<header><p class="eyebrow">Tikismikis · fase Beta</p><h1>Grupeta</h1></header>
  ${climbs}
  <h2 class="sect">${all.length} ciclista${all.length === 1 ? "" : "s"}</h2>
  <section class="card list">${all.map(memberRow).join("")}</section>
  ${!c.decided ? `<p class="muted small" style="margin:-4px 4px 0">Se ve tu semana, tus salidas y tus subidas. <button class="link inline" data-open="compartir">Elegir qué mostrar</button></p>` : ""}`;
}

/* ---------- Club (v1.20, detrás de profiles.flags.club) ---------- */
// La pestaña Grupeta pasa a ser «Club»: la salida del club preparada para cada socio (convocatoria + su carga),
// los miembros con su escudo y, para administradores, la biblioteca de rutas y los socios. Servidor: función «club».
const clubOn = () => !!S.profile?.flags?.club;
const SHIELD = (s = 18, c = "currentColor") => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/></svg>`;
ICON.club = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/></svg>';
const ICO_MTB = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 19 9 8l4 6.5 2.5-3.5 6 8z"/></svg>';
const ICO_ROAD = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M5.5 17 9 10h7l2.5 7M9 10l2.5 7L16 10l.5-3h2a2 2 0 0 1 0 4h-.8M7.5 8.5h3"/></svg>';
const ICO_GROUP = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><circle cx="5.5" cy="7.5" r="2.6"/><circle cx="14.5" cy="7.5" r="2.6"/><path d="M5.5 7.5 8 4h4.5l2 3.5M8 4l2 3.5L12.5 4M7 2h2"/><circle cx="9.5" cy="18" r="2.6"/><circle cx="18.5" cy="18" r="2.6"/><path d="M9.5 18 12 14.5h4.5l2 3.5M12 14.5l2 3.5 2.5-3.5M11 12.5h2"/></svg>';
const ICO_MAP = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 3 1"/><path d="M9 4l6 2 6-2v6"/><path d="M9 4v14"/><path d="M18 22s-4-3.3-4-6.3a4 4 0 0 1 8 0c0 3-4 6.3-4 6.3z"/><circle cx="18" cy="15.7" r="1.3"/></svg>';
const ICO_EDIT = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';
const PIN = '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
const CL = { week: {}, busy: false, tips: {}, routes: null, members: null, myRides: null, later: store.get("club-later", []) };
const thou = n => String(Math.round(+n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const discTxt = d => d === "mtb" ? "MTB" : d === "road" ? "carretera" : "";
// Las zonas de paso tal cual las escribe el club; el tramo clave entre asteriscos va en negrita.
const rutaHTML = t => esc(t || "").replace(/\*([^*]+)\*/g, "<b>$1</b>");
const clubDay = (k, h) => { const d = pd(k); return `${cap(WDL[d.getDay()])} ${d.getDate()}${h ? " · " + esc(h) : ""}`; };
function decodePoly(p) {
  const out = []; let i = 0, lat = 0, lng = 0;
  while (i < (p || "").length) {
    for (const k of [0, 1]) { let b, sh = 0, r = 0; do { b = p.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); const d = r & 1 ? ~(r >> 1) : r >> 1; if (k) lng += d; else lat += d; }
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
}
async function loadClub(force = false) {
  if (!clubOn() || CL.busy || (!force && S.club && Date.now() - (S.clubAt || 0) < 60e3)) return;
  CL.busy = true;
  const res = await callFn("club_state");
  CL.busy = false;
  if (res.ok) {
    S.club = res; S.clubAt = Date.now(); loadWeekFit();
    if (tab === "grupeta" && $("#content") && !location.hash) { $("#content").innerHTML = groupView(); wireGroup(); }
    if (/^#(cs-|coach)/.test(location.hash)) renderSheet();
    clubTips();
  }
}
// El consejo del coach se pide solo para las salidas desplegadas y una vez por sesión.
function clubTips() {
  (S.club?.rides || []).filter(r => r.expanded && !r.tip && !CL.tips[r.id]).slice(0, 2).forEach(async r => {
    CL.tips[r.id] = "…";
    const res = await callFn("club_tip", { ride_id: r.id });
    CL.tips[r.id] = res.ok ? res.tip : "x";
    if (res.ok) r.tip = res.tip;
    const el = document.querySelector(`[data-ctip="${r.id}"]`); if (el) el.outerHTML = tipHTML(r);
  });
}
// Reajustar la semana al apuntarse (v1.23, función «clubweek»): si la convocatoria choca con una sesión dura del día de
// antes o de después, lo dice; «Reajustar» pide propuesta al coach y nada cambia hasta «Aplicar». Al borrarse, ofrece recuperar.
async function loadWeekFit() {
  if (!(S.club?.rides || []).length) return;
  const res = await callFn("cweek_state"); if (!res.ok) return;
  CL.week = res.rides || {}; paintWeekFit();
}
function paintWeekFit() { document.querySelectorAll("[data-cwk]").forEach(el => { el.outerHTML = weekFitHTML(el.dataset.cwk); }); }
function weekFitHTML(id) {
  const w = CL.week[id], wrap = x => `<div class="cwk" data-cwk="${esc(id)}"${x ? "" : " hidden"}>${x}</div>`;
  if (!w) return wrap("");
  if (w.k === "aplicada") return wrap(`<p class="tst aplicada cwk-ok">${TCK}Semana reajustada</p>`);
  const name = d => esc(d.tipo) + (d.duracion && !/^0/.test(d.duracion) ? " · " + esc(d.duracion) : "");
  const rows = w.dias.map(d => `<div class="trow"><b>${tDay(d.fecha)}</b><span>${d.antes ? `<s>${esc(d.antes)}</s><br>` : ""}${name(d)}${d.tentativa ? '<br><span class="ttag">Propuesta · si puedes</span>' : ""}</span></div>`).join("");
  const [t, a1, l1, l2] = { choque: ["Dos días duros seguidos", "propose", "Reajustar", "Dejarla así"], propuesta: ["Así quedaría", "apply", "Aplicar", "Ahora no"], recuperar: ["¿Recuperas lo que tenías?", "restore", "Recuperar", "Dejarla así"] }[w.k];
  const busy = CL.weekBusy === id;
  return wrap(`<section class="tprop"><p class="eyebrow">${t}</p>${rows}${w.nota ? `<p class="tnote">${esc(w.nota)}</p>` : ""}${busy ? `<p class="tst" role="status">${a1 === "propose" ? "Mirando tu semana…" : "Guardando…"}</p>` : `<div class="tbtns"><button class="btn primary" data-cwa="${a1}" data-cwid="${esc(id)}">${l1}</button><button class="btn" data-cwa="dismiss" data-cwid="${esc(id)}">${l2}</button></div>`}</section>`);
}
function showWeekFit(id) { const el = [...document.querySelectorAll(`[data-cwk="${id}"]`)].pop(); if (el && !el.hidden) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
async function weekFitDo(btn) {
  const id = btn.dataset.cwid, a = btn.dataset.cwa; if (CL.weekBusy) return;
  CL.weekBusy = id; paintWeekFit();
  let res; try { res = await callFn("cweek_" + a, { ride_id: id }); } catch { res = { ok: false, error: "red" }; }
  CL.weekBusy = null;
  if ("view" in res) { if (res.view) CL.week[id] = res.view; else delete CL.week[id]; }
  if (!res.ok) toast(res.error === "cambiado" ? "Tu plan ha cambiado. Míralo otra vez." : limitMsg(res, "mensajes al Coach") || "No se pudo hacer. Inténtalo otra vez.");
  else if (a === "apply" || a === "restore") { toast(a === "apply" ? "Semana reajustada" : "Sesión recuperada"); try { await loadAll(); } catch {} }
  paintWeekFit();
  if (res.ok && a === "propose") showWeekFit(id);
}
function tipHTML(r) {
  let t = null; try { t = r.tip ? JSON.parse(r.tip) : null; } catch {}
  const wait = !t && CL.tips[r.id] === "…";
  if (!t && !wait) return `<span data-ctip="${esc(r.id)}" hidden></span>`;
  return `<div class="ctip" data-ctip="${esc(r.id)}"><span class="av2 sm" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15 3h6v4.5h-3.5l-2 2v-2H15z"/></svg></span><span><span class="ctip-h">Coach · para ti${t ? `<i class="sem ${esc(t.s)}" aria-label="${{ verde: "Te viene bien", ambar: "Con cuidado", rojo: "Mejor no" }[t.s] || ""}"></i>` : ""}</span><span class="ctip-t">${t ? esc(t.t) : "Mirando cómo te viene…"}</span></span></div>`;
}
// Orden: la oficial más cercana desplegada; si no hay oficial, la primera. El resto, compactas.
function clubSorted() {
  const rs = [...(S.club?.rides || [])];
  const first = rs.find(r => r.official) || rs[0];
  rs.forEach(r => (r.expanded = r === first));
  return rs;
}
const ICO_SEND = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.5M8 7l4-3.5L16 7"/><path d="M7 11H5v9.5h14V11h-2"/></svg>';
// Detalles sin copy de más: «Ritmo» a secas y los apuntados aparte, como lista de nombres.
function rideParts(r) {
  const ls = (r.lineas || []).map(l => l.replace(/^(\P{L}*)ritmo anunciado\s*:/iu, "$1Ritmo:")), isAp = l => /^\P{L}*(apuntados|asistentes)\s*:/iu.test(l);
  const who = ls.filter(isAp).flatMap(l => l.replace(/^[^:]+:/, "").split(/,|\s+y\s+/)).map(x => x.trim().replace(/\.$/, "")).filter(Boolean);
  return { rest: ls.filter(l => !isAp(l)), who };
}
const ICO_WHO = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.9a3.4 3.4 0 0 1 0 6.2M18.5 14.4a6.5 6.5 0 0 1 3 5.6"/></svg>';
const canEditRide = r => !!(S.club?.me?.admin || r.mine);
function clubRideCard(r, full) {
  const disc = discTxt(r.disc);
  const acts = `<span class="cr-ic">${canEditRide(r) ? `<button class="iconbtn" data-open="cs-edit-${esc(r.id)}" aria-label="Editar convocatoria">${ICO_EDIT}</button>` : ""}<button class="iconbtn" data-open="cs-msg-${esc(r.id)}" aria-label="Compartir convocatoria">${ICO_SEND}</button></span>`;
  const head = r.official
    ? `<div class="cr-h">${SHIELD(20)}<b>Ruta oficial${disc ? " " + disc : ""}</b>${acts}</div>`
    : `<div class="cr-h plain"><b>Convocatoria${disc ? " " + disc : ""}</b><span>${r.mine ? "la propones tú" : r.shared_by_name ? "la propone " + esc(r.shared_by_name) : ""}</span>${acts}</div>`;
  const { rest: lines, who } = rideParts(r);
  const meta = [r.km ? dec(r.km, 0) + " km" : "", r.elev_m ? thou(r.elev_m) + " m" : "", r.tiempo ? esc(r.tiempo) : ""].filter(Boolean).join(" · ");
  return `<section class="card cride${r.official ? " off" : ""}">${head}<div class="cr-b">
    ${r.titulo ? `<p class="cr-tit">${esc(r.titulo)}</p>` : ""}
    <div class="cr-when"><span class="cr-d">${ICO_GROUP}<span class="num">${clubDay(r.date, r.hora)}</span></span>${r.lugar ? `<span class="cr-l">${PIN}<span>${esc(r.lugar)}</span></span>` : ""}</div>
    ${r.ruta ? `<p class="cr-ruta">${rutaHTML(r.ruta)}</p>` : ""}
    ${meta ? `<p class="muted small cr-meta">${meta}</p>` : ""}
    ${lines.length ? `<ul class="cr-ul">${lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
    ${who.length ? `<p class="cr-who" aria-label="Apuntados">${ICO_WHO}<span>${who.map(esc).join(", ")}, …</span></p>` : ""}
    ${r.route?.track ? `<button class="link inline cr-map" data-cmap="${esc(r.id)}" aria-expanded="false">Ver ruta en el mapa</button><div class="cmap" hidden></div>` : ""}
    ${tipHTML(r)}
    <div class="cr-btns"><button class="btn ${r.voy ? "" : "primary"}" data-cvoy="${esc(r.id)}" aria-pressed="${r.voy}">${r.voy ? TCK + "Apuntado" : "Me apunto"}</button><button class="btn" data-ctalk="${esc(r.id)}">Hablar con el coach</button></div>
    ${weekFitHTML(r.id)}
    ${full ? clubRideAdmin(r) : ""}
  </div></section>`;
}
function clubRideAdmin(r) {
  const a = S.club?.me?.admin, b = [];
  if (a) b.push(`<button class="btn" data-coff="${esc(r.id)}" data-v="${r.official ? 0 : 1}">${r.official ? "Quitar «oficial»" : "Marcar como oficial"}</button>`);
  if (a || r.mine) b.push(`<button class="btn" data-chide="${esc(r.id)}">Quitar del club</button>`);
  return b.length ? `<div class="cr-adm">${b.join("")}</div>` : "";
}
function clubCompact(r) {
  const meta = [discTxt(r.disc) === "MTB" ? "MTB" : discTxt(r.disc) ? "Carretera" : "", r.km ? dec(r.km, 0) + " km" : "", r.elev_m ? thou(r.elev_m) + " m" : "", r.official ? "oficial" : r.mine ? "la propones tú" : r.shared_by_name ? "la propone " + esc(r.shared_by_name) : ""].filter(Boolean).join(" · ");
  return `<button class="mrow ccomp" data-open="cs-${esc(r.id)}"><span class="ico">${r.official ? SHIELD(20, "var(--pine)") : r.disc === "mtb" ? ICO_MTB : ICO_ROAD}</span><span class="mtxt"><span class="t">${clubDay(r.date, r.hora)}${r.voy ? ` <span class="youtag">Apuntado</span>` : ""}</span><span class="m">${r.lugar ? esc(r.lugar) + " · " : ""}${rutaHTML(r.ruta || "")}</span><span class="m">${meta}</span></span><span class="chev">›</span></button>`;
}
function memberBadge(id) {
  const m = S.club?.members?.[id];
  return m?.role === "socio" ? "socio" : m?.role === "amigo" ? "amigo" : "";
}
function clubMemberRow(m) {
  const cm = S.club?.members?.[m.id], role = cm?.role;
  const sub = role === "socio" ? `${cm.since_year ? "Socio desde " + cm.since_year : "Socio"} · ${lastRide(m)}` : role === "amigo" ? `Amigo del club · ${lastRide(m)}` : lastRide(m);
  return `<button class="mrow cmem${m.me ? " me" : ""}" data-member="${esc(m.id)}"><span class="cmav ${role || ""}">${avatarHTML(m.name, m.avatar, 44)}${role === "socio" ? `<span class="cbadge">${SHIELD(14, "var(--pine)")}</span>` : ""}</span><div class="mtxt"><p class="t">${esc(m.name)}${m.me ? ` <span class="youtag">Tú</span>` : ""}${m.me && S.club?.me?.admin ? ` <span class="ctag">Admin</span>` : ""}</p><p class="m">${sub}</p></div><span class="chev">›</span></button>`;
}
const CLUB_ILL = {
  rutas: '<svg aria-hidden="true" width="120" height="120" viewBox="0 0 120 120"><defs><radialGradient id="clrug" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><linearGradient id="clrua" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6fbf8"/><stop offset="1" stop-color="#c6ddd1"/></linearGradient><linearGradient id="clrub" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9e9e0"/><stop offset="1" stop-color="#9dbfae"/></linearGradient><radialGradient id="clruc" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#ffe0b3"/><stop offset=".5" stop-color="#f2a65a"/><stop offset="1" stop-color="#c2661f"/></radialGradient></defs><ellipse cx="60" cy="106" rx="44" ry="8" fill="url(#clrug)"/><path d="M16 40 42 32 48 92 20 100Z" fill="url(#clrua)"/><path d="M42 32 72 40 76 100 48 92Z" fill="url(#clrub)"/><path d="M72 40 100 32 104 92 76 100Z" fill="url(#clrua)"/><path d="M16 40 42 32 72 40 100 32" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" stroke-linejoin="round"/><path d="M20 74c6-6 14-4 19-9 4-4 4-10 6-12l2 23-25 10Z" fill="#4fa97f" opacity=".45"/><path d="M74 74c6 2 10-4 16-4 5 0 8 4 12 2l1 18-27 8Z" fill="#4fa97f" opacity=".45"/><path d="M27 86c7-5 8-17 17-19s10 10 19 7 5-17 14-19c6-1 9 2 11 0" fill="none" stroke="#fff6ea" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><path d="M27 86c7-5 8-17 17-19s10 10 19 7 5-17 14-19c6-1 9 2 11 0" fill="none" stroke="#134a34" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27" cy="86" r="3.6" fill="#fff6ea" stroke="#134a34" stroke-width="2.2"/><ellipse cx="88" cy="56" rx="7" ry="2.6" fill="#0e1513" opacity=".28"/><path d="M88 56s-15-15-15-26a15 15 0 0 1 30 0c0 11-15 26-15 26Z" fill="url(#clruc)"/><circle cx="88" cy="30" r="5.4" fill="#fff6ea"/><path d="M78 24a12 12 0 0 1 8-7" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/></svg>',
  miembros: '<svg aria-hidden="true" width="120" height="120" viewBox="0 0 120 120"><defs><radialGradient id="clmig" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><linearGradient id="clmia" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4fb488"/><stop offset="1" stop-color="#134a34"/></linearGradient><linearGradient id="clmis" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f9a70"/><stop offset="1" stop-color="#123f2d"/></linearGradient><linearGradient id="clmik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6f5e3"/><stop offset="1" stop-color="#a6e6c4"/></linearGradient><radialGradient id="clmic" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#ffe0b3"/><stop offset=".5" stop-color="#f2a65a"/><stop offset="1" stop-color="#c2661f"/></radialGradient></defs><ellipse cx="60" cy="106" rx="40" ry="8" fill="url(#clmig)"/><path d="M40 24 14 42l11 20 17-9Z" fill="url(#clmis)"/><path d="M80 24l26 18-11 20-17-9Z" fill="url(#clmis)"/><path d="M14 42l11 20 5-2.6-11-20Z" fill="#f2a65a"/><path d="M106 42 95 62l-5-2.6 11-20Z" fill="#c2661f"/><path d="M40 24 50 18c4 6 16 6 20 0l10 6 2 74H38Z" fill="url(#clmia)"/><path d="M70 28 80 24l2 74H72Z" fill="#0f3a29" opacity=".3"/><path d="M50 18c4 6 16 6 20 0l3 2c-4 10-22 10-26 0Z" fill="url(#clmik)"/><path d="M60 28v70" stroke="#0f3a29" stroke-opacity=".45" stroke-width="1.6"/><path d="M42 26 49 21.5" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><path d="M38 90h44v8H38Z" fill="#0f3a29" opacity=".4"/><path d="M48 42 39 45v7c0 7 4 12 9 14 5-2 9-7 9-14v-7Z" fill="url(#clmic)"/><path d="M48 46 43 48v4c0 4 2 7 5 9Z" fill="#fff6ea" opacity=".55"/></svg>',
  tramos: '<svg aria-hidden="true" width="120" height="120" viewBox="0 0 120 120"><defs><radialGradient id="cltrg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><linearGradient id="cltra" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fe0bd"/><stop offset="1" stop-color="#3a8a64"/></linearGradient><linearGradient id="cltrb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8f6a"/><stop offset="1" stop-color="#123f2d"/></linearGradient><linearGradient id="cltrh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b6e50"/><stop offset="1" stop-color="#0f3326"/></linearGradient><radialGradient id="cltrc" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#ffe0b3"/><stop offset=".5" stop-color="#f2a65a"/><stop offset="1" stop-color="#c2661f"/></radialGradient></defs><ellipse cx="60" cy="106" rx="46" ry="8" fill="url(#cltrg)"/><path d="M58 104 84 52 112 104Z" fill="url(#cltrh)"/><path d="M10 104 46 30 80 104Z" fill="url(#cltrb)"/><path d="M10 104 46 30 52 42 36 104Z" fill="url(#cltra)"/><path d="M46 30 54 46 49 49 45 44 40 47Z" fill="#effaf4"/><path d="M30 102c9-6 4-14 14-18s15 3 18-7-6-12-2-21c2-4 4-6 0-11" fill="none" stroke="#fff6ea" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 5"/><path d="M46 31V10" stroke="#e7eeea" stroke-width="2.6" stroke-linecap="round"/><path d="M47 10h20l-5 6.5 5 6.5H47Z" fill="url(#cltrc)"/></svg>',
  ventajas: '<svg aria-hidden="true" width="120" height="120" viewBox="0 0 120 120"><defs><radialGradient id="clveg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><linearGradient id="clveb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6fbf8"/><stop offset="1" stop-color="#c6ddd1"/></linearGradient><radialGradient id="clvea" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#ffe0b3"/><stop offset=".5" stop-color="#f2a65a"/><stop offset="1" stop-color="#c2661f"/></radialGradient></defs><ellipse cx="60" cy="106" rx="40" ry="8" fill="url(#clveg)"/><g transform="rotate(-14 60 58)"><path d="M20 38h80v12.0a8.0 8.0 0 0 0 0 16.0v12.0H20v-12.0a8.0 8.0 0 0 0 0-16.0Z" fill="url(#clveb)"/></g><g transform="rotate(7 60 64)"><path d="M18 44h84v12.6a8.4 8.4 0 0 0 0 16.8v12.6H18v-12.6a8.4 8.4 0 0 0 0-16.8Z" fill="url(#clvea)"/><path d="M26 45.5h68" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/><path d="M78 47v36" stroke="#fff6ea" stroke-width="2" stroke-dasharray="3 4" opacity=".85"/><circle cx="38" cy="56" r="5.4" fill="none" stroke="#14332e" stroke-width="3.6"/><circle cx="56" cy="74" r="5.4" fill="none" stroke="#14332e" stroke-width="3.6"/><path d="M57 53 37 77" stroke="#14332e" stroke-width="3.8" stroke-linecap="round"/></g></svg>',
  premios: '<svg aria-hidden="true" width="120" height="120" viewBox="0 0 120 120"><defs><radialGradient id="clprg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><linearGradient id="clprb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b9a70"/><stop offset="1" stop-color="#134a34"/></linearGradient><linearGradient id="clprm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f1da"/><stop offset="1" stop-color="#4fa97f"/></linearGradient><radialGradient id="clpra" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#ffe0b3"/><stop offset=".5" stop-color="#f2a65a"/><stop offset="1" stop-color="#c2661f"/></radialGradient><linearGradient id="clpre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9a6"/><stop offset="1" stop-color="#b85f1f"/></linearGradient></defs><ellipse cx="60" cy="106" rx="30" ry="8" fill="url(#clprg)"/><path d="M36 8h18l12 40H48Z" fill="url(#clprb)"/><path d="M84 8H66L54 48h18Z" fill="url(#clprm)"/><path d="M66 8 54 48" stroke="#0f3a29" stroke-opacity=".25" stroke-width="1.4"/><rect x="52" y="42" width="16" height="8" rx="3" fill="url(#clpre)"/><circle cx="60" cy="74" r="27" fill="#c2661f"/><circle cx="59" cy="72.5" r="26" fill="url(#clpra)"/><circle cx="59" cy="72.5" r="19" fill="none" stroke="#fff6ea" stroke-width="2" opacity=".6"/><path d="M59 60.5l3.8 7.7 8.5 1.2-6.1 6 1.4 8.4-7.6-4-7.6 4 1.4-8.4-6.1-6 8.5-1.2Z" fill="#fff6ea"/><path d="M40 64a21 21 0 0 1 12-12" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.6" stroke-linecap="round"/></svg>',
};
// Portada del Club: un carrusel de secciones arriba (siempre en el mismo sitio) y, debajo, solo la sección elegida.
const CLUB_SECS = [["conv", "Convocatorias"], ["rutas", "Rutas"], ["miembros", "Miembros"], ["tramos", "Tramos"]];
const CLUB_BG = { conv: "#1e4a3b", rutas: "#24453a", miembros: "#1c4f3c", tramos: "#3d3222", ventajas: "#43301f", premios: "#2b3b34" };
// Secciones que aún no existen: solo las ven los administradores, apagadas y con «Próximamente».
const CLUB_SOON = [["ventajas", "Ventajas"], ["premios", "Premios"]];
const TOPO = c => `<svg aria-hidden="true" class="ctopo" viewBox="0 0 140 136" preserveAspectRatio="none"><g fill="none" stroke="${c}" stroke-width="1.2"><path d="M-10 104c24-16 46 6 70-8s38-34 92-20"/><path d="M-10 86c26-14 42 4 66-12s42-30 96-16"/><path d="M-10 68c24-12 44 2 64-14s44-26 98-12"/><path d="M-10 50c22-10 44 0 62-14s44-20 100-10"/><path d="M-10 32c22-8 42-2 60-14s46-16 102-8"/><path d="M-10 122c26-16 52 8 76-8s34-34 86-26"/></g></svg>`;
function clubBest() {
  let best = null;
  (S.community?.subidas || []).forEach(x => { const i = x.riders.findIndex(r => r.me); if (i >= 0 && (!best || i < best.pos - 1)) best = { pos: i + 1, name: x.name }; });
  return best;
}
function clubSec() {
  const s = store.get("club-sec", "conv");
  return CLUB_SECS.some(([k]) => k === s) && (s !== "tramos" || S.community?.subidas?.length) ? s : "conv";
}
function clubReel(sec) {
  const c = S.community, best = clubBest();
  const faces = (c?.members || []).filter(m => !m.me).slice(0, 3);
  const extra = {
    miembros: faces.length ? `<span class="cstack">${faces.map(m => avatarHTML(m.name, m.avatar, 26)).join("")}</span>` : "",
    tramos: best ? `<span class="cchip amb">${best.pos}.º</span>` : "",
  };
  const pic = { conv: `<img alt="" src="img/club/convocatorias.webp" width="126" height="126" class="cimg">`, rutas: CLUB_ILL.rutas, miembros: CLUB_ILL.miembros, tramos: CLUB_ILL.tramos };
  return `<nav class="creel" aria-label="Secciones del club">${CLUB_SECS.filter(([k]) => k !== "tramos" || c?.subidas?.length).map(([k, l]) =>
    `<button class="ctile${k === sec ? " on" : ""}" data-csec="${k}" ${k === sec ? 'aria-current="true"' : ""}><span class="cpic"><span class="cbg" style="background:radial-gradient(120% 90% at 30% 20%,${CLUB_BG[k]} 0%,#121a17 110%)">${TOPO(k === "tramos" ? "#ffd29a" : "#9fe0b8")}</span><span class="cobj">${pic[k]}</span>${extra[k] || ""}</span><span class="ct">${l}</span></button>`).join("")}${S.club?.me?.admin ? CLUB_SOON.map(([k, l]) =>
    `<div class="ctile soon" aria-disabled="true" title="Solo lo ven los administradores"><span class="cpic"><span class="cbg" style="background:radial-gradient(120% 90% at 30% 20%,${CLUB_BG[k]} 0%,#121a17 110%)">${TOPO(k === "ventajas" ? "#ffd29a" : "#9fe0b8")}</span><span class="cobj">${CLUB_ILL[k]}</span><span class="cchip">Próximamente</span></span><span class="ct">${l}</span></div>`).join("") : ""}</nav>`;
}
function clubConv() {
  const k = S.club;
  if (!k) return `<div class="empty">Cargando…</div>`;
  const rs = clubSorted(), main = rs.filter(r => r.expanded), rest = rs.filter(r => !r.expanded);
  if (!rs.length) return `<section class="card cempty">${SHIELD(26, "var(--pine)")}<p><b>Aún no hay convocatorias del club.</b></p><p class="muted small">Pega la convocatoria del WhatsApp: aparecerá aquí, preparada para cada uno.</p><button class="btn primary" data-open="club-pegar">Pegar una convocatoria</button></section>`;
  const add = `<button class="btn block cadd" data-open="club-pegar">${ICON.plus || "+"} Pegar otra convocatoria</button>`;
  return main.map(r => clubRideCard(r)).join("") + (rest.length ? `<section class="card list">${rest.map(clubCompact).join("")}</section>` : "") + add;
}
function clubRutas() {
  if (!CL.routes) { loadRoutes().then(() => tab === "grupeta" && !location.hash && clubSec() === "rutas" && render()); return `<div class="empty">Cargando…</div>`; }
  return routesView(store.get("club-rtab", "mtb"));
}
function clubMiembros() {
  const c = S.community, k = S.club; if (!c) return `<div class="empty">Cargando…</div>`;
  const f = store.get("club-mf", "todos"), q = (CL.q || "").trim().toLowerCase();
  const all = [...c.members].sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0) || String(b.salidas?.[0]?.date || "").localeCompare(String(a.salidas?.[0]?.date || "")));
  const ms = all.filter(m => (f === "todos" || k?.members?.[m.id]?.role === (f === "socios" ? "socio" : "amigo")) && (!q || m.name.toLowerCase().includes(q)));
  return `<label class="csearch"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="cq" placeholder="Buscar" value="${esc(CL.q || "")}" aria-label="Buscar miembros"></label>
  <div class="ctabs" role="tablist" aria-label="Filtrar miembros">${[["todos", "Todos"], ["socios", "Socios"], ["amigos", "Amigos"]].map(([v, l]) => `<button role="tab" class="${f === v ? "on" : ""}" data-mf="${v}" aria-selected="${f === v}">${l}</button>`).join("")}</div>
  ${ms.length ? `<section class="card list" id="cmlist">${ms.map(clubMemberRow).join("")}</section>` : `<div class="empty">Nadie coincide.</div>`}
  ${k?.me?.admin ? `<button class="mrow cadm" data-open="club-socios"><span class="ico cico">${SHIELD(20, "var(--pine)")}</span><span class="mtxt"><span class="t">Gestionar socios</span><span class="m">Socio, amigo o pendiente${k.me.super ? " · administradores" : ""}</span></span><span class="chev">›</span></button>` : ""}`;
}
function clubTramos() {
  const c = S.community; if (!c?.subidas?.length) return `<div class="empty">Aún no hay tramos con tiempos del club.</div>`;
  return `<section class="card list">${c.subidas.map(x => {
    const i = x.riders.findIndex(r => r.me), mine = i >= 0 ? x.riders[i] : null;
    return `<button class="mrow ctram" data-open="subidas"><span class="mtxt"><span class="t">${esc(x.name)}</span><span class="m">${[x.disc ? (x.disc === "mtb" ? "MTB" : "Carretera") : "", mine?.best ? "tu mejor " + esc(mine.best) : "Sin pasar"].filter(Boolean).join(" · ")}</span></span>${i >= 0 ? `<span class="cpos${i === 0 ? " p1" : ""}">${i + 1}.º</span>` : ""}<span class="chev">›</span></button>`;
  }).join("")}</section>`;
}
function clubView() {
  if (!S.club) loadClub();
  const sec = clubSec();
  const body = { conv: clubConv, rutas: clubRutas, miembros: clubMiembros, tramos: clubTramos }[sec]();
  return `${clubReel(sec)}<div class="csec" data-sec="${sec}">${body}</div>`;
}
function wireClub() {
  const c = $("#content"); if (!c || !clubOn()) return;
  const reel = c.querySelector(".creel"), on = reel?.querySelector(".ctile.on");
  if (reel && on) { const l = on.offsetLeft - 16; if (l > reel.scrollLeft + reel.clientWidth - on.offsetWidth - 16 || l < reel.scrollLeft) reel.scrollLeft = Math.max(0, l - 8); }
  c.querySelectorAll("[data-csec]").forEach(b => (b.onclick = () => { store.set("club-sec", b.dataset.csec); const x = reel.scrollLeft; render(); const r2 = $("#content .creel"); if (r2) r2.scrollLeft = x; }));
  c.querySelectorAll("[data-rtab]").forEach(b => (b.onclick = () => { store.set("club-rtab", b.dataset.rtab); render(); }));
  c.querySelectorAll("[data-mf]").forEach(b => (b.onclick = () => { store.set("club-mf", b.dataset.mf); render(); }));
  const q = $("#cq"); if (q) q.oninput = () => { CL.q = q.value; const pos = q.selectionStart; render(); const n = $("#cq"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
}
async function clubMap(btn) {
  const box = btn.nextElementSibling, open = box.hidden;
  box.hidden = !open; btn.setAttribute("aria-expanded", String(open)); btn.textContent = open ? "Ocultar mapa" : "Ver ruta en el mapa";
  if (!open || box.dataset.done) return;
  const r = (S.club?.rides || []).find(x => x.id === btn.dataset.cmap) || (CL.routes || []).find(x => x.id === btn.dataset.cmap);
  await drawTrack(box, r?.route?.track || r?.track);
  box.dataset.done = 1;
}
async function drawTrack(box, poly) {
  const pts = decodePoly(poly || ""); if (pts.length < 2) { box.innerHTML = `<p class="muted small">Esta ruta aún no tiene track.</p>`; return; }
  box.innerHTML = `<div class="segm"></div>`;
  try {
    const L = await loadLeaflet(), { map, dark } = baseMap(L, box.querySelector(".segm"));
    const line = L.polyline(pts, { color: dark ? "#ff7a3d" : "#e85d1f", weight: 4, opacity: .95, lineJoin: "round" }).addTo(map);
    map.fitBounds(line.getBounds(), { padding: [16, 16] });
  } catch { box.innerHTML = `<p class="muted small">No he podido cargar el mapa.</p>`; }
}
async function clubVoy(btn) {
  const r = (S.club?.rides || []).find(x => x.id === btn.dataset.cvoy); if (!r) return;
  btn.disabled = true;
  const res = await callFn("club_voy", { ride_id: r.id, status: r.voy ? "" : "voy" });
  btn.disabled = false;
  if (!res.ok) { toast("No se pudo guardar. Inténtalo otra vez."); return; }
  r.voy = res.voy;
  toast(r.voy ? `Apuntada en tu plan: ${clubDay(r.date)}` : "Quitada de tu plan");
  try { await loadAll(); } catch {}
  if (location.hash) renderSheet(); else render();
  await loadWeekFit(); showWeekFit(r.id);
}
function clubTalk(id) {
  const r = (S.club?.rides || []).find(x => x.id === id); if (!r) return;
  const t = `Sobre la convocatoria del club del ${clubDay(r.date, r.hora).toLowerCase()}${r.ruta ? " (" + r.ruta.replace(/\*/g, "") + ")" : ""}: `;
  store.set("coach-talk-draft", t);
  const box = $("#talk-text"); if (box) box.value = t;
  openSheet("coach");
}
document.addEventListener("click", async e => {
  const t = e.target.closest?.("[data-cvoy],[data-ctalk],[data-cmap],[data-coff],[data-chide],[data-cshare],[data-cvoy2],[data-clater],[data-cwa]"); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  if (t.dataset.cvoy) return clubVoy(t);
  if (t.dataset.cwa) return weekFitDo(t);
  if (t.dataset.ctalk) return clubTalk(t.dataset.ctalk);
  if (t.dataset.cmap) return clubMap(t);
  if (t.dataset.coff) { t.disabled = true; const res = await callFn("club_ride", { ride_id: t.dataset.coff, official: t.dataset.v === "1" }); if (res.ok) { await loadClub(true); toast("Hecho"); } else { t.disabled = false; toast("No se pudo cambiar."); } return; }
  if (t.dataset.chide) { if (!confirm("¿Quitar esta convocatoria del club? Dejará de verse en la pestaña Club.")) return; const res = await callFn("club_ride", { ride_id: t.dataset.chide, hide: true }); if (res.ok) { sheetBack(); await loadClub(true); render(); toast("Quitada del club"); } else toast("No se pudo quitar."); return; }
  // Tarjeta del chat: «¿Es una salida abierta del club?»
  if (t.dataset.cshare) {
    t.closest(".cclub").querySelectorAll("button").forEach(b => (b.disabled = true));
    const res = await callFn(t.dataset.v === "1" ? "club_share" : "club_private", { chat_id: TALK.id, at: t.dataset.cshare });
    if (res.messages) TALK.messages = res.messages;
    if (!res.ok) toast("No se pudo guardar. Inténtalo otra vez.");
    else if (t.dataset.v === "1") await loadClub(true);
    paintTalk(); return;
  }
  if (t.dataset.cvoy2) {
    t.disabled = true;
    const res = await callFn("club_voy", { ride_id: t.dataset.cvoy2, status: "voy" });
    if (!res.ok) { t.disabled = false; toast("No se pudo guardar."); return; }
    try { await loadAll(); } catch {}
    await loadClub(true); toast("Apuntada en tu plan"); paintTalk(); return;
  }
  if (t.dataset.clater) { CL.later = [...CL.later, t.dataset.clater].slice(-30); store.set("club-later", CL.later); paintTalk(); }
}, true);
// En «Cuéntale al coach»: la convocatoria reconocida pregunta una vez si es del club; si se comparte, «¿Vas?».
function talkClub(m) {
  const c = m.club; if (!c || !clubOn()) return "";
  if (c.estado === "pendiente") return `<section class="tprop cclub"><p class="eyebrow">${SHIELD(14, "var(--pine)")} ¿Es una convocatoria abierta del club?</p><p class="tnote">Si lo es, la verán los socios con la app.</p><div class="tbtns"><button class="btn primary" data-cshare="${esc(m.at)}" data-v="1">Sí, del club</button><button class="btn" data-cshare="${esc(m.at)}" data-v="0">No, es privada</button></div></section>`;
  if (c.estado === "privada") return `<p class="tst cclub-p">Solo para ti · no se comparte</p>`;
  const r = (S.club?.rides || []).find(x => x.id === c.ride_id);
  const voy = r?.voy, later = CL.later.includes(c.ride_id);
  return `<section class="tprop cclub off"><p class="tst aplicada">${TCK}${c.estado === "ya" ? "Ya estaba en Club" : "Compartida en Club"}</p>${voy ? `<p class="tst aplicada">${TCK}Apuntado · en tu plan</p>${weekFitHTML(c.ride_id)}` : later || !c.ride_id ? "" : `<p class="tnote">¿Te apuntas? Si dices que sí, la pongo en tu plan ese día.</p><div class="tbtns"><button class="btn primary" data-cvoy2="${esc(c.ride_id)}">Me apunto</button><button class="btn" data-clater="${esc(c.ride_id)}">Aún no lo sé</button></div>`}</section>`;
}

/* ---------- Gestión del club: rutas y socios (solo administradores) ---------- */
async function loadRoutes(force) {
  if (CL.routes && !force) return CL.routes;
  const res = await callFn("club_routes"); if (res.ok) CL.routes = res.routes; return CL.routes;
}
// Miniatura del track para la lista de rutas (sin mapa de fondo, como en la maqueta).
function trackThumb(poly, size = 64) {
  const pts = decodePoly(poly || ""); if (pts.length < 2) return "";
  const la = pts.map(p => p[0]), lo = pts.map(p => p[1]), k = Math.cos(37.9 * Math.PI / 180);
  const x0 = Math.min(...lo), x1 = Math.max(...lo), y0 = Math.min(...la), y1 = Math.max(...la);
  const sc = (size - 12) / Math.max((x1 - x0) * k, y1 - y0, 1e-6), ox = (size - (x1 - x0) * k * sc) / 2, oy = (size - (y1 - y0) * sc) / 2;
  const step = Math.max(1, Math.floor(pts.length / 120));
  const d = pts.filter((_, i) => i % step === 0).map((p, i) => `${i ? "L" : "M"}${(ox + (p[1] - x0) * k * sc).toFixed(1)} ${(oy + (y1 - p[0]) * sc).toFixed(1)}`).join("");
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="${d}" fill="none" stroke="var(--pine)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const routeMeta = r => [r.km ? dec(r.km, r.km % 1 ? 1 : 0) + " km" : "", r.elev_m ? thou(r.elev_m) + " m" : "", r.tiempo || ""].filter(Boolean).join(" · ");
function routesView(disc) {
  const all = CL.routes || [], rs = all.filter(r => r.disc === disc), n = d => all.filter(r => r.disc === d).length;
  return `<div class="ctabs" role="tablist" aria-label="Tipo de ruta"><button role="tab" class="${disc === "mtb" ? "on" : ""}" data-rtab="mtb" aria-selected="${disc === "mtb"}">${ICO_MTB}MTB · ${n("mtb")}</button><button role="tab" class="${disc === "road" ? "on" : ""}" data-rtab="road" aria-selected="${disc === "road"}">${ICO_ROAD}Road · ${n("road")}</button></div>
  ${rs.length ? `<div class="rlist">${rs.map(r => `<button class="card rrow" data-open="club-ruta-${esc(r.id)}"><span class="rthumb">${r.track ? trackThumb(r.track) : `<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6c4 0 4 6 8 6s4-6 8-6M4 18c4 0 4-6 8-6"/></svg>`}</span><span class="rtxt"><span class="t cr-name">${rutaHTML(r.ruta)}</span><span class="m">${routeMeta(r) || "Sin datos"}</span>${r.track ? "" : `<span class="notrack">Sin track</span>`}</span><span class="chev">›</span></button>`).join("")}</div>` : `<div class="empty">No hay rutas de ${disc === "mtb" ? "MTB" : "carretera"}.</div>`}
  ${S.club?.me?.admin ? `<button class="btn primary block" data-open="club-ruta-new-${disc}" style="margin-top:12px">Nueva ruta</button>` : ""}`;
}
// Texto para compartir, como en las convocatorias: zonas con « - » y el tramo clave entre asteriscos (WhatsApp lo pone en negrita).
function nextSunday(n = 0) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7) + 7 * n); return d; }
const WDAY = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const hhIn = h => { const m = /^(\d{1,2})\D(\d{2})/.exec(h || ""); return m ? m[1].padStart(2, "0") + ":" + m[2] : ""; }; // para <input type="time">
const hShow = h => String(h || "").replace(/^0(?=\d:)/, "");
// Punto de encuentro habitual del club: el que más se repite en sus rutas (vale para cualquier club, sin configurarlo).
function clubMeet() { const n = {}; (CL.routes || []).forEach(r => { const x = r.conv?.salida || r.salida; if (x) n[x] = (n[x] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ""; }
// La convocatoria parte de lo que se puso la última vez en esta ruta; si nunca se ha convocado, hora y ritmo de la última de su disciplina.
const CONV_MORE = [["ritmo", "Ritmo", "Tranquilo, constante…"], ["reagrupar", "Reagrupamientos", "Dónde se espera"], ["avituallamiento", "Avituallamiento", "Dónde se para"], ["alternativa", "Alternativa", "Si llueve o hay montería"]];
function convInit(r) {
  const mine = S.club?.me?.admin ? null : store.get("conv-" + r.id, null), c = mine || r.conv || {};
  const last = (CL.routes || []).filter(x => x.disc === r.disc && x.conv).sort((a, b) => String(b.conv.at || "").localeCompare(String(a.conv.at || "")))[0]?.conv || {};
  return { date: iso(nextSunday()), salida: c.salida || r.salida || clubMeet(), hora: hhIn(c.hora || r.hora || last.hora), ritmo: c.ritmo ?? last.ritmo ?? "", reagrupar: c.reagrupar || "", avituallamiento: c.avituallamiento || "", alternativa: c.alternativa ?? r.alternativa ?? "" };
}
function convText(r, c) {
  const d = pd(c.date), t = k => String(c[k] || "").trim();
  return [`*Ruta ${d.getDay() ? "" : "oficial "}${r.disc === "mtb" ? "MTB" : "carretera"}*`, `${WDAY[d.getDay()]} ${d.getDate()}${c.hora ? " · " + hShow(c.hora) : ""}`, t("salida") ? "Salida: " + t("salida") : "", "",
    r.ruta, routeMeta(r), t("ritmo") ? "Ritmo: " + t("ritmo") : "", t("reagrupar") ? "Reagrupamientos: " + t("reagrupar") : "", t("avituallamiento") ? "Avituallamiento: " + t("avituallamiento") : "", r.notas || "", t("alternativa") ? "Alternativa: " + t("alternativa") : "", "", "Asistentes:", "1.", "2.", "3."]
    .filter((x, i, a) => x !== "" || (i > 0 && a[i - 1] !== "")).join("\n").replace(/\n{3,}/g, "\n\n");
}
const WA_IC = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/></svg>';
// Mensaje editable: lo que se toca a mano se conserva aunque cambie otro dato (se rehacen solo las líneas que cambian).
function mergeMsg(oldBase, msg, base) {
  if (msg === oldBase) return base;
  if (oldBase === base) return msg;
  const o = oldBase.split("\n"), m = msg.split("\n"), n = base.split("\n");
  if (o.length !== m.length) return null;
  return n.map(l => { const i = o.indexOf(l); return i >= 0 && l ? m[i] : l; }).join("\n");
}
const msgBox = id => `<label class="cv-ml" for="${id}">${ICO_EDIT}<span>Mensaje</span></label><textarea class="cv-wa" id="${id}" spellcheck="false"></textarea>`;
const growBox = b => { b.style.height = "auto"; b.style.height = b.scrollHeight + 2 + "px"; };
// Texto de una convocatoria ya publicada en Club. Los apuntados salen numerados, para seguir la lista en WhatsApp.
function rideText(r) {
  const d = pd(r.date), { rest, who } = rideParts(r);
  const n = Math.max(who.length + 1, 3), disc = r.disc === "mtb" ? " MTB" : r.disc === "road" ? " carretera" : "";
  return [`*${r.titulo || (r.official ? "Ruta oficial" : "Convocatoria") + disc}*`, `${WDAY[d.getDay()]} ${d.getDate()}${r.hora ? " · " + hShow(r.hora) : ""}`, r.lugar ? "Salida: " + r.lugar : "", "",
    r.ruta || "", routeMeta(r), ...rest, "", "Asistentes:", ...Array.from({ length: n }, (_, i) => `${i + 1}. ${who[i] || ""}`.trim())]
    .filter((x, i, a) => x !== "" || (i > 0 && a[i - 1] !== "")).join("\n").replace(/\n{3,}/g, "\n\n");
}
// Compartir: el texto con la lista para el grupo, o un enlace que abre la convocatoria en Coach.
const rideLink = r => new URL("./", location.href.split("#")[0]).href + "#cs-" + r.id;
function rideLinkText(r) {
  const d = pd(r.date), disc = r.disc === "mtb" ? " MTB" : r.disc === "road" ? " carretera" : "";
  return [`*${r.titulo || (r.official ? "Ruta oficial" : "Convocatoria") + disc}*`, [`${WDAY[d.getDay()]} ${d.getDate()}`, r.hora ? hShow(r.hora) : "", r.lugar || ""].filter(Boolean).join(" · "), "", "Mira cómo te viene, según tu Coach 👇", rideLink(r)].join("\n");
}
function rideMsgView() {
  const m = store.get("cmsg-mode", "grupo");
  return `<div class="seg3 cs-seg" role="radiogroup" aria-label="Qué compartir">${[["grupo", "Para el grupo"], ["coach", "Enlace a Coach"]].map(([k, l]) => `<button type="button" class="${m === k ? "on" : ""}" data-mm="${k}" aria-pressed="${m === k}">${l}</button>`).join("")}</div>
  <section class="card">${msgBox("rmsg")}</section>
  <a class="btn primary block rwa" id="rmwa" target="_blank" rel="noopener">${WA_IC}Compartir por WhatsApp</a>
  <button class="btn block" id="rmcopy" style="margin-top:8px">${m === "coach" ? "Copiar enlace" : "Copiar texto"}</button>`;
}
function wireRideMsg(r) {
  const link = store.get("cmsg-mode", "grupo") === "coach", base = link ? rideLinkText(r) : rideText(r), k = (link ? "clnk-" : "cmsg-") + r.id, sv = store.get(k, null), b = $("#rmsg");
  b.value = (sv && mergeMsg(sv.base, sv.msg, base)) || base;
  const put = () => { growBox(b); $("#rmwa").href = "https://wa.me/?text=" + encodeURIComponent(b.value); };
  b.oninput = () => { store.set(k, { base, msg: b.value }); put(); };
  $("#rmcopy").onclick = async () => { try { await navigator.clipboard.writeText(link ? rideLink(r) : b.value); toast(link ? "Enlace copiado" : "Convocatoria copiada"); } catch { toast("No se pudo copiar."); } };
  $("#scontent").querySelectorAll("[data-mm]").forEach(x => (x.onclick = () => { store.set("cmsg-mode", x.dataset.mm); $("#scontent").innerHTML = rideMsgView(); wireRideMsg(r); }));
  put();
}
function rideForm(r) {
  const v = k => esc(r[k] ?? "");
  return `<form class="card rform" id="csform" autocomplete="off">
    <label>Título<input name="titulo" maxlength="80" placeholder="${r.official ? "Ruta oficial" : "Convocatoria"}${r.disc === "mtb" ? " MTB" : r.disc === "road" ? " carretera" : ""}" value="${v("titulo")}"></label>
    <div class="rgrid2 cv-g cv-eq"><label>Día<input type="date" name="date" required value="${v("date")}"></label><label>Hora<input type="time" name="hora" value="${esc(hhIn(r.hora))}"></label></div>
    <label>Punto de encuentro<input name="lugar" value="${v("lugar")}"></label>
    <label>Ruta<textarea name="ruta" rows="4">${v("ruta")}</textarea></label>
    <div class="rgrid"><label>Km<input name="km" inputmode="decimal" value="${v("km")}"></label><label>Desnivel (m)<input name="elev_m" inputmode="numeric" value="${v("elev_m")}"></label><label>Tiempo<input name="tiempo" value="${v("tiempo")}"></label></div>
    <label>Detalles<textarea name="lineas" rows="4" placeholder="Uno por línea">${esc(rideParts(r).rest.join("\n"))}</textarea></label>
    <label>Quién va<input name="who" placeholder="Nombres, separados por comas" value="${esc(rideParts(r).who.join(", "))}"></label>
    <p class="ferr" id="cserr" role="alert" hidden></p>
    <button class="btn primary block" type="submit" id="cssave">Guardar</button>
  </form>`;
}
function wireRideForm(r) {
  const f = $("#csform"), err = t => { $("#cserr").textContent = t; $("#cserr").hidden = !t; };
  f.onsubmit = async e => {
    e.preventDefault(); err("");
    const b = Object.fromEntries(new FormData(f)); if (!b.date) return err("Pon el día.");
    b.hora = hShow(b.hora); b.lineas = b.lineas.split("\n").map(x => x.trim()).filter(Boolean); if (b.who.trim()) b.lineas.push("Apuntados: " + b.who.trim()); delete b.who;
    $("#cssave").disabled = true;
    const res = await callFn("club_ride_edit", { ride_id: r.id, ...b }).catch(() => ({ ok: false }));
    $("#cssave").disabled = false;
    if (!res.ok) return err("No se pudo guardar. Inténtalo otra vez.");
    await loadClub(true); toast("Convocatoria guardada"); sheetBack();
  };
}
function convView(r) {
  const c = CL.conv.c, s0 = iso(nextSunday()), s1 = iso(nextSunday(1)), other = c.date !== s0 && c.date !== s1;
  const dl = k => { const d = pd(k); return `${WDAY[d.getDay()].slice(0, 3)} ${d.getDate()} ${MON[d.getMonth()]}`; };
  const more = CONV_MORE.filter(([k]) => String(c[k] || "").trim());
  return `<form class="card rform" id="cform" autocomplete="off">
    <div><p class="cv-r">${rutaHTML(r.ruta)}</p><p class="muted small" style="margin:2px 0 0">${routeMeta(r)}</p></div>
    <div class="cv-f"><span class="cv-l">Día</span><div class="cv-days">${[s0, s1].map(k => `<button type="button" class="cv-d ${c.date === k ? "on" : ""}" data-cday="${k}" aria-pressed="${c.date === k}">${dl(k)}</button>`).join("")}<span class="cv-d ${other ? "on" : ""}">${other ? dl(c.date) : "Otro día"}<input type="date" id="cdate" aria-label="Otro día" min="${iso(new Date())}" value="${other ? c.date : ""}"></span></div></div>
    <div class="rgrid2 cv-g"><label>Punto de encuentro<input name="salida" value="${esc(c.salida)}"></label><label>Hora<input type="time" name="hora" value="${esc(c.hora)}"></label></div>
    <details class="cv-more" ${CL.conv.open ? "open" : ""}><summary><span class="cv-s">${more.length ? more.map(([k, l]) => `<span><b>${l}</b> ${esc(c[k])}</span>`).join("") : `<span><b>Ritmo, reagrupamientos, alternativa…</b></span>`}</span><span class="cv-e">${ICO_EDIT}</span></summary>
      <div class="cv-in">${CONV_MORE.map(([k, l, ph]) => `<label>${l}<input name="${k}" placeholder="${ph}" value="${esc(c[k])}"></label>`).join("")}</div></details>
    <p class="ferr" id="cerr" role="alert" hidden></p>
  </form>
  <a class="btn primary block rwa" id="cwa" target="_blank" rel="noopener">${WA_IC}Compartir por WhatsApp</a>
  <button class="btn block" id="ccopy" style="margin-top:8px">Copiar texto</button>
  <section class="card" style="margin-top:14px">${msgBox("cprev")}</section>`;
}
function wireConv(r) {
  const c = CL.conv.c, f = $("#cform"), paint = () => {
    const t = convText(r, c), C = CL.conv, b = $("#cprev");
    C.msg = C.base == null ? t : mergeMsg(C.base, C.msg, t) ?? t; C.base = t;
    b.value = C.msg; growBox(b); $("#cwa").href = "https://wa.me/?text=" + encodeURIComponent(C.msg);
  };
  const redo = () => { $("#scontent").innerHTML = convView(r); wireConv(r); };
  f.onsubmit = e => e.preventDefault();
  f.oninput = e => { if (e.target.name) { c[e.target.name] = e.target.value; $("#cerr").hidden = true; paint(); } };
  f.querySelector("details").ontoggle = e => (CL.conv.open = e.target.open);
  f.querySelectorAll("[data-cday]").forEach(b => (b.onclick = () => { c.date = b.dataset.cday; redo(); }));
  $("#cdate").onclick = e => { try { e.target.showPicker(); } catch {} };
  $("#cdate").onchange = e => { if (e.target.value) { c.date = e.target.value; redo(); } };
  // Sin hora no se comparte. Lo escrito se guarda para la próxima vez (administradores: para el club; el resto: en su móvil).
  const ready = () => {
    if (!c.hora) { $("#cerr").textContent = "Pon la hora."; $("#cerr").hidden = false; f.elements.hora.focus(); return false; }
    const conv = { salida: c.salida, hora: c.hora, ritmo: c.ritmo, reagrupar: c.reagrupar, avituallamiento: c.avituallamiento, alternativa: c.alternativa, at: new Date().toISOString() };
    if (S.club?.me?.admin) { r.conv = conv; callFn("club_route_conv", { id: r.id, conv }).then(res => { if (!res.ok) toast("No se guardó para la próxima vez."); }).catch(() => {}); }
    else store.set("conv-" + r.id, conv);
    return true;
  };
  $("#cprev").oninput = e => { CL.conv.msg = e.target.value; growBox(e.target); $("#cwa").href = "https://wa.me/?text=" + encodeURIComponent(CL.conv.msg); };
  $("#cwa").onclick = e => { if (!ready()) e.preventDefault(); };
  $("#ccopy").onclick = async () => { if (!ready()) return; try { await navigator.clipboard.writeText(CL.conv.msg); toast("Convocatoria copiada"); } catch { toast("No se pudo copiar."); } };
  paint();
}
function routeView(r) {
  return `<section class="card rview">
    <span class="rdisc">${r.disc === "mtb" ? ICO_MTB : ICO_ROAD}${r.disc === "mtb" ? "MTB" : "Carretera"}</span>
    <p class="rzonas">${rutaHTML(r.ruta)}</p>
    ${routeMeta(r) ? `<p class="muted">${routeMeta(r)}</p>` : ""}
    ${r.track ? `<div class="cmap"><div class="segm"></div></div>` : `<span class="notrack">Sin track</span>`}
    ${r.notas ? `<div class="rfield"><p class="eyebrow">Notas</p><p>${esc(r.notas)}</p></div>` : ""}
  </section>
  <button class="btn primary block" data-open="club-conv-${esc(r.id)}" style="margin-top:12px">${WA_IC}Crear convocatoria</button>`;
}
function wireRouteView(r) {
  if (S.club?.me?.admin) { $("#sact").innerHTML = `<button class="iconbtn" id="redit" aria-label="Editar ruta">${ICO_EDIT}</button>`; $("#redit").onclick = () => openSheet("club-ruta-edit-" + r.id); }
  if (r.track) drawTrack($("#scontent .rview .cmap"), r.track);
}
function routeForm(r, disc) {
  const v = k => esc(r?.[k] ?? "");
  const d = r?.disc || disc;
  return `<form class="card rform" id="rform" autocomplete="off">
    <fieldset class="rdiscs"><legend>Disciplina</legend>${[["mtb", "MTB", ICO_MTB], ["road", "Carretera", ICO_ROAD]].map(([k, l, ic]) => `<label class="rchip"><input type="radio" name="disc" value="${k}" ${d === k ? "checked" : ""}>${ic}${l}</label>`).join("")}</fieldset>
    <label>Zonas de paso<textarea name="ruta" rows="3" required placeholder="Córdoba - Guadalmellato - *Adamuz* - Pedro Abad - Córdoba">${v("ruta")}</textarea><span class="muted small">Separadas por « - », como en las convocatorias. El tramo clave, entre asteriscos.</span></label>
    <div class="rgrid"><label>Km<input name="km" inputmode="decimal" value="${v("km")}"></label><label>Desnivel (m)<input name="elev_m" inputmode="numeric" value="${v("elev_m")}"></label><label>Tiempo<input name="tiempo" placeholder="3 h" value="${v("tiempo")}"></label></div>
    <label>Notas<textarea name="notas" rows="2" placeholder="Firme, tramo libre, variantes…">${v("notas")}</textarea></label>
    ${r ? `<div class="rtrack"><p class="eyebrow">Track</p>${r.track ? `<div class="cmap"><div class="segm"></div></div>` : `<p class="muted small">Aún no tiene track.</p>`}
      <div class="cr-btns"><label class="btn" style="margin:0">Subir GPX<input type="file" id="gpx" accept=".gpx,application/gpx+xml" hidden></label><button type="button" class="btn" id="rcopy">Copiar de otra salida</button></div>
      <p class="muted small">Del track se quitan el primer y el último kilómetro y medio.</p><div id="rpick"></div></div>` : `<p class="muted small">Guarda la ruta y después añádele el track.</p>`}
    <p class="ferr" id="rerr" role="alert"></p>
    <button class="btn primary block" type="submit" id="rsave">Guardar</button>
    ${r ? `<button class="btn block" type="button" id="rdel">Borrar ruta</button>` : ""}
  </form>`;
}
function wireRouteForm(r, disc) {
  const f = $("#rform"); if (!f) return;
  if (r?.track) drawTrack(f.querySelector(".rtrack .cmap"), r.track);
  const save = async force => {
    const body = Object.fromEntries(new FormData(f)); body.id = r?.id; body.force = !!force;
    if (!String(body.ruta || "").trim()) { $("#rerr").textContent = "Escribe las zonas de paso."; return; }
    $("#rsave").disabled = true;
    const res = await callFn("club_route_save", body);
    $("#rsave").disabled = false;
    if (res.error === "parecida") { if (confirm(`Se parece a «${res.parecida.replace(/\*/g, "")}». ¿Guardarla igualmente como otra ruta?`)) return save(true); return; }
    if (!res.ok) { $("#rerr").textContent = "No se pudo guardar. Inténtalo otra vez."; return; }
    await loadRoutes(true); toast("Ruta guardada");
    history.replaceState({ s: "club-ruta-" + (r?.id || res.id), app: 1 }, "", "#club-ruta-" + (r?.id || res.id));
    renderSheet();
  };
  f.onsubmit = e => { e.preventDefault(); save(false); };
  const del = $("#rdel"); if (del) del.onclick = async () => { if (!confirm("¿Borrar esta ruta de la biblioteca del club? No se puede deshacer.")) return; const res = await callFn("club_route_delete", { id: r.id }); if (res.ok) { await loadRoutes(true); sheetBack(); toast("Ruta borrada"); } else toast("No se pudo borrar."); };
  const gpx = $("#gpx"); if (gpx) gpx.onchange = async () => {
    const file = gpx.files[0]; if (!file) return;
    if (file.size > 8e6) { $("#rerr").textContent = "El GPX es demasiado grande."; return; }
    const res = await callFn("club_route_track", { id: r.id, gpx: await file.text() });
    if (!res.ok) { $("#rerr").textContent = res.error === "sin_track" ? "Ese archivo no tiene un track que pueda leer." : "No se pudo subir."; return; }
    await loadRoutes(true); toast("Track guardado"); renderSheet();
  };
  const cp = $("#rcopy"); if (cp) cp.onclick = async () => {
    const box = $("#rpick"); box.innerHTML = `<p class="muted small">Cargando tus salidas…</p>`;
    if (!CL.myRides) { const res = await callFn("club_my_rides"); CL.myRides = res.ok ? res.rides : []; }
    box.innerHTML = CL.myRides.length ? `<section class="card list rpick">${CL.myRides.map(x => `<button type="button" class="mrow" data-rpick="${esc(x.id)}"><span class="mtxt"><span class="t">${esc(dshort(x.date))} · ${esc(x.title || "Salida")}</span><span class="m">${x.km ?? "–"} km · ${x.elev_m ?? "–"} m</span></span></button>`).join("")}</section>` : `<p class="muted small">No tienes salidas con track en la app.</p>`;
    box.querySelectorAll("[data-rpick]").forEach(b => (b.onclick = async () => {
      b.disabled = true;
      const res = await callFn("club_route_track", { id: r.id, ride_id: b.dataset.rpick });
      if (!res.ok) { b.disabled = false; toast("No se pudo copiar."); return; }
      await loadRoutes(true); toast("Track copiado"); renderSheet();
    }));
  };
}
function sociosView() {
  const ms = CL.members || [];
  const row = m => `<div class="soc" data-soc="${esc(m.id)}">${avatarHTML(m.name, m.avatar, 40)}<div class="mtxt"><p class="t">${esc(m.name)}</p>
    <div class="seg3" role="radiogroup" aria-label="Pertenencia de ${esc(m.name)}">${[["socio", "Socio"], ["amigo", "Amigo"], ["", "Pendiente"]].map(([k, l]) => `<button type="button" class="${(m.role || "") === k ? "on" : ""}" data-role="${k}" aria-pressed="${(m.role || "") === k}">${l}</button>`).join("")}</div>
    ${m.super ? `<p class="soc-adm"><span class="ctag">Superadmin</span></p>` : S.club?.me?.super ? `<label class="soc-adm"><span>Admin</span><button type="button" class="switch ${m.admin ? "on" : ""}" data-adm aria-label="Administrador del club"></button></label>` : m.admin ? `<p class="soc-adm"><span class="ctag">Admin</span></p>` : ""}</div></div>`;
  return `<p class="muted small" style="margin:2px 4px 10px">Solo la junta sabe quién es socio. Los socios llevan el escudo; los amigos del club, un aro discontinuo. Los administradores gestionan rutas y socios; solo el superadministrador nombra administradores.</p>
  <section class="card list">${ms.map(row).join("")}</section>`;
}
function wireSocios() {
  $("#scontent").querySelectorAll("[data-soc]").forEach(el => {
    const m = CL.members.find(x => x.id === el.dataset.soc);
    const put = async () => { const res = await callFn("club_member_set", { user_id: m.id, role: m.role, admin: m.admin, since_year: m.since_year }); if (!res.ok) toast("No se pudo guardar."); else { S.clubAt = 0; } };
    el.querySelectorAll("[data-role]").forEach(b => (b.onclick = () => { m.role = b.dataset.role || null; el.querySelectorAll("[data-role]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); put(); }));
    const ad = el.querySelector("[data-adm]"); if (ad) ad.onclick = () => { m.admin = !m.admin; ad.classList.toggle("on", m.admin); put(); };
  });
}
// «Pegar una convocatoria» desde el Club: no pasa por el chat. El coach la lee (talk) y, como viene del Club,
// se comparte con el club sin preguntar. La conversación queda apuntada para que el coach tenga el contexto.
function pasteView() {
  const canPaste = !!navigator.clipboard?.readText;
  return `<p class="muted" style="margin:2px 4px 12px">Copia la convocatoria del WhatsApp y pégala aquí. El coach la reconoce y la prepara para cada uno.</p>
  <div class="card cpaste"><textarea id="cpt" rows="9" placeholder="RUTA OFICIAL MTB&#10;Domingo 27 · 8:30 · Mercadona&#10;Canchuela - Artafi - Trassierra…" aria-label="Texto de la convocatoria">${esc(store.get("club-paste-draft", ""))}</textarea>
  ${canPaste ? `<button class="btn" type="button" id="cpp"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/></svg>Pegar lo copiado</button>` : ""}</div>
  <p class="ferr" id="cperr" role="alert"></p>
  <button class="btn primary block" id="cpgo" disabled>Añadir al club</button>`;
}
function wirePaste() {
  const ta = $("#cpt"), go = $("#cpgo"), err = $("#cperr");
  const sync = () => { go.disabled = ta.value.trim().length < 20; store.set("club-paste-draft", ta.value); err.textContent = ""; };
  ta.oninput = sync; sync();
  const pp = $("#cpp"); if (pp) pp.onclick = async () => { try { const t = await navigator.clipboard.readText(); if (t.trim()) { ta.value = t.trim(); sync(); } else toast("No hay nada copiado."); } catch { toast("No he podido leer lo copiado. Mantén pulsado en la caja y elige Pegar."); } };
  go.onclick = async () => {
    const text = ta.value.trim(); if (text.length < 20) return;
    go.disabled = true; ta.disabled = true; go.textContent = "Leyendo la convocatoria…"; err.textContent = "";
    const done = msg => { go.disabled = false; ta.disabled = false; go.textContent = "Añadir al club"; err.textContent = msg; };
    if (!TALK.loaded) await loadTalk();
    const res = await callFn("talk", { text: "Convocatoria del club:\n" + text, chat_id: TALK.id });
    if (!res.ok) return done(res.error === "pausa" ? "El coach está en pausa ahora mismo. Inténtalo más tarde." : limitMsg(res, "mensajes al Coach") || "No se pudo leer. Inténtalo otra vez.");
    TALK.id = res.chat_id; TALK.messages = res.messages || TALK.messages;
    const m = [...TALK.messages].reverse().find(x => x.role === "assistant"), c = m?.club;
    if (!c) return done("No la reconozco como convocatoria: revisa que diga el día (y que no sea pasado).");
    if (c.estado === "pendiente") {
      const sh = await callFn("club_share", { chat_id: TALK.id, at: m.at });
      if (sh.messages) TALK.messages = sh.messages;
      if (!sh.ok) return done("No se pudo añadir al club. Inténtalo otra vez.");
    }
    store.set("club-paste-draft", ""); store.set("club-sec", "conv");
    await loadClub(true);
    toast(c.estado === "ya" ? "Ya estaba en el club" : "Añadida al club");
    sheetBack(); setTimeout(() => { if (!location.hash && tab === "grupeta") render(); }, 60);
  };
}
// Hojas del club. Devuelve true si la ha pintado.
function clubSheet(h, sc) {
  if (h === "club-pegar") {
    $("#st").textContent = "Pegar convocatoria"; $("#back-l").textContent = "Club";
    if (sc.dataset.id === h) return true;
    sc.dataset.id = h; sc.innerHTML = pasteView(); wirePaste(); return true;
  }
  if (h.startsWith("cs-edit-") || h.startsWith("cs-msg-")) {
    const ed = h.startsWith("cs-edit-"), r = (S.club?.rides || []).find(x => x.id === h.slice(ed ? 8 : 7));
    $("#st").textContent = ed ? "Editar convocatoria" : "Compartir"; $("#back-l").textContent = "Club";
    if (!r) { sc.dataset.id = ""; sc.innerHTML = S.club ? `<div class="empty">Esta convocatoria ya no está en el club.</div>` : `<div class="empty">Cargando…</div>`; if (!S.club) loadClub(true); return true; }
    if (sc.dataset.id === h && $(ed ? "#csform" : "#rmsg")) return true;
    sc.dataset.id = h; sc.innerHTML = ed ? rideForm(r) : rideMsgView(); ed ? wireRideForm(r) : wireRideMsg(r); return true;
  }
  if (h.startsWith("cs-")) {
    const r = (S.club?.rides || []).find(x => x.id === h.slice(3));
    $("#st").textContent = r ? clubDay(r.date) : "Convocatoria"; $("#back-l").textContent = "Club";
    if (!r) { sc.innerHTML = S.club ? `<div class="empty">Esta convocatoria ya no está en el club.</div>` : `<div class="empty">Cargando…</div>`; if (!S.club) loadClub(true); return true; }
    r.expanded = true; sc.innerHTML = clubRideCard(r, true); clubTips(); return true;
  }
  if (h === "club-rutas") {
    $("#st").textContent = "Rutas del club"; $("#back-l").textContent = "Club";
    const disc = store.get("club-rtab", "mtb");
    if (!CL.routes) { sc.innerHTML = `<div class="empty">Cargando…</div>`; loadRoutes().then(() => location.hash === "#club-rutas" && renderSheet()); return true; }
    sc.innerHTML = routesView(disc);
    sc.querySelectorAll("[data-rtab]").forEach(b => (b.onclick = () => { store.set("club-rtab", b.dataset.rtab); renderSheet(); }));
    return true;
  }
  if (h.startsWith("club-conv-")) {
    const id = h.slice(10); $("#st").textContent = "Convocatoria"; $("#back-l").textContent = "Ruta";
    if (!CL.routes) { sc.innerHTML = `<div class="empty">Cargando…</div>`; loadRoutes().then(() => location.hash === "#" + h && renderSheet()); return true; }
    const r = CL.routes.find(x => x.id === id);
    if (!r) { sc.innerHTML = `<div class="empty">Esta ruta ya no está.</div>`; return true; }
    if (sc.dataset.id === h && document.activeElement?.closest?.("#cform")) return true;
    if (sc.dataset.id !== h || CL.conv?.id !== id) CL.conv = { id, c: convInit(r), open: false };
    sc.dataset.id = h; sc.innerHTML = convView(r); wireConv(r); return true;
  }
  if (h.startsWith("club-ruta-")) {
    const id = h.slice(10), isNew = id.startsWith("new-"), isEdit = id.startsWith("edit-"), rid = isEdit ? id.slice(5) : id, disc = isNew ? id.slice(4) : null;
    $("#back-l").textContent = isEdit ? "Ruta" : "Rutas";
    if (!CL.routes) { sc.innerHTML = `<div class="empty">Cargando…</div>`; loadRoutes().then(() => location.hash === "#" + h && renderSheet()); return true; }
    const r = isNew ? null : CL.routes.find(x => x.id === rid);
    $("#st").textContent = isNew ? "Nueva ruta" : isEdit ? "Editar ruta" : "Ruta del club";
    if (!isNew && !r) { sc.innerHTML = `<div class="empty">Esta ruta ya no está.</div>`; return true; }
    if (sc.dataset.id === h && document.activeElement?.closest?.("#rform")) return true;
    sc.dataset.id = h;
    if (isNew || isEdit) { sc.innerHTML = routeForm(r, disc || "mtb"); wireRouteForm(r, disc || "mtb"); }
    else { sc.innerHTML = routeView(r); wireRouteView(r); }
    return true;
  }
  if (h === "club-socios") {
    $("#st").textContent = "Socios"; $("#back-l").textContent = "Club";
    if (!CL.members) { sc.innerHTML = `<div class="empty">Cargando…</div>`; callFn("club_members").then(res => { if (res.ok) { CL.members = res.members; if (location.hash === "#club-socios") renderSheet(); } }); return true; }
    sc.innerHTML = sociosView(); wireSocios(); return true;
  }
  return false;
}

/* ---------- Uso de la fase Beta (solo Manu) ---------- */
function ago(iso) {
  if (!iso) return "nunca";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60e3);
  if (m < 2) return "ahora"; if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`; const d = Math.round(h / 24); return `hace ${d} día${d > 1 ? "s" : ""}`;
}
const VIEW_LABEL = { "tab:semana": "Coach", "tab:salidas": "Salidas", "tab:grupeta": "Grupeta", "tab:plan": "Plan",
  "hoja:salida": "Ficha de salida", "hoja:chat_salida": "Chat de la salida", "hoja:chat_coach": "Chat con el coach", "hoja:subidas": "Subidas del club",
  "hoja:miembro_grupeta": "Ficha de un compañero", "hoja:compartir": "Qué comparto", "hoja:dias": "Mis días", "hoja:entreno": "Detalle del entreno",
  "hoja:fuerza": "Fuerza", "hoja:otra": "Otra actividad", "hoja:ajustes": "Ajustes", "hoja:bloqueada": "Salida bloqueada", "hoja:subir": "Subir salida",
  "accion:ciclocomputador": "Enviar al ciclocomputador", "accion:calendario_intervals": "Calendario de intervals", "accion:ver_segmento": "Ver segmento" };
function usageCards(v) {
  if (!v) return "";
  const club = new Set(["tab:grupeta", "hoja:subidas", "hoja:miembro_grupeta", "hoja:compartir", "accion:ver_segmento"]);
  const max = Math.max(1, ...v.byName.map(x => x.visits));
  const rows = v.byName.length ? v.byName.map(x => `<div class="vrow"><span>${esc(VIEW_LABEL[x.name] || x.name)}${club.has(x.name) ? ' <span class="pill">club</span>' : ""}</span><i class="pbar"><i style="width:${Math.round(x.visits / max * 100)}%"></i></i><b>${x.visits}</b><span class="muted small">${x.riders} ${x.riders === 1 ? "ciclista" : "ciclistas"}</span></div>`).join("")
    : `<p class="muted small">Aún no hay datos: se mide desde la v1.17.1 (18 dic).</p>`;
  const wmax = Math.max(1, v.riders, ...v.weeks.map(w => w.actives));
  const weeks = `<div class="wbars">${v.weeks.map(w => `<div><i style="height:${Math.round(w.actives / wmax * 100)}%"></i><b>${w.actives}</b><span>${new Date(w.week + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</span></div>`).join("")}</div>`;
  return `<section class="card"><h3>Qué usan (7 días, sin ti)</h3><p class="muted small">Visitas a cada pantalla. Lo marcado como club no depende de la IA.</p>${rows}</section>
  <section class="card"><h3>Activos por semana (sin ti)</h3><p class="muted small">Ciclistas con alguna actividad cada semana, de ${v.riders} dentro.</p>${weeks}</section>`;
}
function adminView(a) {
  const b = a.budget, pct = Math.min(100, Math.round((b.spent / b.max) * 100));
  const n = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  const bc = `<section class="card"><h3>Avisar al grupo</h3><p class="muted small">Manda un aviso a todos los que tienen los avisos activados.</p>
    <label for="bc-t">Título</label><input id="bc-t" maxlength="60" value="Nueva versión disponible">
    <label for="bc-b">Texto</label><input id="bc-b" maxlength="180" placeholder="Abre la app para ver las novedades.">
    <button class="btn primary block" id="bcast" style="margin-top:10px">Enviar aviso a todos</button></section>`;
  return `<header><h1>Uso de la fase Beta</h1><p class="muted">${a.users.length} ciclistas dentro${a.pending_invites ? ` · ${a.pending_invites} invitación pendiente${a.pending_invites > 1 ? "s" : ""}` : ""}${a.interested ? ` · ${a.interested} con «Me interesa» en el chat` : ""}</p></header>
  <section class="card"><h3>Presupuesto de Claude este mes</h3><p><b style="font-size:28px;font-family:var(--display)">${b.spent.toFixed(2).replace(".", ",")} $</b> <span class="muted">de ${b.max} $</span></p><i class="pbar" style="margin:10px 0"><i style="width:${pct}%"></i></i><p class="muted small">${b.today} de ${b.day_max} llamadas en las últimas 24 h · estimado con precio conservador</p></section>
  ${usageCards(a.views)}
  ${bc}
  ${a.users.map(u => `<section class="card member">
    <div class="mhead">${avatarHTML(u.name, u.avatar, 44)}<div style="min-width:0"><p class="t">${esc(u.name || "Sin nombre")}</p><p class="m">Última vez ${ago(u.last_seen)}</p></div></div>
    <p class="eyebrow" style="margin-top:14px">Últimos 7 días</p><div class="mgrid">${n(u.opens7, "aperturas")}${n(u.analyses7, "análisis")}${n(u.asks7, "preguntas")}${n(u.refresh7, "búsquedas")}</div>
    <p class="eyebrow" style="margin-top:12px">Últimos 30 días</p><div class="mgrid">${n(u.rides30, "salidas")}${n(u.pending, "sin feedback")}${n(u.strength30, "fuerza")}${n(u.cost_month.toFixed(2).replace(".", ",") + " $", "gasto del mes")}</div>
    ${u.views7 && Object.keys(u.views7).length ? `<p class="muted small" style="margin-top:8px">Pestañas (7 días): ${["semana", "salidas", "grupeta", "plan"].map(t => `${VIEW_LABEL["tab:" + t]} ${u.views7["tab:" + t] || 0}`).join(" · ")}</p>` : ""}
    <p class="muted small" style="margin-top:8px">${[u.chats7 ? `${u.chats7} mensaje${u.chats7 > 1 ? "s" : ""} al chat (7 días)` : "", u.interested ? "quiere más conversación ✓" : "", u.connected ? "intervals ✓" : "sin intervals", u.push ? "avisos ✓" : "sin avisos", u.hidden?.length ? "oculta: " + u.hidden.join(", ") : "muestra todo", u.import === "importando" ? "importando historial" : ""].filter(Boolean).join(" · ")}</p>
  </section>`).join("")}`;
}

/* ---------- Shell, navegación y gestos ---------- */
function shell() {
  root.innerHTML = `<div class="app">
    <div class="topbar" id="topbar"><span class="row" style="gap:2px;align-items:center"><button class="iconbtn rf" id="rf" aria-label="Buscar salidas nuevas">${ICON.refresh}</button><span class="beta sm">Beta</span></span><span class="t" id="tt"></span><span class="row" style="gap:2px;align-items:center"><button class="iconbtn fz" id="fz" aria-label="Añadir actividad" aria-haspopup="menu" style="visibility:hidden">${ICON.plus}</button><button class="iconbtn" id="inv" aria-label="Invitar a alguien" hidden>${ICON.invite}</button><button class="iconbtn" id="me" aria-label="Ajustes">${avatarHTML(S.profile?.name || session.user.email, S.profile?.avatar_url, 32)}</button></span></div>
    <main class="scroll" id="scroll"><div class="content" id="content"></div></main>
    <nav class="tabbar" id="tabbar">
      <button class="tab" data-tab="semana">${ICON.semana}<span>Coach</span></button>
      <button class="tab" data-tab="salidas">${ICON.salidas}<span>Salidas</span><span class="dot" id="badge" hidden></span></button>
      <button class="tab" data-tab="grupeta">${ICON.grupeta}<span>Grupeta</span></button>
      <button class="tab" data-tab="plan">${ICON.plan}<span>Plan</span></button>
    </nav>
    <div class="sheet" id="sheet"><div class="topbar scrolled"><button class="back" id="back">${ICON.chev}<span id="back-l">Salidas</span></button><span class="t" id="st"></span><span id="sact" style="width:44px;display:grid;place-items:center"></span></div><main class="scroll" id="sscroll"><div class="content" id="scontent"></div></main></div>
    <div class="toast" id="toast"></div>
  </div>`;
  $("#tabbar").onclick = e => { const b = e.target.closest("[data-tab]"); if (b) { if (tab === b.dataset.tab) $("#scroll").scrollTo({ top: 0, behavior: "smooth" }); go(b.dataset.tab); } };
  $("#me").onclick = () => openSheet("ajustes");
  $("#inv").onclick = () => { store.set("inv-dot-off", 1); syncInvite(); showInvite(); };
  $("#fz").onclick = e => { e.stopPropagation(); addMenu(); };
  $("#back").onclick = () => sheetBack();
  const sc = $("#scroll");
  sc.addEventListener("scroll", () => $("#topbar").classList.toggle("scrolled", sc.scrollTop > 30), { passive: true });
  $("#sscroll").addEventListener("scroll", () => {}, { passive: true });
  $("#content").onclick = onContentClick;
  $("#scontent").onclick = onContentClick;
  $("#rf").onclick = refresh;
  rfTick();
  edgeSwipe($("#sheet"));
}
function onContentClick(e) {
  const r = e.target.closest("[data-ride]"); if (r) { openSheet("r-" + r.dataset.ride); return; }
  const f = e.target.closest("[data-strength]"); if (f) { openSheet("f-" + f.dataset.strength); return; }
  const bk = e.target.closest("[data-blocked]"); if (bk) { openSheet("b-" + bk.dataset.blocked); return; }
  if (e.target.closest("[data-blk-hide]")) { store.set("coach-blk-hide", S.profile?.sync_issue?.activity_id || ""); render(); return; }
  if (e.target.closest("[data-new-strength]")) { openSheet("fuerza"); return; }
  const oa = e.target.closest("[data-other]"); if (oa) { openSheet("o-" + oa.dataset.other); return; }
  const ch = e.target.closest("[data-chat]"); if (ch) { openSheet("c-" + ch.dataset.chat); return; }
  if (e.target.closest("[data-gosem]")) { history.replaceState(null, "", location.pathname); renderSheet(); go("semana"); return; }
  const t = e.target.closest("[data-tab]"); if (t) { go(t.dataset.tab); return; }
  const o = e.target.closest("[data-open]"); if (o) { openSheet(o.dataset.open); return; }
  const mb = e.target.closest("[data-member]"); if (mb) { openSheet("m-" + mb.dataset.member); return; }
  if (e.target.closest("#push-on")) enablePush();
  const cn = e.target.closest("[data-connect]"); if (cn) startConnect(cn);
}
function go(t) { if (t === "grupeta" && clubOn() && tab !== "grupeta") store.set("club-new-off2", 1); tab = t; store.set("coach-tab", t); render(); $("#scroll").scrollTop = 0; }
function openSheet(id) { if (location.hash !== "#" + id) history.pushState({ s: id, app: 1 }, "", "#" + id); renderSheet(); }
// Cerrar la ficha: atrás si la abrimos nosotros; si la app arrancó en ella (desde un aviso), no hay página anterior y se vuelve a la pestaña.
function sheetBack() { if (history.state?.app) { ownBack = true; history.back(); } else { history.replaceState(null, "", location.pathname); renderSheet(); } }
// En el iPhone instalado, iOS ya tiene su propio gesto de volver desde el borde cuando hay página anterior.
// Si además movemos la ficha con el dedo, se ven tres capas a la vez; así que ahí dejamos solo el de iOS,
// y al volver con ese gesto la ficha se cierra sin animación (iOS ya ha hecho la suya).
const nativeBack = () => isIOS && standalone && !!history.state?.app;
let ownBack = false;
window.addEventListener("popstate", () => {
  const sh = $("#sheet");
  if (ownBack || !sh || !isIOS) { ownBack = false; renderSheet(); return; }
  sh.classList.add("drag"); renderSheet();
  requestAnimationFrame(() => requestAnimationFrame(() => sh.classList.remove("drag")));
});
function renderSheet() {
  const sh = $("#sheet"); if (!sh) return;
  const h = location.hash.slice(1);
  if (!h) { sh.classList.remove("on", "chatmode"); return; }
  { const vw = viewOfHash(h); if (vw) trackView("hoja:" + vw); }
  const sc = $("#scontent");
  $("#sact").innerHTML = "";
  sh.classList.toggle("chatmode", h.startsWith("c-") || h === "coach");
  if (clubOn() && clubSheet(h, sc)) { /* hojas del club */ }
  else if (h === "ajustes") {
    $("#st").textContent = "Ajustes"; $("#back-l").textContent = "Volver"; sc.innerHTML = settingsView();
    $("#logout").onclick = async () => { await sb.auth.signOut(); };
    const ic = $("#icu-connect"); if (ic) ic.onclick = () => startConnect(ic);
    $("#edit-profile").onclick = () => { history.replaceState(null, "", location.pathname); if (channel) sb.removeChannel(channel); showWelcome(0, true); };
    const tg = $("#push-toggle"); if (tg) tg.onclick = async () => { if (tg.classList.contains("on")) { await disablePush(); tg.classList.remove("on"); } else if (await enablePush()) tg.classList.add("on"); };
  } else if (h === "compartir") {
    $("#st").textContent = "Qué ve la grupeta"; $("#back-l").textContent = "Volver";
    if (!S.community) { sc.innerHTML = `<div class="empty">Cargando…</div>`; loadCommunity(true).then(() => location.hash === "#compartir" && renderSheet()); }
    else { sc.innerHTML = `<header><h1>Qué ve la grupeta</h1></header>` + shareCard(true); wireShare(); }
  } else if (h.startsWith("m-") || h === "subidas") {
    const m = h === "subidas" ? null : S.community?.members.find(x => x.id === h.slice(2));
    $("#back-l").textContent = clubOn() ? "Club" : "Grupeta";
    if (h === "subidas") { const tn = clubOn() ? "Tramos del club" : "Subidas del club"; $("#st").textContent = tn; sc.innerHTML = `<header><h1>${tn}</h1><p class="muted">Mejor tiempo de cada uno, con el historial de todas sus salidas. Carretera y MTB van por separado.</p></header>` + (S.community?.subidas || []).map(climbCard).join(""); }
    else if (!S.community) { sc.innerHTML = `<div class="empty">Cargando…</div>`; loadCommunity(true); }
    else if (!m) sc.innerHTML = `<div class="empty">No encuentro a este compañero.</div>`;
    else { $("#st").textContent = m.me ? "Tú" : m.name.split(" ")[0]; sc.innerHTML = memberDetail(m); }
  } else if (h === "uso") {
    $("#st").textContent = "Uso de la fase Beta"; $("#back-l").textContent = "Volver";
    sc.innerHTML = S.admin ? adminView(S.admin) : `<div class="empty">Cargando…</div>`;
    if (!S.admin || Date.now() - S.adminAt > 60e3) callFn("admin").then(res => { if (res.ok) { S.admin = res; S.adminAt = Date.now(); if (location.hash === "#uso") sc.innerHTML = adminView(res); } });
  } else if (h.startsWith("wo-")) {
    const s = woFind(h.slice(3)); $("#st").textContent = s ? s.tipo : "Sesión"; $("#back-l").textContent = "Volver";
    sc.innerHTML = s ? woDetail(s) : `<div class="empty">Esta sesión ya no está en tu plan.</div>`;
  } else if (h === "fuerza" || h.startsWith("f-")) {
    if (sc.dataset.id === h && sh.classList.contains("on")) return; // no pisar el formulario abierto
    const x = h === "fuerza" ? null : (S.strength || []).find(y => y.id === h.slice(2));
    $("#st").textContent = x ? "Editar fuerza" : "Nueva sesión de fuerza"; $("#back-l").textContent = "Volver"; sc.dataset.id = h;
    sc.innerHTML = strengthForm(x); wireStrength(x);
  } else if (h === "otra-run" || h === "otra-hike" || h.startsWith("o-")) {
    if (sc.dataset.id === h && sh.classList.contains("on")) return;
    const x = h.startsWith("o-") ? (S.other || []).find(y => y.id === h.slice(2) && y.from_app) : null;
    $("#st").textContent = x ? "Editar actividad" : "Nueva actividad"; $("#back-l").textContent = "Volver"; sc.dataset.id = h;
    if (h.startsWith("o-") && !x) { sc.innerHTML = `<div class="empty">Esta actividad ya no está.</div>`; return; }
    sc.innerHTML = otherForm(x, h === "otra-run" ? "run" : "hike"); wireOther(x);
  } else if (h === "bloqueada" || h === "subir" || h.startsWith("b-")) {
    $("#back-l").textContent = "Volver"; $("#st").textContent = h === "subir" ? "Subir salida" : "Salida bloqueada";
    if (!(upBusy && sc.dataset.id === h && sh.classList.contains("on"))) { sc.dataset.id = h; sc.innerHTML = blockedView(h); }
    wireUpload();
  } else if (h === "dias") {
    $("#st").textContent = "¿Qué días puedes entrenar?"; $("#back-l").textContent = "Volver"; sc.innerHTML = daysSheet();
  } else if (h === "coach") {
    $("#back-l").textContent = "";
    if (sc.dataset.id === h && sh.classList.contains("on") && $("#talklog")) paintTalk();
    else { sc.dataset.id = h; sc.innerHTML = `<div class="chatlog" id="talklog" aria-live="polite"></div><div id="chatfoot"></div>`; paintTalk(); if (!TALK.loaded) loadTalk().then(() => location.hash === "#coach" && paintTalk()); if (clubOn() && !S.club) loadClub(); }
  } else if (h.startsWith("c-")) {
    const r = S.rides.find(x => x.id === h.slice(2));
    $("#back-l").textContent = "";
    if (!r) sc.innerHTML = `<div class="empty">Esta salida aún no está aquí.</div>`;
    else if (sc.dataset.id === h && sh.classList.contains("on") && $("#chatlog")) paintChat(r); // no pisar lo que está escribiendo
    else { sc.dataset.id = h; sc.innerHTML = chatView(r); paintChat(r); loadChat(r); }
  } else if (h.startsWith("r-")) {
    const r = S.rides.find(x => x.id === h.slice(2));
    if (!r) { sc.innerHTML = `<div class="empty">Esta salida aún no está aquí. Tira hacia abajo en Salidas para buscarla.</div>`; }
    else {
      const ae = document.activeElement; if (ae && ae.id === "fb-text" && sh.classList.contains("on") && sc.dataset.id === r.id && !wireFeedback.busy) return;
      $("#st").textContent = r.title || "Salida"; $("#back-l").textContent = "Salidas"; sc.dataset.id = r.id; sc.innerHTML = detailView(r); drawRoute(r); wireFeedback(r); peekChat(r);
      $("#sact").innerHTML = `<button class="iconbtn" id="share" aria-label="Compartir">${ICON.share}</button>`; prepareShare(r); $("#share").onclick = () => shareRide(r);
      if (goFb === r.id) { goFb = null; setTimeout(() => { const f = $("#fb"); const sc2 = $("#sscroll"); if (f) sc2.scrollTo({ top: f.getBoundingClientRect().top - sc2.getBoundingClientRect().top + sc2.scrollTop - 70, behavior: "smooth" }); }, 420); }
    }
  }
  if (!sh.classList.contains("on")) { $("#sscroll").scrollTop = 0; requestAnimationFrame(() => sh.classList.add("on")); }
}
function render() {
  if (!$("#content")) return;
  const views = { semana: weekView, salidas: ridesView, grupeta: groupView, plan: planView };
  const ae = document.activeElement;
  if ((ae && ae.id === "ask-text") || wireAsk.busy) { if (location.hash) renderSheet(); return; }
  $("#content").innerHTML = (views[tab] || weekView)();
  if (!location.hash && document.visibilityState === "visible") trackView("tab:" + (views[tab] ? tab : "semana"));
  wireAsk(); wireStrip(); wireStrip2(); setTimeout(maybeNewRide, 400); syncInvite(); setTimeout(maybeInvite, 1200);
  const fz = $("#fz"); if (fz) fz.style.visibility = tab === "salidas" ? "" : "hidden";
  $("#tt").textContent = { semana: "Coach", salidas: "Salidas", grupeta: clubOn() ? "Club" : "Grupeta", plan: "Plan" }[tab];
  if (tab === "grupeta" && clubOn()) $("#tt").innerHTML = `<span class="ttclub">${SHIELD(18, "var(--pine)")}Tikismikis</span>`;
  { const gt = document.querySelector('.tab[data-tab="grupeta"]'); if (gt && clubOn() && !gt.dataset.club) { gt.dataset.club = 1; gt.innerHTML = `${ICON.club}<span>Club</span>`; }
    // Etiqueta «New» en la pestaña Club hasta que se toca la pestaña (no cuenta abrir la app ya en Club; como mucho 14 días).
    if (gt && clubOn()) {
      let since = +store.get("club-new-since", 0); if (!since) { since = Date.now(); store.set("club-new-since", since); }
      const show = !store.get("club-new-off2", 0) && Date.now() - since < 14 * 864e5;
      let nb = gt.querySelector(".tnew"); if (show && !nb) gt.insertAdjacentHTML("beforeend", `<span class="tnew">New</span>`); else if (!show && nb) nb.remove();
      gt.setAttribute("aria-label", show ? "Club, new" : "Club");
    } }
  if (tab === "grupeta") { wireGroup(); loadCommunity(); loadClub(); }
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  const pend = S.rides.filter(r => r.status === "pendiente").length, bd = $("#badge");
  bd.hidden = !pend; bd.textContent = pend;
  if ("setAppBadge" in navigator) { try { pend ? navigator.setAppBadge(pend) : navigator.clearAppBadge(); } catch {} }
  if (location.hash) renderSheet();
}
let toastT;
function toast(msg) { const t = $("#toast"); if (!t) return; t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }

// Buscar salidas nuevas: botón con pausa entre búsquedas. Las salidas llegan solas cada 10 minutos.
let rfBusy = false, rfTimer = null;
const rfGap = () => (store.get("coach-rf-gap", 300)) * 1000;
const rfWait = () => Math.max(0, store.get("coach-rf-at", 0) + rfGap() - Date.now());
function rfTick() {
  const b = $("#rf"); if (!b) return;
  const w = rfWait();
  b.classList.toggle("busy", rfBusy); b.classList.toggle("cool", !rfBusy && w > 0);
  clearTimeout(rfTimer); if (w > 0) rfTimer = setTimeout(rfTick, Math.min(w, 30000) + 50);
}
const mins = s => { const m = Math.ceil(s / 60); return m <= 1 ? "un minuto" : m + " minutos"; };
async function refresh() {
  if (rfBusy) return;
  const w = rfWait();
  if (w > 0) { toast(`Las salidas nuevas llegan solas. Podrás buscar a mano en ${mins(w / 1000)}.`); return; }
  rfBusy = true; rfTick();
  const before = new Set(S.rides.map(r => r.id));
  const res = await callFn("refresh");
  await fetch(SUPA_URL + "/functions/v1/syncwatch", { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPA_KEY }, body: "{}" }).catch(() => {});
  if (res.ok) store.set("coach-rf-at", Date.now());
  else if (res.retry_in) store.set("coach-rf-at", Date.now() - rfGap() + res.retry_in * 1000);
  try { await loadAll(); render(); } catch {}
  rfBusy = false; rfTick();
  const nuevas = S.rides.filter(r => !before.has(r.id)).length;
  if (res.error === "no_autorizado") toast("Tu cuenta aún no está activada.");
  else if (nuevas) toast(nuevas === 1 ? "Una salida nueva" : `${nuevas} salidas nuevas`);
  else if (res.error === "espera") toast(`Acabas de buscar. Prueba en ${mins(res.retry_in)}.`);
  else if (res.error === "limite_dia") toast("Has llegado a las búsquedas de hoy. Tus salidas seguirán llegando solas.");
  else if (!res.ok) toast("No he podido buscar ahora. Prueba en un rato.");
  else if (res.reciente) toast("Ya lo estoy buscando: en unos minutos aparecerá.");
  else if (blocked().length) toast(blocked().length === 1 ? "Tienes una salida bloqueada: tócala para desbloquearla." : `Tienes ${blocked().length} salidas bloqueadas: tócalas para desbloquearlas.`);
  else toast("Todo al día");
}
// Mensaje para los límites de uso del coach.
function limitMsg(res, what) {
  if (res.error === "pausa" || /credit|balance|billing/i.test(res.detail || "")) { S.paused = true; return "Coach en pausa: no puede responder ahora. Inténtalo más tarde."; }
  if (res.error === "limite_dia") return `Has llegado al máximo de ${what} de hoy (${res.max}). Mañana puedes seguir.`;
  if (res.error === "limite_global" || /usage limits|spend_limit/i.test(res.detail || "")) return "El coach está descansando: se ha llegado al uso previsto del grupo por ahora. Avisa a Manu.";
  return null;
}
function edgeSwipe(sh) {
  let x0 = null, dx = 0;
  sh.addEventListener("touchstart", e => { if (nativeBack()) return; const x = e.touches[0].clientX; if (x < 28) { x0 = x; dx = 0; sh.classList.add("drag"); } }, { passive: true });
  sh.addEventListener("touchmove", e => { if (x0 === null) return; dx = Math.max(0, e.touches[0].clientX - x0); sh.style.transform = `translateX(${dx}px)`; }, { passive: true });
  sh.addEventListener("touchend", () => { if (x0 === null) return; x0 = null; sh.classList.remove("drag"); sh.style.transform = ""; if (dx > 90) sheetBack(); });
}

/* ---------- Fuerza: maniquí y formulario ---------- */
const ZONES = { hombros: "Hombros", pecho: "Pecho", biceps: "Bíceps", triceps: "Tríceps", antebrazos: "Antebrazos", abdomen: "Abdomen", oblicuos: "Oblicuos", trapecio: "Trapecio", espalda: "Espalda", lumbares: "Lumbares", gluteos: "Glúteos", cuadriceps: "Cuádriceps", isquios: "Isquios", aductores: "Aductores", gemelos: "Gemelos", tibiales: "Tibiales" };
const LEVELS = ["Sin trabajar", "Ligero", "Medio", "A tope"];
const PRESETS = {
  "Piernas": { cuadriceps: 3, gluteos: 3, isquios: 2, gemelos: 2, aductores: 1 },
  "Core": { abdomen: 3, oblicuos: 2, lumbares: 2 },
  "Tren superior": { pecho: 2, espalda: 2, hombros: 2, biceps: 2, triceps: 2, trapecio: 1 },
  "Completo": { cuadriceps: 2, gluteos: 2, isquios: 2, gemelos: 1, abdomen: 2, oblicuos: 1, lumbares: 1, pecho: 2, espalda: 2, hombros: 2, biceps: 1, triceps: 1 },
};
const KINDS = ["Sístole", "Gimnasio", "Core", "Movilidad", "Otro"];
function topZones(z) { return Object.entries(z || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => ZONES[k].toLowerCase()).join(", "); }
// Maniquí anatómico (diseño de Manu con Gemini). Cada zona: lista de trazados.
const SIL = 'M 110 16 C 122 16, 128 24, 127 38 C 127 49, 122 59, 118 63 C 117 69, 119 75, 126 79 C 136 83, 150 85, 157 93 C 163 101, 165 114, 165 130 C 165 144, 167 156, 169 167 C 173 182, 177 202, 179 224 C 183 233, 185 244, 183 253 C 181 259, 176 261, 173 257 C 171 253, 171 246, 170 241 C 168 243, 165 245, 163 242 C 162 238, 165 232, 168 226 C 164 206, 158 186, 154 168 C 151 154, 148 142, 145 134 C 145 148, 142 166, 140 183 C 141 196, 146 208, 148 224 C 150 246, 149 278, 144 312 C 147 334, 148 358, 142 384 C 139 396, 138 406, 139 415 C 144 424, 150 432, 150 439 C 149 444, 140 445, 132 443 C 127 441, 126 435, 127 427 C 128 421, 128 417, 127 413 C 124 394, 121 368, 122 342 C 123 328, 125 318, 124 310 C 121 286, 117 262, 114 238 C 113 234, 111 233, 110 233 C 109 233, 107 234, 106 238 C 103 262, 99 286, 96 310 C 95 318, 97 328, 98 342 C 99 368, 96 394, 93 413 C 92 417, 92 421, 93 427 C 94 435, 93 441, 88 443 C 80 445, 71 444, 70 439 C 70 432, 76 424, 81 415 C 82 406, 81 396, 78 384 C 72 358, 73 334, 76 312 C 71 278, 70 246, 72 224 C 74 208, 79 196, 80 183 C 78 166, 75 148, 75 134 C 72 142, 69 154, 66 168 C 62 186, 56 206, 52 226 C 55 232, 58 238, 57 242 C 55 245, 52 243, 50 241 C 49 246, 49 253, 47 257 C 44 261, 39 259, 37 253 C 35 244, 37 233, 41 224 C 43 202, 47 182, 51 167 C 53 156, 55 144, 55 130 C 55 114, 57 101, 63 93 C 70 85, 84 83, 94 79 C 101 75, 103 69, 102 63 C 98 59, 93 49, 93 38 C 92 24, 98 16, 110 16 Z';
const DET = { front: ['M 92 86 Q 101 89 108 88 M 128 86 Q 119 89 112 88', 'M 81 314 Q 86 318 91 314 M 129 314 Q 134 318 139 314'], back: ['M 81 317 Q 86 315 91 317 M 129 317 Q 134 315 139 317', 'M 86 388 L 86 414 M 134 388 L 134 414'] };
const FRONT = {
  hombros: ['M 82 86 C 72 86, 62 93, 59 106 C 58 114, 59 121, 62 124 C 67 116, 72 106, 77 98 C 80 93, 83 89, 82 86 Z', 'M 138 86 C 148 86, 158 93, 161 106 C 162 114, 161 121, 158 124 C 153 116, 148 106, 143 98 C 140 93, 137 89, 138 86 Z'],
  pecho: ['M 108 96 C 101 94, 91 94, 82 96 C 77 103, 76 113, 78 123 C 81 130, 91 133, 102 131 C 106 130, 108 126, 108 120 Z', 'M 112 96 C 119 94, 129 94, 138 96 C 143 103, 144 113, 142 123 C 139 130, 129 133, 118 131 C 114 130, 112 126, 112 120 Z'],
  biceps: ['M 63 126 C 58 132, 56 144, 57 156 C 58 162, 60 165, 63 163 C 67 157, 70 145, 69 134 C 68 128, 66 124, 63 126 Z', 'M 157 126 C 162 132, 164 144, 163 156 C 162 162, 160 165, 157 163 C 153 157, 150 145, 151 134 C 152 128, 154 124, 157 126 Z'],
  antebrazos: ['M 58 172 C 53 177, 49 190, 47 205 C 46 213, 46 218, 48 220 C 51 217, 55 208, 58 196 C 61 185, 62 175, 58 172 Z', 'M 162 172 C 167 177, 171 190, 173 205 C 174 213, 174 218, 172 220 C 169 217, 165 208, 162 196 C 159 185, 158 175, 162 172 Z'],
  abdomen: ['M 108 137 C 102 137, 96 139, 95 144 C 95 150, 96 155, 100 156 C 104 157, 108 156, 108 152 Z', 'M 112 137 C 118 137, 124 139, 125 144 C 125 150, 124 155, 120 156 C 116 157, 112 156, 112 152 Z', 'M 108 160 C 103 160, 97 161, 96 165 C 96 171, 97 177, 101 179 C 105 180, 108 178, 108 174 Z', 'M 112 160 C 117 160, 123 161, 124 165 C 124 171, 123 177, 119 179 C 115 180, 112 178, 112 174 Z', 'M 108 183 C 103 183, 98 184, 97 188 C 97 198, 101 210, 106 218 C 108 219, 108 214, 108 206 Z', 'M 112 183 C 117 183, 122 184, 123 188 C 123 198, 119 210, 114 218 C 112 219, 112 214, 112 206 Z'],
  oblicuos: ['M 81 139 C 85 139, 90 144, 91 153 C 92 165, 93 179, 95 191 C 96 198, 95 203, 92 204 C 86 199, 82 189, 82 178 C 81 165, 79 150, 81 139 Z', 'M 139 139 C 135 139, 130 144, 129 153 C 128 165, 127 179, 125 191 C 124 198, 125 203, 128 204 C 134 199, 138 189, 138 178 C 139 165, 141 150, 139 139 Z'],
  cuadriceps: ['M 78 228 C 74 242, 74 268, 78 294 C 80 302, 82 306, 84 302 C 86 286, 86 260, 84 238 C 83 231, 80 226, 78 228 Z', 'M 88 232 C 86 250, 86 276, 87 298 C 88 306, 92 308, 95 300 C 97 288, 97 268, 95 248 C 94 238, 91 230, 88 232 Z', 'M 142 228 C 146 242, 146 268, 142 294 C 140 302, 138 306, 136 302 C 134 286, 134 260, 136 238 C 137 231, 140 226, 142 228 Z', 'M 132 232 C 134 250, 134 276, 133 298 C 132 306, 128 308, 125 300 C 123 288, 123 268, 125 248 C 126 238, 129 230, 132 232 Z'],
  aductores: ['M 104 236 C 99 236, 97 242, 97 254 C 98 268, 99 280, 100 284 C 102 276, 104 260, 105 245 C 106 239, 106 236, 104 236 Z', 'M 116 236 C 121 236, 123 242, 123 254 C 122 268, 121 280, 120 284 C 118 276, 116 260, 115 245 C 114 239, 114 236, 116 236 Z'],
  tibiales: ['M 79 332 C 76 346, 76 368, 81 394 C 83 401, 85 403, 86 396 C 87 378, 88 354, 86 336 C 85 330, 81 328, 79 332 Z', 'M 141 332 C 144 346, 144 368, 139 394 C 137 401, 135 403, 134 396 C 133 378, 132 354, 134 336 C 135 330, 139 328, 141 332 Z'],
};
const BACK = {
  trapecio: ['M 110 74 C 104 75, 98 83, 86 89 C 89 96, 95 106, 99 120 C 102 132, 105 144, 110 152 C 115 144, 118 132, 121 120 C 125 106, 131 96, 134 89 C 122 83, 116 75, 110 74 Z'],
  hombros: ['M 82 88 C 72 88, 62 95, 59 108 C 58 115, 60 121, 63 123 C 68 117, 75 109, 81 100 C 84 95, 85 90, 82 88 Z', 'M 138 88 C 148 88, 158 95, 161 108 C 162 115, 160 121, 157 123 C 152 117, 145 109, 139 100 C 136 95, 135 90, 138 88 Z'],
  espalda: ['M 85 102 C 79 112, 77 126, 79 144 C 81 158, 85 170, 91 178 C 94 176, 97 166, 99 154 C 100 140, 97 124, 92 110 C 90 105, 87 101, 85 102 Z', 'M 135 102 C 141 112, 143 126, 141 144 C 139 158, 135 170, 129 178 C 126 176, 123 166, 121 154 C 120 140, 123 124, 128 110 C 130 105, 133 101, 135 102 Z'],
  lumbares: ['M 108 158 C 103 158, 99 164, 97 175 C 95 184, 95 192, 99 195 C 103 196, 108 195, 108 190 Z', 'M 112 158 C 117 158, 121 164, 123 175 C 125 184, 125 192, 121 195 C 117 196, 112 195, 112 190 Z'],
  triceps: ['M 63 125 C 58 132, 55 144, 56 158 C 57 164, 60 167, 64 164 C 68 157, 71 145, 70 133 C 69 127, 66 123, 63 125 Z', 'M 157 125 C 162 132, 165 144, 164 158 C 163 164, 160 167, 156 164 C 152 157, 149 145, 150 133 C 151 127, 154 123, 157 125 Z'],
  antebrazos: ['M 58 172 C 53 177, 49 190, 47 205 C 46 213, 46 218, 48 220 C 51 217, 55 208, 58 196 C 61 185, 62 175, 58 172 Z', 'M 162 172 C 167 177, 171 190, 173 205 C 174 213, 174 218, 172 220 C 169 217, 165 208, 162 196 C 159 185, 158 175, 162 172 Z'],
  gluteos: ['M 108 202 C 98 199, 85 202, 79 211 C 74 219, 75 231, 83 238 C 91 244, 102 243, 107 236 C 108 232, 108 214, 108 202 Z', 'M 112 202 C 122 199, 135 202, 141 211 C 146 219, 145 231, 137 238 C 129 244, 118 243, 113 236 C 112 232, 112 214, 112 202 Z'],
  isquios: ['M 81 246 C 77 258, 77 280, 82 302 C 84 310, 89 312, 93 306 C 97 294, 100 274, 100 254 C 99 246, 89 243, 81 246 Z', 'M 139 246 C 143 258, 143 280, 138 302 C 136 310, 131 312, 127 306 C 123 294, 120 274, 120 254 C 121 246, 131 243, 139 246 Z'],
  gemelos: ['M 80 330 C 75 340, 75 358, 80 376 C 82 382, 85 384, 86 378 C 87 364, 87 346, 85 334 C 84 330, 82 328, 80 330 Z', 'M 92 330 C 89 332, 88 346, 88 364 C 89 378, 90 384, 92 379 C 96 364, 97 346, 95 334 C 94 330, 93 329, 92 330 Z', 'M 140 330 C 145 340, 145 358, 140 376 C 138 382, 135 384, 134 378 C 133 364, 133 346, 135 334 C 136 330, 138 328, 140 330 Z', 'M 128 330 C 131 332, 132 346, 132 364 C 131 378, 130 384, 128 379 C 124 364, 123 346, 125 334 C 126 330, 127 329, 128 330 Z'],
};
function bodySvg(view, zones, label) {
  const map = view === "front" ? FRONT : BACK;
  return `<figure class="body"><svg viewBox="0 0 220 460" role="group" aria-label="${label}"><path class="base" d="${SIL}"/>${DET[view].map(d => `<path class="bdet" d="${d}"/>`).join("")}${Object.entries(map).map(([k, ps]) =>
    `<g class="zone l${zones[k] || 0}" data-z="${k}" role="button" tabindex="0" aria-label="${ZONES[k]}: ${LEVELS[zones[k] || 0]}">${ps.map(d => `<path d="${d}"/>`).join("")}${ps.map(d => `<path class="hit" d="${d}"/>`).join("")}</g>`).join("")}</svg><figcaption>${label}</figcaption></figure>`;
}
let FS = null;
function strengthForm(x) {
  const t = iso(today()), y = (() => { const d = today(); d.setDate(d.getDate() - 1); return iso(d); })();
  FS = x ? { id: x.id, date: x.date, kind: x.kind, minutes: x.minutes, rpe: x.rpe || 6, zones: { ...(x.zones || {}) }, note: x.note || "" }
         : { date: t, kind: "Sístole", minutes: 60, rpe: 6, zones: {}, note: "" };
  const chip = (grp, v, on, lab) => `<button type="button" class="chip ${on ? "on" : ""}" data-${grp}="${esc(v)}">${esc(lab ?? v)}</button>`;
  return `<header><p class="eyebrow">${x?.source === "device" && !x.edited ? "Fuerza · del reloj" : "Fuerza"}</p><h1>${x ? "Editar sesión" : "¿Qué has trabajado?"}</h1></header>
  <section class="card"><h3>Toca las zonas</h3><p class="muted small">Cada toque sube un nivel: ligero, medio, a tope y vuelta a cero.</p>
    <div class="bodies" id="bodies">${bodies()}</div>
    <div class="legend lv"><span><i class="l1"></i>Ligero</span><span><i class="l2"></i>Medio</span><span><i class="l3"></i>A tope</span></div>
    <div class="chips">${Object.keys(PRESETS).map(k => chip("preset", k, false)).join("")}<button type="button" class="chip ghost" data-preset="">Borrar</button></div>
    <p class="small" id="zsum"></p>
  </section>
  <section class="card">
    <div class="field"><span class="lab">Día</span><div class="chips">${chip("date", t, FS.date === t, "Hoy")}${chip("date", y, FS.date === y, "Ayer")}<input type="date" id="f-date" value="${FS.date}" max="${t}" aria-label="Otro día"></div></div>
    <div class="field"><span class="lab">Tipo</span><div class="chips">${KINDS.map(k => chip("kind", k, FS.kind === k)).join("")}</div></div>
    <div class="field"><span class="lab">Duración</span><div class="chips">${[30, 45, 60, 75, 90].map(m => chip("min", m, FS.minutes === m, m + " min")).join("")}<input type="number" id="f-min" inputmode="numeric" min="5" max="300" value="${FS.minutes}" aria-label="Minutos"></div></div>
    <div class="field"><span class="lab">Esfuerzo <strong id="rpe-v">${FS.rpe}</strong>/10</span><input type="range" id="f-rpe" min="1" max="10" step="1" value="${FS.rpe}"><div class="row between small muted"><span>Suave</span><span>Al límite</span></div></div>
    <div class="field"><label class="lab" for="f-note">Nota (opcional)</label><textarea id="f-note" style="min-height:70px" placeholder="Ej.: sentadilla búlgara y peso muerto; molestia leve en el hombro.">${esc(FS.note)}</textarea></div>
    <p class="ferr" id="f-err" role="alert"></p>
    <button class="btn primary block" id="f-save">${x ? "Guardar cambios" : "Guardar sesión"}</button>
    ${x ? `<button class="btn block" id="f-del" style="color:var(--hot)">Eliminar sesión</button>` : ""}
  </section>`;
}
/* ---------- Carrera y senderismo a mano (v1.19) ---------- */
function addMenu() {
  if ($("#amenu")) { closeMenu(); return; }
  const b = $("#fz").getBoundingClientRect();
  document.body.insertAdjacentHTML("beforeend", `<div class="adim" id="adim"></div><div class="amenu" id="amenu" role="menu" style="top:${Math.round(b.bottom + 6)}px;right:${Math.max(8, Math.round(innerWidth - b.right))}px">
    <button role="menuitem" data-add="fuerza"><span class="ic i-str">${ICON.dumbbell}</span>Fuerza</button>
    <button role="menuitem" data-add="otra-run"><span class="ic i-oth">${ICON.run}</span>Carrera</button>
    <button role="menuitem" data-add="otra-hike"><span class="ic i-oth">${ICON.hike}</span>Senderismo</button></div>`);
  $("#adim").onclick = closeMenu;
  $("#amenu").onclick = e => { const a = e.target.closest("[data-add]"); if (!a) return; closeMenu(); openSheet(a.dataset.add); };
}
function closeMenu() { $("#amenu")?.remove(); $("#adim")?.remove(); }
let FO = null;
function otherForm(x, kind) {
  const t = iso(today()), y = (() => { const d = today(); d.setDate(d.getDate() - 1); return iso(d); })();
  FO = x ? { id: x.id, kind: x.kind, date: x.date, minutes: Math.round((x.moving_s || 0) / 60), km: x.distance_m ? Math.round(x.distance_m / 100) / 10 : "", rpe: x.rpe || 5 }
         : { kind, date: t, minutes: kind === "run" ? 45 : 120, km: "", rpe: 5 };
  const chip = (grp, v, on, lab) => `<button type="button" class="chip ${on ? "on" : ""}" data-o${grp}="${esc(v)}">${esc(lab ?? v)}</button>`;
  const mins = FO.kind === "run" ? [30, 45, 60, 90] : [60, 120, 180, 240];
  return `<header><p class="eyebrow">${x ? "Añadida a mano" : "Otra actividad"}</p><h1>${x ? "Editar actividad" : "¿Qué has hecho?"}</h1></header>
  <section class="card">
    <div class="field"><span class="lab">Actividad</span><div class="seg">${chip("kind", "run", FO.kind === "run", "Carrera")}${chip("kind", "hike", FO.kind === "hike", "Senderismo")}</div></div>
    <div class="field"><span class="lab">Día</span><div class="chips">${chip("date", t, FO.date === t, "Hoy")}${chip("date", y, FO.date === y, "Ayer")}<input type="date" id="o-date" value="${FO.date}" max="${t}" aria-label="Otro día"></div></div>
    <div class="field"><span class="lab">Duración</span><div class="chips" id="o-mins">${mins.map(m => chip("min", m, FO.minutes === m, m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) : ""))).join("")}<input type="number" id="o-min" inputmode="numeric" min="5" max="900" value="${FO.minutes}" aria-label="Minutos"></div></div>
    <div class="field"><span class="lab">Distancia (opcional)</span><div class="chips"><input type="number" id="o-km" inputmode="decimal" min="0" max="200" step="0.1" value="${FO.km}" style="width:96px" aria-label="Kilómetros"><span class="muted">km</span></div></div>
    <div class="field"><span class="lab">Esfuerzo <strong id="o-rpe-v">${FO.rpe}</strong>/10</span><input type="range" id="o-rpe" min="1" max="10" step="1" value="${FO.rpe}"><div class="row between small muted"><span>Suave</span><span>Al límite</span></div></div>
    <p class="ferr" id="o-err" role="alert"></p>
    <button class="btn primary block" id="o-save">${x ? "Guardar cambios" : "Guardar"}</button>
    ${x ? `<button class="btn block" id="o-del" style="color:var(--hot)">Eliminar actividad</button>` : ""}
  </section>`;
}
function wireOther(x) {
  const sc = $("#scontent"), err = $("#o-err");
  const setChip = (grp, v) => sc.querySelectorAll(`[data-o${grp}]`).forEach(b => b.classList.toggle("on", b.dataset["o" + grp] === String(v)));
  sc.querySelectorAll("[data-okind]").forEach(b => b.onclick = () => { FO.kind = b.dataset.okind; setChip("kind", FO.kind); });
  sc.querySelectorAll("[data-odate]").forEach(b => b.onclick = () => { FO.date = b.dataset.odate; $("#o-date").value = FO.date; setChip("date", FO.date); });
  $("#o-date").onchange = e => { FO.date = e.target.value; setChip("date", FO.date); };
  sc.querySelectorAll("[data-omin]").forEach(b => b.onclick = () => { FO.minutes = +b.dataset.omin; $("#o-min").value = FO.minutes; setChip("min", FO.minutes); err.textContent = ""; });
  $("#o-min").oninput = e => { FO.minutes = Math.round(+e.target.value || 0); setChip("min", FO.minutes); err.textContent = ""; };
  $("#o-km").oninput = e => { FO.km = e.target.value; };
  $("#o-rpe").oninput = e => { FO.rpe = +e.target.value; $("#o-rpe-v").textContent = FO.rpe; };
  $("#o-save").onclick = async () => {
    if (!(FO.minutes >= 5 && FO.minutes <= 900)) { err.textContent = "Pon una duración entre 5 min y 15 h."; $("#o-min").focus(); return; }
    if (!FO.date || FO.date > iso(today())) { err.textContent = "Elige un día de hoy hacia atrás."; return; }
    const km = String(FO.km).trim() === "" ? null : +String(FO.km).replace(",", ".");
    if (km !== null && !(km >= 0 && km <= 200)) { err.textContent = "Revisa la distancia."; return; }
    const btn = $("#o-save"); btn.disabled = true; btn.textContent = "Guardando…";
    const res = await callFn("other_save", { id: FO.id, kind: FO.kind, date: FO.date, minutes: FO.minutes, km, rpe: FO.rpe });
    btn.disabled = false; btn.textContent = x ? "Guardar cambios" : "Guardar";
    if (!res.ok) { err.textContent = res.error === "red" ? "Sin conexión. Inténtalo en un momento." : res.error === "limite" ? "Has llegado al máximo de hoy." : "No se pudo guardar. Revisa los datos e inténtalo otra vez."; return; }
    try { await loadAll(); } catch {}
    toast(res.intervals ? "Guardada y enviada a intervals.icu" : "Actividad guardada");
    $("#scontent").dataset.id = ""; sheetBack(); render();
  };
  const del = $("#o-del");
  if (del) del.onclick = async () => {
    if (!del.dataset.confirm) { del.dataset.confirm = "1"; del.textContent = "Toca otra vez para eliminarla"; setTimeout(() => { if (del.isConnected) { delete del.dataset.confirm; del.textContent = "Eliminar actividad"; } }, 4000); return; }
    del.disabled = true;
    const res = await callFn("other_delete", { id: x.id });
    if (!res.ok) { del.disabled = false; err.textContent = "No se pudo eliminar. Inténtalo otra vez."; return; }
    S.other = (S.other || []).filter(y => y.id !== x.id); saveCache();
    toast("Actividad eliminada"); $("#scontent").dataset.id = ""; sheetBack(); render();
  };
}
function bodies() { return bodySvg("front", FS.zones, "Frente") + bodySvg("back", FS.zones, "Espalda"); }
function wireStrength(x) {
  const sc = $("#scontent"), err = $("#f-err");
  const refresh = () => { $("#bodies").innerHTML = bodies(); const z = Object.entries(FS.zones).filter(([, v]) => v).sort((a, b) => b[1] - a[1]); $("#zsum").innerHTML = z.length ? z.map(([k, v]) => `<span class="tagz l${v}">${ZONES[k]}</span>`).join(" ") : `<span class="muted">Sin zonas marcadas.</span>`; };
  const setChip = (grp, v) => sc.querySelectorAll(`[data-${grp}]`).forEach(b => b.classList.toggle("on", b.dataset[grp] === String(v)));
  refresh();
  const tap = g => { const k = g.dataset.z; FS.zones[k] = ((FS.zones[k] || 0) + 1) % 4; if (!FS.zones[k]) delete FS.zones[k]; refresh(); };
  $("#bodies").onclick = e => { const g = e.target.closest("[data-z]"); if (g) tap(g); };
  $("#bodies").onkeydown = e => { const g = e.target.closest("[data-z]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tap(g); } };
  sc.querySelectorAll("[data-preset]").forEach(b => b.onclick = () => { FS.zones = b.dataset.preset ? { ...FS.zones, ...PRESETS[b.dataset.preset] } : {}; refresh(); });
  sc.querySelectorAll("[data-date]").forEach(b => b.onclick = () => { FS.date = b.dataset.date; $("#f-date").value = FS.date; setChip("date", FS.date); });
  $("#f-date").onchange = e => { FS.date = e.target.value; setChip("date", FS.date); };
  sc.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => { FS.kind = b.dataset.kind; setChip("kind", FS.kind); });
  sc.querySelectorAll("[data-min]").forEach(b => b.onclick = () => { FS.minutes = +b.dataset.min; $("#f-min").value = FS.minutes; setChip("min", FS.minutes); });
  $("#f-min").oninput = e => { FS.minutes = Math.round(+e.target.value || 0); setChip("min", FS.minutes); err.textContent = ""; };
  $("#f-rpe").oninput = e => { FS.rpe = +e.target.value; $("#rpe-v").textContent = FS.rpe; };
  $("#f-note").oninput = e => { FS.note = e.target.value; };
  $("#f-save").onclick = async () => {
    if (!(FS.minutes >= 5 && FS.minutes <= 300)) { err.textContent = "La duración tiene que estar entre 5 y 300 minutos."; $("#f-min").focus(); return; }
    if (!FS.date || FS.date > iso(today())) { err.textContent = "Elige un día de hoy hacia atrás."; return; }
    const btn = $("#f-save"); btn.disabled = true; btn.textContent = "Guardando…";
    const res = await callFn("other_strength", FS);
    btn.disabled = false; btn.textContent = x ? "Guardar cambios" : "Guardar sesión";
    if (!res.ok) { err.textContent = res.error === "red" ? "Sin conexión. Inténtalo en un momento." : "No se pudo guardar. Revisa los datos e inténtalo otra vez."; return; }
    try { await loadAll(); } catch {}
    toast(res.merged && !x ? "Unida a la sesión de tu reloj" : res.intervals ? "Guardada y enviada a intervals.icu" : "Sesión guardada");
    $("#scontent").dataset.id = ""; sheetBack(); render();
  };
  const del = $("#f-del");
  if (del) del.onclick = async () => {
    if (!del.dataset.confirm) { del.dataset.confirm = "1"; del.textContent = "Toca otra vez para eliminarla"; setTimeout(() => { if (del.isConnected) { delete del.dataset.confirm; del.textContent = "Eliminar sesión"; } }, 4000); return; }
    del.disabled = true;
    const res = await callFn("other_strength_delete", { id: x.id });
    if (!res.ok) { del.disabled = false; err.textContent = "No se pudo eliminar. Inténtalo otra vez."; return; }
    S.strength = (S.strength || []).filter(y => y.id !== x.id); saveCache();
    toast("Sesión eliminada"); $("#scontent").dataset.id = ""; sheetBack(); render();
  };
}

/* ---------- Feedback y análisis ---------- */
function wireFeedback(r) {
  const ta = $("#fb-text"), send = $("#send"), mic = $("#mic"), err = $("#ferr"), live = $("#live");
  if (!ta) return;
  ta.value = store.get("coach-draft-" + r.id, "");
  ta.oninput = () => { err.textContent = ""; store.set("coach-draft-" + r.id, ta.value); };
  let rec = null, recDone = null;
  const stopRec = () => new Promise(res => { if (!rec) return res(); recDone = res; try { rec.stop(); } catch { rec = null; res(); } setTimeout(() => { if (rec) { try { rec.abort(); } catch {} rec = null; } res(); }, 1500); });
  if (mic) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let base = "";
    const idle = () => { mic.innerHTML = `${ICON.mic} Dictar`; mic.classList.remove("primary"); };
    mic.onclick = () => {
      if (rec) { stopRec(); return; }
      rec = new SR(); rec.lang = "es-ES"; rec.interimResults = true; rec.continuous = true; base = ta.value ? ta.value.trim() + " " : "";
      let started = false;
      rec.onstart = () => { started = true; mic.innerHTML = "■ Parar dictado"; mic.classList.add("primary"); };
      rec.onresult = e => { let s = ""; for (const x of e.results) s += x[0].transcript; ta.value = base + s; store.set("coach-draft-" + r.id, ta.value); };
      rec.onend = () => { rec = null; idle(); if (recDone) { const d = recDone; recDone = null; d(); } };
      rec.onerror = e => { if (e.error === "not-allowed" || e.error === "service-not-allowed") err.textContent = "Sin permiso de micrófono. Usa el micrófono del teclado o actívalo en Ajustes del iPhone."; else if (e.error !== "aborted" && e.error !== "no-speech") err.textContent = "No se pudo dictar. Usa el micrófono del teclado."; };
      mic.innerHTML = "Activando micrófono…";
      try { rec.start(); } catch { rec = null; idle(); return; }
      setTimeout(() => { if (rec && !started) { try { rec.abort(); } catch {} rec = null; idle(); err.textContent = "El micrófono no respondió. Vuelve a pulsar Dictar o usa el micrófono del teclado."; } }, 8000);
    };
  }
  send.onclick = async () => {
    await stopRec();
    const text = ta.value.trim();
    if (text.length < 5) { err.textContent = "Cuéntale algo al coach antes de enviar."; ta.focus(); return; }
    ta.blur(); send.disabled = true; ta.readOnly = true; ta.classList.add("locked"); if (mic) mic.disabled = true; wireFeedback.busy = true;
    live.innerHTML = `<div class="thinking"><i></i><i></i><i></i><span>El coach está leyendo tu salida…</span></div>`;
    const res = await callFn("analyze", { ride_id: r.id, text });
    wireFeedback.busy = false; send.disabled = false; ta.readOnly = false; ta.classList.remove("locked"); if (mic) mic.disabled = false;
    if (!res.ok && res.error === "pausa" && res.queued) {
      live.innerHTML = ""; S.paused = true; store.del("coach-draft-" + r.id);
      try { await loadAll(); } catch {}
      render(); renderSheet(); toast("Coach en pausa. Tu salida queda en cola y se analizará sola."); return;
    }
    if (!res.ok) {
      live.innerHTML = "";
      err.textContent = limitMsg(res, "análisis") || { falta_clave: "El análisis aún no está configurado. Avisa a Manu.", no_autorizado: "Tu cuenta aún no está activada.", red: "Sin conexión. Tu texto sigue guardado; inténtalo en un momento." }[res.error] || `No se pudo analizar ahora (${res.error || "error"}). Tu texto sigue guardado; inténtalo otra vez.`;
      return;
    }
    store.del("coach-draft-" + r.id);
    const i = S.rides.findIndex(x => x.id === r.id);
    if (i >= 0) S.rides[i] = Object.assign({}, S.rides[i], { status: "analizada", analysis: res.analysis, feedback: { text } });
    try { await loadAll(); } catch {}
    render(); renderSheet(); $("#sscroll").scrollTo({ top: 0, behavior: "smooth" });
  };
}

/* ---------- Compartir una salida (imagen) ---------- */
let shareBlob = null;
function prepareShare(r) { shareBlob = { id: r.id, p: rideImage(r).catch(() => null) }; }
async function shareRide(r) {
  if (!shareBlob || shareBlob.id !== r.id) prepareShare(r);
  const blob = await shareBlob.p;
  const d = pd(r.date), title = `${r.title || "Salida"} · ${d.getDate()} ${MON[d.getMonth()]}`;
  const file = blob && new File([blob], `salida-${r.date}.png`, { type: "image/png" });
  try {
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); return; }
    if (navigator.share) { await navigator.share({ title, text: shareText(r) }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  if (blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `salida-${r.date}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  else toast("No se pudo preparar la imagen.");
}
function shareText(r) {
  const m = r.metrics || {}, d = pd(r.date);
  return `${r.title || "Salida"} (${d.getDate()} ${MON[d.getMonth()]}): ${m.km ?? "–"} km, ${m.elev_m ?? "–"} m, ${m.moving || ""}${m.np_w ? `, ${m.np_w} W NP` : ""}.${r.analysis?.lectura ? "\n\nCoach: " + r.analysis.lectura.replace(/\*\*/g, "") : ""}`;
}
function wrapLines(ctx, text, maxW, maxLines) {
  const words = String(text).replace(/\*\*/g, "").split(/\s+/), out = []; let line = "";
  for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; if (out.length === maxLines) break; } else line = t; }
  if (out.length < maxLines && line) out.push(line);
  if (out.length === maxLines && words.join(" ").length > out.join(" ").length + 1) { let l = out[maxLines - 1]; while (ctx.measureText(l + "…").width > maxW) l = l.replace(/\s*\S+$/, ""); out[maxLines - 1] = l + "…"; }
  return out;
}
async function rideImage(r) {
  const W = 1080, H = 1350, P = 84, m = r.metrics || {}, d = pd(r.date);
  try { await Promise.all([document.fonts.load("600 80px 'Barlow Condensed'"), document.fonts.load("400 34px Inter"), document.fonts.load("600 34px Inter")]); } catch {}
  const DISP = "'Barlow Condensed','Arial Narrow',sans-serif", BODY = "Inter,-apple-system,system-ui,sans-serif";
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1d4640"); g.addColorStop(1, "#14332e"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // Perfil de montaña de fondo
  x.strokeStyle = "rgba(159,224,184,.18)"; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 300); [[160, 220], [300, 270], [470, 120], [620, 230], [760, 170], [900, 250], [1080, 190]].forEach(([a, b]) => x.lineTo(a, b)); x.stroke();
  const logo = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "icons/icon-192.png"; });
  if (logo) { x.save(); x.beginPath(); x.roundRect(P, P, 92, 92, 22); x.clip(); x.drawImage(logo, P, P, 92, 92); x.restore(); }
  x.fillStyle = "#fff"; x.font = `600 40px ${DISP}`; x.fillText("COACH TIKISMIKIS", P + 116, P + 44);
  x.fillStyle = "rgba(255,255,255,.65)"; x.font = `400 28px ${BODY}`; x.fillText(`${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()} · ${m.discipline === "mtb" ? "MTB" : "Carretera"}`, P + 116, P + 84);
  x.fillStyle = "#fff"; x.font = `600 96px ${DISP}`;
  let y = 330; for (const l of wrapLines(x, r.title || "Salida", W - 2 * P, 2)) { x.fillText(l, P, y); y += 92; }
  const stats = [[m.km != null ? m.km + " km" : null, "distancia"], [m.elev_m != null ? m.elev_m + " m" : null, "desnivel"], [m.moving || null, "en movimiento"], [m.np_w ? m.np_w + " W" : null, "potencia normalizada"], [m.if != null ? dec(m.if) : null, "intensidad (IF)"], [m.load != null ? String(m.load) : null, "carga"]].filter(s => s[0]);
  y += 20; const cw = (W - 2 * P - 24) / 2;
  stats.slice(0, 6).forEach((s, i) => { const cx = P + (i % 2) * (cw + 24), cy = y + Math.floor(i / 2) * 128;
    x.fillStyle = "rgba(255,255,255,.07)"; x.beginPath(); x.roundRect(cx, cy, cw, 112, 20); x.fill();
    x.fillStyle = "#fff"; x.font = `600 58px ${DISP}`; x.fillText(s[0], cx + 28, cy + 64); x.fillStyle = "rgba(255,255,255,.6)"; x.font = `400 26px ${BODY}`; x.fillText(s[1], cx + 28, cy + 96); });
  y += Math.ceil(Math.min(stats.length, 6) / 2) * 128 + 34;
  const ref = (r.climbs || []).find(c => c.median_time);
  if (ref) { x.fillStyle = "#9fe0b8"; x.font = `600 30px ${BODY}`; x.fillText(`${ref.label}: ${ref.time}${ref.rank ? ` · ${ref.rank}.º mejor tiempo de ${ref.of}` : ""}`, P, y); y += 56; }
  const txt = r.analysis?.lectura;
  if (txt && y < H - 260) {
    x.fillStyle = "#9fe0b8"; x.font = `600 24px ${BODY}`; x.fillText("LECTURA DEL COACH", P, y); y += 48;
    x.fillStyle = "rgba(255,255,255,.9)"; x.font = `400 32px ${BODY}`;
    for (const l of wrapLines(x, txt, W - 2 * P, Math.max(1, Math.floor((H - 130 - y) / 46)))) { x.fillText(l, P, y); y += 46; }
  }
  x.fillStyle = "rgba(255,255,255,.45)"; x.font = `400 24px ${BODY}`; x.fillText("Tikismikis MTB & Road · Córdoba · Coach en beta", P, H - P + 20);
  return await new Promise(res => c.toBlob(res, "image/png"));
}

/* ---------- Avisos ---------- */
const b64u = s => { const p = "=".repeat((4 - (s.length % 4)) % 4); const b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function enablePush() {
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { toast("Avisos no permitidos. Puedes activarlos en Ajustes del iPhone."); render(); return false; }
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) }));
    const j = sub.toJSON();
    const { error } = await sb.from("push_subscriptions").upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_id: session.user.id });
    if (error) throw error;
    store.set("coach-push", 1); toast("Avisos activados"); render(); return true;
  } catch (e) { toast("No se pudieron activar los avisos."); return false; }
}
async function disablePush() {
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { await sb.from("push_subscriptions").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); } } catch {}
  store.set("coach-push", 0); toast("Avisos desactivados");
}

/* ---------- Rediseño v1.12.0 (11–13 dic). Estas funciones sustituyen a las de arriba. ---------- */
const WDL = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
// Plan de un día: primero el plan semanal; si no, el plan vigente («Pregúntale al coach»).
function dayPlan(k) {
  const av = S.avail?.[iso(monday(pd(k)))], d = av?.plan?.dias?.find(x => x.fecha === k);
  if (d) return d;
  // El plan vigente solo vale si esa semana no tiene plan propio (si no, se colaría un plan antiguo).
  if (av?.plan?.dias?.length) return null;
  if (S.plan?.date === k && S.plan.tipo) return { fecha: k, tipo: S.plan.tipo, duracion: S.plan.duracion, detalle: S.plan.resumen, pasos: S.plan.pasos || [], entreno: S.plan.entreno, icu_event: S.plan.icu_event, grupeta: /grupeta/i.test(S.plan.texto || "") };
  return null;
}
const isRest = d => !d || /descanso/i.test(d.tipo || "");
function nextSession() {
  const td = iso(today());
  for (let i = 0; i < 14; i++) { const k = iso(addD(today(), i)); if (S.avail?.[iso(monday(pd(k)))]?.days?.[k]?.lv === 0) continue; const d = dayPlan(k); if (d && !isRest(d) && d.from !== "hecho" && !(k === td && S.rides.some(r => r.date === k))) return k; }
  return null;
}
function relDay(k) {
  const n = Math.round((pd(k) - today()) / 864e5), d = pd(k), wd = WDL[d.getDay()];
  if (n === 0) return `Hoy · ${wd} ${d.getDate()}`;
  if (n === 1) return `Mañana · ${wd} ${d.getDate()}`;
  if (n < 0) return `${cap(wd)} ${d.getDate()}`;
  return `${cap(wd)} ${d.getDate()}`;
}
function weekDirty(key) {
  const av = S.avail?.[key], td = iso(today());
  return !!(av && (!av.planned_at || av.updated_at > av.planned_at) && Object.entries(av.days || {}).some(([k, x]) => k >= td && x.lv != null));
}
function hasPlan(key) { const td = iso(today()); return !!S.avail?.[key]?.plan?.dias?.some(d => d.fecha >= td); }

// Objetivos de la semana con refuerzo: barra de 4 tramos, frase corta, «pop» en el recién conseguido y confeti una vez.
function checksHTML(w) {
  const t = w.t, items = [
    { k: "rides", label: "Salidas", ok: w.inW.length >= t.rides, frac: `${Math.min(w.inW.length, t.rides)}/${t.rides}` },
    { k: "long", label: "Tirada larga", ok: w.long },
    { k: "quality", label: "Calidad", ok: w.quality },
    { k: "str", label: "Fuerza", ok: w.strW.length >= (t.strength || 1), frac: `${Math.min(w.strW.length, t.strength || 1)}/${t.strength || 1}` },
  ];
  const n = items.filter(x => x.ok).length, seen = store.get("checks-" + w.key, []);
  const fresh = items.filter(x => x.ok && !seen.includes(x.k)).map(x => x.k);
  if (fresh.length) setTimeout(() => store.set("checks-" + w.key, items.filter(x => x.ok).map(x => x.k)), 1200);
  const party = n === 4 && !store.get("party-" + w.key, 0);
  if (party) setTimeout(() => store.set("party-" + w.key, 1), 3000);
  const msg = ["", "¡En marcha!", "¡Mitad hecha!", "¡Casi!", "¡Semana redonda!"][n];
  const ck = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  return `<div class="goals${n === 4 ? " full" : ""}">
    ${party ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="left:${4 + i * 7}%;animation-delay:${(i * 37) % 9 / 10}s;background:${["var(--pine)", "var(--sun)", "#8fb0ff", "#f19bb4"][i % 4]}"></i>`).join("")}</div>` : ""}
    <div class="ghead">${n ? `<b>${n === 4 ? '<svg class="medal" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--sun)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 9.8 6 3h4l2 4 2-4h4l-2.5 6.8"/></svg>' : ""}${msg}</b>` : "<span></span>"}<span class="gn">${n} de 4</span></div>
    <div class="gseg" role="img" aria-label="${n} de 4 objetivos">${items.map((x, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>
    <div class="pills">${items.map(x => x.ok ? `<span class="pill ok${fresh.includes(x.k) ? " pop" : ""}">${ck}${x.label}${x.frac ? " " + x.frac : ""}</span>` : `<span class="pill">${x.label}${x.frac ? ` <b>${x.frac}</b>` : ""}</span>`).join("")}</div>
  </div>`;
}

// Tira de 14 días: cada día muestra lo planificado y el tiempo que tienes; al tocarlo, la tarjeta enseña ese día.
function stripHTML(w0) {
  const td = iso(today()), sel = S.selDay || nextSession() || td;
  return `<div class="dstrip2" id="dstrip2">${Array.from({ length: 14 }, (_, i) => {
    const d = addD(w0.mon, i), k = iso(d), x = S.avail?.[iso(monday(d))]?.days?.[k] || {}, p = dayPlan(k);
    const rode = S.rides.some(r => r.date === k), done = rode || p?.from === "hecho";
    const mark = done ? "✓" : k === td ? "hoy" : p && !isRest(p) ? (p.tentativa ? "○" : "●") : "·";
    const t = k < td ? "" : x.lv == null ? "" : ["—", "≤1 h", "2 h", "3 h+"][x.lv] + (x.g && x.lv > 0 ? " G" : "");
    const cls = [x.lv === 0 && k >= td ? "off" : "", k === sel ? "sel" : "", k === nextSession() ? "next" : "", done ? "done" : "", k === td ? "today" : "", k < td ? "past" : "", i === 7 ? "mon2" : ""].join(" ");
    return `<button class="dc ${cls}" data-sel="${k}" aria-label="${WDL[d.getDay()]} ${d.getDate()}${p ? ": " + esc(p.tipo) : ""}"><span class="d">${DL[i % 7]}</span><span class="n">${d.getDate()}</span><span class="m">${mark}</span><span class="t">${t}</span></button>`;
  }).join("")}</div>`;
}
function rangeTxt(w0, wk) { const a = addD(w0.mon, 7 * wk), e = addD(a, 6); return `${a.getDate()}${a.getMonth() !== e.getMonth() ? " " + MON[a.getMonth()] : ""} – ${e.getDate()} ${MON[e.getMonth()]}`; }
function wireStrip2() {
  const st = $("#dstrip2"); if (!st) return;
  if (S.stripScroll == null) { const s = st.querySelector(".sel"); S.stripScroll = s && s.offsetLeft > st.clientWidth * 0.8 ? st.scrollWidth - st.clientWidth : 0; }
  st.scrollLeft = S.stripScroll;
  st.addEventListener("scroll", () => {
    S.stripScroll = st.scrollLeft;
    const wk = st.scrollLeft > (st.scrollWidth - st.clientWidth) / 2 ? 1 : 0;
    if (wk !== (S.stripWk || 0)) { S.stripWk = wk; const r = $("#wrange"); if (r) r.textContent = rangeTxt(weekState(), wk); }
  }, { passive: true });
}

// Aviso de seguridad: solo si choca con la sesión prevista.
function safetyWarn(w, k, p) {
  if (!p || isRest(p)) return "";
  const hard = !!p.entreno || /series|umbral|calidad|test/i.test(p.tipo || "");
  const day = pd(k), legs = (S.strength || []).find(x => { const n = Math.round((day - pd(x.date)) / 864e5); return n >= 0 && n <= 1 && legsLevel(x) >= 2; });
  if (legs && hard) return `Piernas en fuerza ${Math.round((day - pd(legs.date)) / 864e5) ? "el día antes" : "ese día"}: no llegarás fresco a las series.`;
  const s = [...S.rides].sort((a, b) => b.date.localeCompare(a.date)), last = s[0], prev = s[1];
  if (hard && last && prev && isHard(last) && isHard(prev) && Math.round((pd(last.date) - pd(prev.date)) / 864e5) <= 1 && Math.round((day - pd(last.date)) / 864e5) <= 1) return "Vienes de dos días duros seguidos: mejor suave.";
  const tsb = last?.metrics?.fitness?.tsb;
  if (tsb !== undefined && tsb <= -20) return `Tu forma está en ${tsb}: vas muy cargado.`;
  return "";
}

function sessionCard(w) {
  const td = iso(today()), next = nextSession(), k = S.selDay || next;
  const key = w.key, key2 = iso(addD(w.mon, 7)), replan = "";
  if (!k || (!hasPlan(key) && !hasPlan(key2) && !dayPlan(k))) {
    return `<section class="card next empty2" id="next">
      <h3 class="dbig2">Aún no hay plan</h3>
      <div class="chips"><span>Tirada larga: hueco de 3 h+</span><span>Calidad: un día fresco</span></div>
      ${replan}<button class="btn primary block" data-open="dias">Marcar mis días</button></section>`;
  }
  const p = dayPlan(k), ride = S.rides.find(r => r.date === k), isNext = k === next;
  const warn = isNext ? safetyWarn(w, k, p) : "";
  const wk = iso(monday(pd(k)));
  const s = p?.entreno ? { date: k, tipo: p.tipo, entreno: p.entreno, icu_event: p.icu_event, week: S.avail?.[wk]?.plan?.dias?.some(x => x.fecha === k) ? wk : undefined } : null;
  return `<section class="card next" id="next">
    <div class="nhead"><span class="dbig">${relDay(k)}</span>${isNext ? `<span class="tagn">Siguiente sesión</span>` : ""}</div>
    ${p ? `<h3 class="ntitle">${ride || p.from === "hecho" ? "✓ " : ""}${esc(p.tipo)}</h3>${p.tentativa && !ride ? `<span class="ttag">Propuesta · si puedes</span>` : ""}${p.duracion || p.grupeta ? `<p class="nmeta">${p.duracion ? esc(p.duracion) : ""}${p.grupeta ? `<span class="gtag">${GRP} grupeta</span>` : ""}</p>` : ""}` : `<h3 class="ntitle">${ride ? "✓ " + esc(ride.title || "Salida") : k < td ? "Sin actividad" : "Sin plan para este día"}</h3>`}
    ${p?.detalle ? `<p class="ndet">${md(p.detalle)}</p>` : ""}
    ${s ? woChart(s.entreno, false) + woMeta(s.entreno) : ""}
    ${p?.pasos?.length && k >= td ? `<details class="nsteps"><summary>Cómo hacerla</summary><ul>${p.pasos.map(x => `<li>${md(x)}</li>`).join("")}</ul></details>` : ""}
    ${warn ? `<div class="warnline"><span>${warn}</span><button class="link inline" data-askfocus>Hablar con el coach</button></div>` : ""}
    ${replan}
    ${s && k >= td ? `<div>${woActions(s)}</div>` : ""}
    ${ride ? `<button class="btn block" data-ride="${ride.id}">Ver la salida</button>` : ""}
  </section>`;
}

function askCard() {
  const open = !!S.askOpen;
  return `<section class="card ask2${open ? " open" : ""}" id="ask">
    <button class="askrow" data-asktoggle aria-expanded="${open}"><span class="av2" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15 3h6v4.5h-3.5l-2 2v-2H15z"/></svg></span><span class="at"><b>Cuéntale al coach</b><span class="muted small">Una convocatoria, un cambio de planes, cómo estás…</span></span>${ICON.chev}</button>
    <div class="askbody">
      ${talkEntry()}<textarea id="ask-text" class="convo" rows="${TALK.messages.length ? 3 : 6}" placeholder="${TALK.messages.length ? "Escribe al coach" : "Pega la convocatoria o cuéntale qué tienes previsto"}"></textarea>
      <button class="btn primary" id="ask-send">Enviar al coach</button>
      <p class="ferr" id="ask-err" role="alert"></p><div id="ask-live" aria-live="polite"></div>
    </div></section>`;
}

function weekView() {
  const w = weekState(), t = w.t, wk = S.stripWk || 0;
  const past = Object.keys(S.weeks).filter(k => k < w.key).sort().slice(-7).map(k => ({ k, load: S.weeks[k].load || 0, o: othLoad(k) }));
  past.push({ k: w.key, load: w.load, o: w.oLoad, cur: 1 });
  const mx = Math.max(t.load * 1.15, ...past.map(p => p.load + (p.o || 0)));
  const pushCard = standalone && "PushManager" in window && Notification.permission === "default"
    ? `<section class="card"><h3>Activa los avisos</h3><p class="muted">Te aviso cuando sincronices una salida, para que me cuentes cómo fue.</p><button class="btn primary" id="push-on">Activar avisos</button></section>` : "";
  return `${importCard()}${pushCard}
  <section class="card wk2">
    <div class="whead2"><h2>Tu semana</h2><span id="wrange">${rangeTxt(w, wk)}</span></div>
    ${stripHTML(w)}
    ${checksHTML(w)}
    <div class="load2"><div><span>Carga</span><span>${nf(w.load + w.oLoad)} de ${nf(t.load)}</span></div><div class="meter two" role="img" aria-label="Carga ${w.pct} % del objetivo"><div style="width:${Math.min(100, w.load / t.load * 100)}%"></div>${w.oLoad ? `<div class="oth" style="width:${Math.max(0, Math.min(100 - w.load / t.load * 100, w.oLoad / t.load * 100))}%"></div>` : ""}</div>${w.oLoad ? `<p class="othkey"><i></i>${nf(w.oLoad)} de ${w.othW.some(x => x.kind === "run") ? (w.othW.some(x => x.kind === "hike") ? "carrera y senderismo" : "carrera") : "senderismo"}</p>` : ""}</div>
    ${(() => { const k2 = [w.key, iso(addD(w.mon, 7))].find(weekDirty); if (!k2) return ""; const a = pd(k2); return `<div class="warnline"><span>Días cambiados${k2 === w.key ? "" : " (semana del " + a.getDate() + ")"}</span><button class="link inline" id="replan" data-wk="${k2}">Replanificar</button></div>`; })()}
    <button class="mydays" data-open="dias"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>Mis días<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
  </section>
  ${sessionCard(w)}
  ${askCard()}
  <section class="card"><h3>Carga por semana</h3>
    <div class="weeks" role="img" aria-label="Carga de las últimas semanas frente al objetivo de ${t.load}">
      <div class="target" style="bottom:${t.load / mx * 96 + 18}px"></div>
      ${past.map(p => { const d = pd(p.k); return `<div class="wk ${p.cur ? "cur" : ""}"><span>${nf(p.load + (p.o || 0))}</span>${p.o ? `<div class="bo" style="height:${Math.max(2, p.o / mx * 96)}px"></div>` : ""}<div class="b" style="height:${Math.max(2, p.load / mx * 96)}px"></div><span>${d.getDate()}/${d.getMonth() + 1}</span></div>`; }).join("")}
    </div>
  </section>`;
}

// Hoja «¿Qué días puedes entrenar?»: 14 días, tiempo por día y grupeta. Se guarda al tocar; replanificar solo si cambiaste algo.
function daysSheet() {
  const w0 = weekState(), td = iso(today());
  const rows = Array.from({ length: 14 }, (_, i) => {
    const d = addD(w0.mon, i), k = iso(d), x = S.avail?.[iso(monday(d))]?.days?.[k] || {}, pastd = k < td;
    const head = i % 7 === 0 ? `<p class="eyebrow wsep">Semana del ${d.getDate()} al ${addD(d, 6).getDate()} ${MON[addD(d, 6).getMonth()]}</p>` : "";
    const cur = x.lv == null ? -1 : x.lv;
    return head + `<div class="drow${pastd ? " past" : ""}${x.lv === 0 ? " off" : ""}"><span class="dl"><span>${DL[i % 7]}</span> <b>${d.getDate()}</b></span>
      <div class="seg" role="radiogroup" aria-label="${WDL[d.getDay()]} ${d.getDate()}">${["?", "No", "Corta", "Media", "Larga"].map((l, j) => { const v = j - 1; return `<button role="radio" aria-checked="${cur === v}" ${v < 0 ? 'aria-label="Aún no lo sé"' : ""} class="${cur === v ? "on v" + (v < 0 ? "u" : v) : ""}" data-lvset="${k}" data-v="${v}" ${pastd ? "disabled" : ""}>${l}</button>`; }).join("")}</div>
      <button class="gbtn ${x.g && x.lv > 0 ? "on" : ""}" data-gset="${k}" aria-pressed="${!!(x.g && x.lv > 0)}" aria-label="Con la grupeta" ${pastd ? "disabled" : ""}>${GRP}</button></div>`;
  }).join("");
  const keys = [w0.key, iso(addD(w0.mon, 7))];
  const acts = keys.map((key, i) => {
    const any = Object.entries(S.avail?.[key]?.days || {}).some(([k, x]) => k >= td && x.lv > 0);
    if (!any) return "";
    if (weekDirty(key)) return `<button class="btn primary block" id="replan" data-wk="${key}">${hasPlan(key) ? "Replanifica" : "Planifica"} ${i ? "la semana siguiente" : "esta semana"}</button>`;
    return "";
  }).join("");
  return `<p class="muted small dleg2"><span>? sin decidir · Corta ≤1 h · Media 1,5–2 h · Larga 3 h+</span><span class="dlg">${GRP}grupeta</span></p>${rows}${acts ? `<div class="dspace"></div><div class="dacts">${acts}</div>` : `<p class="muted small" style="text-align:center;margin:14px 0">${keys.some(hasPlan) ? "Cambia algún día para replanificar." : "Marca al menos un día."}</p>`}`;
}
document.addEventListener("click", e => {
  const sel = e.target.closest?.("[data-sel]"); if (sel) { S.selDay = sel.dataset.sel; render(); return; }
  const lv = e.target.closest?.("[data-lvset]"); if (lv && !lv.disabled) { const v = +lv.dataset.v; changeDay(lv.dataset.lvset, x => { if (v < 0) { delete x.lv; x.g = false; } else { x.lv = v; if (!v) x.g = false; } }); return; }
  const g = e.target.closest?.("[data-gset]"); if (g && !g.disabled) { changeDay(g.dataset.gset, x => { x.g = !x.g; if (x.g && !(x.lv > 0)) x.lv = 2; }); return; }
  if (e.target.closest?.("[data-asktoggle]")) { S.askOpen = !S.askOpen; $("#ask")?.classList.toggle("open", S.askOpen); if (S.askOpen) setTimeout(() => $("#ask-text")?.focus(), 50); return; }
  if (e.target.closest?.("[data-askfocus]")) { S.askOpen = true; const a = $("#ask"); if (a) { a.classList.add("open"); a.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => $("#ask-text")?.focus(), 350); } return; }
});


/* ---------- «Cuéntale al coach» como conversación (v1.15) ---------- */
// El coach primero entiende y después propone: lo que decides se apunta (✓); lo demás llega como «Así quedaría»
// y solo cambia el plan si tocas «Aplicar». Los días sin decidir los pregunta antes. Servidor: función «talk».
const TALK = { id: null, messages: [], busy: false, failed: null, loaded: false };
async function loadTalk() {
  const since = new Date(Date.now() - 36 * 3600e3).toISOString();
  const { data } = await sb.from("coach_chats").select("id,messages,updated_at").gte("updated_at", since).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if (data && !TALK.busy) { TALK.id = data.id; TALK.messages = data.messages || []; }
  TALK.loaded = true;
}
function talkEntry() {
  const ms = TALK.messages.filter(m => !m.failed), last = ms[ms.length - 1];
  if (!last) return "";
  const pend = ms.some(m => m.propuesta?.estado === "pendiente");
  return `<button class="chatrow2${pend ? " unread" : ""}" data-open="coach" aria-label="Abrir tu conversación con el Coach">
    <span class="av2" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15 3h6v4.5h-3.5l-2 2v-2H15z"/></svg></span>
    <span class="crt"><span class="cr1"><span class="crn"><b>Coach</b></span><span class="crtm">${chatWhen(last.at)}</span></span>
    <span class="crpv">${pend ? '<span class="crwho">Propuesta pendiente ·</span> ' : last.role === "user" ? '<span class="crwho">Tú:</span> ' : ""}${esc(plainTxt(last.content))}</span></span>
    ${pend ? '<span class="crdot" aria-hidden="true"></span>' : `<svg class="crgo" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`}</button>`;
}
const tDay = k => { const d = pd(k); return `${cap(WDL[d.getDay()]).slice(0, 3)} ${d.getDate()}`; };
const TCK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
function talkProp(m, last) {
  const p = m.propuesta; if (!p?.dias?.length) return "";
  const rows = p.dias.map(d => `<div class="trow"><b>${tDay(d.fecha)}</b><span>${d.antes && d.antes !== d.tipo ? `<s>${esc(d.antes)}</s><br>` : ""}<span${d.tentativa ? ' class="tent"' : ""}>${esc(d.tipo)}${d.duracion ? " · " + esc(d.duracion) : ""}</span>${d.tentativa ? '<br><span class="ttag">Propuesta · si puedes</span>' : ""}</span></div>`).join("");
  const st = p.estado || "pendiente";
  const foot = st === "pendiente"
    ? `<div class="tbtns"><button class="btn primary" data-tapply="${esc(m.at)}">Aplicar</button><button class="btn" data-tlater="${esc(m.at)}">Ahora no</button></div>`
    : `<p class="tst ${st}">${st === "aplicada" ? TCK + "Aplicado a tu plan" : st === "descartada" ? "No se aplicó" : "Sustituida por otra propuesta"}</p>`;
  return `<section class="tprop${st !== "pendiente" ? " off" : ""}"><p class="eyebrow">${esc(p.titulo || "Así quedaría")}</p>${rows}${p.nota ? `<p class="tnote">${esc(p.nota)}</p>` : ""}${foot}</section>`;
}
function paintTalk() {
  const log = $("#talklog"), foot = $("#chatfoot"); if (!log || !foot) return;
  const w = weekState();
  $("#st").innerHTML = `${IC.avatar}<span class="cnm"><b>Coach</b><span>${TALK.busy ? "escribiendo…" : "Tu semana · " + rangeTxt(w, 0)}</span></span>`;
  const ms = TALK.messages, lastA = [...ms].reverse().find(m => m.role === "assistant" && !m.failed);
  const bub = m => {
    if (m.role === "user") return `<div class="msg me">${esc(m.content).replace(/\n/g, "<br>")}<span class="tm">${m.failed ? '<span class="noans">Sin respuesta</span>' : hhmm(m.at) + IC.seen}</span></div>`;
    const done = (m.apuntado || []).map(d => `<div class="tdone">${TCK}${tDay(d.fecha)} · ${esc(d.tipo)}</div>`).join("");
    const chips = m === lastA && !TALK.busy && m.opciones?.length && ms[ms.length - 1] === m ? `<div class="tchips">${m.opciones.map(o => `<button class="chip" data-topt="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : "";
    return `${done}<div class="msg co">${md(m.content).replace(/\n/g, "<br>")}<span class="tm">${hhmm(m.at)}</span></div>${talkProp(m)}${talkClub(m)}${chips}`;
  };
  log.innerHTML = (ms.length ? `<span class="sys">${dayChip(ms[0].at)}</span>` : "")
    + bub({ role: "assistant", content: "Cuéntame lo que sea: una convocatoria, un cambio de planes, una duda o cómo estás. Lo que decidas lo apunto; si hay que mover algo más, te lo propongo y tú decides.", at: ms[0]?.at })
    + ms.map(bub).join("")
    + (TALK.failed && !TALK.busy ? `<div class="pausebox">${CLOCK}<span>El coach no puede responder ahora.</span></div><div class="retryw"><button class="btn" id="talk-retry">Reintentar</button></div>` : "")
    + (TALK.busy ? `<div class="msg co typing" aria-label="El Coach está escribiendo"><i></i><i></i><i></i></div>` : "");
  if (!foot.querySelector("#talk-text")) {
    foot.innerHTML = `<div class="chatin"><p class="ferr" id="talk-err" role="alert"></p>
      <div class="chatrow"><textarea id="talk-text" rows="1" aria-label="Tu mensaje al Coach" placeholder="Mensaje" enterkeyhint="send"></textarea><button class="sendb" id="talk-send" aria-label="Enviar">${IC.send}</button></div></div>`;
    const ta = $("#talk-text"), grow = () => { ta.style.height = "auto"; ta.style.height = Math.min(140, ta.scrollHeight) + "px"; };
    ta.value = store.get("coach-talk-draft", ""); grow();
    ta.oninput = () => { $("#talk-err").textContent = ""; store.set("coach-talk-draft", ta.value); grow(); };
    const send = () => { const t = ta.value.trim(); if (t.length < 2 || TALK.busy) return; ta.value = ""; store.del("coach-talk-draft"); grow(); ta.blur(); talkSend(t); };
    $("#talk-send").onclick = send;
    ta.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !isIOS && !isAndroid) { e.preventDefault(); send(); } };
  }
  $("#talk-send").disabled = TALK.busy; $("#talk-text").readOnly = TALK.busy;
  log.querySelectorAll("[data-topt]").forEach(b => (b.onclick = () => talkSend(b.dataset.topt)));
  log.querySelectorAll("[data-tapply]").forEach(b => (b.onclick = () => talkDecide(b.dataset.tapply, true, b)));
  log.querySelectorAll("[data-tlater]").forEach(b => (b.onclick = () => talkDecide(b.dataset.tlater, false, b)));
  const rb = $("#talk-retry"); if (rb) rb.onclick = () => { const t = TALK.failed; TALK.messages = TALK.messages.filter(m => !m.failed); TALK.failed = null; talkSend(t); };
  const sc = $("#sscroll"); requestAnimationFrame(() => sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" }));
}
async function talkSend(text) {
  if (TALK.busy) return;
  if (!TALK.loaded) await loadTalk();
  TALK.messages = TALK.messages.filter(m => !m.failed); TALK.failed = null;
  TALK.busy = true; TALK.messages = [...TALK.messages, { role: "user", content: text, at: new Date().toISOString() }]; paintTalk();
  const res = await callFn("talk", { text, chat_id: TALK.id });
  TALK.busy = false;
  if (res.ok) {
    TALK.id = res.chat_id; TALK.messages = res.messages || TALK.messages;
    if (res.messages?.slice(-1)[0]?.apuntado?.length) { try { await loadAll(); } catch {} }
  } else if (res.error === "pausa") { TALK.messages[TALK.messages.length - 1].failed = true; TALK.failed = text; S.paused = true; }
  else {
    TALK.messages.pop();
    const box = $("#talk-text"); if (box) { box.value = text; store.set("coach-talk-draft", text); }
  }
  paintTalk();
  if (!res.ok && res.error !== "pausa") { const e2 = $("#talk-err"); if (e2) e2.textContent = limitMsg(res, "mensajes al Coach") || { no_autorizado: "Tu cuenta aún no está activada.", red: "Sin conexión. Tu mensaje sigue escrito." }[res.error] || `El Coach no ha podido responder ahora (${res.error || "error"}). Inténtalo otra vez.`; }
  if (location.hash !== "#coach") render();
}
async function talkDecide(at, apply, btn) {
  btn.disabled = true;
  const res = await callFn(apply ? "talk_apply" : "talk_dismiss", { chat_id: TALK.id, at });
  if (res.messages) TALK.messages = res.messages;
  if (res.ok && apply) { try { await loadAll(); } catch {} toast("Plan actualizado"); }
  else if (!res.ok && !res.messages) { btn.disabled = false; toast("No se pudo guardar. Inténtalo otra vez."); }
  paintTalk();
}

/* ---------- Ventana «Salida nueva» al entrar ---------- */
// Una salida pendiente de las últimas 48 h aparece una sola vez; «Más tarde» la deja en Salidas.
function newRideCandidate() {
  const lim = iso(addD(today(), -2)), seen = store.get("nr-seen", []);
  return S.rides.filter(r => r.status === "pendiente" && r.date >= lim && !seen.includes(r.id)).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
}
function maybeNewRide() {
  if (location.hash || $("#nrm") || !$(".app")) return;
  const r = newRideCandidate(); if (!r) return;
  const m = r.metrics || {}, d = pd(r.date), n = Math.round((today() - d) / 864e5);
  const when = n === 0 ? "hoy" : n === 1 ? "ayer" : `${WDL[d.getDay()]} ${d.getDate()}`;
  const chips = ["Solo", "Con grupeta", "Buenas piernas", "Me costó"];
  const el = document.createElement("div"); el.id = "nrm"; el.className = "nrm";
  el.innerHTML = `<div class="nrm-dim" data-nrclose></div>
  <section class="nrm-sheet" role="dialog" aria-modal="true" aria-labelledby="nrm-t">
    <div class="nrm-grab"></div>
    <div class="nrm-head"><div><p class="eyebrow" style="margin:0;color:var(--pine)">Salida nueva · ${when}</p><h2 id="nrm-t">${esc(r.title || "Salida")}</h2></div><button class="iconbtn" data-nrclose aria-label="Cerrar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="nrm-stats"><div><span>Tiempo</span><b>${esc(m.moving || "–")}</b></div><div><span>Distancia</span><b>${m.km != null ? dec(m.km, 1) + " km" : "–"}</b></div><div><span>${m.np_w ? "Potencia" : "Desnivel"}</span><b>${m.np_w ? m.np_w + " W" : (m.elev_m ?? "–") + " m"}</b></div></div>
    <p class="nrm-q">¿Cómo fue?</p>
    <div class="nrm-chips">${chips.map(c => `<button class="nrm-chip" data-nrchip="${c}" aria-pressed="false">${c}</button>`).join("")}</div>
    <textarea id="nrm-text" class="convo" rows="3" placeholder="Tus sensaciones"></textarea>
    <button class="btn primary block" id="nrm-send" data-nrid="${r.id}">Enviar al coach</button>
    <button class="btn block nrm-later" data-nrclose>Más tarde</button>
  </section>`;
  $(".app").appendChild(el);
  requestAnimationFrame(() => el.classList.add("on"));
  store.set("nr-seen", [...store.get("nr-seen", []), r.id].slice(-30));
}
function closeNewRide() { const el = $("#nrm"); if (!el) return; el.classList.remove("on"); setTimeout(() => el.remove(), 250); }
document.addEventListener("click", e => {
  if (e.target.closest?.("[data-nrclose]")) { closeNewRide(); return; }
  const c = e.target.closest?.("[data-nrchip]"); if (c) { const on = c.getAttribute("aria-pressed") !== "true"; c.setAttribute("aria-pressed", on); c.classList.toggle("on", on); return; }
  const s = e.target.closest?.("#nrm-send"); if (s) {
    const chips = [...document.querySelectorAll(".nrm-chip.on")].map(x => x.dataset.nrchip), txt = $("#nrm-text").value.trim();
    const all = [chips.join(", "), txt].filter(Boolean).join(". ");
    const id = s.dataset.nrid;
    if (all) store.set("coach-draft-" + id, all);
    closeNewRide(); goFb = id; openSheet("r-" + id);
    // Con algo escrito, se envía solo en cuanto el formulario está listo; sin texto, te deja en «Cuéntame qué tal».
    if (all) { let tries = 0; const t = setInterval(() => { const b = $("#send"), ta = $("#fb-text"); if (b && ta && ta.value.trim()) { clearInterval(t); setTimeout(() => b.click(), 600); } else if (++tries > 20) clearInterval(t); }, 150); }
  }
});

/* ---------- Plan: calendario con historial ---------- */
function calItems(k) {
  const out = [];
  (S.strength || []).filter(x => x.date === k).forEach(x => out.push({ k: "str", x }));
  (S.other || []).filter(x => x.date === k).forEach(x => out.push({ k: "oth", x }));
  S.rides.filter(r => r.date === k).forEach(r => out.push({ k: "ride", x: r }));
  const p = dayPlan(k), td = iso(today());
  if (p && !isRest(p) && !(p.from === "hecho") && !out.some(o => o.k === "ride")) out.push({ k: k >= td ? "plan" : "miss", x: p });
  else if (p?.entreno) out.push({ k: "wo", x: p });
  return out;
}
function planView() {
  const off = S.calOff || 0, base = new Date(today().getFullYear(), today().getMonth() + off, 1);
  const first = monday(base), td = iso(today()), sel = S.calDay || td;
  const MONL = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const dot = { ride: "d-ride", str: "d-str", oth: "d-oth", plan: "d-plan", miss: "d-miss" };
  let rows = "";
  for (let w = 0; w < 6; w++) {
    const wm = addD(first, 7 * w); if (w > 3 && wm.getMonth() !== base.getMonth()) break;
    const load = (S.weeks[iso(wm)]?.load || 0) + othLoad(iso(wm));
    rows += `<div class="calrow">${Array.from({ length: 7 }, (_, i) => {
      const d = addD(wm, i), k = iso(d), inM = d.getMonth() === base.getMonth(), it = calItems(k);
      const wo = it.some(o => o.x?.entreno || o.k === "wo");
      return `<button class="calc${inM ? "" : " out"}${k === sel ? " sel" : ""}${k === td ? " today" : ""}" data-cal="${k}" aria-label="${d.getDate()} de ${MONL[d.getMonth()]}">${wo ? `<svg class="wo-ic" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><rect x="0" y="7" width="3" height="5"/><rect x="4.5" y="2" width="3" height="10"/><rect x="9" y="5" width="3" height="7"/></svg>` : ""}<span>${d.getDate()}</span><span class="dots">${it.filter(o => dot[o.k]).map(o => `<i class="${dot[o.k]}"></i>`).join("")}</span></button>`;
    }).join("")}<span class="calload">${load ? nf(load) : ""}</span></div>`;
  }
  const items = calItems(sel), sd = pd(sel);
  const detail = items.length ? items.map(o => {
    if (o.k === "oth") return o.x.from_app ? `<button class="calit ty" data-other="${esc(o.x.id)}">${tyIc(o.x.kind)}<b>${esc(o.x.title || OTH[o.x.kind])}</b><span class="muted small">${esc(othMeta(o.x))}</span></button>` : `<div class="calit plain ty">${tyIc(o.x.kind)}<b>${esc(o.x.title || OTH[o.x.kind])}</b><span class="muted small">${esc(othMeta(o.x))}</span></div>`;
    if (o.k === "str") return `<button class="calit ty" data-strength="${o.x.id}">${tyIc("gym")}<b>Fuerza · ${esc(o.x.kind)}</b><span class="muted small">${o.x.minutes} min</span></button>`;
    if (o.k === "ride") { const r = o.x, m = r.metrics || {}; return `<button class="calit ty" data-ride="${r.id}">${tyIc("bike")}<span class="tagc ${r.status === "analizada" || r.status === "historial" ? "t-ok" : "t-pend"}">${r.status === "pendiente" ? "Pendiente" : r.status === "en_cola" ? "En cola" : "Analizada"}</span><b>${esc(r.title || "Salida")}</b><span class="muted small">${m.km != null ? dec(m.km, 1) : "–"} km · ${esc(m.moving || "")}</span></button>`; }
    const p = o.x, s = p.entreno ? { date: sel, tipo: p.tipo, entreno: p.entreno, icu_event: p.icu_event, week: iso(monday(sd)) } : null;
    return `<div class="calit plain"><span class="tagc ${o.k === "plan" ? "t-plan" : o.k === "miss" ? "t-miss" : "t-ok"}">${o.k === "plan" ? "Prevista" : o.k === "miss" ? "No hecha" : "Entreno"}</span><b>${esc(p.tipo)}</b>${p.duracion ? `<span class="muted small">${esc(p.duracion)}</span>` : ""}${s ? woChart(s.entreno) + `<div style="margin-top:8px">${woActions(s)}</div>` : ""}</div>`;
  }).join("") : `<p class="muted small" style="margin:0">Sin actividad.</p>`;
  return `<section class="card cal">
    <div class="calhead"><button class="iconbtn" data-calm="-1" aria-label="Mes anterior">${ICON.chev}</button><h2>${cap(MONL[base.getMonth()])} ${base.getFullYear()}</h2><button class="iconbtn flip" data-calm="1" aria-label="Mes siguiente">${ICON.chev}</button></div>
    <div class="calrow calw">${DL.map(l => `<span>${l}</span>`).join("")}<span>Carga</span></div>
    ${rows}
    <div class="calleg"><span><i class="d-ride"></i>Hecha</span><span><i class="d-plan"></i>Prevista</span><span><i class="d-str"></i>Fuerza</span>${(S.other || []).length ? `<span><i class="d-oth"></i>Otro deporte</span>` : ""}<span><i class="d-miss"></i>No hecha</span></div>
  </section>
  <section class="card calday"><h3 class="dbig">${cap(WDL[sd.getDay()])} ${sd.getDate()}</h3>${detail}</section>`;
}
document.addEventListener("click", e => {
  const c = e.target.closest?.("[data-cal]"); if (c) { S.calDay = c.dataset.cal; render(); return; }
  const m = e.target.closest?.("[data-calm]"); if (m) { S.calOff = (S.calOff || 0) + +m.dataset.calm; S.calDay = null; render(); }
});

/* ---------- Arranque ---------- */
async function enter() {
  if (S.profile && S.profile.id !== session.user.id) { S.rides = []; S.weeks = {}; S.plan = null; S.profile = null; }
  shell(); render();
  try { await loadAll(); } catch { toast("Sin conexión: te muestro lo último guardado."); }
  if (S.profile && !S.profile.enabled) { showNoAccess(); return; }
  if (S.profile && !S.profile.onboarded) { showWelcome(0); return; }
  const later = Date.now() - store.get("coach-connect-later", 0) < 3 * 864e5;
  if (S.profile && !S.profile.intervals_connected && !later) { showConnect(); return; }
  render(); subscribe(); consumeNav(); consumeShare(); markSeen(); loadTalk().then(() => { if (TALK.messages.length && tab === "semana") render(); });
}
let entered = false;
// Al abrir desde un aviso: ir a la salida y bajar hasta "Cuéntame qué tal".
let goFb = /^#r-/.test(location.hash) ? location.hash.slice(3) : null;
function openFromNotification(url) {
  const h = new URL(url, location.href).hash; if (!h) return;
  if (h.startsWith("#r-")) goFb = h.slice(3);
  if (location.hash === h) history.replaceState({ s: h.slice(1) }, "", h); else history.pushState({ s: h.slice(1), app: 1 }, "", h);
  if ($("#sheet")) { if ($("#sheet").classList.contains("on") && $("#scontent").dataset.id === goFb) $("#scontent").dataset.id = ""; renderSheet(); }
}
async function consumeNav() {
  try { const c = await caches.open("coach-nav"), m = await c.match("nav"); if (!m) return; const u = await m.text(); await c.delete("nav"); openFromNotification(u); } catch {}
}
const holdEnter = /[?&]state=/.test(location.search);
sb.auth.onAuthStateChange((ev, s) => {
  session = s;
  if (s && !entered && !holdEnter) { entered = true; enter(); }
  if (!s && ev === "SIGNED_OUT") { entered = false; store.del("coach-cache"); S.rides = []; S.weeks = {}; S.plan = null; S.profile = null; if (channel) sb.removeChannel(channel); showLogin(); }
});
(async () => {
  if ("serviceWorker" in navigator) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}); let reloaded = false; navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !reloaded) { reloaded = true; location.reload(); } }); }
  navigator.serviceWorker?.addEventListener("message", e => { if (e.data?.type === "open" && e.data.url) openFromNotification(e.data.url); });
  if (await handleOAuthReturn()) return;
  const { data } = await sb.auth.getSession();
  session = data.session;
  if (session) { if (!entered) { entered = true; enter(); } return; }
  if ((isIOS || isAndroid) && !standalone && !store.get("coach-skip-install", 0)) showInstall(); else showLogin();
})();
document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "visible" && session) { consumeNav(); consumeShare(); markSeen(); try { await loadAll(); render(); } catch {} } });
/* ---------- Invitar: botón en la cabecera y ventana una sola vez ---------- */
// Para todos (se puede apagar a alguien con profiles.flags.invite = false). El enlace lleva ?ref=<athlete_key> para saber quién invita.
// Para quien ya ha probado la app: al menos una salida analizada por el coach. flags.invite = false lo apaga a uno; true lo fuerza.
const inviteOn = () => !!S.profile?.athlete_key && S.profile?.flags?.invite !== false
  && (S.profile?.flags?.invite === true || (S.rides || []).some(r => r.status === "analizada"));
// Punto rojo en el botón durante su primera semana, hasta que lo toque.
function syncInvite() {
  const b = $("#inv"); if (!b) return;
  const on = inviteOn(); b.hidden = !on;
  if (!on) return;
  let since = +store.get("inv-dot-since", 0); if (!since) { since = Date.now(); store.set("inv-dot-since", since); }
  const dot = !store.get("inv-dot-off", 0) && Date.now() - since < 7 * 864e5;
  b.classList.toggle("dot", dot); b.setAttribute("aria-label", dot ? "Invitar a alguien (nuevo)" : "Invitar a alguien");
}
async function inviteEv(kind) {
  try { const { data } = await sb.auth.getSession(); const t = data.session?.access_token; if (!t) return;
    await fetch(SUPA_URL + "/functions/v1/waitlist?a=ev", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t, apikey: SUPA_KEY }, body: JSON.stringify({ kind }) });
  } catch {}
}
/* ---------- Medir qué se usa: pestañas, hojas y acciones (usage_events «view:<nombre>») ---------- */
// Sin texto ni datos personales: solo el nombre de la pantalla. Se ignora la misma vista repetida en menos de 10 min.
const VIEWLOG = {};
function trackView(name) {
  if (!session || !name) return;
  const now = Date.now(); if (VIEWLOG[name] && now - VIEWLOG[name] < 10 * 60e3) return; VIEWLOG[name] = now;
  callFn("view", { v: name }).catch(() => {});
}
function viewOfHash(h) {
  if (!h || h === "uso") return null;
  if (h.startsWith("r-")) return "salida"; if (h.startsWith("c-")) return "chat_salida"; if (h.startsWith("m-")) return "miembro_grupeta";
  if (h.startsWith("wo-")) return "entreno"; if (h.startsWith("f-")) return "fuerza"; if (h.startsWith("o-") || h.startsWith("otra-")) return "otra"; if (h.startsWith("b-")) return "bloqueada";
  if (h === "coach") return "chat_coach";
  if (h === "club-pegar") return "club_pegar"; if (h.startsWith("cs-")) return "salida_club"; if (h.startsWith("club-conv-")) return "club_conv"; if (h.startsWith("club-ruta-")) return "club_ruta"; if (h === "club-rutas") return "club_rutas"; if (h === "club-socios") return "club_socios";
  return /^[a-z_]{1,30}$/.test(h) ? h : null;
}
async function doInvite() {
  closeInvite(true);
  inviteEv("invite_tap");
  const url = new URL("lista.html?ref=" + encodeURIComponent(S.profile.athlete_key), location.href).href;
  const text = `Te paso Coach, el entrenador con IA que estoy probando. Apúntate aquí 👉 ${url}`;
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast("Invitación copiada: pégala en WhatsApp"); } catch { prompt("Copia la invitación:", text); }
}
function maybeInvite() {
  if (!inviteOn() || store.get("inv-seen", 0) || location.hash || $("#nrm") || $("#invm") || !$(".app")) return;
  store.set("inv-seen", 1);
  showInvite();
}
// La ventana sale sola una vez; después, el botón de la cabecera la vuelve a abrir.
function showInvite() {
  if ($("#invm") || !$(".app")) return;
  const el = document.createElement("div"); el.id = "invm"; el.className = "nrm";
  el.innerHTML = `<div class="nrm-dim" data-invclose></div>
  <section class="nrm-sheet inv-sheet" role="dialog" aria-modal="true" aria-labelledby="inv-t">
    <div class="nrm-grab"></div>
    <svg class="inv-scene" viewBox="52 6 232 112" role="img" aria-label="Un ciclista se une a la grupeta">
      <defs>
        <g id="inv-rider" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
          <g class="wh"><circle cx="-12" cy="8" r="8.5"/><path d="M-12 0v16M-20 8h16"/></g>
          <g class="wh"><circle cx="14" cy="8" r="8.5"/><path d="M14 0v16M6 8h16"/></g>
          <path d="M-12 8H-1L7-4M-1 8-6-5H7L14 8M-8-5h4M6-7h4"/>
          <path d="M-5-8 6-16 8-6M-5-8 1-1-1 8"/>
          <circle cx="10" cy="-21" r="3.6" fill="currentColor" stroke="none"/>
        </g>
        <path id="inv-star" d="M0-6 1.6-1.6 6 0 1.6 1.6 0 6-1.6 1.6-6 0-1.6-1.6Z"/>
      </defs>
      <path class="rd" d="M40 108H300"/>
      <g class="grp">
        <g transform="translate(150 84)"><g class="bob"><use href="#inv-rider"/></g></g>
        <g transform="translate(200 84)"><g class="bob b2"><use href="#inv-rider"/></g></g>
        <g transform="translate(250 84)"><g class="bob b3"><use href="#inv-rider"/></g></g>
      </g>
      <g transform="translate(100 84)">
        <g class="me">
          <circle class="halo" cx="1" cy="-4" r="26"/>
          <path class="wind" d="M-34-12h-12M-32-3h-18M-34 6h-11"/>
          <g class="bob b2"><use href="#inv-rider"/></g>
        </g>
      </g>
      <g transform="translate(76 50)"><use class="spk s1" href="#inv-star"/></g>
      <g transform="translate(128 52) scale(.7)"><use class="spk s2" href="#inv-star"/></g>
      <g transform="translate(92 32) scale(.55)"><use class="spk s3" href="#inv-star"/></g>
      <g transform="translate(70 76) scale(.6)"><use class="spk s4" href="#inv-star"/></g>
      <g transform="translate(126 78) scale(.5)"><use class="spk s5" href="#inv-star"/></g>
      <g transform="translate(140 40) scale(.45)"><use class="spk s3 m" href="#inv-star"/></g>
      <g transform="translate(66 34) scale(.4)"><use class="spk s5 m" href="#inv-star"/></g>
      <g transform="translate(112 34)"><g class="plus"><rect x="-17" y="-11" width="34" height="22" rx="11"/><text x="0" y="5" text-anchor="middle">+1</text></g></g>
    </svg>
    <h2 id="inv-t">Invita a alguien a Coach</h2>
    <p class="muted">¿Conoces a alguien a quien le vendría bien? Pásale tu invitación.</p>
    <button class="btn primary block" id="inv-go">Invitar</button>
    <button class="btn block nrm-later" data-invclose>Ahora no</button>
  </section>`;
  $(".app").appendChild(el);
  requestAnimationFrame(() => el.classList.add("on"));
  inviteEv("invite_modal");
}
function closeInvite(silent) { const el = $("#invm"); if (!el) return; if (!silent) inviteEv("invite_dismiss"); el.classList.remove("on"); setTimeout(() => el.remove(), 250); }
document.addEventListener("click", e => {
  if (e.target.closest?.("[data-invclose]")) { closeInvite(); return; }
  if (e.target.closest?.("#inv-go")) doInvite();
});
})();

