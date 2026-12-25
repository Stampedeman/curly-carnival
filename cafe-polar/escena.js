// Dibuja la cafetería en el canvas, mueve la cámara y convierte los toques en acciones.
const crearEscena = (G, D, lienzo, ui) => {
  const g = lienzo.getContext('2d'), { sprite, pon, E } = Arte;
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = 0, golpes = [], parts = [], pos = {};
  const cam = { x: 640, y: 560, z: .6, min: .4, libre: false, borde: { x: 0, y: 0 } };
  const LIM = { x0: -330, x1: 1730, y0: -430, y1: 1130 };
  const ESTILOS = [
    { pared: '#cfe4f6', linea: '#a9c9e8', piso: '#f1f7fd', loseta: '#dfecf8', borde: '#7d9fd3', muro: '#e6f1fb', tapete: '#f7b9b5', tapete2: '#fbd9d3' },
    { pared: '#f3d9ba', linea: '#d9b189', piso: '#ecd0ae', loseta: '#dfbc94', borde: '#96684c', muro: '#e2b892', tapete: '#9cc7ae', tapete2: '#d3e8da' },
    { pared: '#fbd6dd', linea: '#f0b3c0', piso: '#fdf0ea', loseta: '#f8ddd6', borde: '#b9707f', muro: '#f8c4ce', tapete: '#b7a5dc', tapete2: '#e3dbf4' },
    { pared: '#6a69a8', linea: '#8a86c8', piso: '#e0daf6', loseta: '#cdc3ee', borde: '#54508c', muro: '#a79fdb', tapete: '#7fd1bd', tapete2: '#d0f2e8' }
  ];

  // ---------- fondos ----------
  const raya = (c, x1, y1, x2, y2, color, w = 4) => { // trazo recto de crayón, rápido
    const L = Math.hypot(x2 - x1, y2 - y1), n = L / 1.6; c.fillStyle = color;
    for (let i = 0; i <= n; i++) { const k = i / n, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k; for (let j = 0; j < 4; j++) { c.globalAlpha = .3 + Math.random() * .5; c.fillRect(x + (Math.random() - .5) * w, y + (Math.random() - .5) * w, 1.3, 1.3); } }
    c.globalAlpha = 1;
  };
  const caja = (c, x, y, w, h, color, gr) => { raya(c, x, y, x + w, y, color, gr); raya(c, x + w, y, x + w, y + h, color, gr); raya(c, x, y + h, x + w, y + h, color, gr); raya(c, x, y, x, y + h, color, gr); };
  const hoja = (x, y, w, h, e, fn) => { const c = document.createElement('canvas'); c.width = w * e; c.height = h * e; const k = c.getContext('2d'); k.scale(e, e); k.translate(-x, -y); fn(k); return { c, x, y, w, h }; };
  const afuera = hoja(-700, -900, 2800, 2500, 1, c => {
    const s = c.createLinearGradient(0, -900, 0, 0); s.addColorStop(0, '#7fb0e2'); s.addColorStop(.62, '#bfe0f6'); s.addColorStop(1, '#f7e3e6'); c.fillStyle = s; c.fillRect(-700, -900, 2800, 1000);
    for (const [y, a, col] of [[-640, 60, 'rgba(158,240,208,.42)'], [-560, 50, 'rgba(197,178,240,.42)'], [-500, 40, 'rgba(158,240,208,.3)']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-700, y); for (let x = -700; x <= 2100; x += 40) c.lineTo(x, y + Math.sin(x / 210 + y) * a); for (let x = 2100; x >= -700; x -= 40) c.lineTo(x, y + 80 + Math.sin(x / 260 + y) * a * 1.3); c.fill(); }
    for (const [y, a, l, col] of [[-250, 90, 260, '#c5dcf0'], [-160, 70, 190, '#dbeaf7']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-700, 300); for (let x = -700; x <= 2100; x += 20) c.lineTo(x, y - Math.abs(Math.sin(x / l)) * a - Math.sin(x / 97) * 14); c.lineTo(2100, 300); c.fill(); }
    c.fillStyle = '#f7fbff'; c.beginPath(); c.moveTo(-700, 1600); for (let x = -700; x <= 2100; x += 20) c.lineTo(x, -70 + Math.sin(x / 170) * 24); c.lineTo(2100, 1600); c.fill();
    c.fillStyle = '#e3eff9'; for (let i = 0; i < 70; i++) { c.beginPath(); c.ellipse(-650 + Math.random() * 2700, 0 + Math.random() * 1500, 30 + Math.random() * 60, 7 + Math.random() * 8, 0, 0, 7); c.fill(); }
    c.fillStyle = '#dbe9f6'; c.beginPath(); c.moveTo(-700, 885); c.bezierCurveTo(0, 850, 1300, 850, 2100, 885); c.lineTo(2100, 985); c.bezierCurveTo(1300, 1000, 0, 1000, -700, 985); c.fill(); // camino
    c.beginPath(); c.moveTo(1380, 235); c.lineTo(2100, 225); c.lineTo(2100, 330); c.lineTo(1380, 325); c.fill();
    for (const [x, y, e] of [[-120, 60, 1], [-240, 190, 1.25], [-90, 300, .9], [-210, 480, 1.1], [-110, 700, 1.2], [1500, 60, 1], [1640, 150, 1.2], [1530, 520, 1.15], [1660, 640, .95], [1510, 760, 1.2], [100, 1130, 1.1], [1180, 1140, 1.2], [1420, 1080, 1], [-260, 1090, 1.1], [330, -190, .7], [1000, -195, .75]]) pon(c, sprite('pino'), x, y, e);
    pon(c, sprite('nieve'), 300, 1090, 1.1);
  });
  const PARED = -190;
  let sala, muro, estiloHecho = -1;
  const armaSala = () => {
    const e = ESTILOS[G.s.estilo], n = G.s.estilo; estiloHecho = n;
    sala = hoja(-50, -330, 1500, 1190, 1.4, c => {
      // nieve sobre el techo y pared
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-40, -150); c.bezierCurveTo(-46, -250, 40, -262, 180, -250); c.bezierCurveTo(480, -285, 900, -285, 1220, -250); c.bezierCurveTo(1370, -262, 1448, -245, 1440, -150); c.fill(); raya(c, -34, -170, -20, -225, '#9fc0e4', 5); raya(c, 1436, -170, 1420, -225, '#9fc0e4', 5);
      c.fillStyle = e.pared; c.fillRect(-26, PARED, 1452, 270);
      if (n === 0) for (let f = 0; f < 6; f++) { raya(c, 0, PARED + 42 * f + 38, 1400, PARED + 42 * f + 38, e.linea, 4); for (let x = f % 2 ? 60 : 0; x < 1400; x += 120) raya(c, x, PARED + 42 * f, x, PARED + 42 * f + 38, e.linea, 4); }
      if (n === 1) for (let x = 50; x < 1400; x += 58) raya(c, x, PARED, x, 70, e.linea, 4);
      if (n === 2) for (let x = 40; x < 1400; x += 90) for (let y = PARED + 30; y < 60; y += 62) { const q = x + (y % 124 ? 0 : 45); for (let k = 0; k < 5; k++) { c.fillStyle = '#fff'; c.globalAlpha = .75; c.beginPath(); c.ellipse(q + Math.cos(k * 1.257) * 8, y + Math.sin(k * 1.257) * 8, 6, 6, 0, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#f29bb0'; c.beginPath(); c.arc(q, y, 4, 0, 7); c.fill(); }
      if (n === 3) for (let i = 0; i < 130; i++) { c.fillStyle = ['#fff', '#9ff0d0', '#fbe08c'][i % 3]; c.globalAlpha = .5 + Math.random() * .5; c.beginPath(); c.arc(Math.random() * 1400, PARED + Math.random() * 250, 1 + Math.random() * 2.4, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.fillStyle = 'rgba(80,60,90,.10)'; c.fillRect(0, 44, 1400, 20);
      // piso
      c.fillStyle = e.piso; c.fillRect(0, 62, 1400, 770); c.fillStyle = e.loseta;
      if (n === 1) for (let y = 62, f = 0; y < 830; y += 48, f++) { raya(c, 0, y, 1400, y, e.loseta, 4); for (let x = f % 2 ? 130 : 20; x < 1400; x += 230) raya(c, x, y, x, y + 48, e.loseta, 4); }
      else for (let y = 62, f = 0; y < 830; y += 64, f++) for (let x = f % 2 ? 0 : 88; x < 1400; x += 176) c.fillRect(x, y, 88, Math.min(64, 832 - y));
      // tapete de entrada
      c.fillStyle = e.tapete; c.beginPath(); c.roundRect(505, 742, 170, 84, 18); c.fill(); c.fillStyle = e.tapete2; c.beginPath(); c.roundRect(519, 754, 142, 60, 12); c.fill(); caja(c, 507, 744, 166, 80, e.borde, 3);
      // tapete de oficina
      c.fillStyle = e.tapete2; c.beginPath(); c.ellipse(1240, 590, 148, 76, 0, 0, 7); c.fill();
      // muros laterales, con el hueco de la entrega
      c.fillStyle = e.muro; c.fillRect(-28, PARED, 28, 1020); c.fillRect(1400, PARED, 28, 400); c.fillRect(1400, 345, 28, 485);
      caja(c, -28, PARED, 28, 1024, e.borde, 5); caja(c, 1400, PARED, 28, 400, e.borde, 5); caja(c, 1400, 345, 28, 489, e.borde, 5); raya(c, 0, 62, 1400, 62, e.borde, 5); raya(c, -28, PARED, 1428, PARED, e.borde, 6);
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-34, PARED + 4); for (let x = -34; x <= 1434; x += 46) c.quadraticCurveTo(x + 23, PARED + 34 + (x % 3) * 5, x + 46, PARED + 4); c.lineTo(1434, PARED - 12); c.lineTo(-34, PARED - 12); c.fill();
      // ventanas
      for (const x of [250, 760]) { c.fillStyle = '#5f86c4'; c.beginPath(); c.roundRect(x - 66, -140, 132, 96, 22); c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(158,240,208,.75)'; c.beginPath(); c.ellipse(x - 10, -104, 90, 15, -.22, 0, 7); c.fill(); c.fillStyle = 'rgba(214,190,250,.75)'; c.beginPath(); c.ellipse(x + 12, -86, 90, 10, -.22, 0, 7); c.fill(); c.fillStyle = '#eaf4fc'; c.beginPath(); c.ellipse(x, -34, 100, 26, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 16; i++) c.fillRect(x - 60 + Math.random() * 120, -138 + Math.random() * 60, 2.4, 2.4); c.restore(); Arte.crayon(c, Arte.R(x - 66, -140, 132, 96, 22), '#fff', 11); Arte.crayon(c, Arte.R(x - 73, -147, 146, 110, 26), e.borde, 4); raya(c, x, -138, x, -46, '#fff', 7); }
      // letrero
      c.fillStyle = '#fff7ea'; c.beginPath(); c.roundRect(350, -150, 310, 84, 26); c.fill(); Arte.crayon(c, Arte.R(350, -150, 310, 84, 26), '#96684c', 5); raya(c, 400, -186, 400, -150, '#96684c', 5); raya(c, 610, -186, 610, -150, '#96684c', 5);
      c.fillStyle = '#5a434c'; c.textAlign = 'center'; let f = 44; do c.font = `700 ${f--}px Mali, "Comic Sans MS", cursive`; while (c.measureText(G.s.ajustes.nombre).width > 270); c.fillText(G.s.ajustes.nombre, 505, -108 + f * .33);
      // pizarrón
      c.fillStyle = '#5f7a72'; c.fillRect(870, -146, 104, 112); Arte.crayon(c, Arte.R(870, -146, 104, 112, 5), '#96684c', 7); for (let i = 0; i < 4; i++) { raya(c, 886, -120 + i * 22, 930 + (i % 2) * 10, -120 + i * 22, '#fff', 3); raya(c, 946, -120 + i * 22, 960, -120 + i * 22, '#fbe08c', 3); }
      // banderines
      for (let i = 0; i < 9; i++) { const x = 1010 + i * 42, y = -160 + Math.sin(i / 8 * 3.14) * 26; c.fillStyle = ['#f79aa0', '#fbe08c', '#a8d4f5', '#a9d3b8'][i % 4]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 32, y + 2); c.lineTo(x + 16, y + 34); c.fill(); }
      c.save(); c.translate(-50, -330); c.restore();
    });
    muro = hoja(-40, 770, 1480, 90, 1.4, c => {
      for (const [x, w] of [[-28, 520], [688, 740]]) { c.fillStyle = e.muro; c.beginPath(); c.roundRect(x, 796, w, 52, 10); c.fill(); for (let i = 60; i < w; i += 90) raya(c, x + i, 812, x + i, 846, e.linea, 4); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - 4, 784, w + 8, 24, 12); c.fill(); Arte.crayon(c, Arte.R(x, 796, w, 52, 10), e.borde, 5); raya(c, x + 6, 786, x + w - 6, 786, '#b9cfe8', 4); }
    });
  };

  // ---------- partículas ----------
  const texto = (s, x, y, tam = 26, color = '#5a434c', borde = '#fff') => { g.font = `700 ${tam}px Mali, "Comic Sans MS", cursive`; g.textAlign = 'center'; g.lineJoin = 'round'; if (borde) { g.lineWidth = tam * .28; g.strokeStyle = borde; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y); };
  const suelta = o => { if (parts.length < 130) parts.push({ vx: 0, vy: -46, v: 1.3, t: 0, g: 0, ...o }); };
  const lluvia = (k, x, y, n, f = 90) => { for (let i = 0; i < (calma ? 2 : n); i++) suelta({ k, x, y, vx: (Math.random() - .5) * f * 2, vy: -Math.random() * f * 1.6 - 30, g: 220, v: .8 + Math.random() * .5, e: .5 + Math.random() * .4 }); };
  const pintaParts = dt => { parts = parts.filter(p => (p.t += dt) < p.v); for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, (p.v - p.t) * 3); if (p.txt) texto(p.txt, p.x, p.y, p.tam || 26, p.c); else pon(g, sprite(p.k), p.x, p.y, p.e || .6); } g.globalAlpha = 1; };

  // ---------- personajes ----------
  const golpe = (x, y, w, h, prio, fn) => golpes.push({ x, y, w, h, prio, fn });
  const id = new WeakMap(); let nid = 0; const fase = o => { if (!id.has(o)) id.set(o, nid++ * 1.37); return id.get(o); };
  const persona = (k, o, e = .84, sent) => {
    const f = fase(o), s = Math.sin((o.paso || 0) * Math.PI), an = o.anda && !calma, modo = o.feliz > 0 ? 'feliz' : (t + f) % 4.2 < .14 ? 'cierra' : 'ojo';
    g.fillStyle = 'rgba(90,110,160,.17)'; g.beginPath(); g.ellipse(o.x, o.y - 1, 42 * e, 9 * e, 0, 0, 7); g.fill();
    const pie = sprite('pie:' + (/^rol/.test(k) ? '#f3a77c' : '#d9c3b8'));
    if (!sent) for (const l of [-1, 1]) pon(g, pie, o.x + l * 20 * e, o.y + 3 - (an ? Math.max(0, s * l) * 9 : 0), e);
    g.save(); g.translate(o.x, o.y - 3 - (an ? Math.abs(s) * 5 : 0));
    if (an) g.rotate(s * .07); else if (o.feliz > 0 && !calma) g.translate(0, -Math.abs(Math.sin(t * 9)) * 9);
    const q = o.obra ? Math.sin(t * 16) * .035 : calma ? 0 : Math.sin(t * 2.6 + f) * .013;
    g.scale((o.cara < 0 ? -1 : 1) * (1 + q), 1 - q); pon(g, sprite(k, modo), 0, 0, e); g.restore();
  };
  const etiqueta = (x, y, s, listo) => {
    g.font = '700 21px Mali, "Comic Sans MS", cursive'; const w = g.measureText(s).width + 48; g.fillStyle = listo ? '#e9695f' : '#fff'; g.strokeStyle = listo ? '#fff' : '#9db9de'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - 17, w, 34, 17); g.fill(); g.stroke();
    pon(g, sprite('pez'), x - w / 2 + 19, y + 13, .42); g.fillStyle = listo ? '#fff' : '#5a434c'; g.textAlign = 'left'; g.fillText(s, x - w / 2 + 35, y + 7);
  };
  const encola = o => G.cola.some(q => q[1] === o) || (o.de === G.jugador);
  const globo = (x, y, k, o, fn, pac, oro) => {
    const b = calma ? 0 : Math.sin(t * 4 + fase(o)) * 3; pon(g, sprite(encola(o) ? 'burbujaSi' : oro ? 'burbujaOro' : 'burbuja'), x, y + b, 1);
    if (k === '!') texto('!', x, y - 28 + b, 38, '#e9695f', null); else pon(g, sprite(k), x, y - 18 + b, .72);
    if (pac < 1) { g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = pac > .5 ? '#8fbf9f' : pac > .22 ? '#f2bf5e' : '#e9695f'; g.beginPath(); g.arc(x, y - 42 + b, 36, -1.57, -1.57 + 6.28 * pac); g.stroke(); }
    if (fn) golpe(x - 42, y - 84, 84, 92, 5, fn);
  };
  const barra = (x, y, v, w = 60) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - w / 2, y, w, 11, 6); g.fill(); g.fillStyle = '#f08c86'; g.beginPath(); g.roundRect(x - w / 2 + 2, y + 2, Math.max(7, (w - 4) * v), 7, 4); g.fill(); };
  const curioso = {}; // sorpresas al tocar la decoración
  const sorpresa = (k, x, y, que) => () => { ui.suena('pop'); lluvia(que, x, y, 5); if (!(curioso[k] > t)) { curioso[k] = t + 45; const n = Math.max(2, G.precioMedio() * .5); G.s.plata += n; suelta({ txt: '+' + ui.num(n), x, y: y - 20, c: '#a5702a' }); } };

  const pinta = dt => {
    t += dt; golpes = [];
    if (estiloHecho !== G.s.estilo) armaSala();
    // cámara: sigue a tu pingüino si se acerca al borde de la pantalla
    const j = G.jugador, mx = W / cam.z / 2, my = H / cam.z / 2;
    if (!cam.libre) {
      const dx = j.x - cam.x, dy = j.y - 60 - cam.y, lx = mx * .5, ly = my * .45;
      if (Math.abs(dx) > lx) cam.x += (dx - Math.sign(dx) * lx) * Math.min(1, dt * 4);
      if (Math.abs(dy) > ly) cam.y += (dy - Math.sign(dy) * ly) * Math.min(1, dt * 4);
    }
    const lim = (v, a, b, m) => b - a < 2 * m ? (a + b) / 2 : Math.min(b - m, Math.max(a + m, v));
    cam.x = lim(cam.x, LIM.x0, LIM.x1, mx); cam.y = lim(cam.y, LIM.y0, LIM.y1, my);
    const z = cam.z * dpr; g.setTransform(z, 0, 0, z, (W / 2 - cam.x * cam.z) * dpr, (H / 2 - cam.y * cam.z) * dpr); g.imageSmoothingQuality = 'medium';
    const fondo = f => g.drawImage(f.c, f.x, f.y, f.w, f.h);
    fondo(afuera);
    if (!calma) { g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const x = -600 + ((i * 397.3 + Math.sin(t * .6 + i) * 30) % 2600), y = -700 + ((i * 211.7 + t * (34 + i % 5 * 9)) % 1950); g.beginPath(); g.arc(x, y, 2.5 + i % 3, 0, 7); g.fill(); } }
    fondo(sala);
    golpe(184, -147, 132, 110, 1, sorpresa('v1', 250, -60, 'estrella')); golpe(694, -147, 132, 110, 1, sorpresa('v2', 760, -60, 'estrella'));
    golpe(350, -150, 310, 84, 1, sorpresa('letrero', 505, -70, 'corazon')); golpe(870, -146, 104, 112, 1, () => ui.abre('menu'));

    // lista ordenada por profundidad
    const l = [], z_ = (y, fn) => l.push([y, fn]);
    for (const h of G.charcos) { pon(g, sprite('charco'), h.x, h.y + 14, 1); golpe(h.x - 50, h.y - 34, 100, 62, 3, () => G.manda('secar', h)); if (encola(h)) texto('…', h.x, h.y, 26, '#5574a8'); }
    for (let x = 130; x <= 880; x += 150) z_(170, () => pon(g, sprite('mostrador'), x, 170, 1.01));
    z_(171, () => {
      G.MAQ.slice(0, G.s.local.maquinas).forEach((x, i) => {
        const p = G.pedidos.find(p => p.maq === i && p.estado === 'prepara'), tb = p && !calma ? Math.sin(t * 40) * 1.2 : 0;
        pon(g, sprite('cafetera'), x - 34 + tb, 92, .84);
        if (p) { barra(x - 34, 0, p.av || 0); if (Math.random() < dt * 5) suelta({ k: 'com:' + p.receta, x: x - 34, y: 0, v: .01 }); }
        golpe(x - 80, 0, 92, 95, 2, () => { const f = G.pedidos.find(p => p.estado === 'fila' && !p.de && !G.cola.some(q => q[1] === p)); if (f) G.manda('preparar', f); else { ui.suena('pop'); lluvia('corazon', x - 34, 0, 2); } });
      });
      const nm = G.oferta('local', 'maquinas'); if (nm) { const x = G.MAQ[G.s.local.maquinas] - 34; pon(g, sprite('cafeteraVacia'), x, 92, .84); etiqueta(x, 52, ui.num(nm.costo), G.s.plata >= nm.costo); golpe(x - 60, 0, 120, 100, 2, () => ui.compra('local', 'maquinas')); }
      pon(g, sprite('caja'), 858, 92, .8); golpe(815, 20, 85, 75, 2, () => { let n = 0; for (const m of G.mesas) n += G.cobraMesa(m); if (!n) ui.abre('equipo'); });
      const cu = {}; for (const p of G.pedidos) if (p.estado === 'listo') { const k = cu[p.x] = (cu[p.x] || 0) + 1, x = p.x + (k - 1) * 16, y = 94 - (k - 1) * 7 - (calma ? 0 : Math.abs(Math.sin(t * 5 + k)) * 6); pon(g, sprite('com:' + p.receta), x, y, .95); if (encola(p)) texto('…', x, y - 56, 26, '#5574a8'); golpe(x - 40, y - 74, 80, 100, 6, () => G.manda('llevar', p)); }
      // pedidos en fila, colgados sobre el mostrador
      G.pedidos.filter(p => p.estado === 'fila').slice(0, 7).forEach((p, i) => { const x = 370 + i * 66, late = encola(p) || calma ? 0 : Math.sin(t * 6 + i) * 2; g.fillStyle = encola(p) ? '#cfe6f7' : '#fff'; g.strokeStyle = '#9db9de'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 27, 112, 54, 50, 8); g.fill(); g.stroke(); pon(g, sprite('com:' + p.receta), x, 158 + late, .68); golpe(x - 33, 100, 66, 74, 6, () => G.manda('preparar', p)); });
    });
    // mesas
    G.mesas.forEach(m => {
      z_(m.y, () => {
        pon(g, sprite('mesa'), m.x, m.y, 1); const c = m.cliente;
        if (c?.estado === 'come') pon(g, sprite('com:' + c.receta), m.x, m.y - 42, .95);
        if (m.sucia) { pon(g, sprite('sucio'), m.x - 16, m.y - 40, .95); if (encola(m)) texto('…', m.x - 16, m.y - 84, 30, '#5574a8'); if (m.av > 0) barra(m.x, m.y - 96, m.av); }
        if (m.monedas) { const b = calma ? 0 : Math.abs(Math.sin(t * 4 + m.n)) * 7; for (const [dx, dy] of [[26, 0], [40, 3], [33, -11]]) pon(g, sprite('pez'), m.x + dx, m.y - 36 + dy - b, .68); }
        golpe(m.x - 80, m.y - 100, 160, 108, m.monedas || m.sucia ? 4 : 0, () => { if (m.monedas) G.cobraMesa(m); if (m.sucia) return G.manda('limpiar', m); if (!m.cliente) G.irA(m.x + 62, m.y + 46); else G.caricia(m.cliente); });
      });
    });
    const om = G.oferta('local', 'mesas'); if (om) { const m = G.MESAS[G.ORDEN[G.s.local.mesas]]; z_(m.y, () => { pon(g, sprite('mesaVacia'), m.x, m.y, 1); etiqueta(m.x, m.y - 56, ui.num(om.costo), G.s.plata >= om.costo); golpe(m.x - 80, m.y - 100, 160, 100, 2, () => ui.compra('local', 'mesas')); }); }
    // clientes
    for (const c of G.clientes) z_(c.y, () => {
      const sent = ['piensa', 'pide', 'espera', 'come'].includes(c.estado); if (sent) { g.fillStyle = '#a5c4ea'; g.beginPath(); g.roundRect(c.x - 34, c.y - 44, 68, 40, 14); g.fill(); g.save(); g.translate(0, -40); persona('esp:' + c.esp, c, .84, true); g.restore(); } else persona('esp:' + c.esp, c, .84);
      if (c.vip) pon(g, sprite('corona'), c.x, c.y - 96 - (sent ? 40 : 0), .8);
      golpe(c.x - 48, c.y - 112 - (sent ? 40 : 0), 96, 112, 3, () => { if (c.estado === 'pide' && G.manda('pedir', c)) return; G.caricia(c); });
    });
    // equipo
    for (const a of G.equipo) z_(a.y + (a.rol === 'jugador' ? .5 : 0), () => {
      if (a === j) { g.strokeStyle = '#e9695f'; g.lineWidth = 3.5; g.globalAlpha = .75; g.beginPath(); g.ellipse(a.x, a.y, 46, 13, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (a.rol === 'musico') { a.obra = true; if (!calma && Math.random() < dt * .8) suelta({ txt: '♪', x: a.x + 20, y: a.y - 90, vx: 20, c: '#8b74b8' }); }
      if (a.rol === 'botarga') { a.paso = t * 2.2; a.anda = true; }
      if (a.animo > 0) { g.fillStyle = 'rgba(251,224,140,.5)'; g.beginPath(); g.arc(a.x, a.y - 50, 60, 0, 7); g.fill(); }
      persona('rol:' + a.rol, a); if (a.rol === 'botarga') a.anda = false;
      if (a.lleva) pon(g, sprite('com:' + a.lleva), a.x + a.cara * 30, a.y - 34, .8);
      if (a.rol === 'limpieza' || (a === j && a.obra && /limp|sec/.test(a.trabajo))) { g.save(); g.translate(a.x + 40 * a.cara, a.y + 2); g.rotate(a.obra ? Math.sin(t * 12) * .25 : .08); pon(g, sprite('escoba'), 0, 0, .85); g.restore(); }
      if (a === j && a.obra && a.pasos[0]?.av && a.trabajo === 'preparar') barra(a.x, a.y - 118, a.obj.av || 0, 70);
      golpe(a.x - 46, a.y - 108, 92, 108, a === j ? 1 : 2, () => { G.anima(a); ui.saluda(a.rol); });
    });
    if (G.s.personal.musico || G.s.plata > 1e4) z_(570, () => { pon(g, sprite('tarima'), 80, 632, .72); });
    if (G.s.personal.admin) z_(566, () => { pon(g, sprite('escritorio'), 1240, 568, .95); golpe(1160, 480, 160, 90, 3, () => ui.abre('equipo')); });
    // decoración comprada y la siguiente disponible
    let falta = null; for (const d of D.decor) { if (G.s.decor[d.id]) z_(d.y, () => { const s = sprite(d.id), b = d.id === 'peluche' ? 1 : .95; pon(g, s, d.x, d.y, b); if (d.id === 'chimenea' && !calma && Math.random() < dt * 3) suelta({ k: 'fuego', x: d.x + (Math.random() - .5) * 30, y: d.y - 30, e: .22, v: .8 }); golpe(d.x - s.w / 2, d.y - s.h, s.w, s.h, 1, sorpresa(d.id, d.x, d.y - s.h, d.id === 'chimenea' ? 'fuego' : 'corazon')); }); else falta ||= d; }
    if (falta && G.s.plata > falta.costo * .35) z_(falta.y, () => { const s = sprite(falta.id); g.globalAlpha = .3; pon(g, s, falta.x, falta.y, .95); g.globalAlpha = 1; etiqueta(falta.x, falta.y - s.h / 2, ui.num(falta.costo), G.s.plata >= falta.costo); golpe(falta.x - 70, falta.y - s.h, 140, s.h, 2, () => ui.compra('decor', falta.id)); });
    // bodega y teléfono
    const cap = G.capInsumos(), ins = G.s.insumos, llama = () => { if (G.llama()) ui.suena('tel'); else if (G.trineo?.estado === 'espera') G.manda('descargar', G.trineo); else ui.aviso(G.trineo ? 'El trineo ya viene en camino' : 'La bodega está llena'); };
    z_(180, () => {
      g.globalAlpha = ins < 1 ? .35 : 1; pon(g, sprite('cajas'), 1296, 188, .84); g.globalAlpha = 1; barra(1296, 192, ins / cap, 110); texto(`${Math.floor(ins)}/${cap}`, 1296, 226, 20); golpe(1215, 60, 165, 170, 2, llama);
      const suena = ins < cap * .3 && !G.trineo, r = suena && !calma ? Math.sin(t * 34) * .08 : 0; g.save(); g.translate(1170, 172); g.rotate(r); pon(g, sprite('telefono'), 0, 0, .8); g.restore(); golpe(1128, 90, 84, 90, 3, llama);
      if (suena && !G.s.personal.proveedor) globo(1170, 92, '!', D, llama, 1);
    });
    const tr = G.trineo; if (tr) z_(tr.y + 20, () => {
      g.save(); g.translate(tr.x, tr.y + 24 + (tr.estado !== 'espera' && !calma ? Math.sin(t * 20) * 2 : 0)); g.scale(tr.estado === 'sale' ? 1 : -1, 1); if (tr.estado !== 'sale') pon(g, sprite('trineo'), 0, 0, .95); else { pon(g, sprite('trineo'), 0, 0, .95); } g.restore();
      const o = tr.chofer ||= { x: 0, y: 0, cara: -1 }; o.x = tr.x + (tr.estado === 'sale' ? 76 : -76); o.y = tr.y - 2; o.cara = tr.estado === 'sale' ? 1 : -1; persona('rol:proveedor', o, .8, true);
      if (tr.estado === 'espera') { golpe(tr.x - 140, tr.y - 130, 280, 170, 5, () => { if (G.s.personal.proveedor) return ui.saluda('proveedor'); G.manda('descargar', tr); }); if (!G.s.personal.proveedor) globo(1440, 190, 'com:cafe', tr, () => G.manda('descargar', tr), 1); }
    });
    z_(838, () => { fondo(muro); });
    l.sort((a, b) => a[0] - b[0]); for (const [, f] of l) f();

    // globos por encima de todo
    for (const c of G.clientes) {
      const y = c.y - 104;
      if (c.estado === 'pide') globo(c.x + 46, y - 22, '!', c, () => { if (!G.manda('pedir', c)) ui.aviso('Un mesero ya va para allá'); }, c.pac, c.vip);
      else if (c.estado === 'espera') globo(c.x + 46, y - 22, 'com:' + c.receta, G.pedidos.find(p => p.c === c) || c, () => { const p = G.pedidos.find(p => p.c === c); if (!p || !(G.manda('llevar', p) || G.manda('preparar', p))) G.caricia(c); }, c.pac, c.vip);
      else if (c.estado === 'cola' && c.pac < .5) texto('…', c.x, y - 4, 34, '#7d9fd3');
    }
    const r = G.regalo; if (r) { g.save(); g.translate(r.x, r.y); g.scale(r.d, calma ? 1 : 1 + Math.sin(t * 10) * .05); g.fillStyle = 'rgba(251,224,140,.45)'; g.beginPath(); g.arc(0, -56, 74 + Math.sin(t * 5) * 6, 0, 7); g.fill(); pon(g, sprite('regalo'), 0, 0, 1.05); g.restore(); golpe(r.x - 80, r.y - 140, 160, 165, 9, G.abreRegalo); }
    pintaParts(dt);
    if (pos.t > 0) { pos.t -= dt; g.strokeStyle = '#fff'; g.lineWidth = 5; g.globalAlpha = Math.max(0, pos.t * 2.5); g.beginPath(); g.arc(pos.x, pos.y, 14 + (.4 - pos.t) * 70, 0, 7); g.stroke(); g.globalAlpha = 1; }
  };

  // ---------- toques, arrastre y zoom ----------
  const aMundo = (x, y) => [(x - W / 2) / cam.z + cam.x, (y - H / 2) / cam.z + cam.y];
  const toca = (x, y) => {
    const [mx, my] = aMundo(x, y), m = 8 / cam.z; pos = { x: mx, y: my, t: .4 };
    const l = golpes.filter(h => mx >= h.x - m && mx <= h.x + h.w + m && my >= h.y - m && my <= h.y + h.h + m);
    let q = null; for (const h of l) if (!q || h.prio >= q.prio) q = h;
    ui.suena('toque'); cam.libre = !(Math.abs(G.jugador.x - cam.x) < W / cam.z / 2 && Math.abs(G.jugador.y - cam.y) < H / cam.z / 2);
    if (q) q.fn(); else if (mx > 0 && mx < 1400 && my > 240 && my < 780) G.irA(mx, my); else lluvia('corazon', mx, my, 1);
  };
  const dedos = new Map(); let movio = 0, dist = 0;
  lienzo.addEventListener('pointerdown', e => { lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.offsetX, e.offsetY]); if (dedos.size === 1) movio = 0; else { movio = 99; dist = 0; } });
  lienzo.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId); if (!d) return; const dx = e.offsetX - d[0], dy = e.offsetY - d[1];
    if (dedos.size === 1) { movio += Math.hypot(dx, dy); if (movio > 9) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; cam.libre = true; } }
    dedos.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) zoom(q / dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); dist = q; }
  });
  const suelto = e => { const d = dedos.get(e.pointerId); dedos.delete(e.pointerId); dist = 0; if (e.type === 'pointerup' && d && movio <= 9) toca(e.offsetX, e.offsetY); };
  lienzo.addEventListener('pointerup', suelto); lienzo.addEventListener('pointercancel', suelto);
  const zoom = (f, x = W / 2, y = H / 2) => { const [a, b] = aMundo(x, y); cam.z = Math.min(1.6, Math.max(cam.min, cam.z * f)); cam.x = a - (x - W / 2) / cam.z; cam.y = b - (y - H / 2) / cam.z; };
  lienzo.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0012), e.offsetX, e.offsetY); }, { passive: false });
  const mide = () => {
    const r = lienzo.getBoundingClientRect(); if (!r.width) return; const primera = !W; W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); lienzo.width = W * dpr; lienzo.height = H * dpr;
    cam.min = Math.max(.3, W / (LIM.x1 - LIM.x0), H / (LIM.y1 - LIM.y0)); if (primera) cam.z = Math.min(1.1, Math.max(cam.min, Math.min(W / 700, H / (W > H ? 1090 : 900)))); if (primera) cam.y = W > H ? 380 : 470; cam.z = Math.max(cam.z, cam.min);
  };
  new ResizeObserver(mide).observe(lienzo); mide();
  return { pinta, suelta, lluvia, zoom, centra() { cam.libre = false; cam.x = G.jugador.x; cam.y = G.jugador.y - 60; }, rehace() { estiloHecho = -1; }, cam, golpes: () => golpes, toca, aPantalla: (x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2] };
};
