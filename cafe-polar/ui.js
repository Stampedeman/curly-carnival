// Interfaz: marcadores, paneles, sonido, guardado y el ciclo principal.
{
  const $ = i => document.getElementById(i), D = DATOS, G = crearMotor(D), LLAVE = 'cafe-polar-1';
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const SUF = ['', ' K', ' M', ' B', ' T', ' Qa', ' Qi', ' Sx', ' Sp', ' Oc', ' No', ' Dc'].map(x => x.replace(' ', '\u00a0'));
  const num = n => { if (n < 1000) return n < 10 && n % 1 > .05 ? n.toFixed(1) : String(Math.floor(n)); const e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)), v = n / 1000 ** e; return (Math.floor(v * 100) / 100).toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + SUF[e]; };
  const dura = s => s < 60 ? `${Math.floor(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`;
  const img = (k, c = '') => `<img src="${Arte.url(k)}" alt="" class="${c}">`;
  const pct = v => (v * 100).toFixed(v > 0 && v < .1 ? 1 : 0) + '%';

  // ---------- guardado ----------
  let borrado = false;
  const guarda = () => { if (borrado) return; G.s.hora = Date.now(); try { localStorage.setItem(LLAVE, JSON.stringify(G.s)); } catch {} };
  const valida = s => s && s.v === 1 && Number.isFinite(s.plata) && s.recetas && s.personal && s.local && s.suc ? s : null;
  let previo = null; try { previo = valida(JSON.parse(localStorage.getItem(LLAVE))); } catch {}
  if (previo) G.carga(previo);

  // ---------- sonido ----------
  let au, vol;
  const nota = (f, d = .12, tipo = 'sine', v = .12, en = 0) => { if (!au) return; const o = au.createOscillator(), a = au.createGain(), t = au.currentTime + en; o.type = tipo; o.frequency.setValueAtTime(f, t); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(vol); o.start(t); o.stop(t + d + .02); };
  const SON = { toque: () => nota(520, .05, 'sine', .05), pop: () => { nota(660, .08); nota(880, .1, 'sine', .08, .05); }, moneda: () => { nota(988, .09, 'triangle', .1); nota(1319, .2, 'triangle', .1, .06); }, compra: () => [523, 659, 784].forEach((f, i) => nota(f, .14, 'triangle', .1, i * .06)), no: () => nota(196, .16, 'triangle', .1), listo: () => { nota(1047, .25, 'sine', .07); nota(1568, .3, 'sine', .04, .04); }, tel: () => [0, .1, .2, .3].forEach(e => nota(e * 10 % 2 ? 880 : 740, .09, 'square', .025, e)), fiesta: () => [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, .3, 'triangle', .12, i * .09)) };
  let ultima = 0; const suena = k => { if (!G.s.ajustes.sonido || !au) return; const a = performance.now(); if (k === 'moneda' && a - ultima < 110) return; if (k === 'moneda') ultima = a; SON[k]?.(); };
  addEventListener('pointerdown', () => { if (au) { if (au.state === 'suspended') au.resume(); return; } try { au = new AudioContext(); vol = au.createGain(); vol.gain.value = .8; vol.connect(au.destination); } catch {} }, true);
  const ESCALA = [392, 440, 523, 587, 659, 784, 880], ACORDES = [[131, 196, 330], [110, 165, 262], [87, 175, 262], [98, 147, 247]]; let compas = 0, mel = 3;
  setInterval(() => { if (!au || au.state !== 'running' || !G.s.ajustes.musica || document.hidden) return; const b = compas++ % 32; if (b % 8 === 0) ACORDES[b / 8].forEach((f, i) => nota(f, 1.9, 'sine', .035, i * .05)); if (b % 2 === 0 ? Math.random() < .7 : Math.random() < .2) { mel = Math.max(0, Math.min(6, mel + Math.floor(Math.random() * 5) - 2)); nota(ESCALA[mel], .7, 'triangle', .032); } }, 270);

  // ---------- avisos y diálogos ----------
  const aviso = s => { const a = $('avisos'); if ([...a.children].some(p => p.textContent === s)) return; const p = document.createElement('p'); p.textContent = s; a.append(p); if (a.children.length > 2) a.firstChild.remove(); setTimeout(() => p.remove(), 2600); };
  const dia = $('dialogo'); const dialogo = (icono, titulo, html, botones = [['Listo', '']]) => { dia.innerHTML = `${img(icono)}<h2>${titulo}</h2>${html}<div>${botones.map(([t, a], i) => `<button class="comprar ${i ? 'sec' : ''}" data-a="${a || 'cierraDialogo'}">${t}</button>`).join('')}</div>`; if (!dia.open) dia.showModal(); };
  const FRASES = {
    jugador: ['¡Hoy va a ser un gran día!', '¡Aquí mando yo!', 'Huele a café recién molido'], mesero: ['¡A la orden!', '¡Ya casi llego!', 'No tiré ninguna taza hoy'], barista: ['El secreto es la nieve fresca', '¡Sale otra tacita!'], limpieza: ['¡Rechinando de limpio!', 'Cuidado, está mojado'],
    cajero: ['¿Le doy su cambio en sardinas?', 'Todo cuadra, jefe'], proveedor: ['¡Entrega especial!', 'Mi trineo vuela'], admin: ['Las gráficas van para arriba', 'Yo me encargo de comprar'], gerente: ['¡Vamos, equipo!', 'Excelente servicio, como siempre'], musico: ['Esta la compuse para ti', '¿Alguna petición?'], botarga: ['¡Hace mucho calor aquí!', '¡Pasen, pasen!'], fotografa: ['¡Digan sardina!', 'Esa taza salió guapísima']
  };

  // ---------- acciones ----------
  let panel = null, modo = 1, region = D.regiones[0].id, seccion = 'album', apretado = false, cadena = null;
  const compra = (tipo, id, m = 1) => { if (G.compra(tipo, id, m)) { suena('compra'); refresca(true); return true; } const o = G.oferta(tipo, id, m); suena('no'); if (o) aviso(`Te faltan ${num(o.costo - G.s.plata)} pececitos`); return false; };
  const ui = { num, suena, aviso, compra, abre: p => abre(p, true), saluda: r => { const l = FRASES[r]; if (l) aviso(l[Math.floor(Math.random() * l.length)]); suena('pop'); } };
  const escena = crearEscena(G, D, $('lienzo'), ui);

  // ---------- paneles ----------
  const TABS = [['menu', 'Menú', 'taza'], ['equipo', 'Equipo', 'equipo'], ['local', 'Local', 'brocha'], ['mundo', 'Mundo', 'suc1'], ['mas', 'Más', 'estrella']];
  $('abajo').innerHTML = TABS.map(([i, n, k]) => `<button data-a="panel" data-v="${i}" id="tab-${i}" aria-pressed="false">${img(k)}${n}</button>`).join('');
  $('i-pez').src = Arte.url('pez'); $('b-yo').innerHTML = img('rol:jugador');
  const boton = (tipo, id, o, txt, sec = '') => o ? `<button class="comprar ${sec}" id="c-${tipo}-${id}" data-a="compra" data-t="${tipo}" data-v="${id}" data-c="${o.costo}">${num(o.costo)}<small>${txt}</small></button>` : '<span class="lleno">Al máximo</span>';
  const fila = (k, icono, cont, der, cl = '') => [k, `${img(icono)}<div>${cont}</div>${der}`, 'fila ' + cl];
  const modos = () => `<div class="modos">${[[1, '×1'], [10, '×10'], ['max', 'Máx']].map(([m, t]) => `<button data-a="modo" data-v="${m}" aria-pressed="${m === modo}">${t}</button>`).join('')}</div>`;
  const sig = n => D.hitos.find(h => h > n), ant = n => [0, ...D.hitos].filter(h => h <= n).pop();
  const FOTO = { mesas: 'mesa', maquinas: 'cafetera', promo: 'volante', turbo: 'fuego', bodega: 'cajas', patines: 'patin' };
  const PANELES = {
    menu: () => ({ titulo: 'Menú', extra: modos(), filas: D.recetas.filter(r => G.abierta('receta', r.id)).map(r => {
      const n = G.s.recetas[r.id] || 0, o = G.oferta('receta', r.id, modo), h = sig(n), a = ant(n);
      return fila(r.id, 'com:' + r.id, `<strong>${r.nombre}</strong><small>${n ? `Nivel ${n} · se vende a ${num(G.precio(r.id))}` : `Nueva receta desde ${num(r.precio * G.mult() * G.fama())}`}</small>${n && h ? `<i><b style="width:${(n - a) / (h - a) * 100}%"></b></i><small>Al nivel ${h} vale el doble</small>` : ''}`, boton('receta', r.id, o, n ? `+${o?.n} nivel${o?.n > 1 ? 'es' : ''}` : 'Agregar'));
    }) }),
    equipo: () => { const a = G.s.auto, sw = [['recetas', 'Recetas'], ['personal', 'Equipo'], ['local', 'Local'], ['mundo', 'Sucursales']];
      return { titulo: 'Equipo', extra: modos(), filas: [
        ...(G.s.personal.admin ? [['auto', `<h3>La administradora puede comprar</h3><div class="interruptores">${sw.map(([k, t]) => `<button data-a="auto" data-v="${k}" aria-pressed="${!!a[k]}">${t}: ${a[k] ? 'sí' : 'no'}</button>`).join('')}</div>`, '']] : []),
        ...D.personal.map(p => { const n = G.s.personal[p.id], lv = G.s.nivel[p.id] || 0, c = G.oferta('personal', p.id), v = G.oferta('nivel', p.id, modo);
          return fila(p.id, 'rol:' + p.id, `<strong>${p.nombre}${p.max > 1 && n ? ` ×${n}` : ''}</strong><small>${p.hace}</small>${n ? `<small>Nivel ${lv} de ${D.nivelMax}</small>` : ''}`, `<div class="doble">${c ? boton('personal', p.id, c, 'Contratar') : ''}${n ? boton('nivel', p.id, v, `Capacitar +${v?.n}`, 'sec') : ''}</div>`); })] }; },
    local: () => { const s = G.s, e = D.estilos[s.estilo + 1];
      return { titulo: 'Local', filas: [
        ...D.local.map(p => fila(p.id, FOTO[p.id], `<strong>${p.nombre}</strong><small>${p.hace}</small><small>${s.local[p.id]} de ${p.max}</small>`, boton('local', p.id, G.oferta('local', p.id), 'Mejorar'))),
        ['h-est', '<h3>Remodelación</h3>', ''], fila('estilo', 'brocha', `<strong>${e ? e.nombre : D.estilos[s.estilo].nombre}</strong><small>${e ? 'Duplica todo lo que vende la cafetería' : 'La cafetería más bonita del polo'}</small>`, boton('estilo', '', G.oferta('estilo'), 'Remodelar')),
        ['h-dec', '<h3>Decoración: cada pieza da +15% de ingresos</h3>', ''], ...D.decor.map(d => fila(d.id, d.id, `<strong>${d.nombre}</strong>`, s.decor[d.id] ? '<span class="lleno">Puesta</span>' : boton('decor', d.id, G.oferta('decor', d.id), 'Colocar')))] }; },
    mundo: () => { const s = G.s, r = D.regiones.find(r => r.id === region), b = s.suc[region], c = G.cuotaMundo(), ab = G.abierta('suc', region), caja = D.regiones.some(q => s.suc[q.id]?.caja >= 1);
      const o = G.oferta('suc', region, b ? modo : 1), og = G.oferta('gerenteSuc', region);
      return { titulo: 'Mundo polar', extra: modos(), alto: 1, filas: [
        ['duelo', `<b style="width:${Math.max(27, c * 100)}%">Tú ${pct(c)}</b>${c < .7 ? `<span>Morsa Corp. ${pct(1 - c)}</span>` : ''}`, 'duelo'],
        ...(caja ? [['cajas', '<button class="comprar sec" data-a="cobraTodo">Cobrar todas las cajas</button>', 'botones']] : []),
        ['ficha', `${img(b ? b.n >= 50 ? 'suc3' : b.n >= 10 ? 'suc2' : 'suc1' : 'ghost')}<div><strong>${r.nombre}</strong><small>${b ? `Nivel ${b.n} · ${num(G.sucGana(region))} por segundo` : ab ? 'Aquí todavía no hay café' : 'Abre antes la región anterior'}</small>${b ? `<small>Mercado: ${pct(G.cuota(region))}${b.g ? ' · con gerente' : ` · en caja ${num(b.caja)}`}</small><i><b style="width:${G.cuota(region) * 100}%"></b></i>` : ''}</div><div class="doble">${ab ? boton('suc', region, o, b ? `+${o?.n} nivel${o?.n > 1 ? 'es' : ''}` : 'Abrir') : ''}${og ? boton('gerenteSuc', region, og, 'Gerente', 'sec') : ''}</div>`, 'fila'],
        ['mapa', D.regiones.map(q => { const x = s.suc[q.id]; return `<button data-a="region" data-v="${q.id}" aria-pressed="${q.id === region}" class="${!x && !G.abierta('suc', q.id) ? 'candado' : ''}">${img(x ? x.n >= 50 ? 'suc3' : x.n >= 10 ? 'suc2' : 'suc1' : 'ghost')}${q.nombre}${x ? `<br>${pct(G.cuota(q.id))}` : ''}${x && !x.g && x.caja >= 1 ? '<em>¡Cobra!</em>' : ''}</button>`; }).join(''), '', 'mapa'],
        ['nota', '<p>Cada sucursal suma 15% de fama a tu cafetería. En el nivel 50 la región es toda tuya. Sin gerente, la caja se llena en 5 minutos y hay que cobrarla a mano.</p>', '']] }; },
    mas: () => { const s = G.s, n = G.estrellasPor(), libres = s.estrellas - s.gastadas;
      const cab = ['sec', [['album', 'Álbum'], ['estrellas', 'Estrellas'], ['ajustes', 'Ajustes']].map(([k, t]) => `<button data-a="seccion" data-v="${k}" aria-pressed="${k === seccion}">${t}</button>`).join(''), 'interruptores'];
      const cont = seccion === 'album' ? [['p', '<p>Cada corazón de un cliente da 2% más de ingresos.</p>', ''], ['alb', D.especies.map(e => { const v = s.album[e.id] || 0, c = G.corazones(e.id), h = D.album[c]; return `<div class="${v ? '' : 'nuevo'}">${img('esp:' + e.id, 'b')}<br>${v ? e.nombre : '¿Quién será?'}<br>${D.album.map((_, i) => img(i < c ? 'corazon' : 'corazonNo', 'c')).join('')}<br>${v ? (h ? `${v} de ${h}` : `${v} visitas`) : `Llega tras ${e.desde} clientes`}</div>`; }).join(''), '', 'album']]
        : seccion === 'estrellas' ? [['est', `${img('estrella')}<div><strong>${s.estrellas} estrellas de aurora</strong><br>+${s.estrellas * 5}% de ingresos · ${libres} para gastar</div>`, 'estrellas'],
          ['era', `<p>Vende la franquicia y empieza otra era: pierdes dinero, equipo, local y sucursales; conservas el álbum, las estrellas y sus ventajas. Gastar estrellas no quita su bono.</p><div class="botones">${n ? `<button class="comprar" data-a="era">Ganar ${n} estrellas</button>` : `<p>Junta ${num(1e8)} pececitos en esta era para la primera venta (llevas ${num(s.corrida)}).</p>`}</div>`, ''],
          ...D.ventajas.map(v => fila('v' + v.id, 'estrella', `<strong>${v.nombre}</strong><small>${v.hace}</small>`, s.ventajas[v.id] ? '<span class="lleno">Activa</span>' : `<button class="comprar ${libres < v.costo ? 'no' : ''}" data-a="ventaja" data-v="${v.id}">${v.costo}<small>estrellas</small></button>`))]
        : [['aj', `<label for="nombre">Nombre de la cafetería</label><input id="nombre" maxlength="18" value="${esc(s.ajustes.nombre)}">`, ''],
          ['aj2', `<div class="interruptores" style="padding-top:12px"><button data-a="ajuste" data-v="sonido" aria-pressed="${s.ajustes.sonido}">Sonidos: ${s.ajustes.sonido ? 'sí' : 'no'}</button><button data-a="ajuste" data-v="musica" aria-pressed="${s.ajustes.musica}">Música: ${s.ajustes.musica ? 'sí' : 'no'}</button></div>`, ''],
          ['aj3', '<p>La partida se guarda sola en este navegador. Para pasarla a otro dispositivo, copia tu código y pégalo allá.</p><label for="codigo">Código de partida</label><textarea id="codigo" spellcheck="false" placeholder="Pega aquí un código"></textarea><div class="botones"><button class="comprar sec" data-a="copia">Copiar el mío</button><button class="comprar sec" data-a="pega">Cargar código</button><button class="comprar no" data-a="borra">Borrar partida</button></div>', ''],
          ['aj4', `<p>${s.servidos.toLocaleString('es')} clientes atendidos · ${num(s.total)} pececitos ganados · ${dura(s.jugado)} de juego · era ${s.eras + 1}</p>`, '']];
      return { titulo: 'Más', filas: [cab, ...cont] }; }
  };
  const visto = new Map();
  const pintaPanel = nuevo => {
    const p = $('panel'); if (!panel) return; const d = PANELES[panel]();
    if (nuevo) { visto.clear(); p.hidden = false; p.className = d.alto ? 'alto' : ''; p.innerHTML = `<header><h2>${d.titulo}</h2><div id="extra"></div><button class="cierra" data-a="cierra" aria-label="Cerrar">×</button></header><div id="cuerpo"></div>`; }
    const ex = d.extra || ''; if (visto.get('_x') !== ex) { visto.set('_x', ex); $('extra').innerHTML = ex; }
    const c = $('cuerpo'), foco = document.activeElement?.id; let prev = null;
    for (const [k, h, cl, id] of d.filas) { // solo se rehacen las filas que cambiaron
      let e = c.querySelector(`:scope>[data-k="${k}"]`); if (!e) { e = document.createElement('div'); e.dataset.k = k; if (id) e.id = id; prev ? prev.after(e) : c.prepend(e); visto.delete(k); }
      if (visto.get(k) !== h) { visto.set(k, h); e.innerHTML = h; } if (e.className !== (cl || '')) e.className = cl || ''; prev = e;
    }
    const ks = new Set(d.filas.map(f => f[0])); for (const e of [...c.children]) if (!ks.has(e.dataset.k)) { visto.delete(e.dataset.k); e.remove(); }
    for (const b of c.querySelectorAll('[data-c]')) b.classList.toggle('no', +b.dataset.c > G.s.plata);
    if (foco && document.activeElement?.id !== foco) $(foco)?.focus({ preventScroll: true });
  };
  const abre = (p, fijo) => { panel = panel === p && !fijo ? null : p; $('panel').hidden = !panel; document.body.className = panel ? 'con-panel' + (panel === 'mundo' ? ' con-alto' : '') : ''; TABS.forEach(([i]) => $('tab-' + i).setAttribute('aria-pressed', i === panel)); pintaPanel(true); };
  const alcanza = (t, id) => { const o = (t !== 'receta' && t !== 'suc') || G.abierta(t, id) ? G.oferta(t, id) : null; return o && o.costo <= G.s.plata; };
  const html = (id, h) => { if (visto.get('#' + id) !== h) { visto.set('#' + id, h); $(id).innerHTML = h; } };
  const refresca = fuerza => {
    const s = G.s; $('t-plata').textContent = num(s.plata); $('t-ritmo').textContent = `${num(G.ingreso())} por segundo`;
    const m = G.metaInfo(); $('meta').hidden = !m; if (m) { const ok = m.va >= m.meta; $('t-meta').textContent = ok ? `¡Meta cumplida! Toca y gana ${num(m.premio)}` : m.txt + (m.meta > 1 ? ` (${m.va}/${m.meta})` : ''); $('b-meta').style.width = m.va / m.meta * 100 + '%'; $('meta').classList.toggle('lista', ok); }
    html('chips', [s.insumos < G.capInsumos() * .3 ? `<span class="malo">${img('cajas')}Quedan ${Math.floor(s.insumos)} insumos</span>` : '', Object.keys(s.suc).length ? `<span>${img('globo')}${pct(G.cuotaMundo())} del mundo</span>` : '', G.fiebre > 0 ? `<span>${img('estrella')}Aurora ×3: ${Math.ceil(G.fiebre)} s</span>` : ''].join(''));
    $('chips').hidden = !$('chips').innerHTML;
    const pt = (i, v) => $('tab-' + i).classList.toggle('punto', !!v);
    pt('menu', D.recetas.some(r => alcanza('receta', r.id))); pt('equipo', D.personal.some(p => alcanza('personal', p.id))); pt('local', alcanza('estilo') || D.local.some(p => alcanza('local', p.id)) || D.decor.some(p => alcanza('decor', p.id)));
    pt('mundo', D.regiones.some(r => alcanza('suc', r.id) || (s.suc[r.id] && !s.suc[r.id].g && s.suc[r.id].caja >= G.sucGana(r.id) * 60))); pt('mas', D.ventajas.some(v => !s.ventajas[v.id] && s.estrellas - s.gastadas >= v.costo));
    if (panel && (!apretado || fuerza)) pintaPanel();
  };

  const codifica = () => btoa(unescape(encodeURIComponent(JSON.stringify(G.s))));
  const ACC = {
    panel: v => abre(v), cierra: () => abre(panel), modo: v => { modo = v === 'max' ? v : +v; refresca(true); }, compra: (v, e) => compra(e.dataset.t, v, ['receta', 'nivel', 'suc'].includes(e.dataset.t) ? modo : 1),
    auto: v => { G.s.auto[v] = !G.s.auto[v]; refresca(true); }, ajuste: v => { G.s.ajustes[v] = !G.s.ajustes[v]; refresca(true); }, seccion: v => { seccion = v; $('cuerpo').scrollTop = 0; refresca(true); }, region: v => { region = v; if (G.s.suc[v]) { const n = G.cobraSuc(v); if (n) { suena('moneda'); aviso(`+${num(n)} pececitos`); } } $('cuerpo').scrollTop = 0; refresca(true); },
    cobraTodo: () => { const n = D.regiones.reduce((a, r) => a + G.cobraSuc(r.id), 0); if (n) { suena('moneda'); aviso(`+${num(n)} pececitos`); } refresca(true); }, meta: () => { const m = G.metaInfo(); if (!G.cobraMeta()) aviso(m.txt); }, ventaja: v => { if (!G.compraVentaja(v)) { suena('no'); aviso('Te faltan estrellas'); } refresca(true); },
    era: () => dialogo('estrella', '¿Vender la franquicia?', `<p>Ganas <b>${G.estrellasPor()} estrellas de aurora</b> y empiezas otra vez con un café de nieve.</p>`, [['Vender', 'eraSi'], ['Todavía no', '']]), eraSi: () => { dia.close(); G.nuevaEra(); escena.rehace(); escena.centra(); guarda(); refresca(true); },
    zoom: v => escena.zoom(+v), centra: () => escena.centra(), cierraDialogo: () => dia.close(),
    copia: async () => { const c = codifica(); $('codigo').value = c; $('codigo').select(); try { await navigator.clipboard.writeText(c); aviso('Código copiado'); } catch { aviso('Copia el código del cuadro'); } },
    pega: () => { try { const s = valida(JSON.parse(decodeURIComponent(escape(atob($('codigo').value.trim()))))); if (!s) throw 0; G.carga(s); escena.rehace(); guarda(); abre('mas', true); aviso('Partida cargada'); } catch { suena('no'); aviso('Ese código no es válido'); } },
    borra: () => dialogo('rol:jugador', '¿Borrar la partida?', '<p>Se pierde todo, también el álbum y las estrellas. No se puede deshacer.</p>', [['Conservar', ''], ['Borrar todo', 'borraSi']]), borraSi: () => { borrado = true; try { localStorage.removeItem(LLAVE); } catch {} location.reload(); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && ACC[b.dataset.a]) ACC[b.dataset.a](b.dataset.v, b); });
  document.addEventListener('pointerdown', () => { apretado = true; }, true); for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => setTimeout(() => { apretado = false; }, 60), true);
  document.addEventListener('input', e => { if (e.target.id === 'nombre') { G.s.ajustes.nombre = e.target.value.trim() || 'Café Polar'; clearTimeout(cadena); cadena = setTimeout(() => { escena.rehace(); guarda(); }, 500); } });
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName) || dia.open) return; if (e.code === 'Space') { e.preventDefault(); G.urgente(); } if (e.code === 'Escape' && panel) abre(panel); });

  // ---------- eventos del motor ----------
  const EV = {
    moneda: e => { escena.lluvia('pez', e.x, e.y, 3); escena.suelta({ txt: '+' + num(e.n), x: e.x, y: e.y - 20, c: '#a5702a', tam: 28 }); suena('moneda'); }, mimo: e => { escena.suelta({ k: 'corazon', x: e.x, y: e.y }); escena.suelta({ txt: '+' + num(e.n), x: e.x + 34, y: e.y, c: '#c04a5a', tam: 22 }); suena('pop'); },
    corazon: e => escena.suelta({ k: 'corazon', x: e.x, y: e.y - 90 }), servido: e => escena.suelta({ k: 'corazon', x: e.x, y: e.y - 100 }), listo: () => { if (!G.s.personal.mesero) suena('listo'); if (!G.s.servidos) aviso('¡Listo! Toca la taza para llevarla'); }, limpio: e => escena.lluvia('estrella', e.x, e.y - 30, 3, 60),
    pedido: () => { if (!G.s.servidos) aviso('Ahora toca la cafetera para prepararlo'); },
    triste: () => aviso('Un cliente se fue sin café'), trineo: () => { if (!G.s.personal.proveedor) aviso('Llegó el trineo: toca para descargar'); }, sinInsumos: () => { suena('no'); aviso(G.trineo ? 'Sin insumos: el trineo ya viene' : 'Sin insumos: toca el teléfono rojo'); }, insumos: e => { if (e.n) escena.suelta({ txt: '−' + num(e.n), x: e.x, y: e.y, c: '#c04a5a' }); },
    regalo: e => { suena('fiesta'); escena.lluvia('estrella', e.x, e.y - 50, 10); if (e.txt === 'plata') escena.suelta({ txt: '+' + num(e.n), x: e.x, y: e.y - 60, c: '#a5702a', tam: 40, v: 2 }); else aviso(e.txt === 'fiebre' ? '¡Aurora! Todo vale el triple por 30 segundos' : '¡Llegó un grupo enorme de clientes!'); },
    meta: e => { suena('fiesta'); aviso(`¡Meta cumplida! +${num(e.n)}`); }, album: e => { const x = D.especies.find(q => q.id === e.id); aviso(`Nuevo en el álbum: ${x.nombre}`); }, era: () => { suena('fiesta'); aviso('¡Empieza una nueva era!'); },
    monopolio: () => { suena('fiesta'); for (let i = 0; i < 8; i++) escena.lluvia('estrella', 200 + i * 140, 400, 8, 200); dialogo('suc3', '¡El mundo polar es tuyo!', `<p>Las 12 regiones toman café en ${esc(G.s.ajustes.nombre)}. Morsa Corp. cerró su última tienda, y su director ya es cliente frecuente.</p><p>Lo lograste en ${dura(G.s.jugado)}. Puedes seguir creciendo o empezar otra era.</p>`, [['¡Seguir!', '']]); }
  };

  // ---------- ciclo ----------
  let antes = performance.now(), tUi = 0, tGuarda = 0;
  const vuelve = seg => { const r = G.ausencia(seg); if (r && r.t > 60 && r.cafe + r.suc >= 1) dialogo('rol:mesero', '¡Volviste!', `<p>En ${dura(r.t)} ganaste <b>${num(r.cafe + r.suc)} pececitos</b>.</p>${r.cafe ? `<p>Cafetería: ${num(r.cafe)}</p>` : ''}${r.suc ? `<p>Sucursales: ${num(r.suc)}</p>` : ''}`, [['¡Gracias, equipo!', '']]); else if (r && r.t > 60 && !G.automatizada()) aviso('Con mesero, barista, limpieza, cajero y proveedor ganas aunque no estés'); };
  const cuadro = ahora => {
    requestAnimationFrame(cuadro); let dt = (ahora - antes) / 1000; antes = ahora;
    if (dt > 5) { vuelve(dt); dt = .05; }
    for (let r = Math.max(0, dt); r > 0; r -= .05) G.paso(Math.min(.05, r));
    for (const e of G.ev) EV[e.t]?.(e); G.ev.length = 0;
    escena.pinta(Math.min(.05, Math.max(.001, dt)));
    if ((tUi += dt) > .2) { tUi = 0; refresca(); } if ((tGuarda += dt) > 8) { tGuarda = 0; guarda(); }
  };
  addEventListener('pagehide', guarda); document.addEventListener('visibilitychange', () => { if (document.hidden) guarda(); });
  if (previo) vuelve((Date.now() - (previo.hora || Date.now())) / 1000); else setTimeout(() => aviso('¡Bienvenido! Toca el globito de tu primer cliente'), 1200);
  refresca(); requestAnimationFrame(cuadro);
  document.fonts?.load('700 40px Mali').then(() => escena.rehace(), () => {});
  self.CAFE = { G, escena, guarda };
}
