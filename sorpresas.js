// sorpresas.js: lo propio de cada mapa. Solo figuras y datos; lo que hacen está en juego.js.
'use strict';
// bueno: conviene pasar por encima. salta: se evita saltando. L: largo en metros. n: cuántos carriles ocupa.
const SORPRESAS = {
  playa: { t: 'ola', d: 'Olas que cruzan la pista', a: '¡Olas! Salta o busca un hueco', L: 1.6, n: 2, salta: 1 },
  nieve: { t: 'hielo', d: 'Hielo que resbala', a: '¡Hielo! Cambiar de carril cuesta más', L: 17, n: 3 },
  volcan: { t: 'lava', d: 'Ríos de lava', a: '¡Lava! Salta o busca un hueco', L: 3, n: 2, salta: 1 },
  desierto: { t: 'remolino', d: 'Remolinos que te avientan', a: '¡Remolino! No lo toques', L: 1.4, n: 1 },
  ciudad: { t: 'expres', d: 'Carriles exprés que te impulsan', a: 'Pisa el carril exprés', L: 12, n: 1, bueno: 1 },
  selva: { t: 'hongo', d: 'Hongos que te hacen rebotar', a: 'Rebota en los hongos', L: 1.6, n: 1, bueno: 1 },
  blanco: { t: 'pintura', d: 'Charcos de pintura que impulsan y tiñen tu estela', a: 'Pisa la pintura', L: 3, n: 1, bueno: 1 },
  espacio: { t: 'gravedad', d: 'Poca gravedad: los saltos duran más', a: 'Aquí hay poca gravedad', n: 0 },
};
const M_OLA = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: '#1b4a5e' });
const M_SORP = new THREE.MeshBasicMaterial({ vertexColors: true });
function mallaZona(q) { // q: { t, z, L, ks: carriles, c: color }
  const g = new THREE.Group(), R = rng(Math.round(q.z * 7) + 3), M = (f, mat = MAT) => { const L = list(); f(L); const m = new THREE.Mesh(geo(L), mat); m.frustumCulled = false; g.add(m); return m; }, X = q.ks.map(laneX), cx = (X[0] + X[X.length - 1]) / 2, w = X[X.length - 1] - X[0] + LANE;
  if (q.t === 'ola') {
    // una sola cresta que se enrosca: el mismo perfil recorre el ancho, más bajo en las puntas
    const P = [[-3, 0], [-2, .2], [-1.2, .62], [-.55, 1.08], [0, 1.32], [.5, 1.26], [.86, .92], [.5, .98], [.14, .72], [.04, .36], [.4, .03]], C = ['#0f6aa6', '#157fbd', '#1c97d0', '#2fb2e0', '#74d8ee', '#ffffff', '#f2fcff', '#1f93c6', '#157fb4', '#1a8cc0'], n = 5 * X.length, x0 = cx - w / 2 + .1, dx = (w - .2) / n;
    const S = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, h = .3 + .7 * Math.min(1, Math.sin(u * Math.PI) * 1.9), d = (R() - .5) * .3 - (1 - h) * .5; return P.map(([z, y], k) => [x0 + i * dx, y * h * (k > 2 && k < 7 ? .94 + R() * .14 : 1), z * (.55 + .45 * h) + d]); });
    g.ola = new THREE.Group(); g.add(g.ola); const A = (f, m) => { const o = M(f, m); g.remove(o); g.ola.add(o); return o; };
    A(L => C.forEach((c, k) => { const v = []; for (let i = 0; i < n; i++) { const a = S[i][k], b = S[i + 1][k], e = S[i][k + 1], f = S[i + 1][k + 1]; v.push(...a, ...e, ...b, ...b, ...e, ...f); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); put(L, q, c, mat4(0, 0, 0)); }), M_OLA);
    // espuma que se adelanta sobre el piso, con orilla irregular
    g.esp = M(L => { for (const [a, b, y, c] of [[2, .45, .025, '#7fd6ea'], [1.05, .3, .04, '#ffffff']]) { const v = []; let p = null; for (let i = 0; i <= n * 2; i++) { const x = x0 + i * dx / 2, z = (a + (R() - .5) * b * 2) * (.35 + .65 * Math.min(1, Math.sin(i / n / 2 * Math.PI) * 2)); if (p) v.push(p[0], y, -.2, p[0], y, p[1], x, y, -.2, x, y, -.2, p[0], y, p[1], x, y, z); p = [x, z]; } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); put(L, q, c, mat4(0, 0, 0)); } }, M_OLA);
    g.got = Array.from({ length: 4 * X.length }, () => { const m = M(L => ball(L, .09 + R() * .07, 0, 0, 0, '#ffffff', { d: 0 }), M_SORP); m.x0 = cx + (R() - .5) * (w - 1.6); m.k = R(); return m; });
  } else if (q.t === 'lava') {
    M(L => { box(L, w - .05, .07, q.L + .7, cx, .02, 0, '#3a2a30'); }); M(L => { box(L, w - .5, .05, q.L, cx, .06, 0, '#ff5a1c'); for (let i = 0; i < 6 * X.length; i++) box(L, .4 + R() * .9, .04, .2 + R() * .35, cx + (R() - .5) * (w - 1.7), .09, (R() - .5) * (q.L - .6), R() < .5 ? '#ffd23a' : '#ff9a2a'); }, M_SORP);
    g.bur = Array.from({ length: 3 * X.length }, () => { const m = M(L => ball(L, .3, 0, 0, 0, '#ffb02e', { d: 0 }), M_SORP); m.position.set(cx + (R() - .5) * (w - 1.4), .1, (R() - .5) * (q.L - .8)); return m; });
  } else if (q.t === 'hielo') {
    M(L => { box(L, w - .1, .05, q.L, cx, .03, 0, '#6fc9ee'); box(L, w - .5, .05, q.L - .5, cx, .045, 0, '#a9e4f9'); for (let i = 0; i < 16; i++) box(L, .1, .04, 1 + R() * 2.6, cx + (R() - .5) * (w - 1.6), .065, (R() - .5) * (q.L - 4), '#ffffff', { ry: .5 }); }, M_SORP);
    M(L => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = -q.L / 2 + (i + .5) * q.L / 7; limb(L, [s * (w / 2 + .1), 0, a], [s * (w / 2 + .15), .5 + R() * .6, a], .2, .02, '#d9f5ff', 4); } });
  } else if (q.t === 'remolino') {
    g.giro = []; for (let i = 0; i < 7; i++) { const m = M(L => { const r = .3 + i * .16; put(L, new THREE.CylinderGeometry(r + .12, r, .4, 7, 1), i % 2 ? '#d98a47' : '#b8652c', mat4(0, 0, 0, { rx: .1 }), .15); box(L, .5, .16, .16, r + .1, 0, 0, '#f6cf95'); }); m.position.set(cx, .3 + i * .42, 0); g.giro.push(m); }
    M(L => { put(L, new THREE.CylinderGeometry(1.25, 1.25, .05, 10), '#c97b3a', mat4(cx, .03, 0)); }, M_SORP);
  } else if (q.t === 'expres') {
    M(L => { box(L, 2.8, .05, q.L, cx, .03, 0, '#1d4fd0'); for (const s of [-1, 1]) box(L, .14, .05, q.L, cx + s * 1.3, .05, 0, '#ffffff'); }, M_SORP);
    g.fle = []; for (let i = 0; i < 5; i++) { const m = M(L => { for (const s of [-1, 1]) box(L, 1.15, .05, .42, s * .42, 0, .3, '#ffd23a', { ry: s * -.75 }); }, M_SORP); m.position.set(cx, .08, q.L / 2 - 1.4 - i * 2.3); g.fle.push(m); }
  } else if (q.t === 'hongo') {
    g.hon = new THREE.Group(); g.add(g.hon); g.hon.position.x = cx; const A = f => { const m = M(f); g.remove(m); g.hon.add(m); }; A(L => { limb(L, [0, 0, 0], [0, .5, 0], .5, .42, '#fbf0d8', 8); put(L, new THREE.SphereGeometry(1.25, 9, 4, 0, 6.2832, 0, 1.5708), '#e8432f', mat4(0, .42, 0, { sy: .62 }), .1); for (const [x, z] of [[0, 0], [.62, .3], [-.55, .42], [.2, -.7], [-.62, -.35]]) ball(L, .2, x, .42 + .72 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / 1.56)), z, '#ffffff', { d: 0, sy: .5 }); });
  } else if (q.t === 'pintura') {
    M(L => { put(L, new THREE.CylinderGeometry(1.2, 1.2, .05, 11), q.c, mat4(cx, .03, 0, { sz: 1.3 })); for (let i = 0; i < 8; i++) { const a = i * .785 + R(), r = 1.15 + R() * .5; put(L, new THREE.CylinderGeometry(.18 + R() * .2, .2, .05, 7), q.c, mat4(cx + Math.cos(a) * r * .9, .035, Math.sin(a) * r * 1.35)); } for (let i = 0; i < 3; i++) box(L, .5, .03, .16, cx - .4 + R() * .8, .065, -.7 + R() * 1.2, '#ffffff', { ry: .4 }); }, M_SORP);
  }
  g.position.z = -(q.z + q.L / 2); return g;
}
function animarZona(g, t, calma) {
  if (calma) t = 0; if (g.ola) { const k = Math.sin(t * 2.6 + g.position.z); g.ola.scale.set(1, .96 + k * .08, 1); g.ola.position.z = k * .22; g.esp.scale.z = 1 + Math.sin(t * 2.6 + g.position.z - 1) * .28; g.got.forEach(m => { const u = (t * .9 + m.k) % 1; m.position.set(m.x0, 1.15 + Math.sin(u * Math.PI) * .55 - u * .7, .5 + u * 1.1); m.scale.setScalar(1.1 - u * .7); }); }
  g.bur?.forEach((m, i) => { const u = (t * .8 + i * .37) % 1; m.scale.setScalar(Math.sin(u * Math.PI) * (u > .9 ? 1.4 : 1)); }); g.giro?.forEach((m, i) => { m.rotation.y = t * (9 - i * .5) + i; m.position.x += (g.giro[0].position.x + Math.sin(t * 4 + i * .6) * i * .05 - m.position.x) * (i ? 1 : 0); });
  g.fle?.forEach((m, i) => { m.scale.setScalar(.85 + .25 * Math.max(0, Math.sin(t * 9 - i * 1.1))); }); if (g.hon) { const k = Math.sin(t * 5 + g.position.z) * .05; g.hon.scale.set(1 - k, 1 + k, 1 - k); }
}
/* ---------- adornos de premio: van sobre la cabeza cuando no traes un sombrero de poder ---------- */
const ADORNOS = {
  fiesta: L => { limb(L, [0, 0, 0], [0, .95, 0], .4, .02, '#e0569b', 8); for (let i = 0; i < 3; i++) limb(L, [0, .12 + i * .26, 0], [0, .2 + i * .26, 0], .37 - i * .11, .34 - i * .11, ['#ffd23a', '#35cfe0', '#ffd23a'][i], 8); ball(L, .13, 0, .98, 0, '#ffffff', { d: 0 }); },
  flores: L => { const C = ['#ff6f91', '#ffd23a', '#ffffff', '#b07cf0']; for (let i = 0; i < 9; i++) { const a = i * .698; ball(L, .15, Math.cos(a) * .46, .1, Math.sin(a) * .46, C[i % 4], { d: 0 }); ball(L, .07, Math.cos(a) * .5, .2, Math.sin(a) * .5, '#ffb300', { d: 0 }); limb(L, [Math.cos(a) * .44, .04, Math.sin(a) * .44], [Math.cos(a + .7) * .44, .04, Math.sin(a + .7) * .44], .06, .06, '#3fae5a', 4); } },
  copa: L => { limb(L, [0, 0, 0], [0, .07, 0], .66, .66, '#1d2430', 10); limb(L, [0, .07, 0], [0, .22, 0], .41, .41, '#e23b34', 10); limb(L, [0, .22, 0], [0, .82, 0], .41, .47, '#1d2430', 10); },
  antenas: L => { limb(L, [0, 0, 0], [0, .08, 0], .42, .42, '#2b3a55', 9); for (const s of [-1, 1]) { limb(L, [s * .2, .05, 0], [s * .36, .75, 0], .05, .04, '#2b3a55', 5); ball(L, .17, s * .38, .85, 0, '#7dff8a', { d: 1 }); } },
  corona: L => { limb(L, [0, 0, 0], [0, .26, 0], .47, .5, '#ffc21a', 10); for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57, x = Math.cos(a) * .46, z = Math.sin(a) * .46; limb(L, [x, .22, z], [x * 1.12, .62, z * 1.12], .17, .02, '#ffd23a', 4); ball(L, .08, x * 1.12, .66, z * 1.12, '#ff4f6d', { d: 0 }); } },
};
const _ado = {}, geoAdorno = id => _ado[id] ||= (() => { const L = list(); ADORNOS[id](L); return geo(L); })();
function ponerAdorno(m, id) { // id '' lo quita
  if ((m.adId || '') === (id || '')) return; if (m.ado) { m.head.remove(m.ado); m.ado = null; } m.adId = id || ''; if (m.extra) m.extra.visible = !id && !(m.hatI >= 0); if (!id) return;
  const G = GEOS[m.id]; if (G.top === undefined) G.top = new THREE.Raycaster(new THREE.Vector3(.02, 5, -.1), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(G.h, MAT))[0]?.point.y ?? .3;
  m.ado = new THREE.Mesh(geoAdorno(id), MAT); m.ado.frustumCulled = false; m.ado.position.set(0, G.top - .06, -.1); m.ado.scale.setScalar({ jirafa: .62, camello: .62, avestruz: .5, tortuga: .7, cocodrilo: .75, ptero: .5, raton: .6, chihuahua: .62, hamster: .55, pez: .7, vaca: .7 }[m.id] || .85); m.head.add(m.ado);
}
/* ---------- estelas de premio ---------- */
const figura = (P, e) => { const s = new THREE.Shape(); P.forEach(([x, y], i) => i ? s.lineTo(x * e, y * e) : s.moveTo(x * e, y * e)); const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }); g.translate(0, 0, -.05); return g; };
const ESTELAS = {
  arcoiris: { f: (c, i, u, t) => c.setHSL((i * .045 + t * .15) % 1, .95, .6) },
  estrellas: { g: figura(Array.from({ length: 10 }, (_, i) => { const a = i * .6283 + 1.571, r = i % 2 ? .45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }), .27), f: (c, i, u) => c.set((i + u) % 3 ? '#ffe15a' : '#ffffff') },
  corazones: { g: figura([[0, -1], [-.95, .05], [-.95, .6], [-.5, .9], [0, .5], [.5, .9], [.95, .6], [.95, .05]], .26), f: (c, i, u) => c.set((i + u) % 2 ? '#ff5f8f' : '#ffb3cc') },
  oro: { f: (c, i, u, t) => c.set('#ffb300').lerp(_blanco, .5 + .5 * Math.sin(t * 7 + i * 1.7 + u * 3)) },
}, _blanco = new THREE.Color('#fffbe0');
