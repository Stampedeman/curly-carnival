// mundo.js: geometría low poly, animales, mapas y pista. No contiene reglas del juego.
'use strict';
// Curva el horizonte hacia abajo en todos los materiales.
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;',
  'float bz=min(-mvPosition.z,240.); mvPosition.y-=bz*bz*.00045; gl_Position = projectionMatrix * mvPosition;');

const LANE = 3, laneX = k => (k - 1) * LANE;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- piezas ---------- */
// Una "lista" junta piezas; mesh() las funde en una sola geometría de caras planas.
// El tono puede ser un número (gris que multiplica el color del animal) o un color '#hex'.
const _c = new THREE.Color();
function put(L, g, tone, m, jitter = 0) {
  if (g.index) g = g.toNonIndexed();
  g.applyMatrix4(m); const p = g.attributes.position.array;
  if (typeof tone === 'number') _c.setRGB(tone, tone, tone); else _c.set(tone);
  for (let i = 0; i < p.length; i += 9) {
    const j = 1 + (Math.random() - .5) * jitter;
    for (let k = 0; k < 9; k++) L.p.push(p[i + k]);
    for (let k = 0; k < 3; k++) L.c.push(_c.r * j, _c.g * j, _c.b * j);
  }
}
const list = () => ({ p: [], c: [] });
function geo(L) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3));
  g.computeVertexNormals(); return g;
}
const mat4 = (x, y, z, o = {}) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
function box(L, w, h, d, x, y, z, t, o = {}) { // top/front estrechan esas caras
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getY(i) > 0 ? o.top ?? 1 : 1, b = p.getZ(i) < 0 ? o.front ?? 1 : o.back ?? 1;
    p.setXYZ(i, p.getX(i) * a * b, p.getY(i) * b, p.getZ(i) * a);
  }
  put(L, g, t, mat4(x, y, z, o), o.j);
}
function ball(L, r, x, y, z, t, o = {}) { put(L, new THREE.IcosahedronGeometry(r, o.d ?? 1), t, mat4(x, y, z, o), o.j); }
function limb(L, a, b, r0, r1, t, n = 5, j) { // tronco de cono entre dos puntos
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1));
  put(L, new THREE.CylinderGeometry(r1, r0, d.length(), n), t, m, j);
}

