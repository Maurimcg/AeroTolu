(function () {
  "use strict";

  /* =========================================================
     1. FORMATO DE LOS DATOS (R1–R15)
     Estas reglas dicen si el dato está BIEN ESCRITO (longitud,
     mayúsculas, rangos, que la fecha exista, etc.). Es parte de la
     validación SINTÁCTICA: el léxico solo revisa el TIPO del dato
     (Cadena, Entero, Fecha u Hora) y la sintaxis es la que corrige.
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
  // Rango permitido para la fecha del vuelo: desde hoy (día en que se reserva) hasta 1 año después
  const dosDig = n => String(n).padStart(2, "0");
  const verFecha = f => dosDig(f.getDate()) + "/" + dosDig(f.getMonth() + 1) + "/" + f.getFullYear();
  function rangoFecha() {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const max = new Date(hoy); max.setFullYear(max.getFullYear() + 1);
    return { hoy, max };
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
        if (!/^\d{2}\/\d{2}\/\d{4}$/.test(v)) return no("Formato dd/mm/aaaa, p. ej. 23/10/2027");
        return no("Día 01–31 y mes 01–12");
      }
      if (!fechaExiste(v)) return no("Esa fecha no existe en el calendario");
      const [d, m, a] = v.split("/").map(Number);
      const f = new Date(a, m - 1, d);
      const { hoy, max } = rangoFecha();
      if (f < hoy) return no("La fecha no puede ser anterior a hoy (" + verFecha(hoy) + ")");
      if (f > max) return no("La fecha no puede ser más de 1 año después de hoy (máximo " + verFecha(max) + ")");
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
      if (!RE.hora.test(sal) || !RE.hora.test(abo)) return no("Corrige primero el formato de las horas");
      if (minutos(abo) < minutos(sal)) return OK;
      return no("El abordaje tiene que ser antes de la salida (" + sal + ")");
    },
    r15(v) {
      return RE.r15.test(v) ? OK : no("Un solo dígito: 1 o 2");
    }
  };
  CHK.r8 = CHK.hora;
  CHK.r9 = CHK.hora;

  const REGLAS_FMT = [
    { id: "r1",  desc: "Código de reservación (6 alfanuméricos)" },
    { id: "r2",  desc: "Pasajero (APELLIDO/NOMBRE en mayúsculas)" },
    { id: "r3",  desc: "Clase (Turista | Premier | Primera)" },
    { id: "r4",  desc: "Tipo de vuelo (DIRECTO | CON ESCALA)" },
    { id: "r5",  desc: "Número de vuelo (AT + 4 dígitos)" },
    { id: "r6",  desc: "Destino IATA (3 letras, distinto de TLC)" },
    { id: "r7",  desc: "Fecha (dd/mm/aaaa, desde hoy y máximo 1 año después)" },
    { id: "r8",  desc: "Hora de salida (24 h, hh:mm)" },
    { id: "r9",  desc: "Hora de abordaje (24 h, hh:mm)" },
    { id: "r10", desc: "Puerta (A o B + 1–2 dígitos)" },
    { id: "r11", desc: "Asiento (fila 1–35 + letra A–F)" },
    { id: "r12", desc: "Grupo de abordaje (1 al 5)" },
    { id: "r13", desc: "Origen del tramo 1 fijo (TLC Toluca)" },
    { id: "r14", desc: "Abordaje antes de la salida" },
    { id: "r15", desc: "Número de tramo (1 o 2)" }
  ];

  // De qué TIPO es cada campo (lo revisa el léxico) y qué regla de formato
  // lo revisa después (lo revisa el sintáctico). DIRECTO y CON ESCALA usan
  // los mismos campos: un solo tramo.
  function camposTramo(p, opcional) {
    const T = p === "t1" ? "Tramo 1" : "Tramo 2";
    return [
      { id: p + "num",     tipo: "entero", regla: "r15", nombre: T + " · número",  opcional },
      { id: p + "vuelo",   tipo: "cadena", regla: "r5",  nombre: T + " · vuelo",   opcional },
      { id: p + "orig",    tipo: "cadena", regla: p === "t1" ? "r13" : "r6", nombre: T + " · origen", opcional },
      { id: p + "dest",    tipo: "cadena", regla: "r6",  nombre: T + " · destino", opcional },
      { id: p + "fecha",   tipo: "fecha",  regla: "r7",  nombre: T + " · fecha",   opcional },
      { id: p + "sal",     tipo: "hora",   regla: "r8",  nombre: T + " · salida",  opcional },
      { id: p + "abo",     tipo: "hora",   regla: "r9",  nombre: T + " · abordaje", opcional },
      { id: p + "puerta",  tipo: "cadena", regla: "r10", nombre: T + " · puerta",  opcional },
      { id: p + "asiento", tipo: "cadena", regla: "r11", nombre: T + " · asiento", opcional }
    ];
  }
  const CAMPOS = [
    { id: "pnr",   tipo: "cadena", regla: "r1", nombre: "Reservación" },
    { id: "pax",   tipo: "cadena", regla: "r2", nombre: "Pasajero" },
    { id: "clase", tipo: "cadena", regla: "r3", nombre: "Clase" },
    { id: "tipo",  tipo: "cadena", regla: "r4", nombre: "Tipo de vuelo" },
    ...camposTramo("t1", false),
    { id: "grupo", tipo: "entero", regla: "r12", nombre: "Grupo" }
  ];
  // R14 compara dos campos del mismo tramo
  const CRUCES = [
    { id: "t1r14", sal: "t1sal", abo: "t1abo", nombre: "Tramo 1", opcional: false }
  ];

  function validarFormato(s) {
    const campos = {};
    const reglas = {};
    REGLAS_FMT.forEach(r => { reglas[r.id] = { fallas: [] }; });

    CAMPOS.forEach(c => {
      const v = s[c.id];
      if (c.opcional && v === "") { campos[c.id] = { ok: true, omitido: true }; return; }
      const res = CHK[c.regla](v);
      campos[c.id] = res;
      if (!res.ok) reglas[c.regla].fallas.push({ campo: c.id, msg: c.nombre + ": " + res.msg });
    });

    CRUCES.forEach(x => {
      if (x.opcional && s[x.sal] === "" && s[x.abo] === "") { campos[x.id] = { ok: true, omitido: true }; return; }
      // si una hora está mal escrita ya lo avisan R8/R9; R14 solo compara horas bien escritas
      if (!RE.hora.test(s[x.sal]) || !RE.hora.test(s[x.abo])) { campos[x.id] = { ok: true, omitido: true }; return; }
      const res = CHK.r14(s[x.sal], s[x.abo]);
      campos[x.id] = res;
      if (!res.ok) reglas.r14.fallas.push({ campo: x.id, msg: x.nombre + ": " + res.msg });
    });

    let ok = true;
    REGLAS_FMT.forEach(r => {
      const g = reglas[r.id];
      g.ok = g.fallas.length === 0;
      g.msg = g.fallas.map(f => f.msg).join(" · ");
      if (!g.ok) ok = false;
    });
    return { campos, reglas, ok };
  }

  /* =========================================================
     1b. REGLAS LÉXICAS — AUTÓMATAS FINITOS
     El léxico reconoce el "token": ¿lo escrito es una Cadena, un
     Entero, una Fecha o una Hora? Solo se aceptan símbolos del
     alfabeto Σ del documento. La Fecha y la Hora además deben
     EXISTIR: la hora va de 00:00 a 23:59 y la fecha respeta los
     días de cada mes y los años bisiestos.
     Cada tipo es un AFD  M = (Q, Σ, δ, q0, F)  que se recorre
     carácter por carácter. Si un símbolo no tiene transición, el
     autómata cae al estado de error (rechaza).
       Cadena -> (letra | dígito | signo)+      signo = : / - . ,
       Entero -> dígito+
       Fecha  -> dd/mm/aaaa que exista
       Hora   -> hh:mm de 00:00 a 23:59
     Los espacios separan lexemas, no forman parte de ellos.
     ========================================================= */

  // Símbolos de las transiciones:
  //   "letra"  A–Z, a–z        "dígito"  0–9        "signo"  : / - . ,
  //   "d:0–3"  dígito dentro de un conjunto (rangos con – y comas)
  //   cualquier otro texto: ese carácter exacto ("/" o ":")
  const SIGNOS = [":", "/", "-", ".", ","];
  const D = conj => "d:" + conj;

  const AFD = {
    cadena: { nombre: "Cadena", inicial: "q0", aceptacion: ["q1"],
      trans: {
        q0: { letra: "q1", "dígito": "q1", signo: "q1" },
        q1: { letra: "q1", "dígito": "q1", signo: "q1" }
      } },
    entero: { nombre: "Entero", inicial: "q0", aceptacion: ["q1"],
      trans: { q0: { "dígito": "q1" }, q1: { "dígito": "q1" } } },

    // Fecha dd/mm/aaaa que exista.
    //   Día:  D = 01–28,  D29 = 29,  D30 = 30,  D31 = 31
    //   Mes:  según el día, solo los meses que tienen ese día
    //         (29/02 pasa a revisar si el año es bisiesto)
    //   Año:  4 dígitos; para 29/02 el año debe ser bisiesto:
    //         divisible entre 4 y no entre 100, o divisible entre 400
    fecha: { nombre: "Fecha", inicial: "q0", aceptacion: ["A4", "B5"],
      trans: {
        // día
        q0:  { [D("0")]: "d0", [D("1")]: "d1", [D("2")]: "d2", [D("3")]: "d3" },
        d0:  { [D("1–9")]: "D" },
        d1:  { "dígito": "D" },
        d2:  { [D("0–8")]: "D", [D("9")]: "D29" },
        d3:  { [D("0")]: "D30", [D("1")]: "D31" },
        D:   { "/": "m" },
        D29: { "/": "m29" },
        D30: { "/": "m30" },
        D31: { "/": "m31" },
        // mes
        m:     { [D("0")]: "m0",   [D("1")]: "m1" },
        m0:    { [D("1–9")]: "M" },
        m1:    { [D("0–2")]: "M" },
        m29:   { [D("0")]: "m29_0", [D("1")]: "m29_1" },
        m29_0: { [D("2")]: "MF", [D("1,3–9")]: "M" },
        m29_1: { [D("0–2")]: "M" },
        m30:   { [D("0")]: "m30_0", [D("1")]: "m30_1" },
        m30_0: { [D("1,3–9")]: "M" },
        m30_1: { [D("0–2")]: "M" },
        m31:   { [D("0")]: "m31_0", [D("1")]: "m31_1" },
        m31_0: { [D("1,3,5,7,8")]: "M" },
        m31_1: { [D("0,2")]: "M" },
        M:     { "/": "A0" },
        MF:    { "/": "B0" },
        // año cualquiera (4 dígitos)
        A0: { "dígito": "A1" }, A1: { "dígito": "A2" }, A2: { "dígito": "A3" }, A3: { "dígito": "A4" },
        // año bisiesto para el 29 de febrero
        B0:  { [D("0,2,4,6,8")]: "Bp", [D("1,3,5,7,9")]: "Bi" },   // millar par / impar
        Bp:  { [D("0,4,8")]: "Bc", [D("1–3,5–7,9")]: "Bn" },        // siglo múltiplo de 4 o no
        Bi:  { [D("2,6")]: "Bc", [D("0,1,3–5,7–9")]: "Bn" },
        Bc:  { [D("0")]: "Bc0", [D("2,4,6,8")]: "Bpar", [D("1,3,5,7,9")]: "Bimp" },
        Bn:  { [D("0")]: "Bn0", [D("2,4,6,8")]: "Bpar", [D("1,3,5,7,9")]: "Bimp" },
        Bc0: { [D("0,4,8")]: "B5" },          // 00 (siglo múltiplo de 4), 04, 08
        Bn0: { [D("4,8")]: "B5" },            // 04, 08
        Bpar: { [D("0,4,8")]: "B5" },         // 20, 24, 28, 40...
        Bimp: { [D("2,6")]: "B5" }            // 12, 16, 32, 36...
      } },

    // Hora hh:mm de 00:00 a 23:59
    hora: { nombre: "Hora", inicial: "q0", aceptacion: ["q6"],
      trans: {
        q0: { [D("0–1")]: "q1", [D("2")]: "q2" },
        q1: { "dígito": "q3" },
        q2: { [D("0–3")]: "q3" },
        q3: { ":": "q4" },
        q4: { [D("0–5")]: "q5" },
        q5: { "dígito": "q6" }
      } }
  };

  // "1,3–9" -> conjunto de dígitos {1,3,4,5,6,7,8,9}
  function digitosDe(conj) {
    const set = new Set();
    conj.split(",").forEach(p => {
      const [a, b] = p.split("–").map(Number);
      for (let d = a; d <= (b === undefined ? a : b); d++) set.add(String(d));
    });
    return set;
  }
  function coincide(simbolo, ch) {
    if (simbolo === "letra") return /^[A-Za-z]$/.test(ch);
    if (simbolo === "dígito") return ch >= "0" && ch <= "9";
    if (simbolo === "signo") return SIGNOS.includes(ch);
    if (simbolo.startsWith("d:")) return digitosDe(simbolo.slice(2)).has(ch);
    return ch === simbolo;
  }
  function nombreSimbolo(x) {
    if (x === "letra") return "una letra";
    if (x === "dígito") return "un dígito";
    if (x === "signo") return "un signo (: / - . ,)";
    if (x.startsWith("d:")) return "un dígito " + x.slice(2).replace(/,/g, ", ");
    return "“" + x + "”";
  }

  // Recorre el autómata. Devuelve { ok, camino:[estados], pos, ch, esperado:[símbolos] }
  function correrAFD(afd, texto) {
    let q = afd.inicial;
    const camino = [q];
    const chars = Array.from(texto);
    for (let i = 0; i < chars.length; i++) {
      const t = afd.trans[q] || {};
      const sim = Object.keys(t).find(k => coincide(k, chars[i]));
      if (!sim) return { ok: false, camino, pos: i + 1, ch: chars[i], esperado: Object.keys(t) };
      q = t[sim];
      camino.push(q);
    }
    return { ok: afd.aceptacion.includes(q), camino, pos: null, esperado: Object.keys(afd.trans[q] || {}) };
  }

  const VACIO = "Campo vacío: escribe un dato";
  const lista = a => a.map(nombreSimbolo).join(" o ");
  const verCar = ch => (ch === " " ? "un espacio" : "“" + ch + "”");
  // Mensaje de error de un AFD que no aceptó (ini = columnas antes de la palabra)
  function mensajeAFD(tipo, r, ini) {
    const afd = AFD[tipo];
    const art = tipo === "entero" ? "un " : "una ";   // una Cadena, un Entero, una Fecha, una Hora
    if (r.pos !== null) return "No es " + art + afd.nombre + ": en la posición " + (ini + r.pos) + " se encontró " + verCar(r.ch) + " y se esperaba " + lista(r.esperado);
    return "No es " + art + afd.nombre + ": termina antes de tiempo, se esperaba " + lista(r.esperado);
  }
  function tokenDe(tipo) {
    const afd = AFD[tipo];
    return function (v) {
      if (v === "" || (tipo === "cadena" && v.trim() === "")) return no(VACIO);
      // En una Cadena los espacios separan lexemas: se revisa palabra por palabra
      const partes = [];
      if (tipo === "cadena") {
        const re = /\S+/g; let m;
        while ((m = re.exec(v))) partes.push({ txt: m[0], ini: Array.from(v.slice(0, m.index)).length });
      } else partes.push({ txt: v, ini: 0 });
      for (const p of partes) {
        const r = correrAFD(afd, p.txt);
        if (!r.ok) return no(mensajeAFD(tipo, r, p.ini));
      }
      return { ok: true };
    };
  }
  const TOKEN = { cadena: tokenDe("cadena"), entero: tokenDe("entero"), fecha: tokenDe("fecha"), hora: tokenDe("hora") };

  const REGLAS = [
    { id: "l1", tipo: "cadena", desc: "AFD Cadena: letras, dígitos y los signos : / - . , del alfabeto (reservación, pasajero, clase, tipo de vuelo, vuelo, aeropuertos, puerta y asiento)" },
    { id: "l2", tipo: "entero", desc: "AFD Entero: solo dígitos (número de tramo y grupo de abordaje)" },
    { id: "l3", tipo: "fecha",  desc: "AFD Fecha: dd/mm/aaaa y que la fecha exista (días de cada mes y años bisiestos)" },
    { id: "l4", tipo: "hora",   desc: "AFD Hora: hh:mm y que la hora exista (00:00 a 23:59)" }
  ];
  const NOMBRE_TIPO = { cadena: "Cadena", entero: "Entero", fecha: "Fecha", hora: "Hora" };
  const REGLA_DE_TIPO = {};
  REGLAS.forEach(r => { REGLA_DE_TIPO[r.tipo] = r.id; });

  function validarLexico(s) {
    const campos = {};
    const reglas = {};
    REGLAS.forEach(r => { reglas[r.id] = { fallas: [] }; });

    CAMPOS.forEach(c => {
      const v = s[c.id];
      if (c.opcional && v === "") { campos[c.id] = { ok: true, omitido: true }; return; }
      const res = TOKEN[c.tipo](v);
      campos[c.id] = res;
      if (!res.ok) reglas[REGLA_DE_TIPO[c.tipo]].fallas.push({ campo: c.id, msg: c.nombre + ": " + res.msg });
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
     Aquí se corrige todo: primero el formato de cada dato (R1–R15)
     y luego, con los datos armados en la secuencia del pase
     (Etiqueta → : → Dato), las 10 reglas de estructura (S1–S10).
     ========================================================= */

  const ORDEN_TRAMO = ["VUELO", "ORIGEN", "-", "DESTINO", "FECHA", "SALIDA", "ABORDAJE", "PUERTA", "ASIENTO"];
  const CAMPO_TRAMO = { VUELO: "vuelo", ORIGEN: "orig", DESTINO: "dest", FECHA: "fecha", SALIDA: "sal", ABORDAJE: "abo", PUERTA: "puerta", ASIENTO: "asiento" };

  function construirSecuencia(s) {
    const t = [];
    const etiqueta = (etq, grupo) => t.push({ etq, grupo: grupo || "", texto: etq });
    const dato = (etq, valor, grupo, campo) => t.push({ etq, valor, grupo: grupo || "", campo, dato: true, texto: etq + ": " + valor });

    etiqueta("[logo] AeroToluca");
    etiqueta("PASE DE ABORDAR");
    dato("RESERVACIÓN", s.pnr, "", "pnr");
    dato("PASAJERO", s.pax, "", "pax");
    dato("CLASE", s.clase, "", "clase");
    dato("TIPO DE VUELO", s.tipo, "", "tipo");

    function tramo(p) {
      if (s[p + "num"] !== "") t.push({ etq: "TRAMO", valor: s[p + "num"], grupo: p, campo: p + "num", texto: "TRAMO " + s[p + "num"] });
      ORDEN_TRAMO.forEach(e => {
        if (e === "-") {
          if (s[p + "orig"] !== "" && s[p + "dest"] !== "") t.push({ etq: "-", grupo: p, texto: "-" });
          return;
        }
        const v = s[p + CAMPO_TRAMO[e]];
        if (v !== "") dato(e, v, p, p + CAMPO_TRAMO[e]);
      });
    }
    tramo("t1");

    dato("GRUPO", s.grupo, "", "grupo");
    etiqueta("CÓDIGO DE BARRAS");
    return t;
  }

  const REGLAS_GR = [
    { id: "g1", desc: "La lista de tokens pertenece al lenguaje de la gramática G (parser descendente recursivo)" }
  ];
  const REGLAS_SIN = [
    { id: "s1",  desc: "Orden: Aerolínea → PASE DE ABORDAR → Reservación → Pasajero → Clase → Tipo de vuelo → Tramo → Grupo → Código de barras" },
    { id: "s2",  desc: "Cada dato precedido por su etiqueta y : (Etiqueta → : → Dato)" },
    { id: "s3",  desc: "Pasajero después de la reservación y antes de la clase" },
    { id: "s4",  desc: "Tipo de vuelo antes del tramo" },
    { id: "s5",  desc: "El tramo inicia con TRAMO y su número (1): TRAMO 1 → Vuelo → Origen → Destino → Fecha → Salida → Abordaje → Puerta → Asiento" },
    { id: "s6",  desc: "Origen y destino juntos, separados por - (Origen → - → Destino)" },
    { id: "s7",  desc: "Fecha antes de la hora de salida" },
    { id: "s8",  desc: "Abordaje después de la salida y antes de la puerta y del asiento" },
    { id: "s9",  desc: "Grupo de abordaje después del tramo" },
    { id: "s10", desc: "Código de barras al final, después del grupo de abordaje" }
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
    res.s4 = (iTipo !== -1 && tramos.length && iTipo < tramos[0].inicio) ? OK : no("TIPO DE VUELO debe ir antes del tramo");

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

    // S6: ORIGEN → - → DESTINO juntos
    (function () {
      const errores = [];
      tramos.forEach(tr => {
        const i = enTramo(tr, "ORIGEN");
        const nom = NOMBRE_T[tr.grupo];
        if (i === -1 || enTramo(tr, "DESTINO") === -1) { errores.push("Al " + nom + " le falta origen o destino"); return; }
        if (!(tr.toks[i + 1] && tr.toks[i + 1].etq === "-" && tr.toks[i + 2] && tr.toks[i + 2].etq === "DESTINO")) errores.push("En el " + nom + " origen y destino no están juntos con -");
      });
      res.s6 = errores.length ? no(errores.join(" · ")) : OK;
    })();

    // S7: fecha antes de salida
    (function () {
      const errores = [];
      tramos.forEach(tr => {
        const f = enTramo(tr, "FECHA"), sa = enTramo(tr, "SALIDA");
        if (f === -1 || sa === -1) errores.push("Al " + NOMBRE_T[tr.grupo] + " le falta fecha u hora de salida");
        else if (f > sa) errores.push("En el " + NOMBRE_T[tr.grupo] + " la fecha va después de la salida");
      });
      res.s7 = errores.length ? no(errores.join(" · ")) : OK;
    })();

    // S8: salida → abordaje → puerta y asiento
    (function () {
      const errores = [];
      tramos.forEach(tr => {
        const sa = enTramo(tr, "SALIDA"), ab = enTramo(tr, "ABORDAJE"), pu = enTramo(tr, "PUERTA"), as = enTramo(tr, "ASIENTO");
        if ([sa, ab, pu, as].includes(-1)) errores.push("Al " + NOMBRE_T[tr.grupo] + " le falta salida, abordaje, puerta o asiento");
        else if (!(ab > sa && ab < pu && ab < as)) errores.push("En el " + NOMBRE_T[tr.grupo] + " el abordaje está fuera de lugar");
      });
      res.s8 = errores.length ? no(errores.join(" · ")) : OK;
    })();

    // S9: grupo después del último tramo
    const iG = pos("GRUPO");
    res.s9 = (iG !== -1 && tramos.length && iG > tramos[tramos.length - 1].fin) ? OK : no("GRUPO debe ir después del tramo");

    // S10: código de barras al final
    const iB = pos("CÓDIGO DE BARRAS");
    res.s10 = (iB === t.length - 1 && iB > iG) ? OK : no("El CÓDIGO DE BARRAS debe ir al final, después del GRUPO");

    const formato = validarFormato(s);
    const tokens = construirTokens(s, t);
    const gramatica = analizarGramatica(tokens);
    const errores = juntarErrores(s, t, tokens, tramos, formato, res, gramatica);
    return {
      formato, reglas: res, secuencia: t, tokens, gramatica, errores,
      ok: formato.ok && REGLAS_SIN.every(r => res[r.id].ok) && gramatica.ok
    };
  }

  /* ---------------------------------------------------------
     Salida del sintáctico: lista de errores. Cada error dice en qué
     elemento (lexema y token, con su renglón y columna) se encontró
     el problema y qué se esperaba en su lugar.
     --------------------------------------------------------- */
  const ESPERADO = {
    r1:  "6 caracteres: letras mayúsculas A–Z o dígitos (ej. K7TQ2M)",
    r2:  "APELLIDO/NOMBRE en mayúsculas y sin acentos (ej. GONZALEZ/CHARBEL)",
    r3:  "Turista, Premier o Primera",
    r4:  "DIRECTO o CON ESCALA",
    r5:  "AT seguido de 4 dígitos (ej. AT1205)",
    r6:  "3 letras mayúsculas de un aeropuerto distinto de TLC (ej. CUN)",
    get r7() { const { hoy, max } = rangoFecha(); return "una fecha dd/mm/aaaa entre " + verFecha(hoy) + " y " + verFecha(max); },
    r8:  "una hora de 24 h con formato hh:mm (ej. 07:45)",
    r9:  "una hora de 24 h con formato hh:mm (ej. 07:45)",
    r10: "A o B seguida de 1 o 2 dígitos (ej. A12)",
    r11: "fila del 1 al 35 y letra de la A a la F (ej. 14C)",
    r12: "un dígito del 1 al 5",
    r13: "TLC",
    r14: "una hora de abordaje anterior a la hora de salida",
    r15: "1 o 2"
  };

  function juntarErrores(s, t, tokens, tramos, formato, res, gramatica) {
    const errores = [];
    const tokDe = x => (x && x.tok !== undefined ? tokens[x.tok] : null);
    const valDe = x => (x && x.valTok !== undefined ? tokens[x.valTok] : null);
    const despues = i => t[i + 1] || null;           // elemento que sigue en la secuencia
    const agregar = (tok, esperado, regla, detalle, lexema) =>
      errores.push({ tok, lexema: lexema !== undefined ? lexema : (tok ? tok.lexema : ""), esperado, regla, detalle: detalle || "" });

    // a) formato de cada dato (R1–R15): el elemento es lo que se escribió en el campo
    CAMPOS.forEach(c => {
      const r = formato.campos[c.id];
      if (!r || r.ok) return;
      const item = t.find(x => x.campo === c.id);
      agregar(valDe(item), ESPERADO[c.regla], c.regla.toUpperCase(), r.msg, s[c.id]);
    });
    CRUCES.forEach(x => {
      const r = formato.campos[x.id];
      if (!r || r.ok) return;
      const item = t.find(y => y.campo === x.abo);
      agregar(valDe(item), ESPERADO.r14 + " (" + s[x.sal] + ")", "R14", r.msg, s[x.abo]);
    });

    // b) estructura del pase (S1–S10)
    const mapeadas = new Set();
    tramos.forEach((tr, n) => {
      const cab = tr.toks[0];
      if (cab.etq !== "TRAMO") { agregar(tokDe(cab), "TRAMO", "S5", "Cada tramo inicia con la etiqueta TRAMO y su número"); mapeadas.add("s5"); return; }
      if (cab.valor !== String(n + 1)) { agregar(valDe(cab), String(n + 1), "S5", "El tramo " + (n + 1) + " debe ser TRAMO " + (n + 1)); mapeadas.add("s5"); }
      const items = tr.toks.slice(1);
      const tiene = e => items.some(x => x.etq === e);
      let i = 0;
      ORDEN_TRAMO.forEach(e => {
        if (items[i] && items[i].etq === e) { i++; return; }
        if (e === "-" && (!tiene("ORIGEN") || !tiene("DESTINO"))) return;
        const donde = items[i] || despues(tr.fin);
        agregar(tokDe(donde), e === "-" ? "-" : e + ":", "S5", "Falta " + (e === "-" ? "el guion entre origen y destino" : e) + " en el TRAMO " + cab.valor);
        mapeadas.add("s5");
      });
    });
    // S6–S8 fallan solo cuando falta algo dentro del tramo, que ya se reportó en S5
    if (mapeadas.has("s5")) ["s6", "s7", "s8"].forEach(id => mapeadas.add(id));
    REGLAS_SIN.forEach(r => {
      if (!res[r.id].ok && !mapeadas.has(r.id)) agregar(null, res[r.id].msg, r.id.toUpperCase(), "");
    });

    // c) gramática G: primer token que no encaja (si no está ya reportado)
    if (!gramatica.ok) {
      const e = gramatica.error;
      if (!errores.some(x => x.tok && e.tok && x.tok.n === e.tok.n)) {
        const esp = [...new Set(e.esperado)].map(x => (x[0] === '"' ? x.slice(1, -1) : x)).join(" o ");
        agregar(e.tok || null, esp, "G", "El parser no pudo seguir dentro de " + e.nt);
      }
    }

    errores.sort((a, b) => (a.tok ? a.tok.n : 1e9) - (b.tok ? b.tok.n : 1e9));
    return errores;
  }

  /* =========================================================
     2b. TOKENS, GRAMÁTICA Y ANALIZADOR SINTÁCTICO
     Salida del léxico: lista de tokens (PR, DOS_PUNTOS, GUION,
     CADENA, ENTERO, FECHA, HORA). El parser descendente recursivo
     comprueba que esa lista pertenece al lenguaje de la gramática G.
     ========================================================= */

  // Palabras reservadas. Las etiquetas de varias palabras (PASE DE ABORDAR,
  // TIPO DE VUELO, CÓDIGO DE BARRAS, CON ESCALA) se separan en una PR por palabra.
  const PALABRAS_RESERVADAS = [
    "AeroToluca", "PASE", "DE", "ABORDAR", "RESERVACIÓN", "PASAJERO", "CLASE", "TIPO",
    "TRAMO", "VUELO", "ORIGEN", "DESTINO", "FECHA", "SALIDA", "ABORDAJE", "PUERTA", "ASIENTO",
    "GRUPO", "CÓDIGO", "BARRAS", "Turista", "Premier", "Primera", "DIRECTO", "CON", "ESCALA"
  ];
  const TIPO_ETQ = {
    "RESERVACIÓN": "cadena", "PASAJERO": "cadena", "CLASE": "cadena", "TIPO DE VUELO": "cadena",
    "VUELO": "cadena", "ORIGEN": "cadena", "DESTINO": "cadena", "FECHA": "fecha", "SALIDA": "hora",
    "ABORDAJE": "hora", "PUERTA": "cadena", "ASIENTO": "cadena", "GRUPO": "entero"
  };
  // Frases reservadas que se escriben como varias palabras en un campo.
  const LITERALES = { "CLASE": ["Turista", "Premier", "Primera"], "TIPO DE VUELO": ["DIRECTO", "CON ESCALA"] };

  // Tabla de símbolos: { n, tipo, lexema, ren, col, camino? }.
  // La entrada se lee de arriba hacia abajo: cada etiqueta (y los encabezados
  // fijos) ocupa su propio renglón y el dato escrito en el campo va en el
  // renglón siguiente. La columna es la posición (desde 1) donde empieza el
  // lexema dentro de ese renglón; los espacios separan lexemas.
  // Si se pasa la secuencia, a cada elemento se le anota el índice de su
  // token de etiqueta (x.tok) y el de su primer token de dato (x.valTok).
  function construirTokens(s, secuencia) {
    const toks = [];
    const lineas = [];
    let ren = 0;
    const renglon = texto => { ren++; lineas.push(texto); };
    const add = (tipo, lexema, col, camino, msg) => {
      toks.push({ n: toks.length + 1, tipo, lexema, ren, col, camino: camino || null, msg: msg || "" });
      return toks.length - 1;
    };
    function palabras(texto) {
      const out = [], re = /\S+/g;
      let m;
      while ((m = re.exec(texto))) out.push({ lexema: m[0], col: Array.from(texto.slice(0, m.index)).length + 1 });
      return out;
    }
    // Una PR por palabra (PASE DE ABORDAR -> PASE, DE, ABORDAR). Regresa el índice de la primera.
    function addPR(texto) {
      const primero = toks.length;
      palabras(texto).forEach(w => add("PR", w.lexema, w.col));
      return primero;
    }
    function valorTok(tipoDato, lexema, etq) {
      renglon(lexema);
      if (LITERALES[etq] && LITERALES[etq].includes(lexema)) {
        palabras(lexema).forEach(w => add("PR", w.lexema, w.col));
        return;
      }
      const partes = tipoDato === "cadena" ? palabras(lexema) : [{ lexema, col: 1 }];
      if (!partes.length || partes[0].lexema === "") { add("ERROR", lexema, 1, [AFD[tipoDato].inicial], VACIO); return; }
      partes.forEach(w => {
        const r = correrAFD(AFD[tipoDato], w.lexema);
        if (r.ok) add(AFD[tipoDato].nombre.toUpperCase(), w.lexema, w.col, r.camino);
        else add("ERROR", w.lexema, w.col, r.camino, mensajeAFD(tipoDato, r, w.col - 1));
      });
    }
    (secuencia || construirSecuencia(s)).forEach(x => {
      if (x.etq === "-") { renglon("-"); x.tok = add("GUION", "-", 1); return; }
      if (x.dato) {
        renglon(x.etq + ":");
        x.tok = addPR(x.etq);
        add("DOS_PUNTOS", ":", Array.from(x.etq).length + 1);
        x.valTok = toks.length;
        valorTok(TIPO_ETQ[x.etq], x.valor, x.etq);
        return;
      }
      if (x.etq === "TRAMO") {
        renglon("TRAMO");
        x.tok = add("PR", "TRAMO", 1);
        x.valTok = toks.length;
        valorTok("entero", x.valor, "TRAMO");
        return;
      }
      const etq = x.etq === "[logo] AeroToluca" ? "AeroToluca" : x.etq;
      renglon(etq);
      x.tok = addPR(etq);
    });
    toks.lineas = lineas;
    return toks;
  }

  // G = (N, T, P, S).  <X> = no terminal, "x" = palabra reservada o símbolo, CADENA/ENTERO/FECHA/HORA = tipo de token
  const GRAMATICA = {
    inicial: "<PASE>",
    producciones: {
      "<PASE>":        [['<ENCAB>', '<RESERV>', '<PAX>', '<CLASE>', '<VUELOS>', '<GRUPO>', '<BARRAS>']],
      "<ENCAB>":       [['"AeroToluca"', '"PASE"', '"DE"', '"ABORDAR"']],
      "<RESERV>":      [['"RESERVACIÓN"', '":"', 'CADENA']],
      "<PAX>":         [['"PASAJERO"', '":"', 'CADENA+']],
      "<CLASE>":       [['"CLASE"', '":"', '<NOMBRECLASE>']],
      "<NOMBRECLASE>": [['"Turista"'], ['"Premier"'], ['"Primera"']],
      "<VUELOS>":      [['"TIPO"', '"DE"', '"VUELO"', '":"', '<TIPOV>', '<TRAMO>']],
      "<TIPOV>":       [['"DIRECTO"'], ['"CON"', '"ESCALA"']],
      "<TRAMO>":       [['"TRAMO"', 'ENTERO', '<VUELO>', '<RUTA>', '<DIA>', '<SALIDA>', '<ABORDAJE>', '<PUERTA>', '<ASIENTO>']],
      "<VUELO>":       [['"VUELO"', '":"', 'CADENA']],
      "<RUTA>":        [['"ORIGEN"', '":"', 'CADENA', '"-"', '"DESTINO"', '":"', 'CADENA']],
      "<DIA>":         [['"FECHA"', '":"', 'FECHA']],
      "<SALIDA>":      [['"SALIDA"', '":"', 'HORA']],
      "<ABORDAJE>":    [['"ABORDAJE"', '":"', 'HORA']],
      "<PUERTA>":      [['"PUERTA"', '":"', 'CADENA']],
      "<ASIENTO>":     [['"ASIENTO"', '":"', 'CADENA']],
      "<GRUPO>":       [['"GRUPO"', '":"', 'ENTERO']],
      "<BARRAS>":      [['"CÓDIGO"', '"DE"', '"BARRAS"']]
    }
  };
  const esNT = x => x[0] === "<";

  // Conjuntos PRIMEROS (FIRST) de cada no terminal (la gramática no tiene producciones vacías)
  const PRIMEROS = (function () {
    const P = GRAMATICA.producciones, F = {};
    Object.keys(P).forEach(n => { F[n] = new Set(); });
    let cambio = true;
    while (cambio) {
      cambio = false;
      Object.keys(P).forEach(n => P[n].forEach(alt => {
        const x = alt[0];
        (esNT(x) ? [...F[x]] : [x]).forEach(t => { if (!F[n].has(t)) { F[n].add(t); cambio = true; } });
      }));
    }
    const out = {};
    Object.keys(F).forEach(n => { out[n] = [...F[n]]; });
    return out;
  })();
  const primerosDe = x => (esNT(x) ? PRIMEROS[x] : [x]);

  function coincideTerm(sim, tok) {
    if (!tok) return false;
    if (sim[0] === '"') return ["PR", "DOS_PUNTOS", "GUION"].includes(tok.tipo) && tok.lexema === sim.slice(1, -1);
    if (sim.endsWith("+")) return tok.tipo === sim.slice(0, -1);
    return tok.tipo === sim;
  }
  const verTerm = sim => (sim[0] === '"' ? "“" + sim.slice(1, -1) + "”" : sim);
  const verTok = tok => (tok ? "“" + tok.lexema + "” (" + tok.tipo + ")" : "el fin de la entrada");

  // Analizador descendente recursivo: una función (parseNT) por no terminal
  function analizarGramatica(tokens) {
    let i = 0;
    function fallo(nt, esperado) {
      const tok = tokens[i];
      const esp = [...new Set(esperado)].map(verTerm).join(" o ");
      return {
        n: i + 1, tok, nt, esperado,
        msg: "Error sintáctico en el token #" + (i + 1) + " (dentro de " + nt + "): se esperaba " + esp + " y se encontró " + verTok(tok)
      };
    }
    function parseNT(nt) {
      const alts = GRAMATICA.producciones[nt];
      const alt = alts.find(a => primerosDe(a[0]).some(f => coincideTerm(f, tokens[i])));
      if (!alt) throw fallo(nt, PRIMEROS[nt]);
      const nodo = { nt, hijos: [] };
      alt.forEach(sim => {
        if (esNT(sim)) { nodo.hijos.push(parseNT(sim)); return; }
        if (sim.endsWith("+")) {
          const tipo = sim.slice(0, -1), inicio = i, repetidos = [];
          while (tokens[i] && tokens[i].tipo === tipo) { repetidos.push({ tok: tokens[i] }); i++; }
          if (i === inicio) throw fallo(nt, [sim]);
          nodo.hijos.push(...repetidos);
          return;
        }
        if (!coincideTerm(sim, tokens[i])) throw fallo(nt, [sim]);
        nodo.hijos.push({ tok: tokens[i] });
        i++;
      });
      return nodo;
    }
    try {
      const arbol = parseNT(GRAMATICA.inicial);
      if (i < tokens.length) throw fallo(GRAMATICA.inicial, ["el fin de la entrada"]);
      return { ok: true, arbol, error: null };
    } catch (e) {
      if (e && e.msg) return { ok: false, arbol: null, error: e };
      throw e;
    }
  }

  function arbolTexto(raiz) {
    const out = [];
    (function dibujar(n, prefijo, ultimo, esRaiz) {
      out.push(prefijo + (esRaiz ? "" : ultimo ? "└─ " : "├─ ") + (n.nt ? n.nt : n.tok.tipo + " “" + n.tok.lexema + "”"));
      if (n.hijos) n.hijos.forEach((h, k) => dibujar(h, prefijo + (esRaiz ? "" : ultimo ? "   " : "│  "), k === n.hijos.length - 1, false));
    })(raiz, "", true, true);
    return out.join("\n");
  }

  // Para probar desde la consola: PaseAir.validarLexico({...}), PaseAir.validarSintactico({...})
  window.PaseAir = { validarLexico, validarFormato, validarSintactico, construirSecuencia, construirTokens, analizarGramatica, correrAFD, AFD, GRAMATICA, PRIMEROS, REGLAS, REGLAS_FMT, REGLAS_SIN, CAMPOS };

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

  function crearLista(ol, reglas, prefijo) {
    reglas.forEach(r => {
      const li = document.createElement("li");
      li.id = prefijo + r.id;
      li.innerHTML = '<span class="clave">' + r.id.toUpperCase() + '</span><span class="desc">' + r.desc +
                     '</span><span class="est">pendiente</span><span class="msg"></span>';
      ol.appendChild(li);
    });
  }
  crearLista($("lista-reglas"), REGLAS, "rule-badge-");
  crearLista($("lista-formato"), REGLAS_FMT, "fmt-badge-");
  crearLista($("lista-gramatica"), REGLAS_GR, "gr-badge-");
  crearLista($("lista-sintactico"), REGLAS_SIN, "sin-badge-");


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
    if (res.omitido || res.lexico) estado = "";   // los errores léxicos solo se ven abajo (análisis léxico y tabla de símbolos)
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

    // Lo léxico (tipo) se ve al escribir; el formato (R1–R15) lo corrige el
    // sintáctico, así que solo aparece después de "Validar sintáctico".
    const fmt = resSin ? resSin.formato : null;
    CAMPOS.forEach(c => {
      let res = lex.campos[c.id];
      if (!res.ok) res = { ok: false, lexico: true };
      else if (fmt) {
        res = fmt.campos[c.id];
        // R14 se muestra en el campo de abordaje cuando las dos horas ya tienen buen formato
        const cruce = CRUCES.find(x => x.abo === c.id);
        if (cruce && res.ok && !res.omitido && !fmt.campos[cruce.id].ok &&
            RE.hora.test(state[cruce.sal]) && RE.hora.test(state[c.id])) {
          res = fmt.campos[cruce.id];
        }
      }
      pintarCampo(c.id, res);
    });

    let cumplidas = 0;
    REGLAS.forEach(r => {
      const g = lex.reglas[r.id];
      const li = $("rule-badge-" + r.id);
      if (g.ok) { cumplidas++; pintarItem(li, "ok", "cumple", ""); return; }
      const visible = lexIntentado || g.fallas.some(f => errorVisible(f.campo));
      pintarItem(li, visible ? "error" : "", visible ? "no cumple" : "pendiente", g.msg);
    });
    $("accordion-counter").textContent = cumplidas + " de " + REGLAS.length;

    pintarTokens();
    pintarSintactico();

    $("btn-sintactico").disabled = !lexOk;
    $("btn-generate").disabled = !sinOk;

    pintarBoleto();
  }

  function pintarSintactico() {
    let cumplidas = 0;
    REGLAS_FMT.forEach(r => {
      const li = $("fmt-badge-" + r.id);
      if (!resSin) { pintarItem(li, "", "pendiente", ""); return; }
      const g = resSin.formato.reglas[r.id];
      if (g.ok) { cumplidas++; pintarItem(li, "ok", "cumple", ""); }
      else pintarItem(li, "error", "no cumple", g.msg);
    });
    REGLAS_SIN.forEach(r => {
      const li = $("sin-badge-" + r.id);
      if (!resSin) { pintarItem(li, "", "pendiente", ""); return; }
      const x = resSin.reglas[r.id];
      if (x.ok) cumplidas++;
      if (x.na) pintarItem(li, "na", "no aplica", "");
      else if (x.ok) pintarItem(li, "ok", "cumple", "");
      else pintarItem(li, "error", "no cumple", x.msg);
    });
    const liG = $("gr-badge-g1");
    if (!resSin) pintarItem(liG, "", "pendiente", "");
    else if (resSin.gramatica.ok) { cumplidas++; pintarItem(liG, "ok", "cumple", ""); }
    else pintarItem(liG, "error", "no cumple", resSin.gramatica.error.msg);
    const arbolOk = !!resSin && resSin.gramatica.ok;
    $("arbol-wrap").hidden = !arbolOk;
    if (arbolOk) $("arbol").textContent = arbolTexto(resSin.gramatica.arbol);
    const total = REGLAS_FMT.length + REGLAS_SIN.length + REGLAS_GR.length;
    $("contador-sintactico").textContent = resSin ? cumplidas + " de " + total + " reglas" : "";
    pintarErrores();
    $("secuencia-wrap").hidden = !resSin;
    if (resSin) {
      $("secuencia").textContent = resSin.secuencia
        .map(x => (x.grupo === "t1" || x.grupo === "t2") && x.etq !== "TRAMO" ? "   " + x.texto : x.texto)
        .join("\n")
        .replace(/\n   -\n   /g, " - ");   // ORIGEN: TLC - DESTINO: CUN en una línea
    }
  }

  /* ---------- salida del léxico: tabla de símbolos ---------- */
  const esc = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const verLexema = l => (l === "" ? '<span class="tenue">(vacío)</span>' : esc(l));

  function pintarTokens() {
    const panel = $("panel-tokens");
    const ver = lexIntentado;           // aparece al dar clic en "Validar léxico"
    panel.hidden = !ver;
    if (!ver) return;
    const toks = construirTokens(state);
    const malos = toks.filter(t => t.tipo === "ERROR").length;
    $("contador-tokens").textContent = toks.length + " lexemas" + (malos ? ", " + malos + " con error" : "");
    $("tabla-tokens").querySelector("tbody").innerHTML = toks.map(t =>
      '<tr' + (t.tipo === "ERROR" ? ' class="fila-error"' : "") + '><td>' + t.n + '</td><td class="lexema">' + verLexema(t.lexema) +
      '</td><td>' + t.tipo + (t.msg ? '<div class="detalle">' + esc(t.msg) + '</div>' : "") +
      '</td><td>' + t.ren + '</td><td>' + t.col + '</td></tr>').join("");
    $("entrada").innerHTML = toks.lineas.map((l, i) =>
      '<span class="num">' + (i + 1) + '</span>' + (l === "" ? "" : esc(l))).join("\n");
  }

  /* ---------- salida del sintáctico: tabla de errores ---------- */
  function pintarErrores() {
    const caja = $("salida-sintactico");
    caja.hidden = !resSin;
    $("nota-sintactico").hidden = !!resSin;
    if (!resSin) return;
    const errs = resSin.errores;
    $("sin-errores").hidden = errs.length > 0;
    $("tabla-errores").hidden = errs.length === 0;
    $("contador-errores").textContent = errs.length ? errs.length + (errs.length === 1 ? " error" : " errores") : "sin errores";
    $("tabla-errores").querySelector("tbody").innerHTML = errs.map((e, i) =>
      '<tr><td>' + (i + 1) + '</td><td>' + (e.tok ? e.tok.ren : "—") + '</td><td>' + (e.tok ? e.tok.col : "—") +
      '</td><td class="lexema">' + (e.tok || e.lexema ? verLexema(e.lexema) : "—") + '</td><td>' + (e.tok ? e.tok.tipo : "—") +
      '</td><td>' + esc(e.esperado) + (e.detalle ? '<div class="detalle">' + esc(e.detalle) + '</div>' : "") +
      '</td><td>' + e.regla + '</td></tr>').join("");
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

    $("barcode-placeholder").hidden = generado;
    $("barcode-container").hidden = !generado;

    if (generado) {
      let bcbp = "M1" + state.pax.padEnd(20, " ").slice(0, 20) + " E" + state.pnr +
                 " " + state.t1orig + state.t1dest + state.t1vuelo + " " + state.t1asiento;
      $("barcode-svg").innerHTML = codigoBarras(bcbp);
      $("barcode-legend").textContent = bcbp.replace(/\s+/g, " ");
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
    t1num: "1", t1vuelo: "AT1205", t1orig: "TLC", t1dest: "CUN", t1fecha: verFecha(new Date(Date.now() + 7 * 864e5)),   // una semana después de hoy
    t1sal: "14:30", t1abo: "13:50", t1puerta: "A12", t1asiento: "14C", grupo: "2"
  };
  const PRUEBA_ESCALA = Object.assign({}, PRUEBA_DIRECTO, { tipo: "CON ESCALA" });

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
      $("panel-tokens").scrollIntoView({ behavior: "smooth", block: "start" });
      mensaje("Léxico correcto: todos los datos son del tipo esperado. Revisa la tabla de símbolos abajo y después da clic en <b>Validar sintáctico</b>.", "ok");
      $("btn-sintactico").focus();
    } else {
      const malas = REGLAS.filter(r => !lex.reglas[r.id].ok).length;
      mensaje(malas + (malas === 1 ? " regla léxica no se cumple" : " reglas léxicas no se cumplen") + ". Revisa abajo el análisis léxico y la tabla de símbolos (los lexemas con error aparecen como ERROR).", "error");
      $("lista-reglas").scrollIntoView({ behavior: "smooth", block: "start" });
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
      mensaje("Sintáctico correcto, no hay errores. Ya puedes dar clic en <b>Generar pase</b>.", "ok");
      $("btn-generate").focus();
    } else {
      const n = resSin.errores.length;
      mensaje((n === 1 ? "Se encontró 1 error sintáctico" : "Se encontraron " + n + " errores sintácticos") + ". Revisa la tabla de errores.", "error");
      $("salida-sintactico").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  // PASO 3: generar (solo si el sintáctico ya pasó)
  $("btn-generate").addEventListener("click", () => {
    if (!sinOk) return;
    generado = true;
    render();
    mensaje("Pase de abordar generado.", "ok");
    if (window.innerWidth <= 960) $("boarding-pass-card").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  render();
})();
