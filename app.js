(() => {
  const config = window.DIRECTORIO_CONFIG || {};
  const estado = document.getElementById("estado");
  const contador = document.getElementById("contador");
  const lista = document.getElementById("lista");
  const buscar = document.getElementById("buscar");
  const pais = document.getElementById("pais");
  const tipo = document.getElementById("tipo");
  let entidades = [];

  const normalizar = text => (text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const texto = (parent, tag, value, className = "") => {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    parent.append(node);
    return node;
  };
  const enlaceSeguro = value => {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  };
  const opciones = (select, values) => {
    for (const value of [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"))) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.append(option);
    }
  };
  const render = () => {
    const query = normalizar(buscar.value.trim());
    const filtradas = entidades.filter(e =>
      (!pais.value || e.pais === pais.value) &&
      (!tipo.value || e.tipo === tipo.value) &&
      (!query || normalizar([e.nombre, e.pais, e.ubicacion, e.ambitos].join(" ")).includes(query))
    );
    contador.textContent = `${filtradas.length} de ${entidades.length} entidades`;
    lista.replaceChildren();
    if (!filtradas.length) {
      texto(lista, "p", "No hay entidades con estos filtros.");
      return;
    }
    for (const e of filtradas) {
      const card = document.createElement("article");
      texto(card, "h2", e.nombre);
      texto(card, "p", [e.tipo, e.pais, e.ubicacion].filter(Boolean).join(" · "), "meta");
      if (e.ambitos) texto(card, "p", e.ambitos, "tags");
      const links = document.createElement("div");
      links.className = "links";
      for (const [label, key] of [["Web", "web"], ["Instagram", "instagram"], ["Facebook", "facebook"], ["LinkedIn", "linkedin"]]) {
        const href = enlaceSeguro(e[key]);
        if (!href) continue;
        const a = texto(links, "a", label);
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      card.append(links);
      lista.append(card);
    }
  };
  const cargar = async () => {
    const base = (config.supabaseUrl || "").replace(/\/$/, "");
    if (!/^https:\/\//.test(base) || !config.publishableKey) {
      try {
        const response = await fetch("datos.json");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        entidades = await response.json();
        opciones(pais, entidades.map(e => e.pais));
        opciones(tipo, entidades.map(e => e.tipo));
        estado.textContent = "Vista pública con la última copia disponible.";
        render();
      } catch {
        estado.textContent = "El directorio todavía no tiene datos publicados.";
      }
      return;
    }
    try {
      const datos = [];
      const campos = "id,nombre,tipo,pais,ubicacion,ambitos,web,instagram,facebook,linkedin";
      for (let offset = 0; ; offset += 1000) {
        const url = `${base}/rest/v1/directorio_entidades?select=${campos}&order=nombre.asc`;
        const response = await fetch(url, {
          headers: { apikey: config.publishableKey, "Range-Unit": "items", Range: `${offset}-${offset + 999}` }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const pagina = await response.json();
        datos.push(...pagina);
        if (pagina.length < 1000) break;
      }
      entidades = datos;
      opciones(pais, datos.map(e => e.pais));
      opciones(tipo, datos.map(e => e.tipo));
      estado.textContent = "Directorio actualizado desde la última sincronización.";
      render();
    } catch (error) {
      estado.textContent = "No fue posible cargar el directorio. Inténtalo de nuevo más tarde.";
      console.error("Carga del directorio:", error);
    }
  };
  for (const control of [buscar, pais, tipo]) control.addEventListener("input", render);
  cargar();
})();
