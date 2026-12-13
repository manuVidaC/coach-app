/* ---------- Versión de prueba (rediseño del 11 dic). Estas funciones sustituyen a las de arriba. ---------- */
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
    const mark = done ? "✓" : k === td ? "hoy" : p && !isRest(p) ? "●" : "·";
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
    ${p ? `<h3 class="ntitle">${ride || p.from === "hecho" ? "✓ " : ""}${esc(p.tipo)}</h3>${p.duracion || p.grupeta ? `<p class="nmeta">${p.duracion ? esc(p.duracion) : ""}${p.grupeta ? `<span class="gtag">${GRP} grupeta</span>` : ""}</p>` : ""}` : `<h3 class="ntitle">${ride ? "✓ " + esc(ride.title || "Salida") : k < td ? "Sin actividad" : "Sin plan para este día"}</h3>`}
    ${p?.detalle ? `<p class="ndet">${md(p.detalle)}</p>` : ""}
    ${s ? woChart(s.entreno, false) + woMeta(s.entreno) : ""}
    ${p?.pasos?.length && k >= td ? `<details class="nsteps"><summary>Cómo hacerla</summary><ul>${p.pasos.map(x => `<li>${md(x)}</li>`).join("")}</ul></details>` : ""}
    ${warn ? `<div class="warnline"><span>${warn}</span><button class="link inline" data-askfocus>Hablar con el coach</button></div>` : ""}
    ${replan}
    ${s && k >= td ? `<div>${woActions(s)}</div>` : ""}
    ${ride ? `<button class="btn block" data-ride="${ride.id}">Ver la salida</button>` : ""}
    ${isNext && !s ? `<button class="btn block" data-askfocus>Hablar con el coach</button>` : ""}
  </section>`;
}

function askCard() {
  const open = !!S.askOpen;
  return `<section class="card ask2${open ? " open" : ""}" id="ask">
    <button class="askrow" data-asktoggle aria-expanded="${open}"><span class="av2" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15 3h6v4.5h-3.5l-2 2v-2H15z"/></svg></span><span class="at"><b>¿Cambia algo?</b><span class="muted small">Cuéntaselo al coach</span></span>${ICON.chev}</button>
    <div class="askbody">
      <textarea id="ask-text" class="convo" rows="6" placeholder="Pega la convocatoria o cuéntale qué tienes previsto"></textarea>
      <button class="btn primary" id="ask-send">Enviar al coach</button>
      <p class="ferr" id="ask-err" role="alert"></p><div id="ask-live" aria-live="polite"></div>
    </div></section>`;
}

function weekView() {
  const w = weekState(), t = w.t, wk = S.stripWk || 0;
  const past = Object.keys(S.weeks).filter(k => k < w.key).sort().slice(-7).map(k => ({ k, load: S.weeks[k].load || 0 }));
  past.push({ k: w.key, load: w.load, cur: 1 });
  const mx = Math.max(t.load * 1.15, ...past.map(p => p.load));
  const pushCard = standalone && "PushManager" in window && Notification.permission === "default"
    ? `<section class="card"><h3>Activa los avisos</h3><p class="muted">Te aviso cuando sincronices una salida, para que me cuentes cómo fue.</p><button class="btn primary" id="push-on">Activar avisos</button></section>` : "";
  return `${importCard()}${pushCard}
  <section class="card wk2">
    <div class="whead2"><h2>Tu semana</h2><span id="wrange">${rangeTxt(w, wk)}</span></div>
    ${stripHTML(w)}
    ${checksHTML(w)}
    <div class="load2"><div><span>Carga</span><span>${nf(w.load)} de ${nf(t.load)}</span></div><div class="meter" role="img" aria-label="Carga ${w.pct} % del objetivo"><div style="width:${Math.min(100, w.pct)}%"></div></div></div>
    ${(() => { const k2 = [w.key, iso(addD(w.mon, 7))].find(weekDirty); if (!k2) return ""; const a = pd(k2); return `<div class="warnline"><span>Días cambiados${k2 === w.key ? "" : " (semana del " + a.getDate() + ")"}</span><button class="link inline" id="replan" data-wk="${k2}">Replanificar</button></div>`; })()}
    <button class="link inline mydays" data-open="dias">Mis días</button>
  </section>
  ${sessionCard(w)}
  ${askCard()}
  <section class="card"><h3>Carga por semana</h3>
    <div class="weeks" role="img" aria-label="Carga de las últimas semanas frente al objetivo de ${t.load}">
      <div class="target" style="bottom:${t.load / mx * 96 + 18}px"></div>
      ${past.map(p => { const d = pd(p.k); return `<div class="wk ${p.cur ? "cur" : ""}"><span>${nf(p.load)}</span><div class="b" style="height:${Math.max(2, p.load / mx * 96)}px"></div><span>${d.getDate()}/${d.getMonth() + 1}</span></div>`; }).join("")}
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
  const dot = { ride: "d-ride", str: "d-str", plan: "d-plan", miss: "d-miss" };
  let rows = "";
  for (let w = 0; w < 6; w++) {
    const wm = addD(first, 7 * w); if (w > 3 && wm.getMonth() !== base.getMonth()) break;
    const load = S.weeks[iso(wm)]?.load;
    rows += `<div class="calrow">${Array.from({ length: 7 }, (_, i) => {
      const d = addD(wm, i), k = iso(d), inM = d.getMonth() === base.getMonth(), it = calItems(k);
      const wo = it.some(o => o.x?.entreno || o.k === "wo");
      return `<button class="calc${inM ? "" : " out"}${k === sel ? " sel" : ""}${k === td ? " today" : ""}" data-cal="${k}" aria-label="${d.getDate()} de ${MONL[d.getMonth()]}">${wo ? `<svg class="wo-ic" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><rect x="0" y="7" width="3" height="5"/><rect x="4.5" y="2" width="3" height="10"/><rect x="9" y="5" width="3" height="7"/></svg>` : ""}<span>${d.getDate()}</span><span class="dots">${it.filter(o => dot[o.k]).map(o => `<i class="${dot[o.k]}"></i>`).join("")}</span></button>`;
    }).join("")}<span class="calload">${load ? nf(load) : ""}</span></div>`;
  }
  const items = calItems(sel), sd = pd(sel);
  const detail = items.length ? items.map(o => {
    if (o.k === "str") return `<button class="calit" data-strength="${o.x.id}"><span class="tagc t-str">Fuerza</span><b>${esc(o.x.kind)}</b><span class="muted small">${o.x.minutes} min</span></button>`;
    if (o.k === "ride") { const r = o.x, m = r.metrics || {}; return `<button class="calit" data-ride="${r.id}"><span class="tagc ${r.status === "pendiente" ? "t-pend" : "t-ok"}">${r.status === "pendiente" ? "Pendiente" : "Analizada"}</span><b>${esc(r.title || "Salida")}</b><span class="muted small">${m.km != null ? dec(m.km, 1) : "–"} km · ${esc(m.moving || "")}</span></button>`; }
    const p = o.x, s = p.entreno ? { date: sel, tipo: p.tipo, entreno: p.entreno, icu_event: p.icu_event, week: iso(monday(sd)) } : null;
    return `<div class="calit plain"><span class="tagc ${o.k === "plan" ? "t-plan" : o.k === "miss" ? "t-miss" : "t-ok"}">${o.k === "plan" ? "Prevista" : o.k === "miss" ? "No hecha" : "Entreno"}</span><b>${esc(p.tipo)}</b>${p.duracion ? `<span class="muted small">${esc(p.duracion)}</span>` : ""}${s ? woChart(s.entreno) + `<div style="margin-top:8px">${woActions(s)}</div>` : ""}</div>`;
  }).join("") : `<p class="muted small" style="margin:0">Sin actividad.</p>`;
  return `<section class="card cal">
    <div class="calhead"><button class="iconbtn" data-calm="-1" aria-label="Mes anterior">${ICON.chev}</button><h2>${cap(MONL[base.getMonth()])} ${base.getFullYear()}</h2><button class="iconbtn flip" data-calm="1" aria-label="Mes siguiente">${ICON.chev}</button></div>
    <div class="calrow calw">${DL.map(l => `<span>${l}</span>`).join("")}<span>Carga</span></div>
    ${rows}
    <div class="calleg"><span><i class="d-ride"></i>Hecha</span><span><i class="d-plan"></i>Prevista</span><span><i class="d-str"></i>Fuerza</span><span><i class="d-miss"></i>No hecha</span></div>
  </section>
  <section class="card calday"><h3 class="dbig">${cap(WDL[sd.getDay()])} ${sd.getDate()}</h3>${detail}</section>`;
}
document.addEventListener("click", e => {
  const c = e.target.closest?.("[data-cal]"); if (c) { S.calDay = c.dataset.cal; render(); return; }
  const m = e.target.closest?.("[data-calm]"); if (m) { S.calOff = (S.calOff || 0) + +m.dataset.calm; S.calDay = null; render(); }
});