/* ---------- animales (miran hacia -z) ---------- */
const eyes = (H, x, y, z, s = .1) => { for (const k of [-1, 1]) box(H, s * .7, s, s, k * x, y, z, .1); };
const pair = f => { f(-1); f(1); };
// quad: cuadrúpedo por proporciones. head = posición de la articulación de la cabeza.
function quad(o, deco) {
  const { w, h, l, leg, lw } = o, y = leg + h / 2, G = { B: list(), H: list(), T: list(), legs: [], head: o.head, tail: [0, leg + h * .8, l / 2 - .05] };
  if (!o.bare) box(G.B, w, h, l, 0, y, 0, 1, { top: .8, front: o.front ?? .92, back: o.back ?? .95 });
  if (o.neck) limb(G.B, [0, leg + h * .6, -l / 2 + .25], o.head, o.neck, o.neck * .75, 1.02);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const L = list(); limb(L, [0, .12, 0], [0, -leg, 0], lw * 1.15, lw * .8, .9); box(L, lw * 1.9, .14, lw * 2.2, 0, -leg + .07, -.04, .62);
    G.legs.push({ L, at: [sx * (w / 2 - lw), leg + .05, sz * (l / 2 - lw * 1.4)], ph: sx * sz > 0 ? 0 : Math.PI });
  }
  deco(G.B, G.H, G.T, G); return G;
}
const ANIMALES = {
  zorro: { n: 'Zorro', c: '#f26a2a', f: () => quad({ w: .72, h: .62, l: 1.45, leg: .62, lw: .11, head: [0, 1.35, -.8], neck: .28 }, (B, H, T) => {
    box(H, .66, .5, .55, 0, .1, -.12, 1.05, { front: .8 }); box(H, .3, .22, .5, 0, -.03, -.58, 1.3, { front: .5 }); box(H, .12, .1, .1, 0, .02, -.86, .15);
    pair(k => limb(H, [k * .22, .28, 0], [k * .3, .72, .04], .17, .01, .8, 4)); eyes(H, .28, .16, -.36);
    limb(T, [0, 0, 0], [0, .32, .5], .1, .27, .95); limb(T, [0, .32, .5], [0, .68, 1.02], .27, .16, 1.05); limb(T, [0, .68, 1.02], [0, .86, 1.3], .16, .01, 1.5);
  }) },
  conejo: { n: 'Conejo', c: '#f2a7bd', f: () => quad({ w: .8, h: .8, l: 1.15, leg: .4, lw: .14, head: [0, 1.32, -.55], front: .8 }, (B, H, T) => {
    ball(B, .52, 0, .8, .3, .97); ball(H, .42, 0, .1, -.1, 1.05); ball(H, .2, 0, -.05, -.42, 1.2, { d: 0 });
    pair(k => { limb(H, [k * .16, .4, 0], [k * .26, 1.2, .12], .11, .15, 1, 5); limb(H, [k * .26, 1.2, .12], [k * .28, 1.4, .15], .15, .02, 1, 5); limb(H, [k * .16, .45, -.07], [k * .26, 1.15, .0], .05, .08, .72, 4); });
    eyes(H, .33, .16, -.34); ball(T, .25, 0, -.05, .12, 1.35);
  }) },
  camello: { n: 'Camello', c: '#d9a04a', f: () => quad({ w: .78, h: .7, l: 1.6, leg: 1.0, lw: .12, head: [0, 2.25, -1.25] }, (B, H, T) => {
    limb(B, [0, 1.4, -.7], [0, 1.45, -1.15], .3, .22, 1); limb(B, [0, 1.38, -1.1], [0, 2.3, -1.25], .22, .16, 1);
    limb(B, [0, 1.6, -.36], [0, 2.2, -.36], .42, .13, .88, 6); limb(B, [0, 1.6, .4], [0, 2.2, .4], .42, .13, .88, 6);
    box(H, .34, .34, .7, 0, .08, -.22, 1.08, { front: .75 }); box(H, .28, .12, .2, 0, -.06, -.6, .75); pair(k => limb(H, [k * .14, .2, .08], [k * .26, .38, .12], .07, .01, .8, 4)); eyes(H, .17, .16, -.2);
    limb(T, [0, 0, 0], [0, -.5, .14], .04, .04, .9, 4); ball(T, .1, 0, -.55, .15, .55, { d: 0 });
  }) },
  elefante: { n: 'Elefante', c: '#7d93b8', f: () => quad({ w: 1.15, h: 1.05, l: 1.6, leg: .75, lw: .22, head: [0, 1.75, -.85] }, (B, H, T) => {
    ball(H, .52, 0, .05, -.15, 1.04); pair(k => { box(H, .75, .95, .1, k * .75, .02, .08, .84, { ry: k * .35, rz: k * .08, top: 1.15 }); limb(H, [k * .24, -.25, -.5], [k * .28, -.4, -.95], .07, .02, 1.7, 5); });
    limb(H, [0, 0, -.55], [0, -.6, -.85], .2, .15, .96); limb(H, [0, -.6, -.85], [0, -1.05, -.8], .15, .11, .92); limb(H, [0, -1.05, -.8], [0, -1.15, -1.05], .11, .08, .88); eyes(H, .42, .2, -.42);
    limb(T, [0, 0, 0], [0, -.65, .16], .05, .03, .9, 4); ball(T, .09, 0, -.7, .17, .4, { d: 0 });
  }) },
  jirafa: { n: 'Jirafa', c: '#f5b91f', f: () => quad({ w: .72, h: .72, l: 1.35, leg: 1.1, lw: .11, head: [0, 3.05, -1.05], neck: .3, front: 1, back: .8 }, (B, H, T) => {
    box(H, .36, .34, .72, 0, .06, -.2, 1.05, { front: .65 }); pair(k => { limb(H, [k * .1, .2, .05], [k * .12, .5, .05], .035, .035, .7, 4); ball(H, .07, k * .12, .54, .05, .45, { d: 0 }); limb(H, [k * .16, .14, .08], [k * .42, .22, .12], .08, .01, .85, 4); }); eyes(H, .17, .13, -.2);
    for (const [x, y, z, s] of [[-.33, 1.55, .3, .2], [.33, 1.5, .1, .22], [.33, 1.62, -.4, .17], [-.34, 1.45, -.25, .2], [0, 1.8, .25, .22], [.05, 1.81, -.2, .18]]) box(B, s, s, s, x, y, z, .66, { ry: 1, rz: .1 });
    for (const y of [.35, .62, .88]) ball(B, .13, 0, 1.55 + 1.5 * y, -.3 - .75 * y + .16, .66, { d: 0 });
    limb(T, [0, 0, 0], [0, -.6, .16], .035, .03, .9, 4); ball(T, .1, 0, -.65, .17, .4, { d: 0 });
  }) },
  leon: { n: 'León', c: '#e8902c', f: () => quad({ w: .82, h: .72, l: 1.6, leg: .68, lw: .15, head: [0, 1.5, -.85] }, (B, H, T) => {
    put(H, new THREE.CylinderGeometry(.68, .5, .42, 9), .62, mat4(0, .05, .1, { rx: Math.PI / 2 }), .15); ball(H, .42, 0, .08, -.18, 1.08); box(H, .34, .26, .34, 0, -.05, -.55, 1.25, { front: .8 }); box(H, .14, .1, .08, 0, .06, -.73, .2);
    pair(k => ball(H, .13, k * .36, .48, -.05, .95, { d: 0 })); eyes(H, .24, .2, -.5);
    limb(T, [0, 0, 0], [0, .1, .5], .06, .05, .95, 4); limb(T, [0, .1, .5], [0, .55, .8], .05, .04, .95, 4); ball(T, .18, 0, .65, .85, .55, { d: 0 });
  }) },
  tortuga: { n: 'Tortuga', c: '#3fae5a', f: () => quad({ w: 1.2, h: .3, l: 1.4, leg: .34, lw: .17, head: [0, .72, -.8] }, (B, H, T) => {
    put(B, new THREE.CylinderGeometry(.92, .98, .16, 8), .6, mat4(0, .6, .05)); put(B, new THREE.CylinderGeometry(.62, .92, .38, 8), .78, mat4(0, .86, .05), .22); put(B, new THREE.CylinderGeometry(.2, .62, .24, 8), .88, mat4(0, 1.16, .05), .22);
    limb(H, [0, -.05, .1], [0, .12, -.25], .16, .17, 1.15); box(H, .42, .38, .52, 0, .2, -.42, 1.25, { front: .75 }); eyes(H, .2, .28, -.5); limb(T, [0, -.1, 0], [0, -.05, .35], .1, .01, 1.15, 4);
  }) },
  cocodrilo: { n: 'Cocodrilo', c: '#5f9e3a', f: () => quad({ w: .9, h: .5, l: 1.6, leg: .36, lw: .14, head: [0, .75, -.8] }, (B, H, T) => {
    box(H, .62, .3, .5, 0, .06, -.18, 1.05); box(H, .5, .16, 1.0, 0, .06, -.85, 1.1, { front: .7 }); box(H, .46, .1, .95, 0, -.1, -.82, .85, { front: .7 }); pair(k => { ball(H, .12, k * .2, .27, -.25, 1.1, { d: 0 }); for (let i = 0; i < 4; i++) limb(H, [k * (.23 - i * .02), 0, -.55 - i * .2], [k * (.23 - i * .02), -.12, -.55 - i * .2], .04, .005, 2, 4); }); eyes(H, .22, .29, -.34, .08);
    limb(T, [0, -.15, 0], [0, -.2, .75], .34, .22, 1); limb(T, [0, -.2, .75], [0, -.12, 1.5], .22, .02, 1);
    for (let i = 0; i < 5; i++) pair(k => limb(B, [k * .2, .84, -.6 + i * .32], [k * .2, 1.04, -.54 + i * .32], .11, .01, .65, 4)); for (let i = 0; i < 4; i++) limb(T, [0, .1 - i * .05, .15 + i * .3], [0, .32 - i * .06, .22 + i * .3], .1, .01, .65, 4);
  }) },
  gato: { n: 'Gato', c: '#7d7390', f: () => quad({ w: .58, h: .54, l: 1.3, leg: .6, lw: .1, head: [0, 1.36, -.78], neck: .22 }, (B, H, T) => {
    ball(H, .42, 0, .1, -.08, 1.04, { sx: 1.08, sy: .92, sz: .9 }); pair(k => { limb(H, [k * .25, .33, -.05], [k * .33, .78, -.03], .2, .01, .92, 4); limb(H, [k * .25, .36, -.12], [k * .32, .68, -.1], .11, .01, 1.5, 4); ball(H, .13, k * .1, -.05, -.42, 1.45, { d: 0 }); for (const y of [-.06, .04]) limb(H, [k * .2, -.03, -.44], [k * .62, y, -.4], .016, .006, 1.7, 3); });
    box(H, .1, .07, .07, 0, .04, -.52, 1.75, { front: .6 }); eyes(H, .19, .17, -.42, .13);
    ball(B, .26, 0, 1.0, -.62, 1.4, { d: 0 }); let a = [0, 0, 0]; for (const b of [[0, .3, .3], [0, .75, .4], [0, 1.12, .3], [0, 1.3, .08], [0, 1.24, -.12]]) { limb(T, a, b, .085, .08, 1, 5); a = b; } ball(T, .1, 0, 1.24, -.13, 1.4, { d: 0 });
  }) },
  rino: { n: 'Rinoceronte', c: '#8a8f94', f: () => quad({ w: 1.1, h: .95, l: 1.7, leg: .58, lw: .2, head: [0, 1.2, -.85] }, (B, H, T) => {
    box(B, 1.2, .8, .5, 0, 1.12, -.5, .92, { top: .8 }); box(H, .6, .56, .95, 0, .02, -.35, 1.05, { front: .7 }); limb(H, [0, .12, -.75], [0, .8, -.98], .16, .01, 1.6, 5); limb(H, [0, .22, -.42], [0, .52, -.46], .11, .01, 1.5, 5); pair(k => limb(H, [k * .2, .24, .05], [k * .3, .56, .05], .12, .02, .85, 4)); eyes(H, .27, .12, -.4);
    limb(T, [0, 0, 0], [0, -.5, .14], .05, .03, .8, 4);
  }) },
  avestruz: { n: 'Avestruz', c: '#7a5cc9', f: () => biped({ leg: 1.05, x: .22, lw: .07, head: [0, 2.55, -.75] }, (B, H, T) => {
    ball(B, .62, 0, 1.45, 0, 1, { sz: 1.25, sx: .95, j: .12 }); limb(B, [0, 1.6, -.6], [0, 2.55, -.75], .13, .08, 1.35); pair(k => ball(B, .4, k * .52, 1.5, .1, .72, { sx: .35, sz: 1.35, sy: .85 }));
    ball(H, .2, 0, .06, -.05, 1.4); limb(H, [0, .03, -.18], [0, -.02, -.5], .09, .02, .75, 4); eyes(H, .16, .12, -.12, .08);
    for (const [x, y] of [[-.28, .2], [0, .34], [.28, .2], [-.15, .02], [.15, .02]]) limb(T, [x * .4, y * .4, 0], [x * 1.3, y + .22, .6], .16, .05, 1.35, 5);
  }) },
  pinguino: { n: 'Pingüino', c: '#2f6f9f', f: () => biped({ leg: .2, x: .24, lw: .12, foot: .42, head: [0, 1.5, -.05] }, (B, H, T, G) => {
    ball(B, .62, 0, .85, 0, 1, { sy: 1.2, sx: .95, sz: .85 }); ball(B, .5, 0, .82, -.17, 1.9, { sy: 1.15, sx: .9, sz: .85 }); ball(H, .42, 0, .1, 0, 1); ball(H, .3, 0, .04, -.17, 1.9); limb(H, [0, .06, -.4], [0, .02, -.72], .12, .01, .6, 4); eyes(H, .2, .2, -.36);
    limb(T, [0, -.1, -.1], [0, -.3, .3], .15, .02, .8, 4);
    pair(k => { const L = list(); box(L, .1, .8, .34, k * .06, -.36, 0, .8, { top: .8 }); G.legs.push({ L, at: [k * .48, 1.2, 0], ph: k > 0 ? 0 : Math.PI, wing: k }); }); G.tail = [0, .6, .5];
  }) },
};
function biped(o, deco) {
  const G = { B: list(), H: list(), T: list(), legs: [], head: o.head, tail: [0, o.leg + .55, .6] };
  for (const s of [-1, 1]) { const L = list(); limb(L, [0, .2, 0], [0, -o.leg, 0], o.lw * 1.4, o.lw, .8); box(L, o.lw * 2.6, .1, o.foot || .36, 0, -o.leg + .05, -.1, .6); G.legs.push({ L, at: [s * o.x, o.leg, 0], ph: s > 0 ? 0 : Math.PI }); }
  deco(G.B, G.H, G.T, G); return G;
}
const GEOS = {};
function hacerAnimal(id, color) {
  const def = GEOS[id] ||= (() => { const g = ANIMALES[id].f(); return { b: geo(g.B), h: geo(g.H), t: geo(g.T), head: g.head, tail: g.tail, legs: g.legs.map(l => ({ g: geo(l.L), at: l.at, ph: l.ph, wing: l.wing })) }; })();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, color, transparent: true });
  const root = new THREE.Group(), body = new THREE.Group(), M = g => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; };
  body.add(M(def.b)); const head = M(def.h), tail = M(def.t); head.position.set(...def.head); tail.position.set(...def.tail); body.add(head, tail);
  const legs = def.legs.map(l => { const m = M(l.g); m.position.set(...l.at); m.userData = l; body.add(m); return m; });
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.95, 9), new THREE.MeshBasicMaterial({ color: '#3a1c10', transparent: true, opacity: .28, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .04; sh.scale.y = 1.25; root.add(body, sh);
  return { root, body, head, tail, legs, mat, sh, ph: Math.random() * 6 };
}
// Pose del animal según su estado.
function animar(m, r, dt) {
  m.ph += dt * (3 + r.v * .48); const air = r.y > .05, a = air ? .25 : Math.min(1, r.v / 16), p = m.ph;
  for (const l of m.legs) { const u = l.userData; if (u.wing) l.rotation.z = u.wing * (air ? 1.3 : .35 + Math.sin(p * 2) * .15); else l.rotation.x = air ? (u.at[2] < 0 ? 1 : -1) : Math.sin(p + u.ph) * .85 * a; }
  m.squash = (m.squash ?? 1) + ((r.duck > 0 ? .45 : 1) - (m.squash ?? 1)) * Math.min(1, dt * 18);
  m.body.scale.set(1 + (1 - m.squash) * .35, m.squash, 1 + (1 - m.squash) * .25);
  m.body.position.y = r.y + Math.abs(Math.sin(p)) * .1 * a; m.head.rotation.x = Math.sin(p * 2) * .06 * a; m.tail.rotation.set(Math.sin(p * 2) * .1, Math.sin(p) * .22, 0);
  m.body.rotation.x = air ? r.vy * .018 : Math.sin(p * 2) * .03 * a;
  m.body.rotation.z = r.st === 'out' ? Math.min(Math.PI, (m.fall = (m.fall || 0) + dt * 6)) : r.inv > .4 ? Math.sin(r.inv * 22) * .22 : -(r.lean || 0) * .1;
  if (r.st === 'out') m.body.position.y = 1.2 * Math.sin(m.body.rotation.z / 2);
  m.body.rotation.y = -(r.lean || 0) * .12; m.sh.scale.set(1 - r.y * .15, 1.25 - r.y * .18, 1);
}

/* ---------- mapas ---------- */
const MAPAS = {
  desierto: { n: 'Desierto', luz: ['#fff4e0', '#f3d2b4'], sky: ['#1f9fb5', '#7fcbc4', '#ffe0a6'], fog: '#ffe0a6', sun: '#fff6d6', sand: '#f0a75e', dune: '#e9954f', track: '#ffd296', dash: '#fff0cf', edge: '#c9653c', mesa: ['#e8825a', '#f3a877'], cactus: '#23875a', rock: '#b5563c', log: '#7c3f2a', bar: '#c22f3a', bar2: '#fff0cf', bone: '#fff3dc', bush: '#8d9c45' },
  blanco: { n: 'Mundo blanco', luz: ['#ffffff', '#dfe6ea'], sky: ['#dfe6e8', '#f1f4f4', '#ffffff'], fog: '#ffffff', sun: '#ffffff', sand: '#eef1f1', dune: '#e6eaeb', track: '#ffffff', dash: '#d3dadb', edge: '#c3cccd', mesa: ['#d8dfe0', '#e8eced'], cactus: '#8d9b9e', rock: '#b4bfc1', log: '#97a4a7', bar: '#54666a', bar2: '#ffffff', bone: '#dde3e4', bush: '#cdd5d6' },
  playa: { n: 'Playa', tipo: 'playa', cerros: .45, luz: ['#fff6e2', '#e9d3ac'], sky: ['#1c8fd6', '#6fcdea', '#d6f4f0'], fog: '#cdeff0', sun: '#fffbe0', sand: '#f6dba0', dune: '#f1cf8c', track: '#d9a873', dash: '#fff3d6', edge: '#fff3e6', mesa: ['#3f9f97', '#7cc6c4'], cactus: '#f4553f', rock: '#e2b56c', log: '#8a5a3a', bar: '#12a0b5', bar2: '#ffffff', bone: '#f8ead0', bush: '#3f9d58', mar: ['#1577b8', '#2ba6cf', '#7fdbe0'], tela: ['#f4553f', '#ffc21a', '#12b5ad', '#ee6fa6'], hoja: '#2f9e57' },
  ciudad: { n: 'Ciudad', tipo: 'ciudad', luz: ['#fff7ea', '#cfd3dc'], sky: ['#4f9bd9', '#a5d2ea', '#eef0e6'], fog: '#dfe9ea', sun: '#fffbe6', sand: '#c3c8cb', dune: '#aab2b5', track: '#5d6671', dash: '#fff6dc', edge: '#e6e8e6', mesa: ['#8fa6b8', '#b7c8d2'], cactus: '#ffc21a', rock: '#f2722b', log: '#c9cdcb', bar: '#f2722b', bar2: '#ffffff', bone: '#8f9797', bush: '#4c9a5c', casas: ['#e07a5f', '#f0c38a', '#7fb2b0', '#d8d3c7', '#a7748c', '#6d8fb3'], hoja: '#4c9a5c' },
};
// Cada mapa se corre de día, de tarde o de noche. Sale de la semilla de la carrera, así todos ven lo mismo en línea.
const MOMENTOS = ['dia', 'tarde', 'noche'], momentoDe = seed => MOMENTOS[rng(seed + 4242)() * 3 | 0];
const HORA = {
  tarde: { sky: ['#54408f', '#ee6f86', '#ffbf6a'], fog: '#ffb27a', sun: '#fff0a8', luz: ['#ffc08a', '#b98098'], hemi: '#ffdccb', mesa: ['#a8507a', '#d8767a'], int: [.74, .5] },
  noche: { sky: ['#0a1136', '#1f2d68', '#46589c'], fog: '#33427f', sun: '#f7f3dc', luz: ['#dbe3ff', '#6673ad'], hemi: '#bcc8f5', mesa: ['#1b2654', '#27346c'], int: [.66, .62] },
};
const HORA_BLANCO = { tarde: { sky: ['#b7a6d2', '#f2c1c4', '#ffe8d2'], fog: '#ffe6d6', sun: '#fff6d8', mesa: ['#e3bfc6', '#f3d6d0'], luz: ['#ffe2cc', '#d9bccb'] }, noche: { sky: ['#2a3252', '#56628e', '#98a5c8'], fog: '#98a5c8', mesa: ['#6b779e', '#8591b6'] } };
function ambiente(map, mom = 'dia') { const id = Object.hasOwn(MAPAS, map) ? map : 'desierto'; return { hemi: '#ffffff', int: [.72, .5], ...MAPAS[id], ...HORA[mom], ...(id === 'blanco' ? HORA_BLANCO[mom] : null), mom }; }
const CH = 120; // largo de cada tramo de terreno
const duneH = (x, z) => { const e = Math.max(0, Math.abs(x) - 9) / 40; return e * (3 + 5 * Math.sin(x * .09 + z * .031) + 3.5 * Math.sin(z * .07 - x * .05)) - Math.min(1, e * 4) * .3; };
function cactus(L, x, y, z, s, c) {
  limb(L, [x, y - .3, z], [x, y + 3 * s, z], .36 * s, .32 * s, c, 6, .12); limb(L, [x, y + 3 * s, z], [x, y + 3.25 * s, z], .32 * s, .12 * s, c, 6);
  for (const [k, h] of [[-1, 1.2], [1, 1.7]]) { limb(L, [x, y + h * s, z], [x + k * .85 * s, y + (h + .1) * s, z], .2 * s, .2 * s, c, 5, .12); limb(L, [x + k * .85 * s, y + h * s, z], [x + k * .85 * s, y + (h + 1) * s, z], .22 * s, .14 * s, c, 5, .12); }
}
function palmera(L, x, y, z, s, P) {
  const k = Math.sin(x * 7 + z) * .9; let a = [x, y - .3, z]; for (let i = 1; i <= 4; i++) { const b = [x + k * (i / 4) ** 2 * s, y + i * 1.25 * s, z]; limb(L, a, b, (.3 - i * .03) * s, (.22 - i * .02) * s, P.log, 6, .15); a = b; }
  for (let i = 0; i < 7; i++) { const q = i / 7 * 6.28 + x, m = [a[0] + Math.cos(q) * 1.3 * s, a[1] + .35 * s, a[2] + Math.sin(q) * 1.3 * s], e = [a[0] + Math.cos(q) * 2.5 * s, a[1] - .75 * s, a[2] + Math.sin(q) * 2.5 * s]; limb(L, a, m, .1 * s, .36 * s, P.hoja, 3, .15); limb(L, m, e, .36 * s, .02, P.hoja, 3, .15); }
  for (let i = 0; i < 3; i++) ball(L, .2 * s, a[0] + Math.cos(i * 2.1) * .3 * s, a[1] - .15 * s, a[2] + Math.sin(i * 2.1) * .3 * s, '#6b4226', { d: 0 });
}
function sombrilla(L, x, y, z, s, c, c2) { // lona de gajos en dos tonos
  limb(L, [x, y - .2, z], [x, y + 2.5 * s, z], .07 * s, .06 * s, '#fff6e6', 5); for (let i = 0; i < 8; i++) { const p = q => [x + Math.cos(q * .7854) * 1.35 * s, y + 2.05 * s, z + Math.sin(q * .7854) * 1.35 * s]; tria(L, [x, y + 2.75 * s, z], p(i + 1), p(i), i % 2 ? c2 : c); }
}
const tria = (L, a, b, c, t) => { _c.set(t); L.p.push(...a, ...b, ...c); for (let u = 0; u < 3; u++) L.c.push(_c.r, _c.g, _c.b); };
const plano = (L, a, b, c, d, t) => { tria(L, a, b, c, t); tria(L, a, c, d, t); };
function playa(L, N, P, R, z0) {
  const tela = () => P.tela[R() * P.tela.length | 0], noche = P.mom === 'noche';
  for (let b = 0; b < 24; b++) plano(L, [-21.6 - R() * 1.6, .03, z0 - b * 5], [-19.4 - R(), .05, z0 - b * 5], [-19.4 - R(), .05, z0 - b * 5 - 5], [-21.6 - R() * 1.6, .03, z0 - b * 5 - 5], '#ffffff'); // espuma
  for (let b = 0; b < 15; b++) for (const s of [-1, 1]) {
    const z = z0 - b * 8 - R() * 7, k = R(), x = s < 0 ? -(8 + R() * 9) : 8 + R() ** 1.4 * 46, y = altura('playa', x, z);
    if (k < .36) palmera(L, x + s, y, z, .85 + R() * .6, P);
    else if (k < .6 && x < 26) { const c = tela(); sombrilla(L, x, y, z, 1, c, '#fff6e6'); box(L, 1.1, .05, 2.2, x + 1.5, y + .08, z, tela()); box(L, .9, .16, .4, x + 1.5, y + .16, z - .8, '#fff6e6'); }
    else if (k < .72) { put(L, new THREE.CylinderGeometry(.5, .7, .7, 6), P.rock, mat4(x, y + .3, z), .1); put(L, new THREE.ConeGeometry(.45, .6, 6), P.rock, mat4(x, y + .95, z), .1); }
    else if (k < .84) limb(L, [x, y - .2, z], [x + .3, y + 2.3, z], .36, .1, tela(), 4); // tabla de surf clavada
    else if (s > 0 && x > 18) { const c = tela(); box(L, 4, 2.4, 3.6, x + 3, y + 1.5, z, '#fff3dc'); put(L, new THREE.ConeGeometry(3.6, 1.8, 4), c, mat4(x + 3, y + 3.6, z, { ry: .785 }), .1); box(L, .05, 1.5, 1, x + .97, y + 1.1, z, '#8a5a3a'); }
  }
  for (let b = 0; b < 4; b++) { const x = -32 - R() * 45, z = z0 - b * 30 - R() * 20, c = tela(); box(L, 1.6, .8, 4.4, x, .1, z, '#fff6e6', { front: .3 }); limb(L, [x, .4, z], [x, 5.4, z], .09, .06, '#8a5a3a', 4); tria(L, [x, 5.2, z], [x, 1, z], [x, 1, z + 2.4], c); tria(L, [x, 5, z], [x, 1, z - .2], [x, 1, z - 1.8], '#ffffff'); }
  for (let b = 0; b < 12; b++) { const s = b % 2 ? 1 : -1, z = z0 - b * 10 - 3; limb(L, [s * 5.7, 0, z], [s * 5.7, 1.5, z], .1, .08, P.log, 5); ball(noche ? N : L, .2, s * 5.7, 1.65, z, noche ? '#ffd879' : tela(), { d: 0 }); }
}
function ciudad(L, N, P, R, z0) {
  const noche = P.mom === 'noche', luz = noche ? .6 : P.mom === 'tarde' ? .3 : 0, vid = () => R() < luz ? '#ffdf86' : noche ? '#26335f' : R() < .5 ? '#a9d3df' : '#8fc0d1', casa = () => P.casas[R() * P.casas.length | 0], W = LANE * 1.5 + .2;
  for (const s of [-1, 1]) {
    box(L, .4, .2, CH, s * (W + .2), .08, z0 - CH / 2, P.edge);
    for (let b = 0; b < 12; b++) { // fachadas pegadas a la banqueta
      const zc = z0 - b * 10 - 5, w = 8.4 + R() * 1.4, D = 9, h = 7 + R() * R() * 24, x0 = s * (13 + R() * 1.2), c = casa(), x1 = x0 + s * D, za = zc + w / 2, zb = zc - w / 2; box(L, D, h, w, (x0 + x1) / 2, h / 2, zc, c); box(L, D + .5, .5, w + .3, (x0 + x1) / 2, h, zc, '#f4efe4');
      const F = Math.floor((h - 4) / 2.6), xf = x0 - s * .04; for (let f = 0; f < F; f++) { const y = 4 + f * 2.6; for (let u = 0; u < 3; u++) { const z = zc + (u - 1) * w * .3; plano(N, [xf, y, z + .75], [xf, y, z - .75], [xf, y + 1.5, z - .75], [xf, y + 1.5, z + .75], vid()); const xx = x0 + s * D * (.2 + u * .3), zz = za + .04; plano(N, [xx - .7, y, zz], [xx + .7, y, zz], [xx + .7, y + 1.5, zz], [xx - .7, y + 1.5, zz], vid()); } }
      plano(N, [xf, .5, zc + w * .36], [xf, .5, zc - w * .36], [xf, 2.5, zc - w * .36], [xf, 2.5, zc + w * .36], luz && R() < .8 ? '#ffe9ac' : vid()); const t = casa(); plano(L, [x0, 3.3, zc + w * .42], [x0, 3.3, zc - w * .42], [x0 - s * 1.3, 2.7, zc - w * .42], [x0 - s * 1.3, 2.7, zc + w * .42], t);
      if (b % 3 === 0) { const H = 18 + R() * 22, X = s * (34 + R() * 14); box(L, 11, H, 11, X, H / 2, zc, casa(), { top: .85 }); for (let y = 6; y < H - 3; y += 3.4) plano(N, [X - s * 5.55, y, zc + 4], [X - s * 5.55, y, zc - 4], [X - s * 5.4, y + 1.4, zc - 4], [X - s * 5.4, y + 1.4, zc + 4], vid()); }
    }
    for (let b = 0; b < 5; b++) { const z = z0 - b * 24 - (s > 0 ? 4 : 16); limb(L, [s * 6.4, 0, z], [s * 6.4, 5, z], .13, .09, '#2f3d48', 5); limb(L, [s * 6.4, 5, z], [s * 5.2, 5.4, z], .08, .07, '#2f3d48', 4); ball(luz ? N : L, .3, s * 5.1, 5.25, z, luz ? '#ffeaa6' : '#f4efe4', { d: 0, sy: .6 }); }
    for (let b = 0; b < 8; b++) { const z = z0 - b * 15 - R() * 9, x = s * (7.8 + R() * 2.6), k = R();
      if (k < .5) { box(L, 1.3, .5, 1.3, x, .25, z, P.edge); limb(L, [x, .4, z], [x, 2, z], .15, .12, '#7a5a42', 5); ball(L, 1.15, x, 2.9, z, P.hoja, { d: 0, ry: R() * 6, j: .15 }); }
      else if (k < .68) { box(L, .6, .12, 2, x, .55, z, '#a0643c'); box(L, .1, .6, 2, x + s * .3, .9, z, '#a0643c'); for (const e of [-.8, .8]) box(L, .5, .5, .12, x, .25, z + e, '#2f3d48'); }
      else if (k < .84) { limb(L, [x, 0, z], [x, .75, z], .22, .2, '#e23b34', 7); ball(L, .23, x, .82, z, '#e23b34', { d: 0 }); limb(L, [x - .35, .5, z], [x + .35, .5, z], .1, .1, '#e23b34', 5); }
      else { box(L, .9, 1.2, .8, x, .6, z, '#2f7fd1'); box(L, 1, .15, .9, x, 1.25, z, '#f4efe4'); } }
  }
}
// Altura del terreno a los lados de la pista
const altura = (tipo, x, z) => tipo === 'ciudad' ? 0 : tipo === 'playa' ? (x < -13 ? -.12 : x < 0 ? 0 : duneH(x, z) * .4) : duneH(x, z);
function terreno(i, P, R, total, carriles = 3) {
  const T = P.tipo, N = list();
  const L = list(), z0 = -i * CH, xs = [-90, -62, -44, -31, -21, -13, -7.2, 7.2, 13, 21, 31, 44, 62, 90], n = 10, q = CH / n;
  const V = (a, b) => { const x = xs[a], z = z0 - b * q; return [x, Math.abs(x) < 8 ? 0 : altura(T, x, z), z]; };
  const tri = (a, b, c, t, j) => { const k = 1 + (R() - .5) * j; _c.set(t); L.p.push(...a, ...b, ...c); for (let u = 0; u < 3; u++) L.c.push(_c.r * k, _c.g * k, _c.b * k); };
  for (let b = 0; b < n; b++) for (let a = 0; a < xs.length - 1; a++) {
    const A = V(a, b), B = V(a + 1, b), C = V(a + 1, b + 1), D = V(a, b + 1), t = T === 'playa' && a < 4 ? P.mar[a < 1 ? 0 : a < 3 ? 1 : 2] : Math.abs(a - 6) > 2 ? P.dune : P.sand;
    if (a % 2 ^ b % 2) { tri(A, B, C, t, .07); tri(A, C, D, t, .07); } else { tri(A, B, D, t, .07); tri(B, C, D, t, .07); }
  }
  const W = LANE * carriles / 2 + .2, flat = (x0, x1, za, zb, y, t, j = .0) => { tri([x0, y, za], [x1, y, za], [x1, y, zb], t, j); tri([x0, y, za], [x1, y, zb], [x0, y, zb], t, j); };
  for (let b = 0; b < 12; b++) { const z = z0 - b * 10; flat(-W, W, z, z - 10, .02, P.track, .035); for (let k = 1; k < carriles; k++) { const x = (k - carriles / 2) * LANE; flat(x - .07, x + .07, z - 1, z - 5, .035, P.dash); } }
  if (T === 'playa') for (let b = 0; b < 40; b++) flat(-W, W, z0 - b * 3 - .06, z0 - b * 3 + .06, .03, P.log);
  if (T !== 'ciudad') for (let b = 0; b < 24; b++) for (const s of [-1, 1]) if (R() < .8) ball(L, .22 + R() * .3, s * (W + .35 + R() * .5), .05, z0 - b * 5 - R() * 4, P.edge, { d: 0, ry: R() * 6, sy: .7, j: .15 });
  if (T) (T === 'playa' ? playa : ciudad)(L, N, P, R, z0); else for (let b = 0; b < 15; b++) for (const s of [-1, 1]) {
    const x = s * (8.5 + R() ** 1.6 * 50), z = z0 - b * 8 - R() * 7, y = duneH(x, z), k = R();
    if (k < .34) cactus(L, x, y, z, .8 + R() * 1, P.cactus);
    else if (k < .58) { const r = .6 + R() * 1.8; ball(L, r, x, y + r * .25, z, P.rock, { d: 0, ry: R() * 6, sy: .8, j: .15 }); ball(L, r * .5, x + r, y + .1, z + .4, P.rock, { d: 0, ry: R() * 6, j: .15 }); }
    else if (k < .8) for (let u = 0; u < 5; u++) { const a = u * 1.26; limb(L, [x, y - .1, z], [x + Math.cos(a) * .7, y + .6 + R() * .4, z + Math.sin(a) * .7], .1, .01, P.bush, 4, .1); }
    else if (k < .85) { for (let u = 0; u < 5; u++) for (const e of [-1, 1]) { const h = 2.4 - Math.abs(u - 2) * .4, zz = z - u * .9; limb(L, [x + e * 1.2, y - .2, zz], [x + e * 1.1, y + h * .6, zz], .13, .11, P.bone, 4); limb(L, [x + e * 1.1, y + h * .6, zz], [x + e * .25, y + h, zz], .11, .04, P.bone, 4); } }
    else if (k < .93 && Math.abs(x) > 28) { const w = 5 + R() * 5, h = 8 + R() * 9; put(L, new THREE.CylinderGeometry(w * .72, w, h, 7), P.mesa[0], mat4(x * 1.25, y + h / 2 - 1, z, { ry: R() * 3 }), .1); put(L, new THREE.CylinderGeometry(w * .6, w * .72, h * .25, 7), P.mesa[1], mat4(x * 1.25, y + h * 1.12 - 1, z), .1); }
  }
  const m = new THREE.Mesh(geo(L), MAT); m.frustumCulled = false; m.userData.i = i; if (N.p.length) { const n = new THREE.Mesh(geo(N), MAT_LUZ); n.frustumCulled = false; m.add(n); } return m;
}
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), MAT_LUZ = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
// Obstáculos: 1 bajo (saltar), 2 alto (agacharse), 3 cactus (esquivar)
function geosObst(P) {
  const O = {}, mk = (k, f) => { const L = list(); f(L); O[k] = geo(L); };
  mk('1', L => { ball(L, .62, -.6, .28, 0, P.rock, { d: 0, sy: .9, j: .2 }); ball(L, .72, .15, .3, .05, P.rock, { d: 0, ry: 1, sy: .95, j: .2 }); ball(L, .55, .8, .25, 0, P.rock, { d: 0, ry: 2, j: .2 }); });
  mk('111', L => { limb(L, [-4.8, .48, 0], [4.8, .48, 0], .5, .44, P.log, 7, .18); limb(L, [4.75, .48, 0], [4.86, .48, 0], .34, .34, P.bone, 7); limb(L, [-4.86, .48, 0], [-4.75, .48, 0], .38, .38, P.bone, 7); limb(L, [-1.6, .7, 0], [-1.9, 1.05, .1], .15, .1, P.log, 5); limb(L, [2.3, .7, 0], [2.6, 1.05, -.1], .15, .1, P.log, 5); });
  const bar = (L, w) => { for (const s of [-1, 1]) limb(L, [s * w / 2, 0, 0], [s * w / 2, 3.1, 0], .15, .12, P.log, 5); const n = Math.round(w / .7), q = w / n; for (let i = 0; i < n; i++) box(L, q, 1.1, .22, -w / 2 + q * (i + .5), 2.2, 0, i % 2 ? P.bar2 : P.bar); };
  mk('2', L => bar(L, 2.75)); mk('222', L => bar(L, 9.6));
  mk('3', L => { cactus(L, 0, 0, 0, 1.02, P.cactus); ball(L, .4, .5, .1, .3, P.rock, { d: 0 }); });
  if (P.tipo === 'playa') {
    mk('1', L => { for (const [x, h, q] of [[-.8, .55, .42], [0, .8, .5], [.8, .55, .42]]) { put(L, new THREE.CylinderGeometry(q * .85, q, h, 7), P.rock, mat4(x, h / 2, 0), .12); put(L, new THREE.ConeGeometry(q * .8, .4, 7), P.rock, mat4(x, h + .18, 0), .12); } box(L, 2, .4, .5, 0, .2, 0, P.rock); limb(L, [0, 1.1, 0], [0, 1.6, 0], .03, .03, P.log, 4); tria(L, [0, 1.6, 0], [0, 1.3, 0], [.4, 1.45, 0], P.cactus); });
    mk('3', L => { sombrilla(L, 0, 0, 0, 1.02, P.cactus, '#fff6e6'); box(L, .9, .6, .6, .5, .3, .2, '#2f86dd'); box(L, .95, .14, .65, .5, .66, .2, '#ffffff'); box(L, .7, .5, .5, -.6, .25, .1, P.tela[1]); });
  }
  if (P.tipo === 'ciudad') {
    mk('1', L => { for (const x of [-.85, 0, .85]) { box(L, .7, .08, .7, x, .04, 0, P.rock); limb(L, [x, .06, 0], [x, .42, 0], .27, .19, P.rock, 7); limb(L, [x, .42, 0], [x, .64, 0], .19, .13, '#ffffff', 7); limb(L, [x, .64, 0], [x, 1, 0], .13, .05, P.rock, 7); } });
    mk('111', L => { for (const x of [-3.2, 0, 3.2]) { box(L, 3.1, .5, .8, x, .25, 0, P.log); box(L, 3.1, .5, .36, x, .72, 0, P.log); for (const e of [-1, 0, 1]) box(L, .5, .26, .05, x + e, .74, .2, e ? P.rock : '#ffffff'); } });
    mk('3', L => { box(L, 2, .62, 3, 0, .66, -1, P.cactus); box(L, 1.7, .62, 1.6, 0, 1.25, -1, P.cactus, { top: .8 }); box(L, 1.35, .42, .06, 0, 1.24, -.16, '#26335f'); for (const e of [-1, 1]) { box(L, .06, .4, 1.2, e * .8, 1.22, -1, '#26335f'); box(L, .36, .18, .06, e * .72, .74, .52, '#e23b34'); for (const z of [0, -2]) limb(L, [e * .82, .34, z], [e * 1.05, .34, z], .34, .34, '#22282e', 8); } box(L, .62, .24, .3, 0, 1.68, -1, '#ffffff'); box(L, 2.02, .1, 2.8, 0, .72, -1, '#22282e'); });
  } return O;
}
const PUERTAS = ['#12b5ad', '#ffc21a', '#ee4b8f'];
const letras = ['A', 'B', 'C'].map((t, i) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), tx = new THREE.CanvasTexture(c);
  const draw = () => { g.fillStyle = PUERTAS[i]; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.strokeStyle = '#12343b'; g.lineWidth = 22; g.lineJoin = 'round'; g.font = '190px "Lilita One",Rubik,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(t, 128, 138); g.fillText(t, 128, 138); tx.needsUpdate = true; };
  draw(); document.fonts?.load('190px "Lilita One"').then(draw, () => {}); return new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: .86, side: THREE.DoubleSide });
});
const panel = new THREE.PlaneGeometry(2.7, 3.6);
function arco(tones, h) { const L = list(), W = LANE * 1.5; for (let i = 0; i < 4; i++) limb(L, [-W + i * LANE, 0, 0], [-W + i * LANE, h, 0], .2, .16, '#12343b', 6); for (let i = 0; i < 3; i++) box(L, LANE, .5, .5, -W + LANE * (i + .5), h, 0, tones[i]); return new THREE.Mesh(geo(L), MAT); }
function meta() {
  const L = list(); for (const s of [-1, 1]) limb(L, [s * 5.2, 0, 0], [s * 5.2, 6, 0], .35, .28, '#f4553f', 6);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) box(L, .87, .8, .3, -4.78 + i * .87, 5 + j * .8, 0, (i + j) % 2 ? '#12343b' : '#ffffff'); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) box(L, .94, .02, .9, -4.23 + i * .94, .05, -j * .9, (i + j) % 2 ? '#12343b' : '#ffffff');
  return new THREE.Mesh(geo(L), MAT);
}
function cielo(P) {
  const g = new THREE.SphereGeometry(50, 24, 16), p = g.attributes.position, col = [], a = new THREE.Color(P.sky[0]), b = new THREE.Color(P.sky[1]), c = new THREE.Color(P.sky[2]), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 50; h < .22 ? k.copy(c).lerp(b, Math.max(0, h) / .22) : k.copy(b).lerp(a, Math.min(1, (h - .22) / .45)); col.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const G = new THREE.Group(), bm = o => new THREE.MeshBasicMaterial({ fog: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, ...o });
  const add = (g, m, o) => { const q = new THREE.Mesh(g, m); q.renderOrder = o; q.frustumCulled = false; G.add(q); return q; };
  add(g, bm({ vertexColors: true }), -9);
  const s = add(new THREE.CircleGeometry(5.2, 14), bm({ color: P.sun }), -8); s.position.set(-9, P.mom === 'tarde' ? 7.5 : 11, -46); if (P.mom === 'tarde') s.scale.setScalar(1.35); if (P.mom === 'noche') s.scale.setScalar(.62); s.lookAt(0, 0, 0);
  if (P.mom === 'noche') { const q = rng(9), E = list(); for (let i = 0; i < 170; i++) { const a = q() * 6.283, h = .16 + q() * .8, w = Math.sqrt(1 - h * h) * 47, z = .07 + q() ** 3 * .2, m = new THREE.Matrix4().lookAt(new THREE.Vector3(Math.sin(a) * w, h * 47, Math.cos(a) * w), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).setPosition(Math.sin(a) * w, h * 47, Math.cos(a) * w); put(E, new THREE.CircleGeometry(z, 4), q() < .2 ? '#ffe9b0' : '#ffffff', m); } add(geo(E), bm({ vertexColors: true }), -8.5); const c = add(new THREE.CircleGeometry(.75, 7), bm({ color: '#dcd8c0' }), -7.9); c.position.set(-9.6, 11.6, -45.5); c.lookAt(0, 0, 0); }
  const R = rng(5); [[P.mesa[1], 46, 5.2, -7], [P.mesa[0], 44, 3.4, -6]].forEach(([c, r, hh, o]) => {
    const L = list(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + R() * .15, w = 1.8 + R() * 3, h = hh * (P.cerros ?? 1) * (.35 + R() * .8) * (P.tipo === 'ciudad' ? 1.5 : 1); put(L, P.tipo === 'ciudad' ? new THREE.BoxGeometry(w * 1.1, h + 8, w * 1.1) : new THREE.CylinderGeometry(w * .7, w, h + 8, 6), c, mat4(Math.sin(a) * r, (h - 8) / 2, Math.cos(a) * r, { ry: P.tipo === 'ciudad' ? a : 0 })); }
    const lite = new THREE.Color(P.fog); for (let i = 0; i < L.c.length; i += 3) { k.setRGB(L.c[i], L.c[i + 1], L.c[i + 2]).lerp(lite, o === -7 ? .62 : .42); L.c[i] = k.r; L.c[i + 1] = k.g; L.c[i + 2] = k.b; }
    add(geo(L), bm({ vertexColors: true }), o);
  });
  return G;
}

