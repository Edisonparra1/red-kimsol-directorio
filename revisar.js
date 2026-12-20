const config = window.DIRECTORIO_CONFIG || {};
const base = (config.supabaseUrl || "").replace(/\/$/, "");
const key = config.publishableKey || "";
const mensaje = document.getElementById("mensaje");
const acceso = document.getElementById("acceso");
const panel = document.getElementById("panel");
const lista = document.getElementById("candidatos");
const buscar = document.getElementById("buscar-candidato");
const filtro = document.getElementById("filtro-candidato");
let sesion = null;
let usuario = null;
let candidatos = [];
let decisiones = new Map();

function decir(texto) { mensaje.textContent = texto; }
function texto(parent, tag, value, className = "") {
  const node = document.createElement(tag);
  node.textContent = value || "";
  if (className) node.className = className;
  parent.append(node);
  return node;
}
function enlace(parent, value, label) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return;
    const a = texto(parent, "a", label);
    a.href = url.href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  } catch { /* El enlace no es válido. */ }
}
function guardarSesion(value) {
  sesion = value;
  if (value) sessionStorage.setItem("revision_sesion", JSON.stringify(value));
  else sessionStorage.removeItem("revision_sesion");
}
async function peticion(path, options = {}, autenticada = false) {
  if (autenticada) await renovarSiHaceFalta();
  const headers = { apikey: key, ...options.headers };
  if (autenticada) headers.Authorization = `Bearer ${sesion.access_token}`;
  const response = await fetch(base + path, { ...options, headers });
  if (!response.ok) {
    let detalle = "";
    try { detalle = (await response.json()).message || ""; } catch {}
    throw new Error(`HTTP ${response.status}${detalle ? ": " + detalle : ""}`);
  }
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}
async function renovarSiHaceFalta() {
  if (!sesion) throw new Error("Inicia sesión de nuevo.");
  if (Date.now() < sesion.expires_at - 60000) return;
  const data = await peticion("/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: sesion.refresh_token })
  });
  guardarSesion({ access_token: data.access_token, refresh_token: data.refresh_token,
                  expires_at: Date.now() + data.expires_in * 1000 });
}
async function todas(path) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await peticion(path, {
      headers: { "Range-Unit": "items", Range: `${offset}-${offset + 999}` }
    }, true);
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}
function normalizar(value) {
  return (value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
function mostrar() {
  const q = normalizar(buscar.value);
  const visibles = candidatos.filter(c => {
    const d = decisiones.get(c.id);
    if (filtro.value === "pendientes" && d) return false;
    if (filtro.value === "duplicados" && !(c.duplicados || []).length) return false;
    return !q || normalizar([c.nombre, c.pais, c.ambitos].join(" ")).includes(q);
  });
  document.getElementById("resumen").textContent =
    `${visibles.length} candidatos · ${decisiones.size} decisiones registradas`;
  lista.replaceChildren();
  if (!visibles.length) texto(lista, "p", "No hay candidatos con estos filtros.");
  for (const c of visibles.slice(0, 200)) {
    const card = document.createElement("article");
    texto(card, "h2", c.nombre);
    texto(card, "p", [c.red, c.pais, c.ambitos, c.puntaje == null ? "" : `${c.puntaje}/10`]
      .filter(Boolean).join(" · "), "candidate-meta");
    if (c.descripcion) texto(card, "p", c.descripcion.slice(0, 350));
    if (c.razon) texto(card, "p", c.razon, "note");
    enlace(card, c.url, "Abrir fuente");
    for (const d of c.duplicados || []) {
      const box = document.createElement("div");
      box.className = "duplicate";
      texto(box, "strong", `Posible duplicado: ${d.nombre}`);
      texto(box, "p", [d.pais, d.ubicacion,
        d.enlace_igual ? "Mismo enlace" : `Nombre parecido: ${d.similitud} %`].filter(Boolean).join(" · "));
      enlace(box, d.web, "Abrir entidad existente");
      card.append(box);
    }
    const decision = decisiones.get(c.id);
    if (decision) {
      texto(card, "p", decision.aplicado_en
        ? `Decisión aplicada: ${decision.accion}`
        : decision.error
          ? `Error al aplicar: ${decision.error}`
          : `Decisión en espera del PC local: ${decision.accion}`, "note");
    } else {
      const actions = document.createElement("div");
      actions.className = "actions";
      const aprobar = texto(actions, "button", "Aprobar");
      aprobar.addEventListener("click", () => decidir(c, "aprobar"));
      const descartar = texto(actions, "button", "Descartar", "danger");
      descartar.addEventListener("click", () => decidir(c, "descartar"));
      card.append(actions);
    }
    lista.append(card);
  }
  if (visibles.length > 200) texto(lista, "p", "Se muestran 200 candidatos. Usa la búsqueda para ver otros.");
}
async function decidir(c, accion) {
  const duplicados = (c.duplicados || []).length > 0;
  if (accion === "aprobar" && duplicados &&
      !confirm("Hay posibles duplicados. ¿Ya los comparaste y quieres aprobar de todos modos?")) return;
  if (accion === "descartar" && !confirm(`¿Descartar a ${c.nombre}?`)) return;
  try {
    await peticion("/rest/v1/decisiones_revision", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ candidato_id: c.id, accion,
        duplicados_revisados: accion === "aprobar" && duplicados,
        decidido_por: usuario.id })
    }, true);
    decisiones.set(c.id, { accion, aplicado_en: null, error: "" });
    decir("Decisión registrada. El PC local la aplicará en la próxima sincronización.");
    mostrar();
  } catch (error) {
    decir(`No se pudo registrar la decisión: ${error.message}`);
  }
}
async function cargarPanel() {
  usuario = await peticion("/auth/v1/user", {}, true);
  const autorizados = await peticion(
    `/rest/v1/aprobadores?select=user_id&user_id=eq.${encodeURIComponent(usuario.id)}`, {}, true);
  if (!autorizados.length) {
    decir("Tu cuenta inició sesión, pero todavía no está autorizada para aprobar candidatos.");
    return;
  }
  acceso.hidden = true;
  panel.hidden = false;
  document.getElementById("cuenta").textContent = usuario.email || "Administrador";
  const [cs, ds] = await Promise.all([
    todas("/rest/v1/candidatos_revision?select=*&order=puntaje.desc.nullslast,encontrado.desc"),
    todas("/rest/v1/decisiones_revision?select=candidato_id,accion,aplicado_en,error")
  ]);
  candidatos = cs;
  decisiones = new Map(ds.map(d => [d.candidato_id, d]));
  decir("Candidatos cargados. Las decisiones se aplican cuando el PC local está encendido.");
  mostrar();
}
document.getElementById("formulario-acceso").addEventListener("submit", async event => {
  event.preventDefault();
  if (!/^https:\/\//.test(base) || !key) {
    decir("Configura primero config.js.");
    return;
  }
  try {
    const redirect = encodeURIComponent(location.origin + location.pathname);
    await peticion(`/auth/v1/otp?redirect_to=${redirect}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: document.getElementById("correo").value.trim(),
                             create_user: true })
    });
    decir("Revisa tu correo y abre el enlace de acceso.");
  } catch (error) { decir(`No se pudo enviar el enlace: ${error.message}`); }
});
document.getElementById("salir").addEventListener("click", () => {
  guardarSesion(null);
  usuario = null;
  panel.hidden = true;
  acceso.hidden = false;
  decir("Sesión cerrada.");
});
buscar.addEventListener("input", mostrar);
filtro.addEventListener("change", mostrar);
if (location.hash.includes("access_token=")) {
  const hash = new URLSearchParams(location.hash.slice(1));
  guardarSesion({ access_token: hash.get("access_token"),
                  refresh_token: hash.get("refresh_token"),
                  expires_at: Date.now() + Number(hash.get("expires_in") || 3600) * 1000 });
  history.replaceState(null, "", location.pathname + location.search);
} else {
  try { sesion = JSON.parse(sessionStorage.getItem("revision_sesion")); } catch {}
}
if (sesion) cargarPanel().catch(error => decir(`No se pudo cargar la revisión: ${error.message}`));
else if (!/^https:\/\//.test(base) || !key) decir("Configura config.js para conectar Supabase.");
