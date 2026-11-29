(function () {
  "use strict";

  /* =========================================================
     1. REGLAS LÉXICAS
     Cada regla recibe el estado completo y regresa:
       { ok: true }                     -> cumple
       { ok: false, msg: "..." }        -> no cumple (msg = por qué)
     ========================================================= */

  const RE = {
    r1:  /^[A-Z0-9]{6}$/,
    r2:  /^[A-ZÑ]+( [A-ZÑ]+)*\/[A-ZÑ]+( [A-ZÑ]+)*$/,
    r3:  /^(Turista|Premier|Primera)$/,
    r4:  /^(DIRECTO|CON ESCALA)$/,
    r5:  /^AT\d{4}$/,
    r6:  /^[A-Z]{3}$/,
    r7:  /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/,
    hora:/^([01]\d|2[0-3]):[0-5]\d$/,
    r10: /^[AB][1-9]\d?$/,
    r11: /^([1-9]|[12]\d|3[0-5])[A-F]$/,
    r12: /^[1-5]$/
  };

  function fechaExiste(s) {
    const [d, m, a] = s.split("/").map(Number);
    const f = new Date(a, m - 1, d);
    return f.getFullYear() === a && f.getMonth() === m - 1 && f.getDate() === d;
  }
  function minutos(h) {
    const [hh, mm] = h.split(":").map(Number);
    return hh * 60 + mm;
  }

  const REGLAS = [
    { id: "r1", desc: "Código de reservación (6 alfanuméricos)", check(s) {
        const v = s.r1;
        if (RE.r1.test(v)) return { ok: true };
        if (v.length < 6) return { ok: false, msg: "Faltan " + (6 - v.length) + " caracteres" };
        return { ok: false, msg: "Solo letras A–Z y números" };
    }},
    { id: "r2", desc: "Pasajero (APELLIDO/NOMBRE en mayúsculas)", check(s) {
        const v = s.r2;
        if (RE.r2.test(v)) return { ok: true };
        const diagonales = (v.match(/\//g) || []).length;
        if (diagonales === 0) return { ok: false, msg: "Falta la diagonal: APELLIDO/NOMBRE" };
        if (diagonales > 1) return { ok: false, msg: "Solo una diagonal" };
        if (/^\s*\//.test(v)) return { ok: false, msg: "Falta el apellido antes de /" };
        if (/\/\s*$/.test(v)) return { ok: false, msg: "Falta el nombre después de /" };
        return { ok: false, msg: "Sin espacios al inicio, al final, junto a / o dobles" };
    }},
    { id: "r3", desc: "Clase (Turista | Premier | Primera)", check(s) {
        return RE.r3.test(s.r3) ? { ok: true } : { ok: false, msg: "Elige una clase" };
    }},
    { id: "r4", desc: "Modalidad (DIRECTO | CON ESCALA)", check(s) {
        return RE.r4.test(s.r4) ? { ok: true } : { ok: false, msg: "Elige la modalidad" };
    }},
    { id: "r5", desc: "Número de vuelo (AT + 4 dígitos)", check(s) {
        const v = s.r5;
        if (RE.r5.test(v)) return { ok: true };
        if (!/^A(T|$)/.test(v)) return { ok: false, msg: "Debe empezar con AT" };
        if (/[^0-9]/.test(v.slice(2))) return { ok: false, msg: "Después de AT solo van dígitos" };
        return { ok: false, msg: "Faltan " + (6 - v.length) + " dígitos" };
    }},
    { id: "r6", desc: "Destino IATA (3 letras, distinto de TLC)", check(s) {
        const v = s.r6;
        if (!RE.r6.test(v)) return { ok: false, msg: "Son 3 letras, p. ej. CUN" };
        if (v === "TLC") return { ok: false, msg: "El destino no puede ser TLC: es el origen" };
        return { ok: true };
    }},
    { id: "r7", desc: "Fecha (dd/mm/aaaa y que exista)", check(s) {
        const v = s.r7;
        if (!RE.r7.test(v)) {
          if (v.length < 10) return { ok: false, msg: "Completa dd/mm/aaaa" };
          return { ok: false, msg: "Día 01–31 y mes 01–12" };
        }
        if (!fechaExiste(v)) return { ok: false, msg: "Esa fecha no existe en el calendario" };
        return { ok: true };
    }},
    { id: "r8", desc: "Hora de salida (24 h, hh:mm)", check(s) {
        if (RE.hora.test(s.r8)) return { ok: true };
        return { ok: false, msg: s.r8.length < 5 ? "Completa hh:mm" : "Entre 00:00 y 23:59" };
    }},
    { id: "r9", desc: "Hora de abordaje (24 h, hh:mm)", check(s) {
        if (RE.hora.test(s.r9)) return { ok: true };
        return { ok: false, msg: s.r9.length < 5 ? "Completa hh:mm" : "Entre 00:00 y 23:59" };
    }},
    { id: "r10", desc: "Puerta (A o B + 1–2 dígitos)", check(s) {
        const v = s.r10;
        if (RE.r10.test(v)) return { ok: true };
        if (!/^[AB]/.test(v)) return { ok: false, msg: "Empieza con A o B" };
        if (/^[AB]0/.test(v)) return { ok: false, msg: "El número no empieza con 0" };
        return { ok: false, msg: "Después de la letra van 1 o 2 dígitos" };
    }},
    { id: "r11", desc: "Asiento (fila 1–35 + letra A–F)", check(s) {
        const v = s.r11;
        if (RE.r11.test(v)) return { ok: true };
        const m = v.match(/^(\d+)([A-Z]?)$/);
        if (!m) return { ok: false, msg: "Primero la fila y luego la letra, p. ej. 14C" };
        const fila = Number(m[1]);
        if (fila < 1 || fila > 35 || m[1][0] === "0") return { ok: false, msg: "La fila va del 1 al 35" };
        return { ok: false, msg: "Falta la letra (A–F)" };
    }},
    { id: "r12", desc: "Grupo de abordaje (1 al 5)", check(s) {
        return RE.r12.test(s.r12) ? { ok: true } : { ok: false, msg: "Un dígito del 1 al 5" };
    }},
    { id: "r13", desc: "Origen fijo (TLC Toluca)", check(s) {
        return s.origen === "TLC" ? { ok: true } : { ok: false, msg: "El origen debe ser TLC" };
    }},
    { id: "r14", desc: "Abordaje antes de la salida", check(s) {
        if (!RE.hora.test(s.r8) || !RE.hora.test(s.r9)) return { ok: false, msg: "Faltan las horas" };
        if (minutos(s.r9) < minutos(s.r8)) return { ok: true };
        return { ok: false, msg: "El abordaje tiene que ser antes de la salida (" + s.r8 + ")" };
    }}
  ];

  // Para que se pueda probar desde la consola: PaseAir.validar({...})
  function validar(s) {
    const res = {};
    REGLAS.forEach(r => { res[r.id] = r.check(s); });
    return res;
  }
  window.PaseAir = { validar, REGLAS };

  /* =========================================================
     2. ESTADO Y LIMPIEZA DE ENTRADAS
     ========================================================= */

  const vacio = () => ({ r1: "", r2: "", r3: "", r4: "", r5: "", r6: "", r7: "", r8: "", r9: "", r10: "", r11: "", r12: "", origen: "TLC" });
  let state = vacio();
  let tocados = new Set();   // campos que ya se visitaron (para no regañar mientras escribes)
  let generado = false;

  const $ = id => document.getElementById(id);

  // quita acentos pero respeta la Ñ
  function sinAcentos(v) {
    return v.toUpperCase().replace(/Ñ/g, "\u0001")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/\u0001/g, "Ñ");
  }

  const limpiar = {
    r1:  v => v.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    r2:  v => sinAcentos(v).replace(/[^A-ZÑ \/]/g, ""),
    r5:  v => v.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    r6:  v => v.toUpperCase().replace(/[^A-Z]/g, ""),
    r10: v => v.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    r11: v => v.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    r12: v => v.replace(/[^0-9]/g, "")
  };

  // máscara para fecha y horas: mete / o : sola
  function enmascarar(input, grupos, sep, e) {
    const antes = input.dataset.prev || "";
    let dig = input.value.replace(/\D/g, "");
    // si borraste justo el separador, borra también el dígito anterior
    if (e.inputType && e.inputType.startsWith("delete") && dig === antes && dig.length) {
      const pos = input.value.slice(0, input.selectionStart).replace(/\D/g, "").length;
      dig = dig.slice(0, Math.max(pos - 1, 0)) + dig.slice(pos);
    }
    const total = grupos.reduce((a, b) => a + b, 0);
    dig = dig.slice(0, total);
    input.dataset.prev = dig;
    let out = "", i = 0;
    for (const g of grupos) {
      if (i >= dig.length) break;
      if (i > 0) out += sep;
      out += dig.slice(i, i + g);
      i += g;
    }
    return out;
  }

  /* =========================================================
     3. PINTAR
     ========================================================= */

  const CIUDADES = {
    MEX: "Cd. de México", CUN: "Cancún", GDL: "Guadalajara", MTY: "Monterrey", TIJ: "Tijuana",
    PVR: "Puerto Vallarta", SJD: "Los Cabos", MID: "Mérida", OAX: "Oaxaca", VER: "Veracruz",
    HMO: "Hermosillo", CUL: "Culiacán", BJX: "León", QRO: "Querétaro", ACA: "Acapulco",
    CZM: "Cozumel", ZIH: "Ixtapa", HUX: "Huatulco", MZT: "Mazatlán", VSA: "Villahermosa",
    CJS: "Cd. Juárez", CUU: "Chihuahua", AGU: "Aguascalientes", TAM: "Tampico", SLP: "San Luis Potosí",
    LAX: "Los Ángeles", IAH: "Houston", DFW: "Dallas", ORD: "Chicago", MIA: "Miami", JFK: "Nueva York"
  };
  const MESES = ["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"];

  // lista de reglas
  const lista = $("lista-reglas");
  REGLAS.forEach(r => {
    const li = document.createElement("li");
    li.id = "rule-badge-" + r.id;
    li.innerHTML = '<code>' + r.id.toUpperCase() + '</code><span class="desc">' + r.desc +
                   '</span><span class="puntos"></span><span class="est status-lbl">pendiente</span>';
    lista.appendChild(li);
  });
  const cuadritos = $("cuadritos");
  for (let i = 0; i < 14; i++) cuadritos.appendChild(document.createElement("i"));

  function vacioDe(id) {
    if (id === "r13") return false;
    if (id === "r14") return !state.r8 || !state.r9;
    return state[id] === "";
  }

  function pintarCampo(id, res) {
    const wrap = $("field-wrap-" + id);
    if (!wrap) return;
    const ayuda = wrap.querySelector(".ayuda");
    let estado = "";
    if (res.ok && !vacioDe(id)) estado = "ok";
    else if (!res.ok && tocados.has(id) && (!vacioDe(id) || generadoIntentado)) estado = "error";
    wrap.dataset.estado = estado;
    if (ayuda) ayuda.textContent = estado === "error" ? res.msg : ayuda.dataset.hint;
  }

  let generadoIntentado = false;

  function render() {
    const res = validar(state);

    // R14 se muestra en el campo de abordaje si las dos horas ya son válidas
    const r9Visual = (res.r9.ok && !res.r14.ok && RE.hora.test(state.r8)) ? res.r14 : res.r9;

    ["r1","r2","r3","r4","r5","r6","r7","r8","r10","r11","r12"].forEach(id => pintarCampo(id, res[id]));
    pintarCampo("r9", r9Visual);

    let cumplidas = 0;
    REGLAS.forEach(r => {
      const li = $("rule-badge-" + r.id);
      const lbl = li.querySelector(".est");
      const ok = res[r.id].ok;
      if (ok) cumplidas++;
      const mostrarError = !ok && !vacioDe(r.id) && (r.id === "r14" ? true : tocados.has(r.id) || generadoIntentado);
      li.dataset.estado = ok ? "ok" : (mostrarError || (generadoIntentado && !ok) ? "error" : "");
      lbl.textContent = ok ? "✓ cumple" : (li.dataset.estado === "error" ? "✗ no cumple" : "pendiente");
      li.title = ok ? "" : res[r.id].msg;
    });

    $("valid-rules-count").textContent = cumplidas;
    $("accordion-counter").textContent = cumplidas + "/14";
    [...cuadritos.children].forEach((c, i) => c.classList.toggle("lleno", i < cumplidas));

    pintarBoleto(res);
    return cumplidas;
  }

  function poner(id, texto, vacioTxt) {
    const el = $(id);
    el.textContent = texto || vacioTxt;
    el.classList.toggle("vacio", !texto);
  }

  function pintarBoleto(res) {
    poner("pass-pnr", state.r1, "——");
    poner("pass-class", state.r3, "——");
    poner("pass-type", state.r4, "——");
    poner("pass-group", state.r12, "—");
    poner("pass-passenger", state.r2, "——————");
    poner("pass-flight", state.r5, "——");
    poner("pass-dest", state.r6, "———");
    $("pass-dest-sub").textContent = CIUDADES[state.r6] || "Destino";
    $("pass-mode").textContent = state.r4 || "———";
    poner("pass-date", state.r7, "——");
    poner("pass-dep", state.r8, "——");
    poner("pass-board", state.r9, "——");
    poner("pass-gate", state.r10, "——");
    poner("pass-seat", state.r11, "——");

    const todo = Object.values(res).every(r => r.ok);
    if (!todo) generado = false;   // si cambias algo y deja de ser válido, se retira el código

    $("barcode-placeholder").hidden = generado;
    $("barcode-container").hidden = !generado;
    $("sello").hidden = !generado;

    if (generado) {
      const bcbp = "M1" + state.r2.padEnd(20, " ").slice(0, 20) + " E" + state.r1 + " TLC" + state.r6 + state.r5 + " " + state.r11;
      $("barcode-svg").innerHTML = codigoBarras(bcbp);
      $("barcode-legend").textContent = bcbp.replace(/\s+/g, " ");
      const [d, m, a] = state.r7.split("/");
      $("sello-fecha").textContent = "TLC · " + d + " " + MESES[Number(m) - 1] + " " + a;
    }
  }

  // código de barras de juguete, sale de los datos (no es BCBP real)
  function codigoBarras(txt) {
    let x = 6, rects = "", barra = true;
    for (const ch of txt) {
      const c = ch.charCodeAt(0);
      for (let k = 0; k < 4; k++) {
        const w = 1 + ((c >> (k * 2)) & 3);
        if (barra) rects += '<rect x="' + x + '" y="0" width="' + w + '" height="50"/>';
        x += w; barra = !barra;
      }
    }
    return '<svg viewBox="0 0 ' + (x + 6) + ' 50" preserveAspectRatio="none" aria-label="código de barras">' + rects + '</svg>';
  }

  /* =========================================================
     4. EVENTOS
     ========================================================= */

  Object.keys(limpiar).forEach(id => {
    const inp = $("inp-" + id);
    inp.addEventListener("input", () => {
      const v = limpiar[id](inp.value);
      if (inp.value !== v) inp.value = v;
      state[id] = v;
      render();
    });
    inp.addEventListener("blur", () => { if (state[id] !== "") tocados.add(id); render(); });
  });

  [["r7", [2, 2, 4], "/"], ["r8", [2, 2], ":"], ["r9", [2, 2], ":"]].forEach(([id, grupos, sep]) => {
    const inp = $("inp-" + id);
    inp.addEventListener("input", e => {
      inp.value = enmascarar(inp, grupos, sep, e);
      state[id] = inp.value;
      render();
    });
    inp.addEventListener("blur", () => { if (state[id] !== "") tocados.add(id); if (state.r8 && state.r9) tocados.add("r14"); render(); });
  });

  function elegir(selector, campo, valor) {
    document.querySelectorAll(selector).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.val === valor)));
    state[campo] = valor;
    tocados.add(campo);
    render();
  }
  document.querySelectorAll(".btn-class").forEach(b => b.addEventListener("click", () => elegir(".btn-class", "r3", b.dataset.val)));
  document.querySelectorAll(".btn-flight-type").forEach(b => b.addEventListener("click", () => elegir(".btn-flight-type", "r4", b.dataset.val)));

  function cargar(datos) {
    state = Object.assign(vacio(), datos);
    Object.keys(limpiar).concat(["r7", "r8", "r9"]).forEach(id => {
      const inp = $("inp-" + id);
      inp.value = state[id];
      inp.dataset.prev = state[id].replace(/\D/g, "");
    });
    document.querySelectorAll(".btn-class").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.val === state.r3)));
    document.querySelectorAll(".btn-flight-type").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.val === state.r4)));
  }

  $("btn-quick-fill").addEventListener("click", () => {
    cargar({
      r1: "K7TQ2M", r2: "HERNANDEZ/CARLOS", r3: "Premier", r4: "DIRECTO",
      r5: "AT1205", r6: "CUN", r7: "12/12/2026", r8: "14:30", r9: "13:50",
      r10: "A12", r11: "14C", r12: "2"
    });
    tocados = new Set(Object.keys(state));
    generado = false; generadoIntentado = false;
    render();
  });

  $("btn-clear").addEventListener("click", () => {
    cargar({});
    tocados = new Set();
    generado = false; generadoIntentado = false;
    render();
  });

  $("btn-generate").addEventListener("click", () => {
    generadoIntentado = true;
    REGLAS.forEach(r => tocados.add(r.id));
    const res = validar(state);
    const malos = REGLAS.filter(r => !res[r.id].ok).map(r => r.id);
    if (malos.length === 0) {
      generado = true;
      render();
      if (window.innerWidth <= 960) $("boarding-pass-card").scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      generado = false;
      render();
      // lleva al primer campo con problema (R13/R14 no tienen campo propio)
      const primero = malos.map(id => id === "r14" ? "r9" : id).find(id => $("field-wrap-" + id));
      const wrap = primero && $("field-wrap-" + primero);
      if (wrap) {
        wrap.scrollIntoView({ behavior: "smooth", block: "center" });
        const foco = wrap.querySelector("input, button");
        if (foco) foco.focus({ preventScroll: true });
      }
    }
  });

  render();
})();