/* ---------- sombreros ---------- */
// El orden importa: el número de cada sombrero viaja en la pista y en la sala en línea.
const SOMBREROS = [
  { n: 'Resorte', d: 'Súper brinco', c: '#35b04a', f: L => { limb(L, [0, 0, 0], [0, .1, 0], .55, .55, 1, 9); limb(L, [0, .1, 0], [0, .4, 0], .36, .34, 1, 9); let a = [.24, .4, 0]; for (let i = 1; i <= 18; i++) { const t = i * .8, b = [Math.cos(t) * .24, .4 + i * .035, Math.sin(t) * .24]; limb(L, a, b, .045, .045, 1.5, 4); a = b; } ball(L, .22, 0, 1.18, 0, 1.25); } },
  { n: 'Hélice', d: 'Impulso', c: '#2f86dd', f: L => { put(L, new THREE.SphereGeometry(.46, 8, 4, 0, 6.2832, 0, 1.5708), 1, mat4(0, 0, 0), .15); box(L, .5, .07, .4, 0, .04, -.5, .75, { front: .8 }); limb(L, [0, .42, 0], [0, .68, 0], .05, .05, .6, 5); for (const k of [-1, 1]) box(L, .62, .05, .2, k * .34, .68, 0, 1.6, { rx: k * .35 }); ball(L, .1, 0, .72, 0, .6, { d: 0 }); } },
  { n: 'Guante', d: 'Empuja a un rival', c: '#e23b34', use: true, f: L => { limb(L, [0, 0, 0], [0, .22, 0], .42, .4, 1.5, 8); limb(L, [0, .2, 0], [0, .42, 0], .24, .28, .8, 7); ball(L, .42, 0, .74, -.06, 1, { sz: 1.15 }); ball(L, .18, .38, .66, -.12, .85, { sz: 1.4 }); } },
  { n: 'Mago', d: 'Deja una trampa invisible', c: '#6a45b8', use: true, f: L => { limb(L, [0, 0, 0], [0, .08, 0], .68, .64, .9, 9); limb(L, [0, .08, 0], [0, .22, 0], .41, .38, 1.7, 9); limb(L, [0, .22, 0], [.04, .7, .04], .38, .2, 1, 8); limb(L, [.04, .7, .04], [.24, 1.1, .16], .2, .02, 1.05, 7); } },
  { n: 'Banana', d: 'Dispara 3 misiles', c: '#ffd21f', f: L => { limb(L, [0, 0, 0], [0, .14, 0], .4, .36, .75, 8); for (const a of [0, 2.09, 4.19]) banana(L, a); ball(L, .1, 0, .98, 0, .4, { d: 0 }); } },
];
function banana(L, a) { const p = [[.05, .95], [.26, .8], [.36, .52], [.3, .25], [.14, .08]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]), w = [.05, .13, .16, .13, .04]; for (let i = 0; i < 4; i++) limb(L, p[i], p[i + 1], w[i], w[i + 1], 1 + i * .04, 5); }
SOMBREROS.forEach(h => { const L = list(); h.f(L); h.g = geo(L); h.m = new THREE.MeshLambertMaterial({ vertexColors: true, color: h.c }); });
const mallaSombrero = i => { const m = new THREE.Mesh(SOMBREROS[i].g, SOMBREROS[i].m); m.frustumCulled = false; return m; };
const GEO_BANANA = (() => { const L = list(); banana(L, 0); const g = geo(L); g.translate(0, -.5, -.2); return g; })();
const HALOS = SOMBREROS.map(h => new THREE.MeshBasicMaterial({ color: h.c, transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide }));
function sombreroEnPista(i) { const g = new THREE.Group(), h = mallaSombrero(i), r = new THREE.Mesh(new THREE.RingGeometry(.75, 1.15, 10), HALOS[i]); h.scale.setScalar(1.35); r.rotation.x = -Math.PI / 2; r.position.y = .06; r.frustumCulled = false; g.add(h, r); g.userData.h = h; return g; }
// Altura de la coronilla de cada animal, medida con un rayo sobre la malla de la cabeza.
function ponerSombrero(m, id, i) {
  if (m.hatI === i) return; m.hatI = i; if (m.hat) { m.head.remove(m.hat); m.hat = null; } if (i < 0) return;
  const G = GEOS[id]; if (G.top === undefined) { const q = new THREE.Mesh(G.h, MAT); G.top = new THREE.Raycaster(new THREE.Vector3(.02, 5, -.1), new THREE.Vector3(0, -1, 0)).intersectObject(q)[0]?.point.y ?? .3; }
  m.hat = mallaSombrero(i); m.hat.position.set(0, G.top - .06, -.1); m.hat.scale.setScalar({ jirafa: .62, camello: .62, avestruz: .5, tortuga: .7, cocodrilo: .75, elefante: 1 }[id] || .8); m.head.add(m.hat);
}
// Marcas de acierto y error que flotan sobre los rivales
const MARCAS = [['#e23b34', g => { g.moveTo(42, 42); g.lineTo(86, 86); g.moveTo(86, 42); g.lineTo(42, 86); }], ['#2fae57', g => { g.moveTo(36, 66); g.lineTo(56, 86); g.lineTo(92, 44); }]].map(([c, f]) => {
  const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.lineWidth = 16; g.lineCap = g.lineJoin = 'round'; f(g); g.stroke();
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, fog: false, depthTest: false });
});
const GEO_MARCA = new THREE.PlaneGeometry(1.5, 1.5);
function puertaAyuda() { const g = new THREE.Group(); g.add(arco(['#ffb300', '#ffb300', '#ffb300'], 4.1)); letras.forEach((l, k) => { const m = new THREE.Mesh(panel, l); m.position.set(laneX(k), 1.85, 0); g.add(m); }); g.traverse(o => o.frustumCulled = false); g.visible = false; return g; }
const MAT_TRAMPA = new THREE.MeshBasicMaterial({ color: '#6a45b8', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }), GEO_TRAMPA = new THREE.RingGeometry(.4, 1.2, 6);
const GEO_GLOBO = new THREE.PlaneGeometry(1, 1); let GLOBOS = {}; document.fonts?.load('50px "Lilita One"').then(() => { GLOBOS = {}; }, () => {});
// Globito de cómic: grito, frase o emoji. Las frases largas van en dos renglones y los emojis solos van más grandes.
// Cada renglón se dibuja aparte y se centra por los píxeles que de verdad ocupa: los navegadores miden mal los emojis.
function globo(t) {
  if (GLOBOS[t]) return GLOBOS[t]; const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, solo = !/[a-záéíóúñ0-9]/i.test(t), px = solo ? 84 : 50, F = px + 'px "Lilita One",Rubik,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif', z = lienzo(1, 1).getContext('2d'); z.font = F; const mide = x => z.measureText(x).width;
  let L = [t]; if (mide(t) > 330 && t.includes(' ')) { const w = t.split(' '), peor = q => Math.max(...q.map(mide)); L = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]).reduce((m, x) => peor(x) < peor(m) ? x : m); }
  const tinta = x => { const c = lienzo(Math.ceil(mide(x)) + 120, px * 2), g = c.getContext('2d', { willReadFrequently: true }); g.font = F; g.fillStyle = '#12343b'; g.textBaseline = 'alphabetic'; g.fillText(x, 60, px * 1.4); const d = g.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = 0, e = c.height, f = 0; for (let y = 0; y < c.height; y++) for (let u = 0; u < c.width; u++) if (d[(y * c.width + u) * 4 + 3] > 40) { a = Math.min(a, u); b = Math.max(b, u + 1); e = Math.min(e, y); f = Math.max(f, y + 1); } return b > a ? { c, a, e, w: b - a, h: f - e, base: px * 1.4 } : { c, a: 0, e: 0, w: 1, h: 1, base: 1 }; };
  const M = L.map(tinta), paso = 54, alto = (L.length - 1) * paso + (M[0].base - M[0].e) + (M[M.length - 1].e + M[M.length - 1].h - M[M.length - 1].base), w = Math.max(130, Math.max(...M.map(m => m.w)) + 72), h = Math.max(solo ? 126 : 100, Math.ceil(alto) + 52), c = lienzo(w, h), g = c.getContext('2d');
  g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#12343b'; g.fillStyle = '#fffdf8'; g.beginPath(); for (const [x, y] of [[26, 7], [w - 26, 7], [w - 7, h / 2], [w - 26, h - 7], [26, h - 7], [7, h / 2]]) g.lineTo(x, y); g.closePath(); g.fill(); g.stroke();
  const y0 = (h - alto) / 2 + M[0].base - M[0].e; M.forEach((m, i) => g.drawImage(m.c, m.a, m.e, m.w, m.h, Math.round((w - m.w) / 2), Math.round(y0 + i * paso - m.base + m.e), m.w, m.h));
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, fog: false, depthTest: false }); m.map.minFilter = THREE.LinearFilter; m.userData = { w: w / 140, h: h / 140, c }; return GLOBOS[t] = m;
}
// Piquito que une el globo con la cabeza de quien habla: triángulo oscuro y encima uno claro
const MAT_PICO = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false, depthTest: false, side: THREE.DoubleSide });
function hacerGlobo() { const g = new THREE.BufferGeometry(), o = new THREE.Color('#12343b'), l = new THREE.Color('#fffdf8'); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([o, o, o, l, l, l].flatMap(q => [q.r, q.g, q.b]), 3)); const m = new THREE.Mesh(GEO_GLOBO, MAT_PICO), p = new THREE.Mesh(g, MAT_PICO); m.renderOrder = 10; p.renderOrder = 11; m.frustumCulled = p.frustumCulled = false; p.matrixAutoUpdate = false; return { m, p }; }

