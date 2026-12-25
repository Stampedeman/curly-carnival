// Simulación de la cafetería. No dibuja nada: escena.js lee este estado y ui.js llama a sus acciones.
const crearMotor = (D) => {
  const COLS = [230, 470, 710, 950], FILAS = [350, 525, 700];
  const PASILLOS = [110, 350, 590, 830, 1070];       // corredores verticales
  const MESAS = FILAS.flatMap(y => COLS.map(x => ({ x, y })));
  // las primeras mesas quedan al centro, cerca de la entrada
  const ORDEN = [5, 6, 1, 2, 4, 7, 9, 10, 0, 3, 8, 11];
  const MAQ = [430, 580, 280, 730, 130];             // x de cada cafetera
  const FRENTE = 238, DETRAS = 95, PUERTA = 590, FILA_Y = 885;
  const PER = Object.fromEntries(D.personal.map(p => [p.id, p]));
  const LOC = Object.fromEntries(D.local.map(p => [p.id, p]));
  const REC = Object.fromEntries(D.recetas.map(p => [p.id, p]));
  const ESP = Object.fromEntries(D.especies.map(p => [p.id, p]));
  const az = (a, b) => a + Math.random() * (b - a);
  const elige = l => l[Math.floor(Math.random() * l.length)];

  const nuevo = () => ({
    v: 1, plata: 0, corrida: 0, total: 0, servidos: 0, ritmo: 0, insumos: 20,
    recetas: { cafe: 1 }, personal: Object.fromEntries(D.personal.map(p => [p.id, 0])), nivel: {},
    local: Object.fromEntries(D.local.map(p => [p.id, p.ini])), estilo: 0, decor: {}, suc: {}, album: {},
    estrellas: 0, gastadas: 0, ventajas: {}, meta: 0, eras: 0, monopolio: false,
    auto: { recetas: true, personal: true, local: true, mundo: true },
    ajustes: { sonido: true, musica: true, nombre: 'Café Polar' }, hora: Date.now(), jugado: 0
  });

  const G = { s: nuevo(), ev: [], MESAS, MAQ, ORDEN, PUERTA };
  const ev = (t, o) => { if (G.ev.length < 200) G.ev.push({ t, ...o }); };

  // ---------- economía ----------
  const hito = n => 2 ** D.hitos.filter(h => n >= h).length;
  const nivel = id => G.s.nivel[id] || 0;
  G.corazones = id => D.album.filter(a => (G.s.album[id] || 0) >= a).length;
  G.mult = () => {
    const s = G.s;
    let m = 2 ** s.estilo * (1 + .15 * Object.keys(s.decor).length) * (1 + .05 * s.estrellas);
    m *= 1 + .02 * D.especies.reduce((a, e) => a + G.corazones(e.id), 0);
    return m * (G.fiebre > 0 ? 3 : 1);
  };
  G.fama = () => 1.15 ** Object.keys(G.s.suc).length;
  G.propina = () => (G.s.personal.musico ? 1.2 + .04 * nivel('musico') : 1) * (1 - .04 * Math.min(5, G.charcos.length));
  G.precio = id => { const n = G.s.recetas[id] || 0; return REC[id].precio * n * hito(n) * G.mult() * G.fama(); };
  const pesos = () => D.recetas.filter(r => G.s.recetas[r.id]).map((r, i) => [r.id, 1.7 ** i]);
  G.precioMedio = () => { const p = pesos(), t = p.reduce((a, x) => a + x[1], 0); return p.reduce((a, [id, w]) => a + G.precio(id) * w, 0) / t; };
  const sorteaReceta = () => { const p = pesos(); let r = Math.random() * p.reduce((a, x) => a + x[1], 0); for (const [id, w] of p) if ((r -= w) <= 0) return id; return p[0][0]; };

  const gana = (n, normal = true) => { const s = G.s; s.plata += n; s.corrida += n; s.total += n; if (normal) G.seg += n; };
  G.sucGana = (id) => {
    const b = G.s.suc[id]; if (!b) return 0;
    const i = D.regiones.findIndex(r => r.id === id), R = D.region;
    return R.costo * R.salto ** i / R.recupera * b.n * hito(b.n) * G.mult() / 2 ** G.s.estilo * 1.5 ** G.s.estilo;
  };
  G.ingreso = () => G.s.ritmo + D.regiones.reduce((a, r) => a + (G.s.suc[r.id]?.g ? G.sucGana(r.id) : 0), 0);
  G.cuota = id => Math.min(1, (G.s.suc[id]?.n || 0) / D.region.tope);
  G.cuotaMundo = () => D.regiones.reduce((a, r) => a + G.cuota(r.id), 0) / D.regiones.length;
  G.capInsumos = () => 20 + 20 * G.s.local.bodega;

  // Precio de una compra: { costo, n } o null si ya está al máximo. modo: 1, 10 o 'max'
  const serie = (base, r, n) => r === 1 ? base * n : base * (r ** n - 1) / (r - 1);
  const lote = (base, r, tope, modo) => {
    if (tope <= 0) return null;
    let n = modo === 'max' ? Math.max(1, Math.floor(Math.log(G.s.plata * (r - 1) / base + 1) / Math.log(r) + 1e-9)) : modo;
    n = Math.min(n, tope);
    return { costo: Math.ceil(serie(base, r, n)), n };
  };
  G.oferta = (tipo, id, modo = 1) => {
    const s = G.s;
    if (tipo === 'receta') { const n = s.recetas[id] || 0, r = REC[id]; return n ? lote(r.costo * D.crecReceta ** n, D.crecReceta, 400 - n, modo) : { costo: r.costo, n: 1 }; }
    if (tipo === 'personal') { const p = PER[id], n = s.personal[id]; return n < p.max ? { costo: Math.ceil(p.costo * p.crec ** n), n: 1 } : null; }
    if (tipo === 'nivel') { const p = PER[id], n = nivel(id); return s.personal[id] ? lote(p.costo * 1.5 * D.crecNivel ** n, D.crecNivel, D.nivelMax - n, modo) : null; }
    if (tipo === 'local') { const p = LOC[id], n = s.local[id]; return n < p.max ? { costo: Math.ceil(p.costo * p.crec ** (n - p.ini)), n: 1 } : null; }
    if (tipo === 'estilo') { const e = D.estilos[s.estilo + 1]; return e ? { costo: e.costo, n: 1 } : null; }
    if (tipo === 'decor') return s.decor[id] ? null : { costo: D.decor.find(d => d.id === id).costo, n: 1 };
    const i = D.regiones.findIndex(r => r.id === id), base = D.region.costo * D.region.salto ** i, b = s.suc[id];
    if (tipo === 'suc') { const n = b?.n || 0; return n ? lote(base * D.region.crec ** n, D.region.crec, 200 - n, modo) : { costo: base, n: 1 }; }
    if (tipo === 'gerenteSuc') return b && !b.g ? { costo: base * D.region.gerente, n: 1 } : null;
  };
  // Las regiones y recetas se abren en orden
  G.abierta = (tipo, id) => {
    const l = tipo === 'suc' ? D.regiones : D.recetas, t = tipo === 'suc' ? G.s.suc : G.s.recetas;
    const i = l.findIndex(x => x.id === id); return i === 0 || !!t[l[i - 1].id];
  };
  G.compra = (tipo, id, modo = 1) => {
    const s = G.s, o = G.oferta(tipo, id, modo);
    if (!o || s.plata < o.costo || ((tipo === 'suc' || tipo === 'receta') && !G.abierta(tipo, id))) return false;
    s.plata -= o.costo;
    if (tipo === 'receta') s.recetas[id] = (s.recetas[id] || 0) + o.n;
    if (tipo === 'personal') { s.personal[id]++; contrata(id, true); }
    if (tipo === 'nivel') s.nivel[id] = nivel(id) + o.n;
    if (tipo === 'local') { s.local[id]++; if (id === 'mesas') armaMesas(true); if (id === 'bodega') s.insumos += 10; }
    if (tipo === 'estilo') s.estilo++;
    if (tipo === 'decor') s.decor[id] = 1;
    if (tipo === 'suc') { const b = s.suc[id] ||= { n: 0, g: s.ventajas.expres ? 1 : 0, caja: 0 }; b.n += o.n; }
    if (tipo === 'gerenteSuc') { s.suc[id].g = 1; gana(s.suc[id].caja, false); s.suc[id].caja = 0; }
    ev('compra', { tipo, id });
    if (!s.monopolio && G.cuotaMundo() >= 1) { s.monopolio = true; ev('monopolio'); }
    return true;
  };
  G.cobraSuc = id => { const b = G.s.suc[id]; if (!b || b.caja < 1) return 0; const n = b.caja; b.caja = 0; gana(n, false); return n; };

  // La administradora compra lo más barato, sin gastar más de la mitad de la caja
  const administra = () => {
    const s = G.s, op = [];
    const pon = (t, id) => { const o = G.oferta(t, id); if (o) op.push([o.costo, t, id]); };
    if (s.auto.recetas) D.recetas.forEach(r => G.abierta('receta', r.id) && pon('receta', r.id));
    if (s.auto.personal) D.personal.forEach(p => { pon('personal', p.id); pon('nivel', p.id); });
    if (s.auto.local) { D.local.forEach(p => pon('local', p.id)); D.decor.forEach(d => pon('decor', d.id)); pon('estilo'); }
    if (s.auto.mundo) D.regiones.forEach(r => { if (G.abierta('suc', r.id)) { pon('suc', r.id); pon('gerenteSuc', r.id); } });
    op.sort((a, b) => a[0] - b[0]);
    if (op[0] && op[0][0] <= s.plata * .5) return G.compra(op[0][1], op[0][2]);
  };

  // ---------- estrellas (nueva era) ----------
  G.estrellasPor = () => { const c = G.s.corrida; return c < 1e8 ? 0 : Math.floor(5 * (c / 1e8) ** .2); };
  G.nuevaEra = () => {
    const n = G.estrellasPor(); if (!n) return false;
    const v = G.s, s = nuevo();
    for (const k of ['total', 'servidos', 'album', 'gastadas', 'ventajas', 'meta', 'monopolio', 'auto', 'ajustes', 'jugado']) s[k] = v[k];
    s.estrellas = v.estrellas + n; s.eras = v.eras + 1;
    if (s.ventajas.fiel) { s.personal.mesero = 1; s.personal.barista = 1; }
    G.carga(s); ev('era', { n }); return n;
  };
  G.compraVentaja = id => {
    const p = D.ventajas.find(x => x.id === id), s = G.s;
    if (s.ventajas[id] || s.estrellas - s.gastadas < p.costo) return false;
    s.gastadas += p.costo; s.ventajas[id] = 1; ev('compra', { tipo: 'ventaja' }); return true;
  };

  // ---------- metas ----------
  G.metaInfo = () => { const m = D.metas[G.s.meta]; return m && { txt: m.txt, va: Math.min(m.meta, m.de(G.s)), meta: m.meta, premio: Math.max(m.premio, G.ingreso() * 30) }; };
  G.cobraMeta = () => { const m = G.metaInfo(); if (!m || m.va < m.meta) return 0; G.s.meta++; gana(m.premio, false); ev('meta', { n: m.premio }); return m.premio; };

  // ---------- movimiento ----------
  // Camina en ángulos rectos por los pasillos, así nadie atraviesa mesas.
  const ruta = (a, b) => {
    if (Math.abs(a.y - b.y) < 14) return [{ x: b.x, y: b.y }];
    const fuera = a.y > 800 || b.y > 800;
    const c = fuera ? PUERTA : PASILLOS.reduce((m, p) => { const d = Math.abs(a.x - p) + Math.abs(p - b.x); return d < m[1] ? [p, d] : m; }, [0, 1e9])[0];
    if (fuera && a.y <= 800 && Math.abs(a.x - c) > 200) { // sale al pasillo de abajo antes de cruzar
      const p = PASILLOS.reduce((m, q) => Math.abs(a.x - q) < Math.abs(a.x - m) ? q : m);
      return [{ x: p, y: a.y }, { x: p, y: 762 }, { x: c, y: 762 }, { x: c, y: b.y }, { x: b.x, y: b.y }];
    }
    if (fuera && b.y <= 800 && Math.abs(b.x - c) > 200) {
      const p = PASILLOS.reduce((m, q) => { const d = Math.abs(b.x - q) + Math.abs(q - c) * .1; return d < m[1] ? [q, d] : m; }, [0, 1e9])[0];
      return [{ x: c, y: a.y }, { x: c, y: 762 }, { x: p, y: 762 }, { x: p, y: b.y }, { x: b.x, y: b.y }];
    }
    return [{ x: c, y: a.y }, { x: c, y: b.y }, { x: b.x, y: b.y }];
  };
  const anda = (o, v, dt) => {
    let q = v * dt; o.anda = false;
    while (o.path.length && q > 0) {
      const p = o.path[0], dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 2) o.cara = Math.sign(dx);
      if (d <= q) { o.x = p.x; o.y = p.y; o.path.shift(); q -= d; } else { o.x += dx / d * q; o.y += dy / d * q; q = 0; }
      o.anda = true;
    }
    if (o.anda) o.paso = (o.paso || 0) + dt * v / 26;
    return !o.path.length;
  };

  // ---------- equipo ----------
  const casa = (rol, i) => ({
    jugador: [700, 640], mesero: [PASILLOS[[2, 1, 3, 0, 4, 2][i]] + 25, 290], barista: [MAQ[i % 5] + 42, DETRAS], limpieza: [[1130, 1190, 1250][i], 300],
    cajero: [925, DETRAS], admin: [1240, 520], gerente: [1190, 640], musico: [80, 606], botarga: [430, 905], fotografa: [1130, 905]
  }[rol] || [0, 0]);
  const contrata = (rol, nuevo) => {
    if (rol === 'proveedor') return;
    const i = G.equipo.filter(a => a.rol === rol).length, [x, y] = casa(rol, i);
    const a = { rol, i, x, y, path: [], pasos: [], cara: 1, trabajo: null, animo: 0, paso: 0 };
    if (nuevo && rol !== 'barista' && rol !== 'cajero' && y < 800) { a.x = PUERTA; a.y = FILA_Y; a.path = ruta(a, { x, y }); }
    G.equipo.push(a); return a;
  };
  const armaMesas = () => { while (G.mesas.length < G.s.local.mesas) { const p = MESAS[ORDEN[G.mesas.length]]; G.mesas.push({ ...p, cliente: null, sucia: false, monedas: 0, n: G.mesas.length }); } };

  G.carga = s => {
    const b = nuevo();
    G.s = { ...b, ...s };
    for (const k of ['personal', 'local', 'auto', 'ajustes']) G.s[k] = { ...b[k], ...(s?.[k] || {}) };
    Object.assign(G, { mesas: [], clientes: [], pedidos: [], charcos: [], equipo: [], cola: [], trineo: null, regalo: null, fiebre: 0, estampida: 0, seg: 0, tSeg: 0, tCliente: .3, tRegalo: 50, tVip: 60, tAdmin: 3, tCaja: 0, avisoInsumos: 0 });
    G.jugador = contrata('jugador');
    for (const p of D.personal) for (let i = 0; i < G.s.personal[p.id]; i++) contrata(p.id);
    armaMesas();
  };

  const rapidez = a => {
    const s = G.s;
    if (a.rol === 'jugador') return (1 + .15 * s.local.patines) * (s.ventajas.plumas ? 1.5 : 1);
    return (1 + .1 * nivel(a.rol)) * (s.personal.gerente ? 1.25 + .03 * nivel('gerente') : 1) * (a.animo > 0 ? 1.6 : 1);
  };
  const veloc = a => (a.rol === 'jugador' ? 400 : 165) * rapidez(a) ** .8;
  const cerca = (a, l) => l.reduce((m, o) => { const d = Math.abs(a.x - o.x) + Math.abs(a.y - o.y); return d < m[1] ? [o, d] : m; }, [null, 1e9])[0];
  const lado = m => ({ x: m.x + 62, y: m.y + 46 });
  const maqLibre = () => { for (let i = 0; i < G.s.local.maquinas; i++) if (!G.pedidos.some(p => p.maq === i && p.estado === 'prepara')) return i; return -1; };

  const da = (a, trabajo, obj, pasos) => { if (obj) obj.de = a; a.trabajo = trabajo; a.obj = obj; a.pasos = pasos; a.path = []; a.t = null; };
  const tareas = {
    pedir: (a, c) => da(a, 'pedir', c, [{ ...lado(c.mesa), t: .5, fn() { c.de = null; if (c.estado !== 'pide') return; c.estado = 'espera'; G.pedidos.push({ c, receta: c.receta, estado: 'fila', x: 0, y: 0 }); ev('pedido', c); } }]),
    llevar: (a, p) => da(a, 'llevar', p, [
      { x: p.x, y: FRENTE, t: .15, fn() { p.estado = 'mano'; a.lleva = p.receta; } },
      { ...lado(p.c.mesa), t: .25, fn() { a.lleva = null; quita(G.pedidos, p); const c = p.c; if (c.estado === 'espera') { c.estado = 'come'; c.t = 4.5; ev('servido', c); } } }]),
    preparar: (a, p) => {
      const i = maqLibre(), s = G.s; if (i < 0 || s.insumos < 1) return;
      s.insumos--; p.maq = i; p.estado = 'prepara'; p.x = MAQ[i] + 40; p.av = 0;
      da(a, 'preparar', p, [{ x: MAQ[i] + 42, y: a.rol === 'jugador' ? FRENTE : DETRAS, t: (a.rol === 'jugador' ? 1.4 : 3.6) / (1 + .15 * s.local.turbo), av: p, fn() { p.estado = 'listo'; p.de = null; ev('listo', { x: p.x, y: 150 }); } }]);
    },
    limpiar: (a, m) => da(a, 'limpiar', m, [{ ...lado(m), t: a.rol === 'jugador' ? .5 : 1.3, av: m, fn() { m.de = null; m.sucia = false; m.av = 0; ev('limpio', m); } }]),
    secar: (a, h) => da(a, 'secar', h, [{ x: h.x + 30, y: h.y, t: a.rol === 'jugador' ? .5 : 1.2, fn() { quita(G.charcos, h); ev('limpio', h); } }]),
    descargar: a => da(a, 'descargar', G.trineo, [{ x: 1290, y: 300, t: .5, fn: descarga }])
  };
  const quita = (l, o) => { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); };
  const busca = a => {
    if (a.rol === 'mesero') {
      const l = cerca(a, G.pedidos.filter(p => p.estado === 'listo' && !p.de).map(p => p)); if (l) return tareas.llevar(a, l);
      const c = cerca(a, G.clientes.filter(c => c.estado === 'pide' && !c.de)); if (c) return tareas.pedir(a, c);
    }
    if (a.rol === 'barista') { const p = G.pedidos.find(p => p.estado === 'fila' && !p.de); if (p) return tareas.preparar(a, p); }
    if (a.rol === 'limpieza') {
      const m = cerca(a, G.mesas.filter(m => m.sucia && !m.de)); if (m) return tareas.limpiar(a, m);
      const h = cerca(a, G.charcos.filter(h => !h.de)); if (h) return tareas.secar(a, h);
    }
    if (a.rol === 'jugador') while (G.cola.length) { const [t, o] = G.cola.shift(); if (vale(t, o)) { tareas[t](a, o); if (a.pasos.length) return; } }
  };
  const vale = (t, o) => t === 'pedir' ? o.estado === 'pide' && !o.de : t === 'llevar' ? o.estado === 'listo' && !o.de : t === 'preparar' ? o.estado === 'fila' && !o.de
    : t === 'limpiar' ? o.sucia && !o.de : t === 'secar' ? G.charcos.includes(o) && !o.de : G.trineo?.estado === 'espera' && !G.trineo.de;

  // El jugador toca algo: su pingüino lo pone en la lista. Devuelve false si no aplica.
  G.manda = (t, o) => {
    if (!vale(t, o)) return false;
    if (t === 'preparar' && G.s.insumos < 1) { ev('sinInsumos'); return false; }
    if (!G.cola.some(q => q[1] === o && q[0] === t)) { if (G.cola.length > 7) G.cola.shift(); G.cola.push([t, o]); }
    return true;
  };
  G.irA = (x, y) => { const j = G.jugador; if (j.pasos.length || G.cola.length) return; j.path = ruta(j, { x, y }); };
  G.urgente = () => {
    const m = G.mesas.find(m => m.monedas); if (m && !G.s.personal.cajero) return G.cobraMesa(m);
    if (G.trineo?.estado === 'espera' && !G.s.personal.proveedor) return G.manda('descargar', G.trineo);
    if (G.s.insumos < 1) return G.llama();
    const l = [['llevar', G.pedidos], ['preparar', G.pedidos], ['pedir', G.clientes], ['limpiar', G.mesas], ['secar', G.charcos]];
    for (const [t, os] of l) for (const o of os) if (vale(t, o) && !G.cola.some(q => q[1] === o)) return G.manda(t, o);
  };

  G.cobraMesa = m => { if (!m.monedas) return 0; const n = m.monedas; m.monedas = 0; gana(n); ev('moneda', { x: m.x, y: m.y - 40, n }); return n; };
  G.caricia = c => {
    c.feliz = 1.6; if (c.mimo > 0) { ev('corazon', c); return 0; }
    c.mimo = 8; const n = Math.max(1, G.precioMedio() * .06 * (G.s.ventajas.propina ? 5 : 1)); gana(n); c.pac = Math.min(1, c.pac + .25); ev('mimo', { x: c.x, y: c.y - 90, n }); return n;
  };
  G.anima = a => { a.animo = 8; a.feliz = 1.6; ev('corazon', a); };

  // ---------- insumos ----------
  G.llama = () => { if (G.trineo || G.s.insumos >= G.capInsumos()) return false; G.trineo = { x: 2150, y: 292, estado: 'llega', t: 0 }; ev('llama'); return true; };
  const descarga = () => {
    const s = G.s, falta = G.capInsumos() - s.insumos, costo = Math.floor(Math.min(s.plata * .3, falta * G.precioMedio() * .05));
    s.plata -= costo; s.insumos = G.capInsumos(); if (G.trineo) { G.trineo.estado = 'sale'; G.trineo.de = null; } ev('insumos', { x: 1290, y: 240, n: costo });
  };

  // ---------- regalo ----------
  G.abreRegalo = () => {
    const r = G.regalo; if (!r) return; G.regalo = null;
    const k = Math.random();
    if (k < .5) { const n = Math.max(25, G.ingreso() * 90); gana(n, false); ev('regalo', { x: r.x, y: r.y, txt: 'plata', n }); }
    else if (k < .8) { G.fiebre = 30; ev('regalo', { x: r.x, y: r.y, txt: 'fiebre' }); }
    else { G.estampida = 10; ev('regalo', { x: r.x, y: r.y, txt: 'estampida' }); }
  };

  // ---------- clientes ----------
  const llega = () => {
    const l = G.clientes.filter(c => c.estado === 'cola').length; if (l >= 6) return;
    const s = G.s, ops = D.especies.filter(e => s.servidos >= e.desde), vip = G.tVip <= 0; if (vip) G.tVip = az(70, 110) / (s.personal.fotografa ? 2 + .1 * nivel('fotografa') : 1);
    const lado = Math.random() < .5 ? -1 : 1;
    const c = { esp: elige(ops).id, x: PUERTA + lado * 900, y: 930, path: [], cara: 1, estado: 'cola', pac: 1, vip, mimo: 0, t: 0 };
    G.clientes.push(c); return c;
  };
  const seVa = (c, triste) => { c.estado = 'sale'; if (c.mesa) c.mesa.cliente = null; const l = Math.random() < .5 ? -1 : 1; c.path = [...ruta(c, { x: PUERTA, y: 915 }), { x: PUERTA + l * 1000, y: 945 }]; c.triste = triste; if (triste) ev('triste', c); };

  const pasoClientes = dt => {
    const s = G.s; let nCola = 0;
    for (const c of [...G.clientes]) {
      c.mimo -= dt; c.feliz = (c.feliz || 0) - dt;
      if (c.estado === 'cola') {
        const i = nCola++, px = PUERTA + i * 82;
        c.path = [{ x: px, y: FILA_Y }]; const ya = anda(c, 210, dt);
        c.pac -= dt / 70;
        const m = i === 0 && Math.abs(c.x - PUERTA) < 130 && G.mesas.find(m => !m.cliente && !m.sucia);
        if (m) {
          c.estado = 'entra'; c.mesa = m; m.cliente = c; c.pac = 1; nCola--; c.path = ruta(c, { x: m.x, y: m.y - 14 });
          if (Math.random() < .13 && G.charcos.length < 6) { const p = c.path[Math.min(1, c.path.length - 1)]; G.charcos.push({ x: p.x + az(-20, 20), y: Math.min(760, Math.max(280, p.y + az(0, 60))), t: 0 }); }
        } else if (c.pac <= 0) seVa(c, true);
      } else if (c.estado === 'entra') { if (anda(c, 210, dt)) { c.estado = 'piensa'; c.t = 1; c.cara = 1; } }
      else if (c.estado === 'piensa') { if ((c.t -= dt) <= 0) { c.estado = 'pide'; c.receta = sorteaReceta(); } }
      else if (c.estado === 'pide' || c.estado === 'espera') {
        c.pac -= dt / 80;
        if (c.pac <= 0 && !c.de && !G.pedidos.some(p => p.c === c && p.estado !== 'fila')) { G.pedidos = G.pedidos.filter(p => p.c !== c); seVa(c, true); }
      } else if (c.estado === 'come') {
        if ((c.t -= dt) <= 0) {
          const n = Math.max(1, Math.round(G.precio(c.receta) * ESP[c.esp].paga * G.propina() * (c.vip ? 12 : 1) * (.9 + .2 * c.pac)));
          c.mesa.monedas += n; c.mesa.sucia = true; s.servidos++; s.album[c.esp] = (s.album[c.esp] || 0) + 1;
          if (s.album[c.esp] === 1) ev('album', { id: c.esp });
          c.feliz = 2; ev('paga', { x: c.x, y: c.y - 70 }); seVa(c);
        }
      } else if (c.estado === 'sale' && anda(c, 230, dt)) quita(G.clientes, c);
    }
  };

  const pasoEquipo = dt => {
    for (const a of G.equipo) {
      a.animo -= dt; a.feliz = (a.feliz || 0) - dt;
      if (!a.pasos.length) { a.trabajo = null; a.obj = null; busca(a); }
      const p = a.pasos[0];
      if (p) {
        if (a.t == null) { a.path = ruta(a, p); a.t = p.t; a.t0 = p.t; }
        if (anda(a, veloc(a), dt)) { a.obra = true; a.t -= dt * rapidez(a); if (p.av) p.av.av = 1 - Math.max(0, a.t) / a.t0; if (a.t <= 0) { a.pasos.shift(); a.t = null; a.obra = false; p.fn(); } } else a.obra = false;
      } else {
        a.obra = false;
        if (a.rol !== 'jugador' && !a.path.length) { const [x, y] = casa(a.rol, a.i); if (Math.hypot(a.x - x, a.y - y) > 6) a.path = ruta(a, { x, y }); }
        anda(a, veloc(a) * (a.rol === 'jugador' ? 1 : .7), dt);
      }
    }
  };

  G.paso = dt => {
    const s = G.s; s.jugado += dt;
    // llegada
    G.tVip -= dt; G.tCliente -= dt;
    if (G.tCliente <= 0) { llega(); G.tCliente = G.estampida-- > 0 ? .35 : az(.7, 1.3) * 6 / (1 + .32 * s.local.promo) / (s.personal.botarga ? 1.3 + .03 * nivel('botarga') : 1); if (G.estampida < 0) G.estampida = 0; }
    pasoClientes(dt); pasoEquipo(dt);
    if (s.personal.cajero && (G.tCaja -= dt) <= 0) { const m = G.mesas.find(m => m.monedas); if (m) { G.cobraMesa(m); G.tCaja = 1.4 / (1 + .15 * nivel('cajero')); } }
    // trineo
    const tr = G.trineo;
    if (tr) {
      const v = 520 * (1 + .1 * nivel('proveedor'));
      if (tr.estado === 'llega') { tr.x = Math.max(1530, tr.x - v * dt); if (tr.x === 1530) { tr.estado = 'espera'; tr.t = 1; ev('trineo'); } }
      else if (tr.estado === 'espera') { if (s.personal.proveedor && !tr.de && (tr.t -= dt) <= 0) descarga(); }
      else if ((tr.x += v * dt) > 2150) G.trineo = null;
    } else if (s.personal.proveedor && s.insumos < G.capInsumos() * .4) G.llama();
    if (s.insumos < 1 && !tr && (G.avisoInsumos -= dt) <= 0) { ev('sinInsumos'); G.avisoInsumos = 12; }
    // regalo
    if (G.regalo) { const r = G.regalo; r.x += dt * 115 * r.d; r.t += dt; r.y = 470 + Math.sin(r.t * 1.7) * 60; if (r.x < -200 || r.x > 1600) G.regalo = null; }
    else if ((G.tRegalo -= dt) <= 0) { const d = Math.random() < .5 ? 1 : -1; G.regalo = { x: d > 0 ? -150 : 1550, y: 470, d, t: 0 }; G.tRegalo = az(80, 140) / (s.ventajas.regalos ? 2 : 1); }
    G.fiebre = Math.max(0, G.fiebre - dt);
    // sucursales
    for (const r of D.regiones) { const b = s.suc[r.id]; if (!b) continue; const g = G.sucGana(r.id) * dt; if (b.g) gana(g, false); else b.caja = Math.min(b.caja + g, G.sucGana(r.id) * 300); }
    if (s.personal.admin && (G.tAdmin -= dt) <= 0) { administra(); G.tAdmin = 3 / (1 + .25 * nivel('admin')); }
    if ((G.tSeg += dt) >= 1) { s.ritmo += (G.seg / G.tSeg / (G.fiebre > 0 ? 3 : 1) - s.ritmo) * .04; G.seg = 0; G.tSeg = 0; }
  };

  G.automatizada = () => ['mesero', 'barista', 'limpieza', 'cajero', 'proveedor'].every(r => G.s.personal[r]);
  // Ganancias mientras el juego estuvo cerrado (hasta 12 horas)
  G.ausencia = seg => {
    const s = G.s, t = Math.min(seg, 12 * 3600); let cafe = 0, suc = 0;
    if (t < 5) return null;
    if (G.automatizada()) cafe = s.ritmo * t * (s.ventajas.siesta ? 1 : .5);
    for (const r of D.regiones) { const b = s.suc[r.id]; if (!b) continue; const g = G.sucGana(r.id); if (b.g) suc += g * t; else b.caja = Math.min(b.caja + g * t, g * 300); }
    gana(cafe + suc, false); return { t, cafe, suc };
  };

  G.carga(G.s);
  return G;
};
if (typeof module !== 'undefined') module.exports = crearMotor;
