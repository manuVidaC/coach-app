#!/usr/bin/env python3
"""Construye coach-app/beta/ a partir de la app normal + los cambios del rediseño (overrides).
Uso: python3 build.py /ruta/a/coach-app"""
import sys, pathlib, re

repo = pathlib.Path(sys.argv[1])
here = pathlib.Path(__file__).parent
out = repo / "beta"
out.mkdir(exist_ok=True)
import time
VERSION = "1.12.0-prueba." + time.strftime("%m%d%H%M")  # cambia en cada publicación para que Safari no use una copia vieja

js = (repo / "app.js").read_text()
def rep(a, b, count=1):
    global js
    n = js.count(a)
    assert n == count, f"esperaba {count} y hay {n}: {a[:70]}"
    js = js.replace(a, b)

# Rutas de imágenes e iconos: están en la carpeta de la app normal.
js = js.replace('"img/', '"../img/').replace('"icons/', '"../icons/')
# Almacenamiento local separado para no mezclar con la app normal (la sesión sí se comparte).
rep("localStorage.getItem(k)", 'localStorage.getItem("beta-" + k)')
rep("localStorage.setItem(k,", 'localStorage.setItem("beta-" + k,')
js = js.replace("localStorage.removeItem(k)", 'localStorage.removeItem("beta-" + k)')
rep('const VERSION = "1.11.0";', f'const VERSION = "{VERSION}";')
# Sin pantalla de instalar: la prueba se abre en el navegador.
rep('if ((isIOS || isAndroid) && !standalone && !store.get("coach-skip-install", 0)) showInstall(); else showLogin();', "showLogin();")
# Avisos: siguen llegando a la app normal; aquí no se registran para no duplicarlos.
rep("async function enablePush() {", 'async function enablePush() { toast("En la versión de prueba los avisos siguen en tu app normal."); return false;')
# Tras replanificar: cierra la hoja de días y lleva a la siguiente sesión.
rep('try { await loadAll(); } catch {} render(); toast("Semana replanificada");', 'try { await loadAll(); } catch {} S.selDay = null; if (location.hash === "#dias") history.back(); render(); toast("Semana replanificada"); setTimeout(() => $("#next")?.scrollIntoView({ behavior: "smooth", block: "start" }), 450);')
# «Añadir algo más» sobra en salidas analizadas: para eso está «Habla con el coach».
rep("function feedbackHTML(r) {", 'function feedbackHTML(r) {\n  if (r.status === "analizada") return "";')
# Hoja de días dentro del router de hojas.
rep('  } else if (h.startsWith("c-")) {', '  } else if (h === "dias") {\n    $("#st").textContent = "¿Qué días puedes entrenar?"; $("#back-l").textContent = "Volver"; sc.innerHTML = daysSheet();\n  } else if (h.startsWith("c-")) {')
rep("wireAsk(); wireStrip();", "wireAsk(); wireStrip(); wireStrip2(); setTimeout(maybeNewRide, 400);")
# Calendario: más semanas de plan para rescatar entrenos pasados.
rep('sb.from("availability").select("*").gte("week_start", iso(new Date(Date.now() - 14 * 864e5)))', 'sb.from("availability").select("*").gte("week_start", iso(new Date(Date.now() - 70 * 864e5)))')
# Las funciones nuevas sustituyen a las antiguas (en JS gana la última declaración).
rep("/* ---------- Arranque ---------- */", (here / "overrides.js").read_text() + "\n/* ---------- Arranque ---------- */")
(out / "app.js").write_text(js)

css = (repo / "app.css").read_text() + "\n" + (here / "overrides.css").read_text()
(out / "app.css").write_text(css)

html = (repo / "index.html").read_text()
html = html.replace('href="manifest.webmanifest"', 'href="../manifest.webmanifest"').replace('"icons/', '"../icons/')
html = re.sub(r'app\.css\?v=[^"]+', f"app.css?v={VERSION}", html)
html = re.sub(r'app\.js\?v=[^"]+', f"app.js?v={VERSION}", html)
html = html.replace("<title>Coach Tikismikis</title>", "<title>Coach · prueba</title>")
(out / "index.html").write_text(html)

# Service worker propio sin caché ni avisos: así esta carpeta no la controla el de la app normal.
(out / "sw.js").write_text("""// Versión de prueba: sin caché (siempre lo último) y sin avisos.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
""")
print("ok", VERSION)