/* ---------- la grieta y la dimensión de Eustaquio II ---------- */
const neon = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
function grieta() {
  const g = new THREE.Group(), add = (geo, m, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(0, 2.1, z); q.frustumCulled = false; g.add(q); return q; };
  add(new THREE.CircleGeometry(1.45, 7), neon('#2a0650')).scale.y = 1.4; const a = add(new THREE.RingGeometry(1.25, 1.6, 7), neon('#ff3fd8'), .05), b = add(new THREE.RingGeometry(.75, .95, 5), neon('#b04bff'), .08), c = add(new THREE.RingGeometry(.25, .4, 4), neon('#c8ff3d'), .1);
  g.userData.giro = [a, b, c]; for (const q of [a, b, c]) q.scale.y = 1.35; g.visible = false; return g;
}
// Eustaquio II, según la figura de referencia: un solo verde, lomo jorobado, ojos en prisma y ancas dobladas. Mira hacia +z.
const VERDE = '#35cf6c';
function tubo(L, R, forma, t, j) { // une anillos [z, abajo, arriba, ancho] con caras planas
  const P = R.map(([z, a, b, w]) => forma.map(([x, y]) => [x * w, a + (b - a) * y, z])), n = forma.length, f = [];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, A = P[i][k], B = P[i][q], C = P[i + 1][q], D = P[i + 1][k]; (i + k) % 2 ? f.push(A, B, C, A, C, D) : f.push(A, B, D, B, C, D); }
  for (const [Q, v] of [[P[0], 1], [P[P.length - 1], 0]]) for (let k = 1; k < n - 1; k++) v ? f.push(Q[0], Q[k + 1], Q[k]) : f.push(Q[0], Q[k], Q[k + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat(), 3)); put(L, g, t, mat4(0, 0, 0), j);
}
function eustaquioMalla() {
  const E = list(), O = list(), v = VERDE, F = [[0, 0], [.62, .05], [1, .36], [.86, .72], [.4, 1], [-.4, 1], [-.86, .72], [-1, .36], [-.62, .05]];
  tubo(E, [[-1.95, .35, .85, .4], [-1.6, .18, 1.55, .85], [-.95, .12, 2.15, 1.08], [-.2, .2, 2.72, 1.12], [.5, .5, 3.08, 1.08], [1.05, .85, 3.12, 1.0], [1.42, 1.25, 2.78, .84], [1.55, 1.6, 2.35, .6]], F, v, .1);
  pair(k => {
    // ojo: prisma sobre la cabeza con la cara delantera negra
    box(E, .74, .72, 1.25, k * .62, 3.08, .66, v, { top: .7, front: .72, ry: k * .24, j: .1 }); box(O, .46, .36, .08, k * .77, 3.08, 1.27, '#0d1311', { top: .78, ry: k * .32 }); box(O, .1, .09, .05, k * .7, 3.16, 1.34, '#ffffff', { ry: k * .32 });
    // anca: muslo ancho que sube hasta la rodilla, pierna que regresa y pie largo hacia adelante
    ball(E, .95, k * 1.12, 1.0, -.72, v, { sx: .66, sy: 1.02, sz: 1.15, rx: -.35, j: .1 }); limb(E, [k * 1.05, .75, -1.35], [k * 1.42, 1.4, .1], .7, .52, v, 6, .1); limb(E, [k * 1.42, 1.5, .16], [k * 1.4, .32, -1.0], .52, .34, v, 6, .1); limb(E, [k * 1.38, .2, -1.2], [k * 1.55, .17, .3], .34, .22, v, 5, .1);
    for (const e of [-.28, 0, .28]) limb(E, [k * 1.55, .13, .2], [k * 1.6 + e, .07, .82 - Math.abs(e) * .5], .13, .07, v, 5);
    // brazo recto y mano con deditos
    limb(E, [k * .78, 1.75, .85], [k * 1.0, .3, 1.42], .6, .24, v, 6, .1); limb(E, [k * 1.0, .24, 1.35], [k * 1.06, .14, 1.85], .2, .16, v, 5); for (const e of [-.3, -.1, .1, .3]) limb(E, [k * 1.06, .12, 1.75], [k * 1.08 + e, .06, 2.32 - Math.abs(e) * .5], .1, .055, v, 5);
  });
  tubo(E, [[1.5, 2.02, 2.07, .74], [1.56, 2.02, 2.07, .66]], [[-1, 0], [1, 0], [1, 1], [-1, 1]], '#1c8a45'); // boca
  put(E, new THREE.CylinderGeometry(.36, .32, .2, 7), '#ffcf2e', mat4(0, 3.2, .45)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; limb(E, [Math.sin(a) * .32, 3.28, .45 + Math.cos(a) * .32], [Math.sin(a) * .41, 3.62, .45 + Math.cos(a) * .41], .1, .015, '#ffcf2e', 4); }
  const m = new THREE.Mesh(geo(E), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#04210f' })), o = new THREE.Mesh(geo(O), new THREE.MeshBasicMaterial({ vertexColors: true })); m.add(o); m.scale.set(1.08, .9, 1); return m;
}
const L_PANTANO = 42; // largo del tramo que se repite mientras corres
function pantano() {
  const s = new THREE.Scene(), P = { sky: ['#14032b', '#5a12a6', '#f03ad0'], fog: '#7a1cc4', sun: '#ffb3f6', mesa: ['#2c0650', '#4d1090'] }, R = rng(22), L = list(), N = list();
  s.fog = new THREE.Fog(P.fog, 14, 62); s.add(new THREE.HemisphereLight('#f0dcff', '#5a10a0', .7)); const l = new THREE.DirectionalLight('#ffe9fb', .62); l.position.set(-5, 9, 8); s.add(l); const sky = cielo(P); s.add(sky);
  const W = list(); put(W, new THREE.CircleGeometry(90, 9), '#3a0c6b', mat4(0, -.3, 0, { rx: -Math.PI / 2 })); s.add(new THREE.Mesh(geo(W), MAT));
  const hoja = (x, z, r, y = 0) => { put(L, new THREE.CylinderGeometry(r, r * .92, .16, 9), '#8a2be0', mat4(x, y, z, { ry: R() * 6 }), .12); put(N, new THREE.RingGeometry(r * .93, r * 1.03, 9), '#ff4fdc', mat4(x, y + .1, z, { rx: -Math.PI / 2 })); };
  for (let i = 0; i < 7; i++) hoja((i % 2 ? .35 : -.35), -3 - i * 6, 3.05, i % 2 ? -.02 : 0); // camino de nenúfares
  for (let i = 0; i < 12; i++) hoja((i % 2 ? 1 : -1) * (5.5 + R() * 14), -R() * L_PANTANO, .6 + R() * 1.3);
  for (let i = 0; i < 26; i++) { const k = i % 2 ? 1 : -1, x = k * (5 + R() * 15), z = -(i + .5) / 26 * L_PANTANO, h = 1 + R() * 2.4;
    if (i % 3) { limb(L, [x, -.3, z], [x, h, z], .16, .12, '#d9b3ff', 5); put(N, new THREE.ConeGeometry(.5 + h * .22, .55 + h * .12, 7), R() < .5 ? '#ff43d6' : '#c8ff3d', mat4(x, h + .2, z)); }
    else { const H = 6 + R() * 6; limb(L, [x * 1.3, -.4, z], [x * 1.3 - k * 1.2, H * .6, z], .6, .36, '#250546', 6); limb(L, [x * 1.3 - k * 1.2, H * .6, z], [x * 1.3 - k * .2, H, z], .36, .12, '#250546', 5); limb(L, [x * 1.3 - k * 1.2, H * .55, z], [x * 1.3 - k * 2.4, H * .8, z + 1], .2, .05, '#250546', 5); ball(L, 1.5, x * 1.3 - k * .2, H, z, '#7420c9', { d: 0, sy: .6, j: .2 }); ball(L, 1, x * 1.3 - k * 2.4, H * .82, z + 1, '#8e2be0', { d: 0, sy: .6, j: .2 }); } }
  const gl = geo(L), gn = geo(N), mn = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), tramos = [-1, 0, 1, 2].map(i => { const g = new THREE.Group(); g.userData.i = i; g.add(new THREE.Mesh(gl, MAT), new THREE.Mesh(gn, mn)); s.add(g); return g; });
  const rana = new THREE.Group(), cuerpo = eustaquioMalla(), T = list(), TN = list(); put(T, new THREE.CylinderGeometry(3, 2.4, .3, 9), '#a53df0', mat4(0, -.15, 0), .12); s.add(rana); put(TN, new THREE.RingGeometry(2.8, 3.1, 9), '#c8ff3d', mat4(0, .02, 0, { rx: -Math.PI / 2 })); rana.add(cuerpo, new THREE.Mesh(geo(T), MAT), new THREE.Mesh(geo(TN), mn)); rana.userData.cuerpo = cuerpo;
  // Objetos míticos: la corona teletransporta, el pergamino maldice
  const C = list(); put(C, new THREE.CylinderGeometry(.62, .55, .35, 7, 1, true), '#ffcf2e', mat4(0, 0, 0)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; limb(C, [Math.sin(a) * .58, .15, Math.cos(a) * .58], [Math.sin(a) * .74, .72, Math.cos(a) * .74], .17, .02, '#ffcf2e', 4); ball(C, .09, Math.sin(a) * .74, .76, Math.cos(a) * .74, '#ff3fd8', { d: 0 }); }
  const G = list(); box(G, 1, 1.2, .06, 0, 0, 0, '#fff0c9'); for (const y of [-.64, .64]) limb(G, [-.65, y, 0], [.65, y, 0], .13, .13, '#b04bff', 6); for (let i = 0; i < 4; i++) box(G, .7, .07, .09, 0, .36 - i * .22, 0, '#4d1090');
  const objetos = [C, G].map(L => { const m = new THREE.Mesh(geo(L), MAT); m.visible = false; s.add(m); return m; });
  const F = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.09), neon('#e4ff7a'), 60); s.add(F); s.traverse(q => q.frustumCulled = false); return { s, sky, rana, objetos, F, tramos };
}
// Llamas que rodean al corredor cuando va encendido
function llamas() {
  const g = new THREE.Group(), R = rng(3); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28, m = new THREE.Mesh(new THREE.ConeGeometry(.2 + R() * .12, .9 + R() * .7, 5), neon(['#ff3b1f', '#ff8a1c', '#ffd23a'][i % 3])); m.position.set(Math.sin(a) * .62, .6 + R() * .9, .15 + Math.cos(a) * .85); m.userData.f = i * 1.7; m.userData.y = m.position.y; m.frustumCulled = false; g.add(m); } return g;
}

