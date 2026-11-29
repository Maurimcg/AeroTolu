(function () {
  "use strict";

  /* =========================================================
     1. REGLAS LÉXICAS
     Cada revisión recibe el texto TAL CUAL lo escribió el usuario
     (sin pasar a mayúsculas ni quitar caracteres) y regresa:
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
    r12: /^[1-5]$/,
    r15: /^[12]$/
  };

  const OK = { ok: true };
  const no = msg => ({ ok: false, msg });

  function fechaExiste(s) {
    const [d, m, a] = s.split("/").map(Number);
    const f = new Date(a, m - 1, d);
    return f.getFullYear() === a && f.getMonth() === m - 1 && f.getDate() === d;
  }
  function minutos(h) {
    const [hh, mm] = h.split(":").map(Number);
    return hh * 60 + mm;
  }

  // Revisión de un valor contra cada regla
  const CHK = {
    r1(v) {
      if (RE.r1.test(v)) return OK;
      if (v.length !== 6) return no("Son exactamente 6 caracteres (llevas " + v.length + ")");
      return no("Solo letras mayúsculas A–Z y números, sin espacios");
    },
    r2(v) {
      if (RE.r2.test(v)) return OK;
      if (v === "") return no("Escribe APELLIDO/NOMBRE");
      if (/[ÁÉÍÓÚÜáéíóúü]/.test(v)) return no("Sin acentos");
      if (/[a-zñ]/.test(v)) return no("Todo en mayúsculas");
      if (/[^A-ZÑ \/]/.test(v)) return no("Solo letras mayúsculas, espacios y una /");
      const diagonales = (v.match(/\//g) || []).length;
      if (diagonales === 0) return no("Falta la diagonal: APELLIDO/NOMBRE");
      if (diagonales > 1) return no("Solo una diagonal");
      if (/^\s*\//.test(v)) return no("Falta el apellido antes de /");
      if (/\/\s*$/.test(v)) return no("Falta el nombre después de /");
      return no("Sin espacios al inicio, al final, junto a / o dobles");
    },
    r3(v) {
      if (RE.r3.test(v)) return OK;
      return no(v === "" ? "Escribe la clase" : "Debe decir exactamente Turista, Premier o Primera");
    },
    r4(v) {
      if (RE.r4.test(v)) return OK;
      return no(v === "" ? "Escribe el tipo de vuelo" : "Debe decir exactamente DIRECTO o CON ESCALA");
    },
    r5(v) {
      if (RE.r5.test(v)) return OK;
      if (!v.startsWith("AT")) return no("Debe empezar con AT (mayúsculas)");
      const resto = v.slice(2);
      if (/[^0-9]/.test(resto)) return no("Después de AT solo van dígitos");
      return no("Después de AT van exactamente 4 dígitos (llevas " + resto.length + ")");
    },
    r6(v) {
      if (!RE.r6.test(v)) return no("Son 3 letras mayúsculas, p. ej. CUN");
      if (v === "TLC") return no("No puede ser TLC: es el origen");
      return OK;
    },
    r7(v) {
      if (!RE.r7.test(v)) {
        if (!/^\d{2}\/\d{2}\/\d{4}$/.test(v)) return no("Formato dd/mm/aaaa, p. ej. 12/12/2026");
        return no("Día 01–31 y mes 01–12");
      }
      if (!fechaExiste(v)) return no("Esa fecha no existe en el calendario");
      return OK;
    },
    hora(v) {
      if (RE.hora.test(v)) return OK;
      if (!/^\d{2}:\d{2}$/.test(v)) return no("Formato hh:mm, p. ej. 07:45");
      return no("Entre 00:00 y 23:59");
    },
    r10(v) {
      if (RE.r10.test(v)) return OK;
      if (!/^[AB]/.test(v)) return no("Empieza con A o B (mayúscula)");
      if (/^[AB]0/.test(v)) return no("El número no empieza con 0");
      return no("Después de la letra van 1 o 2 dígitos");
    },
    r11(v) {
      if (RE.r11.test(v)) return OK;
      const m = v.match(/^(\d+)([A-Za-z]?)$/);
      if (!m) return no("Primero la fila y luego la letra, p. ej. 14C");
      const fila = Number(m[1]);
      if (fila < 1 || fila > 35 || m[1][0] === "0") return no("La fila va del 1 al 35");
      if (m[2] === "") return no("Falta la letra (A–F)");
      return no("La letra va de la A a la F, en mayúscula");
    },
    r12(v) {
      return RE.r12.test(v) ? OK : no("Un dígito del 1 al 5");
    },
    r13(v) {
      return v === "TLC" ? OK : no("El origen debe ser TLC");
    },
    r14(sal, abo) {
      if (!RE.hora.test(sal) || !RE.hora.test(abo)) return no("Faltan las horas");
      if (minutos(abo) < minutos(sal)) return OK;
      return no("El abordaje tiene que ser antes de la salida (" + sal + ")");
    },
    r15(v) {
      return RE.r15.test(v) ? OK : no("Un solo dígito: 1 o 2");
    }
  };
  CHK.r8 = CHK.hora;
  CHK.r9 = CHK.hora;

  const REGLAS = [
    { id: "r1",  desc: "Código de reservación (6 alfanuméricos)" },
    { id: "r2",  desc: "Pasajero (APELLIDO/NOMBRE en mayúsculas)" },
    { id: "r3",  desc: "Clase (Turista | Premier | Primera)" },
    { id: "r4",  desc: "Tipo de vuelo (DIRECTO | CON ESCALA)" },
    { id: "r5",  desc: "Número de vuelo (AT + 4 dígitos)" },
    { id: "r6",  desc: "Aeropuerto IATA: destino, escala y origen del tramo 2 (3 letras, distinto de TLC)" },
    { id: "r7",  desc: "Fecha (dd/mm/aaaa y que exista)" },
    { id: "r8",  desc: "Hora de salida (24 h, hh:mm)" },
    { id: "r9",  desc: "Hora de abordaje (24 h, hh:mm)" },
    { id: "r10", desc: "Puerta (A o B + 1–2 dígitos)" },
    { id: "r11", desc: "Asiento (fila 1–35 + letra A–F)" },
    { id: "r12", desc: "Grupo de abordaje (1 al 5)" },
    { id: "r13", desc: "Origen del tramo 1 fijo (TLC Toluca)" },
    { id: "r14", desc: "Abordaje antes de la salida" },
    { id: "r15", desc: "Número de tramo (1 o 2)" }
  ];

  // Qué regla revisa cada campo. Los campos "opcional" (Escala y Tramo 2)
  // solo se revisan si tienen algo escrito; si deben estar o no lo decide
  // la validación sintáctica (reglas 6 y 7).
  function camposTramo(p, opcional) {
    const T = p === "t1" ? "Tramo 1" : "Tramo 2";
    return [
      { id: p + "num",     regla: "r15", nombre: T + " · número",  opcional },
      { id: p + "vuelo",   regla: "r5",  nombre: T + " · vuelo",   opcional },
      { id: p + "orig",    regla: p === "t1" ? "r13" : "r6", nombre: T + " · origen", opcional },
      { id: p + "dest",    regla: "r6",  nombre: T + " · destino", opcional },
      { id: p + "fecha",   regla: "r7",  nombre: T + " · fecha",   opcional },
      { id: p + "sal",     regla: "r8",  nombre: T + " · salida",  opcional },
      { id: p + "abo",     regla: "r9",  nombre: T + " · abordaje", opcional },
      { id: p + "puerta",  regla: "r10", nombre: T + " · puerta",  opcional },
      { id: p + "asiento", regla: "r11", nombre: T + " · asiento", opcional }
    ];
  }
  const CAMPOS = [
    { id: "pnr",   regla: "r1", nombre: "Reservación" },
    { id: "pax",   regla: "r2", nombre: "Pasajero" },
    { id: "clase", regla: "r3", nombre: "Clase" },
    { id: "tipo",  regla: "r4", nombre: "Tipo de vuelo" },
    ...camposTramo("t1", false),
    { id: "escala", regla: "r6", nombre: "Escala", opcional: true },
    ...camposTramo("t2", true),
    { id: "grupo", regla: "r12", nombre: "Grupo" }
  ];
  // R14 compara dos campos del mismo tramo
  const CRUCES = [
    { id: "t1r14", sal: "t1sal", abo: "t1abo", nombre: "Tramo 1", opcional: false },
    { id: "t2r14", sal: "t2sal", abo: "t2abo", nombre: "Tramo 2", opcional: true }
  ];

  function validarLexico(s) {
    const campos = {};
    const reglas = {};
    REGLAS.forEach(r => { reglas[r.id] = { fallas: [] }; });

    CAMPOS.forEach(c => {
      const v = s[c.id];
      if (c.opcional && v === "") { campos[c.id] = { ok: true, omitido: true }; return; }
      const res = CHK[c.regla](v);
      campos[c.id] = res;
      if (!res.ok) reglas[c.regla].fallas.push({ campo: c.id, msg: c.nombre + ": " + res.msg });
    });

    CRUCES.forEach(x => {
      if (x.opcional && s[x.sal] === "" && s[x.abo] === "") { campos[x.id] = { ok: true, omitido: true }; return; }
      const res = CHK.r14(s[x.sal], s[x.abo]);
      campos[x.id] = res;
      if (!res.ok) reglas.r14.fallas.push({ campo: x.id, msg: x.nombre + ": " + res.msg });
    });

    let ok = true;
    REGLAS.forEach(r => {
      const g = reglas[r.id];
      g.ok = g.fallas.length === 0;
      g.msg = g.fallas.map(f => f.msg).join(" · ");
      if (!g.ok) ok = false;
    });
    return { campos, reglas, ok };
  }

  /* =========================================================
     2. REGLAS SINTÁCTICAS
     Con los datos se arma la secuencia del pase
     (Etiqueta → : → Dato) y sobre esa secuencia se revisan
     las 12 reglas sintácticas del documento.
     ========================================================= */

  const ORDEN_TRAMO = ["VUELO", "ORIGEN", "-", "DESTINO", "FECHA", "SALIDA", "ABORDAJE", "PUERTA", "ASIENTO"];
  const CAMPO_TRAMO = { VUELO: "vuelo", ORIGEN: "orig", DESTINO: "dest", FECHA: "fecha", SALIDA: "sal", ABORDAJE: "abo", PUERTA: "puerta", ASIENTO: "asiento" };

  function construirSecuencia(s) {
    const t = [];
    const etiqueta = (etq, grupo) => t.push({ etq, grupo: grupo || "", texto: etq });
    const dato = (etq, valor, grupo) => t.push({ etq, valor, grupo: grupo || "", dato: true, texto: etq + ": " + valor });

    etiqueta("[logo] AeroToluca");
    etiqueta("PASE DE ABORDAR");
    dato("RESERVACIÓN", s.pnr);
    dato("PASAJERO", s.pax);
    dato("CLASE", s.clase);
    dato("TIPO DE VUELO", s.tipo);

    function tramo(p) {
      if (s[p + "num"] !== "") t.push({ etq: "TRAMO", valor: s[p + "num"], grupo: p, texto: "TRAMO " + s[p + "num"] });
      ORDEN_TRAMO.forEach(e => {
        if (e === "-") {
          if (s[p + "orig"] !== "" && s[p + "dest"] !== "") t.push({ etq: "-", grupo: p, texto: "-" });
          return;
        }
        const v = s[p + CAMPO_TRAMO[e]];
        if (v !== "") dato(e, v, p);
      });
    }
    tramo("t1");
    if (s.escala !== "") dato("ESCALA", s.escala);
    tramo("t2");

    dato("GRUPO", s.grupo);
    etiqueta("CÓDIGO DE BARRAS");
    return t;
  }

  const REGLAS_SIN = [
    { id: "s1",  desc: "Orden: Aerolínea → PASE DE ABORDAR → Reservación → Pasajero → Clase → Tipo de vuelo → Tramo(s) → Grupo → Código de barras" },
    { id: "s2",  desc: "Cada dato precedido por su etiqueta y : (Etiqueta → : → Dato)" },
    { id: "s3",  desc: "Pasajero después de la reservación y antes de la clase" },
    { id: "s4",  desc: "Tipo de vuelo antes del primer tramo" },
    { id: "s5",  desc: "Cada tramo inicia con TRAMO y su número: TRAMO n → Vuelo → Origen → Destino → Fecha → Salida → Abordaje → Puerta → Asiento" },
    { id: "s6",  desc: "DIRECTO: exactamente un tramo (TRAMO 1)" },
    { id: "s7",  desc: "CON ESCALA: TRAMO 1 → ESCALA: aeropuerto → TRAMO 2" },
    { id: "s8",  desc: "Origen y destino juntos, separados por - (Origen → - → Destino)" },
    { id: "s9",  desc: "Fecha antes de la hora de salida del tramo" },
    { id: "s10", desc: "Abordaje después de la salida y antes de la puerta y del asiento" },
    { id: "s11", desc: "Grupo de abordaje después del último tramo" },
    { id: "s12", desc: "Código de barras al final, después del grupo de abordaje" }
  ];

  function validarSintactico(s) {
    const t = construirSecuencia(s);
    const pos = etq => t.findIndex(x => x.etq === etq);
    const NOMBRE_T = { t1: "primer tramo", t2: "segundo tramo" };

    // tramos = grupos de tokens t1 / t2 en el orden en que aparecen
    const tramos = [];
    t.forEach((x, i) => {
      if (x.grupo !== "t1" && x.grupo !== "t2") return;
      let tr = tramos.find(g => g.grupo === x.grupo);
      if (!tr) { tr = { grupo: x.grupo, toks: [], inicio: i, fin: i }; tramos.push(tr); }
      tr.toks.push(x);
      tr.fin = i;
    });
    const enTramo = (tr, etq) => tr.toks.findIndex(x => x.etq === etq);
    const res = {};

    // S1: orden general
    (function () {
      const esperado = ["[logo] AeroToluca", "PASE DE ABORDAR", "RESERVACIÓN", "PASAJERO", "CLASE", "TIPO DE VUELO", "TRAMO", "GRUPO", "CÓDIGO DE BARRAS"];
      let ultimo = -1;
      for (const e of esperado) {
        const i = e === "TRAMO" ? (tramos.length ? tramos[0].inicio : -1) : pos(e);
        if (i === -1) { res.s1 = no("Falta " + (e === "TRAMO" ? "al menos un tramo" : e)); return; }
        if (i < ultimo) { res.s1 = no(e + " está fuera de orden"); return; }
        ultimo = e === "TRAMO" ? tramos[tramos.length - 1].fin : i;
      }
      res.s1 = OK;
    })();

    // S2: Etiqueta → : → Dato
    const sinEtq = t.filter(x => x.dato && !(x.etq && x.texto === x.etq + ": " + x.valor && x.valor !== ""));
    res.s2 = sinEtq.length ? no("Datos sin etiqueta: " + sinEtq.map(x => x.texto).join(", ")) : OK;

    // S3: reservación → pasajero → clase
    const iR = pos("RESERVACIÓN"), iP = pos("PASAJERO"), iC = pos("CLASE");
    res.s3 = (iR !== -1 && iP > iR && iC > iP) ? OK : no("PASAJERO debe ir entre RESERVACIÓN y CLASE");

    // S4: tipo de vuelo antes del primer tramo
    const iTipo = pos("TIPO DE VUELO");
    res.s4 = (iTipo !== -1 && tramos.length && iTipo < tramos[0].inicio) ? OK : no("TIPO DE VUELO debe ir antes del primer tramo");

    // S5: estructura de cada tramo
    (function () {
      const errores = [];
      tramos.forEach((tr, n) => {
        const nom = NOMBRE_T[tr.grupo];
        const cab = tr.toks[0];
        if (cab.etq !== "TRAMO") { errores.push("El " + nom + " no inicia con TRAMO n"); return; }
        if (cab.valor !== String(n + 1)) errores.push("El " + nom + " debe ser TRAMO " + (n + 1) + " (dice TRAMO " + cab.valor + ")");
        const resto = tr.toks.slice(1).map(x => x.etq);
        const faltan = ORDEN_TRAMO.filter(e => !resto.includes(e) && e !== "-");
        if (faltan.length) { errores.push("Al TRAMO " + cab.valor + " le falta: " + faltan.join(", ")); return; }
        if (resto.join("|") !== ORDEN_TRAMO.join("|")) errores.push("Los elementos del TRAMO " + cab.valor + " no están en orden");
      });
      if (!tramos.length) errores.push("No hay ningún tramo");
      res.s5 = errores.length ? no(errores.join(" · ")) : OK;
    })();

    // S6 / S7: según el tipo de vuelo
    const iEsc = pos("ESCALA");
    if (s.tipo === "DIRECTO") {
      if (tramos.length === 1 && iEsc === -1) res.s6 = OK;
      else res.s6 = no("Un vuelo DIRECTO lleva solo el TRAMO 1: deja vacíos la Escala y el Tramo 2");
      res.s7 = { ok: true, na: true };
    } else {
      res.s6 = { ok: true, na: true };
      const faltas = [];
      if (iEsc === -1) faltas.push("Falta la ESCALA entre los dos tramos");
      if (tramos.length < 2) faltas.push("Falta el TRAMO 2");
      if (faltas.length) res.s7 = no(faltas.join(" · "));
      else if (!(iEsc > tramos[0].fin && iEsc < tramos[1].inicio)) res.s7 = no("La ESCALA debe ir entre TRAMO 1 y TRAMO 2");
      else res.s7 = OK;
    }

    // S8: ORIGEN → - → DESTINO juntos
    (function () {
      const errores = [];
      tramos.forEach(tr => {
        const i = enTramo(tr, "ORIGEN");
        const nom = NOMBRE_T[tr.grupo];
        if (i === -1 || enTramo(tr, "DESTINO") === -1) { errores.push("Al " + nom + " le falta origen o destino"); return; }
        if (!(tr.toks[i + 1] && tr.toks[i + 1].etq === "-" && tr.toks[i + 2] && tr.toks[i + 2].etq === "DESTINO")) errores.push("En el " + nom + " origen y destino no están juntos con -");
      });
      res.s8 = errores.length ? no(errores.join(" · ")) : OK;
    })();

    // S9: fecha antes de salida
    (function () {
      const errores = [];
      tramos.forEach(tr => {
        const f = enTramo(tr, "FECHA"), sa = enTramo(tr, "SALIDA");
        if (f === -1 || sa === -1) errores.push("Al " + NOMBRE_T[tr.grupo] + " le falta fecha u hora de salida");
        else if (f > sa) errores.push("En el " + NOMBRE_T[tr.grupo] + " la fecha va después de la salida");
      });
      res.s9 = errores.length ? no(errores.join(" · ")) : OK;
    })();

    // S10: salida → abordaje → puerta y asiento
    (function () {
      const errores = [];
      tramos.forEach(tr => {
        const sa = enTramo(tr, "SALIDA"), ab = enTramo(tr, "ABORDAJE"), pu = enTramo(tr, "PUERTA"), as = enTramo(tr, "ASIENTO");
        if ([sa, ab, pu, as].includes(-1)) errores.push("Al " + NOMBRE_T[tr.grupo] + " le falta salida, abordaje, puerta o asiento");
        else if (!(ab > sa && ab < pu && ab < as)) errores.push("En el " + NOMBRE_T[tr.grupo] + " el abordaje está fuera de lugar");
      });
      res.s10 = errores.length ? no(errores.join(" · ")) : OK;
    })();

    // S11: grupo después del último tramo
    const iG = pos("GRUPO");
    res.s11 = (iG !== -1 && tramos.length && iG > tramos[tramos.length - 1].fin) ? OK : no("GRUPO debe ir después del último tramo");

    // S12: código de barras al final
    const iB = pos("CÓDIGO DE BARRAS");
    res.s12 = (iB === t.length - 1 && iB > iG) ? OK : no("El CÓDIGO DE BARRAS debe ir al final, después del GRUPO");

    return { reglas: res, secuencia: t, ok: REGLAS_SIN.every(r => res[r.id].ok) };
  }

  // Para probar desde la consola: PaseAir.validarLexico({...}), PaseAir.validarSintactico({...})
  window.PaseAir = { validarLexico, validarSintactico, construirSecuencia, REGLAS, REGLAS_SIN, CAMPOS };

  /* =========================================================
     3. ESTADO
     ========================================================= */

  const vacio = () => { const o = {}; CAMPOS.forEach(c => { o[c.id] = ""; }); return o; };
  let state = vacio();
  let tocados = new Set();      // campos ya visitados (para no regañar mientras escribes)
  let lexIntentado = false;     // ya se dio clic en "Validar léxico"
  let lexOk = false;            // léxico aprobado -> desbloquea sintáctico
  let resSin = null;            // resultado del último análisis sintáctico
  let sinOk = false;            // sintáctico aprobado -> desbloquea generar
  let generado = false;

  const $ = id => document.getElementById(id);

  /* =========================================================
     4. PINTAR
     ========================================================= */

  const CIUDADES = {
    TLC: "Toluca",
    MEX: "Cd. de México", CUN: "Cancún", GDL: "Guadalajara", MTY: "Monterrey", TIJ: "Tijuana",
    PVR: "Puerto Vallarta", SJD: "Los Cabos", MID: "Mérida", OAX: "Oaxaca", VER: "Veracruz",
    HMO: "Hermosillo", CUL: "Culiacán", BJX: "León", QRO: "Querétaro", ACA: "Acapulco",
    CZM: "Cozumel", ZIH: "Ixtapa", HUX: "Huatulco", MZT: "Mazatlán", VSA: "Villahermosa",
    CJS: "Cd. Juárez", CUU: "Chihuahua", AGU: "Aguascalientes", TAM: "Tampico", SLP: "San Luis Potosí",
    LAX: "Los Ángeles", IAH: "Houston", DFW: "Dallas", ORD: "Chicago", MIA: "Miami", JFK: "Nueva York"
  };
  const MESES = ["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"];

  function crearLista(ol, reglas, prefijo) {
    reglas.forEach(r => {
      const li = document.createElement("li");
      li.id = prefijo + r.id;
      li.innerHTML = '<code>' + r.id.toUpperCase() + '</code><span class="desc">' + r.desc +
                     '</span><span class="puntos"></span><span class="est">pendiente</span><span class="msg"></span>';
      ol.appendChild(li);
    });
  }
  crearLista($("lista-reglas"), REGLAS, "rule-badge-");
  crearLista($("lista-sintactico"), REGLAS_SIN, "sin-badge-");

  $("total-reglas").textContent = REGLAS.length;
  const cuadritos = $("cuadritos");
  for (let i = 0; i < REGLAS.length; i++) cuadritos.appendChild(document.createElement("i"));

  // valor de un campo o de un cruce (R14)
  function valor(id) {
    const x = CRUCES.find(c => c.id === id);
    if (x) return state[x.sal] !== "" && state[x.abo] !== "" ? "x" : "";
    return state[id];
  }
  const errorVisible = id => tocados.has(id) && (valor(id) !== "" || lexIntentado);

  function pintarCampo(id, res) {
    const wrap = $("field-wrap-" + id);
    const ayuda = wrap.querySelector(".ayuda");
    let estado = "";
    if (res.omitido) estado = "";
    else if (res.ok && state[id] !== "") estado = "ok";
    else if (!res.ok && errorVisible(id)) estado = "error";
    wrap.dataset.estado = estado;
    ayuda.textContent = estado === "error" ? res.msg : ayuda.dataset.hint;
  }

  function pintarItem(li, estado, texto, msg) {
    li.dataset.estado = estado;
    li.querySelector(".est").textContent = texto;
    li.querySelector(".msg").textContent = estado === "error" ? msg : "";
  }

  function render() {
    const lex = validarLexico(state);

    CAMPOS.forEach(c => {
      let res = lex.campos[c.id];
      // R14 se muestra en el campo de abordaje cuando las dos horas ya son válidas
      const cruce = CRUCES.find(x => x.abo === c.id);
      if (cruce && res.ok && !res.omitido && !lex.campos[cruce.id].ok && RE.hora.test(state[cruce.sal])) {
        res = lex.campos[cruce.id];
      }
      pintarCampo(c.id, res);
    });

    let cumplidas = 0;
    REGLAS.forEach(r => {
      const g = lex.reglas[r.id];
      const li = $("rule-badge-" + r.id);
      if (g.ok) { cumplidas++; pintarItem(li, "ok", "✓ cumple", ""); return; }
      const visible = lexIntentado || g.fallas.some(f => errorVisible(f.campo));
      pintarItem(li, visible ? "error" : "", visible ? "✗ no cumple" : "pendiente", g.msg);
    });

    $("valid-rules-count").textContent = cumplidas;
    $("accordion-counter").textContent = cumplidas + "/" + REGLAS.length;
    [...cuadritos.children].forEach((c, i) => c.classList.toggle("lleno", i < cumplidas));

    pintarSintactico();

    $("btn-sintactico").disabled = !lexOk;
    $("btn-generate").disabled = !sinOk;

    pintarBoleto();
  }

  function pintarSintactico() {
    let cumplidas = 0;
    REGLAS_SIN.forEach(r => {
      const li = $("sin-badge-" + r.id);
      if (!resSin) { pintarItem(li, "", "pendiente", ""); return; }
      const x = resSin.reglas[r.id];
      if (x.ok) cumplidas++;
      if (x.na) pintarItem(li, "na", "no aplica", "");
      else if (x.ok) pintarItem(li, "ok", "✓ cumple", "");
      else pintarItem(li, "error", "✗ no cumple", x.msg);
    });
    $("contador-sintactico").textContent = resSin ? cumplidas + "/" + REGLAS_SIN.length : "pendiente";
    $("nota-sintactico").hidden = !!resSin;
    $("secuencia-wrap").hidden = !resSin;
    if (resSin) {
      $("secuencia").textContent = resSin.secuencia
        .map(x => (x.grupo === "t1" || x.grupo === "t2") && x.etq !== "TRAMO" ? "   " + x.texto : x.texto)
        .join("\n")
        .replace(/\n   -\n   /g, " - ");   // ORIGEN: TLC - DESTINO: CUN en una línea
    }
  }

  function mensaje(html, tipo) {
    const el = $("estado-flujo");
    el.innerHTML = html;
    el.dataset.tipo = tipo || "";
  }

  function poner(id, texto, vacioTxt) {
    const el = $(id);
    el.textContent = texto || vacioTxt;
    el.classList.toggle("vacio", !texto);
  }

  function pintarTramo(p) {
    poner("pass-" + p + "num", state[p + "num"], "—");
    poner("pass-" + p + "vuelo", state[p + "vuelo"], "——");
    poner("pass-" + p + "orig", state[p + "orig"], "———");
    $("pass-" + p + "orig-sub").textContent = CIUDADES[state[p + "orig"]] || "Origen";
    poner("pass-" + p + "dest", state[p + "dest"], "———");
    $("pass-" + p + "dest-sub").textContent = CIUDADES[state[p + "dest"]] || "Destino";
    ["fecha", "sal", "abo", "puerta", "asiento"].forEach(k => poner("pass-" + p + k, state[p + k], "——"));
  }

  function pintarBoleto() {
    poner("pass-pnr", state.pnr, "——");
    poner("pass-clase", state.clase, "——");
    poner("pass-tipo", state.tipo, "——");
    poner("pass-grupo", state.grupo, "—");
    poner("pass-pax", state.pax, "——————");
    document.querySelectorAll(".pass-modo").forEach(el => { el.textContent = state.tipo || "———"; });
    pintarTramo("t1");

    const hayEscala = state.tipo === "CON ESCALA" || CAMPOS.some(c => c.opcional && state[c.id] !== "");
    $("pass-bloque-escala").hidden = !hayEscala;
    if (hayEscala) {
      poner("pass-escala", state.escala, "———");
      $("pass-escala-sub").textContent = CIUDADES[state.escala] || "";
      pintarTramo("t2");
    }

    $("barcode-placeholder").hidden = generado;
    $("barcode-container").hidden = !generado;
    $("sello").hidden = !generado;

    if (generado) {
      let bcbp = "M1" + state.pax.padEnd(20, " ").slice(0, 20) + " E" + state.pnr +
                 " " + state.t1orig + state.t1dest + state.t1vuelo + " " + state.t1asiento;
      if (state.tipo === "CON ESCALA") bcbp += " " + state.t2orig + state.t2dest + state.t2vuelo + " " + state.t2asiento;
      $("barcode-svg").innerHTML = codigoBarras(bcbp);
      $("barcode-legend").textContent = bcbp.replace(/\s+/g, " ");
      const [d, m, a] = state.t1fecha.split("/");
      $("sello-fecha").textContent = state.t1orig + " · " + d + " " + MESES[Number(m) - 1] + " " + a;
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
     5. EVENTOS
     ========================================================= */

  // Cualquier cambio invalida las validaciones hechas y vuelve a bloquear los pasos siguientes
  function invalidar() {
    const habia = lexOk || resSin || generado;
    lexOk = false; sinOk = false; resSin = null; generado = false;
    if (habia) mensaje("Cambiaste un dato: vuelve a dar clic en <b>Validar léxico</b>.", "");
  }

  CAMPOS.forEach(c => {
    const inp = $("inp-" + c.id);
    inp.addEventListener("input", () => {
      state[c.id] = inp.value;          // se guarda exactamente lo que se escribe
      invalidar();
      render();
    });
    inp.addEventListener("blur", () => {
      if (state[c.id] !== "") tocados.add(c.id);
      CRUCES.forEach(x => { if (state[x.sal] !== "" && state[x.abo] !== "") tocados.add(x.id); });
      render();
    });
  });

  function cargar(datos) {
    state = Object.assign(vacio(), datos);
    CAMPOS.forEach(c => { $("inp-" + c.id).value = state[c.id]; });
    tocados = new Set(CAMPOS.map(c => c.id).filter(id => state[id] !== ""));
    CRUCES.forEach(x => { if (state[x.sal] !== "" && state[x.abo] !== "") tocados.add(x.id); });
    lexIntentado = false; lexOk = false; sinOk = false; resSin = null; generado = false;
  }

  const PRUEBA_DIRECTO = {
    pnr: "K7TQ2M", pax: "HERNANDEZ/CARLOS", clase: "Premier", tipo: "DIRECTO",
    t1num: "1", t1vuelo: "AT1205", t1orig: "TLC", t1dest: "CUN", t1fecha: "12/12/2026",
    t1sal: "14:30", t1abo: "13:50", t1puerta: "A12", t1asiento: "14C", grupo: "2"
  };
  const PRUEBA_ESCALA = {
    pnr: "K7TQ2M", pax: "HERNANDEZ/CARLOS", clase: "Premier", tipo: "CON ESCALA",
    t1num: "1", t1vuelo: "AT1205", t1orig: "TLC", t1dest: "GDL", t1fecha: "12/12/2026",
    t1sal: "08:30", t1abo: "07:50", t1puerta: "A12", t1asiento: "14C",
    escala: "GDL",
    t2num: "2", t2vuelo: "AT1310", t2orig: "GDL", t2dest: "CUN", t2fecha: "12/12/2026",
    t2sal: "11:45", t2abo: "11:05", t2puerta: "B4", t2asiento: "9A", grupo: "2"
  };

  $("btn-quick-fill").addEventListener("click", () => {
    cargar(PRUEBA_DIRECTO);
    mensaje("Datos de prueba cargados. Dale a <b>Validar léxico</b>.", "");
    render();
  });
  $("btn-quick-fill-escala").addEventListener("click", () => {
    cargar(PRUEBA_ESCALA);
    mensaje("Datos de prueba cargados. Dale a <b>Validar léxico</b>.", "");
    render();
  });

  $("btn-clear").addEventListener("click", () => {
    cargar({});
    mensaje("Llena los campos y dale a <b>Validar léxico</b>.", "");
    render();
  });

  function irA(id) {
    const wrap = $("field-wrap-" + id);
    if (!wrap) return;
    wrap.scrollIntoView({ behavior: "smooth", block: "center" });
    const inp = wrap.querySelector("input");
    if (inp) inp.focus({ preventScroll: true });
  }

  // PASO 1: léxico
  $("btn-lexico").addEventListener("click", () => {
    lexIntentado = true;
    CAMPOS.forEach(c => tocados.add(c.id));
    CRUCES.forEach(x => tocados.add(x.id));
    sinOk = false; resSin = null; generado = false;
    const lex = validarLexico(state);
    lexOk = lex.ok;
    render();
    if (lexOk) {
      mensaje("✓ Léxico correcto: se cumplen las " + REGLAS.length + " reglas. Ya puedes dar clic en <b>Validar sintáctico</b>.", "ok");
      $("btn-sintactico").focus();
    } else {
      const malas = REGLAS.filter(r => !lex.reglas[r.id].ok).length;
      mensaje("✗ " + malas + (malas === 1 ? " regla léxica no se cumple" : " reglas léxicas no se cumplen") + ". Corrige los campos marcados en rojo.", "error");
      const primero = CAMPOS.find(c => !lex.campos[c.id].ok) ||
                      CRUCES.map(x => ({ id: x.abo, ok: lex.campos[x.id].ok })).find(x => !x.ok);
      if (primero) irA(primero.id);
    }
  });

  // PASO 2: sintáctico (solo si el léxico ya pasó)
  $("btn-sintactico").addEventListener("click", () => {
    if (!lexOk) return;
    resSin = validarSintactico(state);
    sinOk = resSin.ok;
    generado = false;
    render();
    if (sinOk) {
      mensaje("✓ Sintáctico correcto. Ya puedes dar clic en <b>Generar pase</b>.", "ok");
      $("btn-generate").focus();
    } else {
      const malas = REGLAS_SIN.filter(r => !resSin.reglas[r.id].ok).length;
      mensaje("✗ " + malas + (malas === 1 ? " regla sintáctica no se cumple" : " reglas sintácticas no se cumplen") + ". Revisa la lista de reglas sintácticas.", "error");
      $("panel-sintactico").open = true;
      $("panel-sintactico").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  // PASO 3: generar (solo si el sintáctico ya pasó)
  $("btn-generate").addEventListener("click", () => {
    if (!sinOk) return;
    generado = true;
    render();
    mensaje("✓ Pase de abordar generado.", "ok");
    if (window.innerWidth <= 960) $("boarding-pass-card").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  render();
})();