/* ---------- utilería de la animación de entrada ---------- */
const TAPAS = ['#e23b34', '#2f7fd1', '#3fae5a', '#ffc21a', '#7a5cc9', '#12a59d'];
function libro(i) { const L = list(), c = TAPAS[i % TAPAS.length]; box(L, 1.25, .06, .95, 0, .03, 0, c); box(L, 1.25, .06, .95, 0, .29, 0, c); box(L, .07, .3, .95, -.6, .16, 0, c); box(L, 1.14, .21, .85, .02, .16, 0, '#fff6e0'); const m = new THREE.Mesh(geo(L), MAT); m.frustumCulled = false; return m; }
function torreLibros(n, k = 0) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const b = libro(i + k); b.position.set(Math.sin(i * 2.3 + k) * .12, i * .32, Math.cos(i * 1.7) * .08); b.rotation.y = Math.sin(i * 3.1 + k) * .45; g.add(b); } return g; }
function libroAbierto(c) { // mira hacia +z, hacia quien lee; la hoja suelta gira sobre el lomo
  const g = new THREE.Group(), L = list(); for (const k of [-1, 1]) { box(L, 1, 1.25, .06, k * .5, 0, -Math.abs(k) * .1, c, { ry: k * .22 }); box(L, .92, 1.14, .09, k * .47, 0, -.03, '#fff6e0', { ry: k * .22 }); for (let i = 0; i < 5; i++) box(L, .6, .05, .02, k * .47, .36 - i * .17, .035, '#b9c4c4', { ry: k * .22 }); }
  g.add(new THREE.Mesh(geo(L), MAT)); const H = list(); box(H, .9, 1.12, .015, .45, 0, 0, '#ffffff'); const h = new THREE.Mesh(geo(H), MAT); h.position.z = .05; g.add(h); g.userData.hoja = h; g.traverse(o => o.frustumCulled = false); return g;
}
function trofeo(s = 1) { const L = list(), c = '#ffc21a'; limb(L, [0, 0, 0], [0, .22, 0], .5, .42, '#7c3f2a', 7); limb(L, [0, .22, 0], [0, .7, 0], .12, .12, c, 6); limb(L, [0, .7, 0], [0, 1.6, 0], .25, .6, c, 8); pair(k => { limb(L, [k * .52, 1.45, 0], [k * .9, 1.3, 0], .07, .07, c, 5); limb(L, [k * .9, 1.3, 0], [k * .4, .95, 0], .07, .07, c, 5); }); const m = new THREE.Mesh(geo(L), MAT); m.scale.setScalar(s); m.frustumCulled = false; return m; }
// Letrero del Gran Premio: solo dibujos, sin letras. fotos = imágenes de los animales.
function letrero(fotos) {
  const g = new THREE.Group(), L = list(); for (const k of [-1, 1]) limb(L, [k * 3, 0, -.15], [k * 3, 6.6, -.15], .2, .15, '#7c3f2a', 6); box(L, 8.2, 4.7, .22, 0, 4.2, -.02, '#7c3f2a'); g.add(new THREE.Mesh(geo(L), MAT));
  const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const x = c.getContext('2d'), tx = new THREE.CanvasTexture(c);
  const pinta = () => { x.fillStyle = '#ffc93c'; x.fillRect(0, 0, 1024, 576); x.fillStyle = '#ffdc78'; for (let i = 0; i < 16; i += 2) { x.beginPath(); x.moveTo(512, 300); x.arc(512, 300, 800, i * .3927, (i + 1) * .3927); x.fill(); }
    for (const y of [0, 512]) for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#12343b' : '#ffffff'; x.fillRect(i * 32, y + j * 32, 32, 32); }
    const P = [[10, 190, 1.7], [215, 62, 1.35], [660, 60, 1.45], [740, 250, 1.7], [190, 330, 1.45]]; fotos.forEach((f, i) => { const [a, b, s] = P[i % P.length]; x.drawImage(f, a - 60, b - 20, 200 * s, 160 * s); });
    x.fillStyle = '#12343b'; x.beginPath(); x.arc(520, 300, 118, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(520, 300, 106, 0, 7); x.fill(); x.fillStyle = '#f5a800'; x.strokeStyle = '#f5a800'; x.lineWidth = 13; x.beginPath(); x.moveTo(468, 236); x.lineTo(572, 236); x.lineTo(556, 306); x.lineTo(530, 326); x.lineTo(530, 350); x.lineTo(556, 364); x.lineTo(484, 364); x.lineTo(510, 350); x.lineTo(510, 326); x.lineTo(484, 306); x.fill(); for (const k of [-1, 1]) { x.beginPath(); x.moveTo(520 + k * 48, 250); x.lineTo(520 + k * 76, 256); x.lineTo(520 + k * 62, 292); x.lineTo(520 + k * 38, 300); x.stroke(); } tx.needsUpdate = true; };
  pinta(); for (const f of fotos) f.decode?.().then(pinta, () => {}); const m = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 4.35), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(0, 4.2, .12); g.add(m); const t = trofeo(1.1); t.position.set(0, 6.5, 0); g.add(t); g.traverse(o => o.frustumCulled = false); return g;
}

// Insignia del poder de un rival: icono sobre fondo claro, sin color, para que no parezca un equipo
const _ins = {}; function insignia(id, trazo) { if (!_ins[id]) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#12343b'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#fffdf8'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.translate(64, 64); x.scale(3, 3); x.translate(-12, -12); x.fillStyle = '#12343b'; x.fill(new Path2D(trazo)); _ins[id] = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }); } const m = new THREE.Mesh(GEO_INS, _ins[id]); m.frustumCulled = false; m.renderOrder = 8; return m; }
const GEO_INS = new THREE.PlaneGeometry(1, 1);
