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
  pez: { n: 'Pez', c: '#ff8a3c', f: () => biped({ leg: .42, x: .2, lw: .08, foot: .36, head: [0, 1.14, -.45] }, (B, H, T, G) => {
    ball(B, .62, 0, 1.12, .1, 1, { sx: .74, sy: 1.05, sz: 1.25 }); ball(B, .5, 0, .96, .0, 1.45, { sx: .72, sy: .95, sz: 1.2 }); for (const [y, z, a] of [[1.72, -.1, .5], [1.78, .2, .62], [1.66, .5, .5]]) box(B, .09, a, .34, 0, y, z, .7, { rx: .45, top: .6 });
    for (const z of [-.02, .42]) ball(B, .57, 0, 1.12, z, 1.75, { sx: .8, sy: 1.02, sz: .16 });
    ball(H, .48, 0, 0, -.04, 1.08, { sx: .8 }); put(H, new THREE.TorusGeometry(.13, .06, 5, 8), 1.6, mat4(0, -.06, -.5)); ball(H, .1, 0, -.06, -.47, .2, { d: 0 }); pair(k => { ball(H, .17, k * .32, .16, -.2, 2.2); box(H, .06, .14, .14, k * .47, .17, -.26, .08); });
    for (const k of [-1, 1]) box(T, .09, .34, .78, 0, k * .27, .36, .78, { rx: -k * .75, front: .5 }); G.tail = [0, 1.12, .8];
    pair(k => { const L = list(); box(L, .08, .52, .4, k * .05, -.24, .06, .75, { top: .6 }); G.legs.push({ L, at: [k * .44, 1.12, .02], ph: 0, wing: k }); });
  }) },
  pulpo: { n: 'Pulpo', c: '#c65bd0', f: () => {
    const G = { B: list(), H: list(), T: list(), legs: [], head: [0, .95, 0], tail: [0, .62, .2] }; ball(G.B, .46, 0, .72, 0, .95); ball(G.T, .12, 0, 0, 0, .95, { d: 0 });
    ball(G.H, .66, 0, .52, .08, 1, { sy: 1.15, j: .06 }); for (const [x, y, z, q] of [[.3, .95, .45, .17], [-.34, .8, .5, .14], [.05, .6, .72, .19], [-.12, 1.12, .32, .13], [.45, .5, .5, .13]]) ball(G.H, q, x, y, z, 1.4, { d: 0 });
    pair(k => { ball(G.H, .2, k * .27, .3, -.5, 2.1); box(G.H, .1, .17, .08, k * .27, .29, -.68, .08); }); put(G.H, new THREE.TorusGeometry(.09, .04, 5, 7), .55, mat4(0, .02, -.52));
    for (let i = 0; i < 8; i++) { const q = (i + .5) / 8 * 6.2832, c = Math.cos(q), z = Math.sin(q), L = list(); let a = [0, .05, 0]; [[.36, -.22, .2], [.58, -.5, .15], [.86, -.55, .11], [1.02, -.36, .05]].reduce((w, [d, y, e]) => { const b = [c * d, y, z * d]; limb(L, a, b, w, e, i % 2 ? .82 : .95, 5); a = b; return e; }, .24); G.legs.push({ L, at: [c * .22, .6, z * .22], ph: i % 2 * Math.PI }); } return G;
  } },
  trex: { n: 'T. Rex', c: '#6aa84f', f: () => biped({ leg: .82, x: .34, lw: .18, foot: .54, head: [0, 2.12, -.72] }, (B, H, T, G) => {
    box(B, .84, .86, 1.35, 0, 1.36, .02, 1, { top: .82, front: .85, back: .8 }); box(B, .6, .2, 1.05, 0, .92, -.02, 1.4); limb(B, [0, 1.5, -.35], [0, 2.12, -.72], .38, .28, 1.02); pair(k => { ball(B, .36, k * .36, 1.02, .08, .95, { sy: 1.2 }); limb(B, [k * .34, 1.42, -.55], [k * .36, 1.2, -.82], .08, .06, .85, 4); limb(B, [k * .36, 1.2, -.82], [k * .3, 1.24, -.98], .05, .02, 1.6, 4); });
    box(H, .7, .5, .62, 0, .12, -.06, 1.05); box(H, .6, .3, .72, 0, .12, -.68, 1.1, { front: .85 }); box(H, .54, .14, .72, 0, -.2, -.6, .85, { front: .85, rx: .1 }); pair(k => { for (let i = 0; i < 4; i++) limb(H, [k * (.26 - i * .015), -.02, -.42 - i * .17], [k * (.26 - i * .015), -.16, -.42 - i * .17], .05, .005, 2.4, 4); box(H, .16, .1, .3, k * .28, .42, -.2, .75); }); eyes(H, .34, .26, -.24, .12);
    G.tail = [0, 1.42, .6]; limb(T, [0, 0, -.05], [0, .02, .75], .36, .2, .98, 6); limb(T, [0, .02, .75], [0, .16, 1.5], .2, .02, .95, 6); for (let i = 0; i < 4; i++) limb(T, [0, .26 - i * .05, .1 + i * .3], [0, .5 - i * .06, .2 + i * .3], .1, .01, .6, 4); for (let i = 0; i < 3; i++) limb(B, [0, 1.72, -.3 + i * .36], [0, 2.0, -.22 + i * .36], .11, .01, .6, 4);
  }) },
  ptero: { n: 'Pterodáctilo', c: '#4f8fb0', f: () => biped({ leg: .5, x: .18, lw: .07, foot: .34, head: [0, 1.72, -.5] }, (B, H, T, G) => {
    ball(B, .42, 0, 1.05, .04, 1, { sx: .85, sz: 1.35 }); ball(B, .32, 0, .96, -.08, 1.4, { sz: 1.3 }); limb(B, [0, 1.2, -.3], [0, 1.72, -.5], .2, .13, 1);
    ball(H, .25, 0, .03, 0, 1.05); limb(H, [0, .05, -.12], [0, -.08, -1.05], .17, .015, 1.45, 4); limb(H, [0, .1, .08], [0, .56, .82], .17, .02, .68, 4); eyes(H, .2, .1, -.12, .09); limb(T, [0, 0, 0], [0, .02, .55], .1, .01, .8, 4); G.tail = [0, 1, .5];
    pair(k => { const L = list(); limb(L, [0, 0, -.18], [k * .7, .1, -.3], .1, .07, .9, 5); limb(L, [k * .7, .1, -.3], [k * 1.5, .02, .06], .07, .02, .9, 5); [[.2, 1.0, .22], [.5, .92, .14], [.8, .7, .08], [1.08, .42, .06]].forEach(([x, d, z], i) => box(L, .31, .04, d, k * x, .03, z, i % 2 ? .78 : .7)); G.legs.push({ L, at: [k * .28, 1.24, 0], ph: k > 0 ? 0 : Math.PI, ala: k }); });
  }) },
  vaca: { n: 'Vaca', c: '#e9dfd3', f: () => quad({ w: .98, h: .82, l: 1.6, leg: .62, lw: .15, head: [0, 1.52, -.98], neck: .32 }, (B, H, T) => {
    for (const [x, y, z, q, e] of [[.45, 1.15, .25, .34, 1.2], [-.46, 1.02, -.2, .3, 1.1], [-.42, 1.2, .5, .22, 1], [.44, 1.0, -.45, .2, 1]]) ball(B, q, x, y, z, .16, { sx: .32, sz: e, d: 1 }); ball(B, .36, .06, 1.4, .3, .16, { sy: .22, sx: .9 }); ball(B, .26, -.1, 1.41, -.35, .16, { sy: .2 }); ball(B, .24, 0, .6, .42, .8, { sy: .7 }); pair(k => limb(B, [k * .1, .55, .42], [k * .1, .4, .42], .05, .03, .7, 4));
    box(H, .5, .52, .5, 0, .08, -.1, 1.03, { front: .85 }); box(H, .46, .3, .3, 0, -.08, -.42, .74); pair(k => { box(H, .07, .07, .04, k * .11, -.04, -.58, .3); limb(H, [k * .22, .3, .02], [k * .42, .56, -.02], .07, .01, .55, 5); limb(H, [k * .26, .2, .08], [k * .66, .12, .12], .13, .03, k > 0 ? .16 : 1, 4); }); ball(H, .19, .2, .14, -.3, .16, { sz: .5 }); eyes(H, .23, .18, -.32, .12);
    ball(B, .12, 0, 1.0, -.98, .5, { d: 0 }); limb(T, [0, 0, 0], [0, -.62, .16], .04, .03, .95, 4); ball(T, .11, 0, -.68, .17, .16, { d: 0 });
  }) },
  hamster: { n: 'Hámster', c: '#e5a653', k: .68, f: () => quad({ bare: true, w: .72, h: .6, l: .9, leg: .24, lw: .13, head: [0, .95, -.42] }, (B, H, T) => {
    ball(B, .64, 0, .8, .14, 1, { sz: 1.08 }); ball(B, .52, 0, .68, .0, 1.55, { sz: 1.15 }); ball(B, .4, 0, 1.18, .24, .72, { sx: .5, sy: .5, sz: 1.25 });
    ball(H, .47, 0, .08, -.02, 1.04); pair(k => { ball(H, .25, k * .28, -.08, -.22, 1.55); ball(H, .16, k * .34, .5, .02, .85, { sz: .5 }); ball(H, .09, k * .34, .5, -.07, 1.5, { d: 0, sz: .5 }); }); ball(H, .07, 0, .06, -.5, .3, { d: 0 }); box(H, .11, .11, .04, 0, -.14, -.46, 2.2); eyes(H, .2, .2, -.42, .13); ball(T, .11, 0, -.05, .12, 1.4, { d: 0 });
  }) },
  raton: { n: 'Ratón', c: '#9aa0ad', f: () => quad({ bare: true, w: .5, h: .42, l: .95, leg: .26, lw: .08, head: [0, .84, -.52] }, (B, H, T) => {
    ball(B, .46, 0, .66, .1, 1, { sz: 1.4 }); ball(B, .36, 0, .56, -.02, 1.4, { sz: 1.4 }); ball(H, .33, 0, .02, 0, 1.04); limb(H, [0, 0, -.12], [0, -.07, -.58], .25, .06, 1.1, 6); ball(H, .08, 0, -.06, -.6, .25, { d: 0 });
    pair(k => { put(H, new THREE.CylinderGeometry(.34, .34, .07, 10), .92, mat4(k * .36, .4, .04, { rx: Math.PI / 2, rz: 0 })); put(H, new THREE.CylinderGeometry(.23, .23, .05, 10), 1.55, mat4(k * .36, .4, -.02, { rx: Math.PI / 2 })); for (const y of [-.1, .0]) limb(H, [k * .08, -.06, -.5], [k * .42, y, -.44], .012, .005, 1.7, 3); }); eyes(H, .18, .13, -.28, .1);
    let a = [0, -.05, -.05]; for (const b of [[0, -.12, .4], [0, .05, .8], [0, .4, 1.05], [0, .75, 1.05], [0, .95, .9]]) { limb(T, a, b, .055, .045, 1.45, 5); a = b; }
  }) },
  chihuahua: { n: 'Chihuahua', c: '#c98f5a', f: () => quad({ w: .46, h: .44, l: 1.0, leg: .52, lw: .075, head: [0, 1.3, -.58], neck: .17 }, (B, H, T) => {
    ball(H, .37, 0, .06, 0, 1.04); box(H, .22, .18, .3, 0, -.06, -.42, 1.4, { front: .7 }); box(H, .1, .08, .07, 0, .0, -.58, .15); pair(k => { limb(H, [k * .22, .22, .02], [k * .62, .86, .06], .27, .015, .92, 4); limb(H, [k * .25, .25, -.07], [k * .58, .76, -.02], .17, .01, 1.5, 4); ball(H, .13, k * .17, .1, -.29, 2.2); box(H, .11, .13, .06, k * .18, .1, -.41, .08); });
    limb(B, [0, 1.1, -.45], [0, 1.18, -.52], .23, .22, .28, 7); ball(B, .2, 0, .82, -.42, 1.45, { d: 0 }); let a = [0, 0, 0]; for (const b of [[0, .25, .18], [0, .5, .12], [0, .6, -.08]]) { limb(T, a, b, .06, .045, 1, 5); a = b; }
  }) },
  capibara: { n: 'Capibara', c: '#a9713f', f: () => quad({ w: .98, h: .88, l: 1.55, leg: .4, lw: .15, head: [0, 1.42, -.78], front: .95, back: .84 }, (B, H, T) => {
    ball(B, .5, 0, .86, .5, .96, { sx: 1, sy: .92 }); limb(B, [0, .95, -.55], [0, 1.4, -.85], .42, .33, 1.02, 7);
    box(H, .58, .56, .62, 0, .08, -.08, 1.05, { front: .94 }); box(H, .54, .46, .46, 0, .0, -.55, 1.14, { front: .92 }); box(H, .4, .2, .06, 0, .1, -.79, .5, { top: .8 }); box(H, .3, .03, .04, 0, -.12, -.79, .35);
    pair(k => { ball(H, .1, k * .24, .4, .1, .72, { d: 0 }); box(H, .07, .07, .13, k * .3, .2, -.24, .1); box(H, .08, .05, .17, k * .3, .25, -.24, .82); }); ball(T, .09, 0, -.2, .06, .8, { d: 0 });
  }, 0), x: L => { ball(L, .2, 0, .54, -.1, '#ff9a1f', { d: 1, j: .08 }); limb(L, [0, .72, -.1], [0, .79, -.1], .025, .02, '#6b4226', 4); box(L, .16, .02, .09, .09, .76, -.1, '#3f9a52', { rz: .3 }); } },
};
function biped(o, deco) {
  const G = { B: list(), H: list(), T: list(), legs: [], head: o.head, tail: [0, o.leg + .55, .6] };
  for (const s of [-1, 1]) { const L = list(); limb(L, [0, .2, 0], [0, -o.leg, 0], o.lw * 1.4, o.lw, .8); box(L, o.lw * 2.6, .1, o.foot || .36, 0, -o.leg + .05, -.1, .6); G.legs.push({ L, at: [s * o.x, o.leg, 0], ph: s > 0 ? 0 : Math.PI }); }
  deco(G.B, G.H, G.T, G); return G;
}
const GEOS = {};
function hacerAnimal(id, color) {
  const e = ANIMALES[id].k || 1; // k: tamaño del animal respecto a como se dibujó
  const def = GEOS[id] ||= (() => { const g = ANIMALES[id].f(), G = L => { const q = geo(L); if (e !== 1) q.scale(e, e, e); return q; }, P = a => a.map(x => x * e); return { b: G(g.B), h: G(g.H), t: G(g.T), head: P(g.head), tail: P(g.tail), legs: g.legs.map(l => ({ g: G(l.L), at: P(l.at), ph: l.ph, wing: l.wing, ala: l.ala })) }; })();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, color, transparent: true });
  const root = new THREE.Group(), body = new THREE.Group(), M = g => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; };
  body.add(M(def.b)); const head = M(def.h), tail = M(def.t); head.position.set(...def.head); tail.position.set(...def.tail); body.add(head, tail); let extra = null; if (ANIMALES[id].x) { const L = list(); ANIMALES[id].x(L); extra = new THREE.Mesh(geo(L), MAT); extra.frustumCulled = false; head.add(extra); }
  const legs = def.legs.map(l => { const m = M(l.g); m.position.set(...l.at); m.userData = l; body.add(m); return m; });
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.95, 9), new THREE.MeshBasicMaterial({ color: '#3a1c10', transparent: true, opacity: .28, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .04; sh.geometry.scale(e, e, 1); sh.scale.y = 1.25; root.add(body, sh);
  if (!def.cy) { def.b.computeBoundingBox(); def.cy = (def.b.boundingBox.min.y + def.b.boundingBox.max.y) / 2; }
  return { root, body, head, tail, legs, mat, sh, extra, id, cy: def.cy, ph: Math.random() * 6 };
}
// Pose del animal según su estado.
/* ---------- gestos: animaciones cortas que se suman a la carrera ---------- */
const arco01 = u => Math.sin(Math.min(1, Math.max(0, u)) * Math.PI), suave = u => u * u * (3 - 2 * u);
// Giran el cuerpo sobre su centro y no sobre las patas
const girarX = (m, a) => { m.body.rotation.x += a; m.body.position.y += m.cy * (1 - Math.cos(a)); m.body.position.z -= m.cy * Math.sin(a); }, girarZ = (m, a) => { m.body.rotation.z += a; m.body.position.y += m.cy * (1 - Math.cos(a)); m.body.position.x += m.cy * Math.sin(a); };
const patas = (m, f) => m.legs.forEach((l, i) => { if (!l.userData.wing && !l.userData.ala) l.rotation.x = f(l.userData.at[2] < 0, i); });
const GESTO = {
  voltereta: (m, u) => { m.body.position.y += arco01(u) * 1.7; girarX(m, suave(u) * Math.PI * 2); patas(m, d => (d ? .9 : -.9) * arco01(u)); },
  trompo: (m, u) => { m.body.position.y += arco01(u) * 1.1; m.body.rotation.y += suave(u) * Math.PI * 4; },
  barril: (m, u) => { m.body.position.y += arco01(u) * 1.3; girarZ(m, suave(u) * Math.PI * 2); },
  parado: (m, u) => { const k = Math.min(1, arco01(u) * 1.6); m.body.rotation.x += .85 * k; m.body.position.y += .12 * k; m.body.position.z -= .1 * k; m.head.rotation.x -= .55 * k; patas(m, (d, i) => d ? -.5 * k + Math.sin(u * 26 + i * 2) * .6 * k : -.8 * k); },
  baile: (m, u) => { const s = Math.sin(u * Math.PI * 6), k = Math.min(1, arco01(u) * 2); m.body.rotation.z += s * .26 * k; m.body.position.x += s * .22 * k; m.body.position.y += Math.abs(s) * .28 * k; m.body.rotation.y += Math.sin(u * Math.PI * 3) * .5 * k; m.head.rotation.z -= s * .3 * k; },
  brincos: (m, u) => { const s = Math.abs(Math.sin(u * Math.PI * 3)); m.body.position.y += s * .95; m.body.scale.y *= .86 + s * .24; m.head.rotation.x += .25 * s; },
  pecho: (m, u) => { const k = Math.min(1, arco01(u) * 1.8); m.body.scale.multiplyScalar(1 + .22 * k); m.head.rotation.x += .5 * k + Math.sin(u * 45) * .05 * k; m.body.rotation.x += .1 * k; },
  feliz: (m, u) => { m.body.position.y += arco01(u) * .6; m.body.rotation.z += Math.sin(u * Math.PI * 4) * .2 * (1 - u); m.head.rotation.x += .4 * arco01(u); },
  no: (m, u) => { const k = arco01(u); m.head.rotation.y += Math.sin(u * Math.PI * 7) * .55 * k; m.head.rotation.x -= .4 * k; m.body.scale.y *= 1 - .1 * k; },
  tropiezo: (m, u) => { m.body.position.y += arco01(u * 1.15) * .75; girarX(m, -suave(Math.min(1, u * 1.2)) * Math.PI * 2); patas(m, (d, i) => Math.sin(u * 22 + i * 1.7) * 1.1 * (1 - u)); },
  rebote: (m, u) => { const k = arco01(u); m.body.rotation.x += .7 * k; m.body.position.z += .5 * k; m.body.scale.y *= 1 - .22 * k; m.head.rotation.z += Math.sin(u * Math.PI * 6) * .35 * (1 - u); },
  triste: (m, u) => { const k = Math.min(1, arco01(u) * 3); m.head.rotation.x -= .55 * k; m.head.rotation.y += Math.sin(u * Math.PI * 4) * .18 * k; m.body.scale.y *= 1 - .14 * k; m.tail.rotation.x -= .5 * k; },
  alista: (m, u) => { const k = arco01(u); m.body.scale.y *= 1 - .2 * k; m.body.position.z += .22 * k; m.body.rotation.x -= .1 * k; m.head.rotation.x -= .15 * k; const p = m.legs.find(l => l.userData.at[2] < 0) || m.legs[0]; if (p && !p.userData.wing) p.rotation.x = Math.sin(u * Math.PI * 4) * .9; },
  arranca: (m, u) => { const k = arco01(u); m.body.rotation.x += .5 * k * (1 - u); m.body.position.y += .35 * k; m.body.scale.z *= 1 + .22 * k; },
  quieto: () => {} };
const DURA = { voltereta: .75, trompo: .8, barril: .8, parado: 1.1, baile: 1.5, brincos: 1.1, pecho: 1, feliz: .55, no: .8, tropiezo: .85, rebote: .7, triste: 2.4, alista: .7, arranca: .6, quieto: .8 };
// El festejo propio de cada animal
const FESTEJO = { zorro: 'trompo', conejo: 'voltereta', camello: 'baile', elefante: 'parado', jirafa: 'baile', leon: 'pecho', tortuga: 'trompo', cocodrilo: 'barril', gato: 'voltereta', rino: 'parado', avestruz: 'brincos', pinguino: 'baile', pez: 'barril', pulpo: 'trompo', trex: 'pecho', ptero: 'barril', vaca: 'parado', hamster: 'brincos', raton: 'voltereta', chihuahua: 'brincos', capibara: 'baile' };
const mover = (m, k) => { if (m) m.gs = { k, t: 0, d: DURA[k] }; };
function animar(m, r, dt) {
  m.ph += dt * (3 + r.v * .48); const air = r.y > .05, a = air ? .25 : Math.min(1, r.v / 16), p = m.ph; if (m.aire && !air) m.land = 1; m.aire = air; m.land = Math.max(0, (m.land || 0) - dt * 5.5);
  for (const l of m.legs) { const u = l.userData; if (u.ala) l.rotation.z = u.ala * (air ? .15 + Math.sin(p * 3.4) * .55 : .22 + Math.sin(p * 2) * .28); else if (u.wing) l.rotation.z = u.wing * (air ? 1.3 : .35 + Math.sin(p * 2) * .15); else l.rotation.x = air ? (u.at[2] < 0 ? 1 : -1) : Math.sin(p + u.ph) * .85 * a; }
  m.squash = (m.squash ?? 1) + ((r.duck > 0 ? .45 : 1) - (m.squash ?? 1)) * Math.min(1, dt * 18);
  // se estira al saltar, se aplasta al caer y respira con cada zancada
  const vy = Math.min(1, Math.abs(r.vy || 0) / 14), q = m.squash * (1 + (air ? vy * .16 : 0) - Math.sin(m.land * Math.PI) * .3 + (air ? 0 : Math.sin(p * 2) * .035 * a)), w = 1 - q;
  m.body.scale.set(1 + w * .4, q, 1 + w * .3 - Math.sin(p * 2) * .03 * a);
  m.body.position.y = r.y + Math.abs(Math.sin(p)) * .13 * a; m.head.rotation.x = Math.sin(p * 2 - .7) * .09 * a + (air ? -(r.vy || 0) * .014 : 0); m.head.rotation.y = -(r.lean || 0) * .22; m.tail.rotation.set(Math.sin(p * 2 - 1) * .16 + (air ? .35 : 0), Math.sin(p) * .26 + (r.lean || 0) * .2, 0);
  m.body.rotation.x = air ? r.vy * .022 : Math.sin(p * 2) * .05 * a;
  m.body.rotation.z = r.st === 'out' ? Math.min(Math.PI, (m.fall = (m.fall || 0) + dt * 6)) : r.inv > .4 ? Math.sin(r.inv * 22) * .22 : -(r.lean || 0) * .13;
  if (r.st === 'out') m.body.position.y = 1.2 * Math.sin(m.body.rotation.z / 2);
  m.body.rotation.y = -(r.lean || 0) * .14; m.sh.scale.set(Math.max(.35, 1 - r.y * .15), Math.max(.4, 1.25 - r.y * .18), 1);
  m.body.position.x = m.body.position.z = 0; m.head.rotation.z = 0; m.mira = (m.mira || 0) + ((m.miraA || 0) - (m.mira || 0)) * Math.min(1, dt * 9); m.head.rotation.y += m.mira;
  if (m.hat && m.hatT > 0) { m.hatT = Math.max(0, m.hatT - dt * 2.4); const u = 1 - m.hatT; m.hat.position.y = m.hatY + (u < .5 ? (1 - u * 2) ** 2 * 1.5 : Math.sin((u - .5) * Math.PI * 2) * .22); m.hat.rotation.y = (1 - u) * 5; }
  if (m.gs) { const g = m.gs; g.t += dt; const u = g.t / g.d; if (u >= 1) m.gs = null; else GESTO[g.k](m, u, g); }
}

/* ---------- mapas ---------- */
const MAPAS = {
  desierto: { n: 'Desierto', luz: ['#fff4e0', '#f3d2b4'], sky: ['#1f9fb5', '#7fcbc4', '#ffe0a6'], fog: '#ffe0a6', sun: '#fff6d6', sand: '#f0a75e', dune: '#e9954f', track: '#ffd296', dash: '#fff0cf', edge: '#c9653c', mesa: ['#e8825a', '#f3a877'], cactus: '#23875a', rock: '#b5563c', log: '#7c3f2a', bar: '#c22f3a', bar2: '#fff0cf', bone: '#fff3dc', bush: '#8d9c45' },
  blanco: { n: 'Mundo blanco', luz: ['#ffffff', '#dfe6ea'], sky: ['#dfe6e8', '#f1f4f4', '#ffffff'], fog: '#ffffff', sun: '#ffffff', sand: '#eef1f1', dune: '#e6eaeb', track: '#ffffff', dash: '#d3dadb', edge: '#c3cccd', mesa: ['#d8dfe0', '#e8eced'], cactus: '#8d9b9e', rock: '#b4bfc1', log: '#97a4a7', bar: '#54666a', bar2: '#ffffff', bone: '#dde3e4', bush: '#cdd5d6' },
  playa: { n: 'Playa', tipo: 'playa', cerros: .45, luz: ['#fff6e2', '#e9d3ac'], sky: ['#1c8fd6', '#6fcdea', '#d6f4f0'], fog: '#cdeff0', sun: '#fffbe0', sand: '#f6dba0', dune: '#f1cf8c', track: '#d9a873', dash: '#fff3d6', edge: '#fff3e6', mesa: ['#3f9f97', '#7cc6c4'], cactus: '#f4553f', rock: '#e2b56c', log: '#8a5a3a', bar: '#12a0b5', bar2: '#ffffff', bone: '#f8ead0', bush: '#3f9d58', mar: ['#1577b8', '#2ba6cf', '#7fdbe0'], tela: ['#f4553f', '#ffc21a', '#12b5ad', '#ee6fa6'], hoja: '#2f9e57', horas: { tarde: { sky: ['#3f55ab', '#ff938c', '#ffdca6'], fog: '#ffd4b4', mesa: ['#8b5f9d', '#db93a6'] } } },
  ciudad: { n: 'Ciudad', tipo: 'ciudad', luz: ['#fff7ea', '#cfd3dc'], sky: ['#4f9bd9', '#a5d2ea', '#eef0e6'], fog: '#dfe9ea', sun: '#fffbe6', sand: '#c3c8cb', dune: '#aab2b5', track: '#5d6671', dash: '#fff6dc', edge: '#e6e8e6', mesa: ['#8fa6b8', '#b7c8d2'], cactus: '#ffc21a', rock: '#f2722b', log: '#c9cdcb', bar: '#f2722b', bar2: '#ffffff', bone: '#8f9797', bush: '#4c9a5c', casas: ['#e07a5f', '#f0c38a', '#7fb2b0', '#d8d3c7', '#a7748c', '#6d8fb3'], hoja: '#4c9a5c', horas: { tarde: { sky: ['#3a3183', '#d768a6', '#ffb891'], fog: '#e4a6b0', mesa: ['#694e92', '#a86c9e'] } } },
  nieve: { n: 'Nieve', tipo: 'nieve', cerros: 1.5, luz: ['#fffdf4', '#b9d3e6'], sky: ['#3f8fca', '#a3d3ec', '#eaf6fb'], fog: '#e2f1f8', sun: '#fffdf0', sand: '#f2f8fc', dune: '#dbeaf4', track: '#b5d5e8', dash: '#ffffff', edge: '#8fbad3', mesa: ['#7fa8c6', '#b5d0e2'], cactus: '#e2662b', rock: '#5aa3d0', log: '#8a5a3a', bar: '#e23b34', bar2: '#ffffff', bone: '#ffffff', bush: '#b9d6e6', hoja: '#2d7a5a', horas: { tarde: { sky: ['#46539c', '#c793c9', '#ffd6cb'], fog: '#f0d0dc', luz: ['#ffe6e2', '#a4b2e0'], hemi: '#e4e4ff', mesa: ['#6d7cba', '#b9a8d6'] } } },
  selva: { n: 'Selva', tipo: 'selva', cerros: 1.2, luz: ['#fff8dc', '#a9c48a'], sky: ['#23899c', '#86cdb4', '#e4f0c0'], fog: '#cbe5b8', sun: '#fffbd0', sand: '#86b95a', dune: '#5f9d49', track: '#cf9f66', dash: '#f3e0b0', edge: '#73825a', mesa: ['#3c8364', '#74ad86'], cactus: '#e0387a', rock: '#d8483d', log: '#6b4226', bar: '#e8a02c', bar2: '#3a2a1e', bone: '#f3e6cf', bush: '#3f9a52', hoja: '#2f8f4e', horas: { tarde: { sky: ['#2c6573', '#d9ad62', '#ffe9a6'], fog: '#e6d596', luz: ['#ffe6b0', '#8ba274'], hemi: '#fff3d2', mesa: ['#4a7c60', '#98aa70'] } } },
  volcan: { n: 'Volcán', tipo: 'volcan', cerros: 1.5, luz: ['#ffe6cc', '#b8786a'], sky: ['#45304f', '#b0563f', '#ffb066'], fog: '#e2925c', sun: '#fff0b8', sand: '#63505a', dune: '#4d3e49', track: '#9a8288', dash: '#ffe0bd', edge: '#352b34', mesa: ['#4a2f3f', '#7a4a4a'], cactus: '#ff6a1c', rock: '#352b34', log: '#40302f', bar: '#ffb21a', bar2: '#2f262e', bone: '#ff8a2a', bush: '#3c3038', lava: ['#ff7a1f', '#ffc23a'], horas: { tarde: { sky: ['#2a1530', '#96323a', '#ff8f3e'], fog: '#bf5a3e', mesa: ['#3a1e30', '#6d3038'] }, noche: { sky: ['#140d24', '#4a1f38', '#a8442f'], fog: '#7a3432', luz: ['#ffd9c4', '#a35a5a'], hemi: '#d8b0b8' } } },
  espacio: { n: 'Espacio', tipo: 'espacio', estrellas: true, cerros: .9, luz: ['#fbf6ff', '#8d86c8'], sky: ['#070a24', '#202460', '#5546a0'], fog: '#46409a', sun: '#ffe9b0', sand: '#b3adcf', dune: '#938db8', track: '#5d62a0', dash: '#9ff4ff', edge: '#7a75ab', mesa: ['#2c2a66', '#4b4590'], cactus: '#35dcb8', rock: '#d08a55', log: '#d5daee', bar: '#ff5db1', bar2: '#ffffff', bone: '#8ff0ff', bush: '#7a75ab', horas: { tarde: { sky: ['#180a2e', '#561f6e', '#c4558e'], fog: '#96437f', sun: '#ffd9a0', mesa: ['#4a1f5c', '#7d3a78'] }, noche: { sky: ['#02030f', '#0d1238', '#27356a'], fog: '#202b5c', sun: '#f7f3dc' } } },
};
// Cada mapa se corre de día, de tarde o de noche. Sale de la semilla de la carrera, así todos ven lo mismo en línea.
const MOMENTOS = ['dia', 'tarde', 'noche'], momentoDe = seed => MOMENTOS[rng(seed + 4242)() * 3 | 0];
const HORA = {
  tarde: { sky: ['#54408f', '#ee6f86', '#ffbf6a'], fog: '#ffb27a', sun: '#fff0a8', luz: ['#ffc08a', '#b98098'], hemi: '#ffdccb', mesa: ['#a8507a', '#d8767a'], int: [.74, .5] },
  noche: { sky: ['#0a1136', '#1f2d68', '#46589c'], fog: '#33427f', sun: '#f7f3dc', luz: ['#dbe3ff', '#6673ad'], hemi: '#bcc8f5', mesa: ['#1b2654', '#27346c'], int: [.66, .62] },
};
const HORA_BLANCO = { tarde: { sky: ['#b7a6d2', '#f2c1c4', '#ffe8d2'], fog: '#ffe6d6', sun: '#fff6d8', mesa: ['#e3bfc6', '#f3d6d0'], luz: ['#ffe2cc', '#d9bccb'] }, noche: { sky: ['#2a3252', '#56628e', '#98a5c8'], fog: '#98a5c8', mesa: ['#6b779e', '#8591b6'] } };
function ambiente(map, mom = 'dia') { const id = Object.hasOwn(MAPAS, map) ? map : 'desierto'; return { hemi: '#ffffff', int: [.72, .5], ...MAPAS[id], ...HORA[mom], ...(id === 'blanco' ? HORA_BLANCO[mom] : null), ...MAPAS[id].horas?.[mom], mom }; }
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
      const zc = z0 - b * 10 - 5, w = 8.4 + R() * 1.4, D = 9, h = 7 + R() * R() * 24, x0 = s * (13 + R() * 1.2), c = casa(), x1 = x0 + s * D, za = zc + w / 2; box(L, D, h, w, (x0 + x1) / 2, h / 2, zc, c); box(L, D + .5, .5, w + .3, (x0 + x1) / 2, h, zc, '#f4efe4');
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
const cono = (L, r, h, x, y, z, t, n = 6, j = .12, top = 0) => put(L, new THREE.CylinderGeometry(r * top, r, h, n), t, mat4(x, y + h / 2, z, { ry: x + z }), j);
function pino(L, x, y, z, s, P) { limb(L, [x, y - .3, z], [x, y + 1 * s, z], .24 * s, .2 * s, P.log, 5); for (const [h, q, a] of [[.7, 1.5, 1.9], [1.8, 1.15, 1.6], [2.8, .8, 1.5]]) { cono(L, q * s, a * s, x, y + h * s, z, P.hoja, 7, .15); cono(L, q * .62 * s, a * .62 * s, x, y + (h + a * .42) * s, z, '#ffffff', 7, .05); } }
function mono(L, x, y, z, s, P) { // mono de nieve
  ball(L, .78 * s, x, y + .6 * s, z, '#ffffff'); ball(L, .56 * s, x, y + 1.6 * s, z, '#ffffff'); ball(L, .4 * s, x, y + 2.38 * s, z, '#ffffff'); limb(L, [x, y + 2.38 * s, z + .35 * s], [x, y + 2.32 * s, z + .85 * s], .09 * s, .01, P.cactus, 5); for (const k of [-1, 1]) { ball(L, .06 * s, x + k * .15 * s, y + 2.5 * s, z + .35 * s, '#22282e', { d: 0 }); limb(L, [x + k * .45 * s, y + 1.7 * s, z], [x + k * 1.15 * s, y + 2.15 * s, z], .05 * s, .03 * s, P.log, 4); }
  limb(L, [x, y + 1.98 * s, z], [x, y + 2.14 * s, z], .44 * s, .42 * s, P.bar, 8); limb(L, [x, y + 2.7 * s, z], [x, y + 2.76 * s, z], .48 * s, .48 * s, '#22282e', 9); limb(L, [x, y + 2.76 * s, z], [x, y + 3.2 * s, z], .3 * s, .3 * s, '#22282e', 9);
}
function hongo(L, x, y, z, s, c) { limb(L, [x, y - .1, z], [x, y + .6 * s, z], .2 * s, .15 * s, '#f6ead2', 6); put(L, new THREE.SphereGeometry(.55 * s, 8, 4, 0, 6.2832, 0, 1.5708), c, mat4(x, y + .5 * s, z, { sy: .85 }), .1); for (const [a, h] of [[0, .82], [2.1, .75], [4.2, .8], [1, .92]]) ball(L, .09 * s, x + Math.cos(a) * .32 * s, y + h * s, z + Math.sin(a) * .32 * s, '#ffffff', { d: 0 }); }
const brote = (L, x, y, z, s, c, c2, R) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, h = (1 + (i * .37 % 1) * 1.4) * s, b = [x + Math.cos(a) * .5 * s, y + h, z + Math.sin(a) * .5 * s]; limb(L, [x + Math.cos(a) * .2 * s, y - .2, z + Math.sin(a) * .2 * s], b, .26 * s, .22 * s, i % 2 ? c2 : c, 5); limb(L, b, [b[0] + Math.cos(a) * .12 * s, b[1] + .4 * s, b[2] + Math.sin(a) * .12 * s], .22 * s, .01, i % 2 ? c2 : c, 5); } };
function nieve(L, N, P, R, z0) {
  for (let b = 0; b < 17; b++) for (const s of [-1, 1]) {
    const x = s * (8.4 + R() ** 1.5 * 46), z = z0 - b * 7 - R() * 6, y = altura('nieve', x, z), k = R();
    if (k < .55) pino(L, x + s * .8, y, z, .8 + R() * .8, P);
    else if (k < .66) mono(L, x, y, z, .8 + R() * .3, P);
    else if (k < .76 && Math.abs(x) > 12) { put(L, new THREE.SphereGeometry(2.4, 9, 5, 0, 6.2832, 0, 1.5708), '#ffffff', mat4(x, y - .1, z), .12); for (const [w, c] of [[1.5, '#d3e6f1'], [1.05, '#3d6f92']]) limb(L, [x - s * 1.6, y + .55, z], [x - s * (w > 1.2 ? 2.7 : 2.74), y + .55, z], w * .62, w * .62, c, 8); }
    else if (k < .9) brote(L, x, y, z, .7 + R() * .8, P.rock, '#a6dcf4'); else { const r = .7 + R() * 1.2; ball(L, r, x, y + r * .2, z, '#ffffff', { d: 0, ry: R() * 6, sy: .7, j: .08 }); }
  }
  for (let b = 0; b < 6; b++) for (const s of [-1, 1]) { const z = z0 - b * 20 - 6; limb(L, [s * 5.9, 0, z], [s * 5.9, 2, z], .1, .08, P.log, 5); box(P.mom === 'dia' ? L : N, .36, .42, .36, s * 5.9, 2.2, z, P.mom === 'dia' ? P.bar : '#ffd879'); cono(L, .34, .3, s * 5.9, 2.4, z, '#ffffff', 4); }
}
function selva(L, N, P, R, z0) {
  for (let b = 0; b < 20; b++) for (const s of [-1, 1]) {
    const x = s * (8.6 + R() ** 1.5 * 44), z = z0 - b * 6 - R() * 5, y = altura('selva', x, z), k = R(), q = .8 + R() * .7;
    if (k < .34) { const X = x + s * 2, h = (6 + R() * 4) * q; limb(L, [X, y - .4, z], [X + s * .4, y + h, z], .6 * q, .36 * q, P.log, 7, .15); for (let i = 0; i < 4; i++) { const a = i * 1.57 + x; limb(L, [X + Math.cos(a) * 1.3 * q, y - .2, z + Math.sin(a) * 1.3 * q], [X, y + 1.3 * q, z], .1, .34 * q, P.log, 4, .1); ball(L, (1.7 + R() * .7) * q, X + Math.cos(a) * 1.7 * q, y + h + R() * 1.2, z + Math.sin(a) * 1.7 * q, i % 2 ? P.hoja : P.bush, { d: 0, sy: .7, ry: a, j: .18 }); } for (let i = 0; i < 3; i++) { const vx = X - s * (1 + i * .7), vz = z + i - 1; limb(L, [vx, y + h - .3, vz], [vx, y + h - 2.6 - i, vz], .06, .04, P.hoja, 3); } }
    else if (k < .52) palmera(L, x, y, z, q, P);
    else if (k < .78) for (let u = 0; u < 7; u++) { const a = u * .9 + x, m = [x + Math.cos(a) * .7 * q, y + 1.1 * q, z + Math.sin(a) * .7 * q]; limb(L, [x, y - .1, z], m, .05, .24 * q, u % 2 ? P.hoja : P.bush, 3, .15); limb(L, m, [x + Math.cos(a) * 1.5 * q, y + .7 * q, z + Math.sin(a) * 1.5 * q], .24 * q, .01, u % 2 ? P.hoja : P.bush, 3, .15); }
    else if (k < .9) { hongo(L, x, y, z, 1.4 * q, P.rock); hongo(L, x + 1.1, y, z + .4, .8 * q, '#ffb21a'); }
    else for (let i = 0; i < 3; i++) { const a = i * 2.1, X = x + Math.cos(a) * .6, Z = z + Math.sin(a) * .6; limb(L, [x, y, z], [X, y + 1.3, Z], .05, .05, P.bush, 4); for (let u = 0; u < 5; u++) ball(L, .2, X + Math.cos(u * 1.257) * .24, y + 1.35, Z + Math.sin(u * 1.257) * .24, i ? '#ffcf3a' : P.cactus, { d: 0 }); ball(L, .15, X, y + 1.42, Z, '#fff3c4', { d: 0 }); }
  }
}
function volcan(L, N, P, R, z0) {
  const lava = () => P.lava[R() * 2 | 0];
  for (let b = 0; b < 16; b++) for (const s of [-1, 1]) {
    let x = s * (8.4 + R() ** 1.5 * 48); const z = z0 - b * 7.5 - R() * 6, k = R(); if (x < -12 && x > -23) x = -8.6 - R() * 2.5; const y = altura('volcan', x, z);
    if (k < .4) { const r = .7 + R() * 1.7; ball(L, r, x, y + r * .2, z, P.rock, { d: 0, ry: R() * 6, sy: .95, j: .2 }); if (R() < .6) ball(N, r * .42, x + r * .7, y + .15, z + r * .4, lava(), { d: 0, sy: .5 }); }
    else if (k < .6) { limb(L, [x, y - .2, z], [x + .2, y + 2.4, z], .26, .16, P.bush, 5); for (const [a, h] of [[-1, 1.3], [1, 1.9], [-.8, 2.4], [.7, 2.5]]) limb(L, [x + .1, y + h, z], [x + a * 1.1, y + h + .9, z + a * .4], .11, .02, P.bush, 4); }
    else if (k < .8) for (let u = 0; u < 5; u++) cono(L, .55, 1.4 + R() * 2.2, x + Math.cos(u * 1.26) * .8, y - .2, z + Math.sin(u * 1.26) * .8, u % 2 ? P.rock : P.dune, 5, .2);
    else if (Math.abs(x) > 27) { const w = 7 + R() * 5, h = 9 + R() * 8, X = x * 1.25; cono(L, w, h, X, y - 1, z, P.mesa[0], 8, .18, .3); limb(N, [X, y + h - 1.1, z], [X, y + h - .8, z], w * .27, w * .24, P.lava[1], 8); for (let u = 0; u < 3; u++) { const a = u * 2.1 + R(); limb(N, [X + Math.cos(a) * w * .3, y + h - 1, z + Math.sin(a) * w * .3], [X + Math.cos(a) * w * .72, y + h * .35, z + Math.sin(a) * w * .72], .5, .2, P.lava[0], 4); } }
  }
  for (let b = 0; b < 22; b++) { const s = b % 2 ? 1 : -1, x = s * (6 + R() * 2.4), z = z0 - b * 5.4 - R() * 3, a = R() * .8 - .4; plano(N, [x, .05, z], [x + .16, .05, z - .3], [x + a + .1, .05, z - 2.2], [x + a - .08, .05, z - 1.9], lava()); }
  for (let b = 0; b < 14; b++) ball(N, .3 + R() * .5, -13.6 - R() * 6.6, .02, z0 - R() * CH, P.lava[1], { d: 0, sy: .5 });
}
function espacio(L, N, P, R, z0) {
  for (let b = 0; b < 14; b++) for (const s of [-1, 1]) {
    const x = s * (8.6 + R() ** 1.5 * 46), z = z0 - b * 8.5 - R() * 7, y = altura('espacio', x, z), k = R(), q = .8 + R();
    if (k < .3) { put(L, new THREE.TorusGeometry(1.5 * q, .42 * q, 5, 12), P.sand, mat4(x + s * q, y + .1, z, { rx: Math.PI / 2 }), .12); put(L, new THREE.CylinderGeometry(1.4 * q, 1.4 * q, .1, 12), P.edge, mat4(x + s * q, y + .08, z)); }
    else if (k < .62) brote(N, x, y, z, q, P.cactus, R() < .5 ? P.bar : '#8f7bff');
    else if (k < .8) { const r = .7 + R() * 1.3; ball(L, r, x, y + r * .3, z, P.edge, { d: 0, ry: R() * 6, j: .2 }); }
    else if (k < .87 && Math.abs(x) > 12) { cono(L, 1.1, 1, x, y + 5.6, z, '#e23b34', 8, .05); limb(L, [x, y + 1, z], [x, y + 5.6, z], 1.2, 1.1, '#f4f4fb', 8); limb(L, [x, y + .5, z], [x, y + 1, z], .7, 1.1, '#5d6380', 8); for (let i = 0; i < 3; i++) { const a = i * 2.09; limb(L, [x + Math.cos(a) * 1.1, y + 2.4, z + Math.sin(a) * 1.1], [x + Math.cos(a) * 2, y, z + Math.sin(a) * 2], .35, .12, '#e23b34', 4); } ball(N, .5, x - s * .95, y + 4, z, '#7fe9ff', { sx: .5 }); }
    else if (k < .94) { limb(L, [x, y, z], [x, y + 3, z], .06, .06, '#f4f4fb', 4); plano(L, [x, y + 3, z], [x, y + 1.9, z], [x + 1.6, y + 1.9, z], [x + 1.6, y + 3, z], P.bar); }
    else { const h = 6 + R() * 3; put(L, new THREE.CylinderGeometry(.9, 2.2, .7, 10), '#c9cee6', mat4(x, y + h, z)); put(L, new THREE.CylinderGeometry(2.2, 1.1, .5, 10), '#8d93b8', mat4(x, y + h - .6, z)); ball(N, .95, x, y + h + .4, z, '#7dffb0', { sy: .8 }); for (let i = 0; i < 6; i++) ball(N, .16, x + Math.cos(i * 1.047) * 2, y + h - .32, z + Math.sin(i * 1.047) * 2, '#ffe14d', { d: 0 }); }
  }
  for (let b = 0; b < 15; b++) for (const s of [-1, 1]) box(N, .14, .06, 5, s * (LANE * 1.5 + .12), .07, z0 - b * 8 - 4, b % 2 ? P.dash : P.bar);
}
const DECORADO = { playa, ciudad, nieve, selva, volcan, espacio };
// Altura del terreno a los lados de la pista
const altura = (tipo, x, z) => tipo === 'ciudad' ? 0 : tipo === 'playa' ? (x < -13 ? -.12 : x < 0 ? 0 : duneH(x, z) * .4) : tipo === 'volcan' && x > -30 && x < -12 ? 0 : tipo === 'espacio' ? duneH(x, z) * .55 : duneH(x, z);
function terreno(i, P, R, total, carriles = 3, TR = null) {
  const T = P.tipo, N = list();
  const L = list(), z0 = -i * CH, xs = [-90, -62, -44, -31, -21, -13, -7.2, 7.2, 13, 21, 31, 44, 62, 90], n = 10, q = CH / n;
  const V = (a, b) => { const x = xs[a], z = z0 - b * q; return [x, Math.abs(x) < 8 && !enPuente(TR, -z) ? -.14 : (Math.abs(x) < 8 ? -.14 : altura(T, x, z)) - (TR ? cañada(TR, x, z) : 0), z]; };
  const tri = (a, b, c, t, j) => { const k = 1 + (R() - .5) * j; _c.set(t); L.p.push(...a, ...b, ...c); for (let u = 0; u < 3; u++) L.c.push(_c.r * k, _c.g * k, _c.b * k); };
  for (let b = 0; b < n; b++) for (let a = 0; a < xs.length - 1; a++) {
    const A = V(a, b), B = V(a + 1, b), C = V(a + 1, b + 1), D = V(a, b + 1), t = T === 'playa' && a < 4 ? P.mar[a < 1 ? 0 : a < 3 ? 1 : 2] : Math.abs(a - 6) > 2 ? P.dune : P.sand;
    if (a === 6 && TR && enPuente(TR, -(z0 - (b + .5) * q))) continue; if (T === 'volcan' && a === 4) { plano(N, A, B, C, D, P.lava[0]); continue; }
    if (a % 2 ^ b % 2) { tri(A, B, C, t, .07); tri(A, C, D, t, .07); } else { tri(A, B, D, t, .07); tri(B, C, D, t, .07); }
  }
  const W = LANE * carriles / 2 + .2, flat = (x0, x1, za, zb, y, t, j = .0) => { tri([x0, y, za], [x1, y, za], [x1, y, zb], t, j); tri([x0, y, za], [x1, y, zb], [x0, y, zb], t, j); };
  for (let b = 0; b < 24; b++) { const z = z0 - b * 5; flat(-W, W, z, z - 5, .02, P.track, .035); if (b % 2 === 0) for (let k = 1; k < carriles; k++) { const x = (k - carriles / 2) * LANE; flat(x - .07, x + .07, z - 1, z - 5, .04, P.dash); } }
  if (T === 'playa') for (let b = 0; b < 40; b++) flat(-W, W, z0 - b * 3 - .06, z0 - b * 3 + .06, .038, P.log);
  const suelo = L.p.length; // de aquí en adelante son adornos
  if (T !== 'ciudad') for (let b = 0; b < 24; b++) for (const s of [-1, 1]) if (R() < .8) ball(L, .22 + R() * .3, s * (W + .35 + R() * .5), .05, z0 - b * 5 - R() * 4, P.edge, { d: 0, ry: R() * 6, sy: .7, j: .15 });
  if (T) DECORADO[T](L, N, P, R, z0); else for (let b = 0; b < 15; b++) for (const s of [-1, 1]) {
    const x = s * (8.5 + R() ** 1.6 * 50), z = z0 - b * 8 - R() * 7, y = duneH(x, z), k = R();
    if (k < .34) cactus(L, x, y, z, .8 + R() * 1, P.cactus);
    else if (k < .58) { const r = .6 + R() * 1.8; ball(L, r, x, y + r * .25, z, P.rock, { d: 0, ry: R() * 6, sy: .8, j: .15 }); ball(L, r * .5, x + r, y + .1, z + .4, P.rock, { d: 0, ry: R() * 6, j: .15 }); }
    else if (k < .8) for (let u = 0; u < 5; u++) { const a = u * 1.26; limb(L, [x, y - .1, z], [x + Math.cos(a) * .7, y + .6 + R() * .4, z + Math.sin(a) * .7], .1, .01, P.bush, 4, .1); }
    else if (k < .85) { for (let u = 0; u < 5; u++) for (const e of [-1, 1]) { const h = 2.4 - Math.abs(u - 2) * .4, zz = z - u * .9; limb(L, [x + e * 1.2, y - .2, zz], [x + e * 1.1, y + h * .6, zz], .13, .11, P.bone, 4); limb(L, [x + e * 1.1, y + h * .6, zz], [x + e * .25, y + h, zz], .11, .04, P.bone, 4); } }
    else if (k < .93 && Math.abs(x) > 28) { const w = 5 + R() * 5, h = 8 + R() * 9; put(L, new THREE.CylinderGeometry(w * .72, w, h, 7), P.mesa[0], mat4(x * 1.25, y + h / 2 - 1, z, { ry: R() * 3 }), .1); put(L, new THREE.CylinderGeometry(w * .6, w * .72, h * .25, 7), P.mesa[1], mat4(x * 1.25, y + h * 1.12 - 1, z), .1); }
  }
  if (TR && suelo) { const K = { p: L.p.splice(suelo), c: L.c.splice(suelo) }; podar(K, TR); L.p = L.p.concat(K.p); L.c = L.c.concat(K.c); podar(N, TR); }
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
  }
  if (P.tipo === 'nieve') { mk('1', L => { brote(L, -.6, 0, 0, .42, P.rock, '#2f7fb8'); brote(L, .65, 0, .1, .38, '#2f7fb8', P.rock); ball(L, .5, 0, .15, .1, '#ffffff', { d: 0 }); }); mk('3', L => mono(L, 0, 0, 0, 1.02, P)); }
  if (P.tipo === 'selva') { mk('1', L => { hongo(L, -.75, 0, 0, .95, P.rock); hongo(L, .1, 0, .1, 1.1, P.rock); hongo(L, .9, 0, -.05, .85, P.rock); });
    mk('3', L => { limb(L, [0, 0, 0], [.35, 1.1, .1], .2, .17, P.hoja, 6); limb(L, [.35, 1.1, .1], [0, 2.1, .1], .17, .2, P.hoja, 6); for (const k of [-1, 1]) { put(L, new THREE.SphereGeometry(.95, 9, 5, 0, 6.2832, 0, 1.5708), P.cactus, mat4(0, 2.6, .1, { rx: k > 0 ? .5 : Math.PI - .35, sy: .8 }), .1); } for (let i = 0; i < 7; i++) { const a = -.2 + i * .59; limb(L, [Math.cos(a) * .85, 2.95 - Math.sin(a) * .38, .1 + Math.sin(a) * .8], [Math.cos(a) * .82, 2.55 - Math.sin(a) * .35, .1 + Math.sin(a) * .85], .11, .01, '#ffffff', 4); } for (let i = 0; i < 5; i++) { const a = i * 1.257; limb(L, [0, .1, 0], [Math.cos(a) * 1.1, .55, Math.sin(a) * .8], .1, .3, P.bush, 3); limb(L, [Math.cos(a) * 1.1, .55, Math.sin(a) * .8], [Math.cos(a) * 1.5, .1, Math.sin(a) * 1.1], .3, .01, P.bush, 3); } }); }
  if (P.tipo === 'volcan') { mk('1', L => { for (const [x, q, y] of [[-.65, .6, 0], [.1, .72, 1], [.8, .55, 2]]) ball(L, q, x, .28, 0, P.rock, { d: 0, ry: y, j: .25 }); for (const x of [-.9, -.3, .45, 1]) ball(L, .26, x, .42, .32, P.lava[x > 0 ? 0 : 1], { d: 0 }); });
    mk('3', L => { cono(L, 1.25, 1.5, 0, 0, 0, P.rock, 7, .2, .45); let a = [0, 1.3, 0]; for (const b of [[.08, 2.4, 0], [-.05, 3.5, 0]]) { limb(L, a, b, .45, .34, P.lava[0], 6, .15); a = b; } for (const [x, y, q] of [[0, 3.6, .55], [-.55, 3.2, .3], [.6, 3.1, .32], [-.8, 2.2, .2], [.85, 2, .22]]) ball(L, q, x, y, 0, P.lava[1], { d: 0 }); for (let i = 0; i < 4; i++) { const u = i * 1.57 + .4; limb(L, [Math.cos(u) * .6, 1.4, Math.sin(u) * .6], [Math.cos(u) * 1.2, .1, Math.sin(u) * 1.2], .16, .1, P.lava[0], 4); } }); }
  if (P.tipo === 'espacio') { mk('1', L => { for (const [x, q, y] of [[-.7, .55, 0], [.05, .7, 1], [.8, .52, 2]]) { ball(L, q, x, .32, 0, P.rock, { d: 1, ry: y, j: .3 }); ball(L, q * .32, x + .1, .32 + q * .55, q * .55, '#8a5636', { d: 0 }); } });
    mk('3', L => { brote(L, 0, 0, 0, 1.25, P.cactus, '#1fae98'); brote(L, .1, 0, .3, .8, '#8dffe6', P.cactus); limb(L, [0, 0, 0], [0, 2.9, 0], .5, .38, P.cactus, 5); limb(L, [0, 2.9, 0], [0, 3.6, 0], .38, .01, '#8dffe6', 5); }); }
  return O;
}
const PUERTAS = ['#12b5ad', '#ffc21a', '#ee4b8f'];
const panel = new THREE.PlaneGeometry(2.7, 3.6);
function meta() {
  const L = list(); for (const s of [-1, 1]) limb(L, [s * 5.2, 0, 0], [s * 5.2, 6, 0], .35, .28, '#f4553f', 6);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) box(L, .87, .8, .3, -4.78 + i * .87, 5 + j * .8, 0, (i + j) % 2 ? '#12343b' : '#ffffff'); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) box(L, .94, .02, .9, -4.23 + i * .94, .05, -j * .9, (i + j) % 2 ? '#12343b' : '#ffffff');
  return new THREE.Mesh(geo(L), MAT);
}
function cielo(P) {
  const g = new THREE.SphereGeometry(50, 24, 16), p = g.attributes.position, col = [], a = new THREE.Color(P.sky[0]), b = new THREE.Color(P.sky[1]), c = new THREE.Color(P.sky[2]), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 50; h < .22 ? k.copy(c).lerp(b, Math.max(0, h) / .22) : k.copy(b).lerp(a, Math.min(1, (h - .22) / .45)); col.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const G = new THREE.Group(), bm = o => { const m = new THREE.MeshBasicMaterial({ fog: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, ...o }); return m; };
  const add = (g, m, o) => { const q = new THREE.Mesh(g, m); q.renderOrder = o; q.frustumCulled = false; G.add(q); return q; };
  add(g, bm({ vertexColors: true }), -9);
  const s = add(new THREE.CircleGeometry(5.2, 14), bm({ color: P.sun }), -8); s.position.set(-9, P.mom === 'tarde' ? 7.5 : 11, -46); if (P.mom === 'tarde') s.scale.setScalar(1.35); if (P.mom === 'noche') s.scale.setScalar(.62); s.lookAt(0, 0, 0);
  if (P.mom === 'noche' || P.estrellas) { const q = rng(9), E = list(); for (let i = 0; i < 170; i++) { const a = q() * 6.283, h = .16 + q() * .8, w = Math.sqrt(1 - h * h) * 47, z = .07 + q() ** 3 * .2, m = new THREE.Matrix4().lookAt(new THREE.Vector3(Math.sin(a) * w, h * 47, Math.cos(a) * w), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).setPosition(Math.sin(a) * w, h * 47, Math.cos(a) * w); put(E, new THREE.CircleGeometry(z, 4), q() < .2 ? '#ffe9b0' : '#ffffff', m); } add(geo(E), bm({ vertexColors: true }), -8.5); }
  if (P.mom === 'noche') { const c = add(new THREE.CircleGeometry(.75, 7), bm({ color: '#dcd8c0' }), -7.9); c.position.set(-9.6, 11.6, -45.5); c.lookAt(0, 0, 0); }
  if (P.tipo === 'espacio') { const L = list(); put(L, new THREE.CircleGeometry(3.6, 18), '#ff9a6b', mat4(0, 0, 0)); for (const [y, w] of [[1.5, 6.4], [-.3, 7.1], [-2, 5.8]]) put(L, new THREE.PlaneGeometry(w, .55), '#ffc08a', mat4(0, y, .02)); put(L, new THREE.RingGeometry(4.5, 6, 22), '#ffe3b8', mat4(0, 0, .05, { rx: 1.25, rz: .35 })); const g = add(geo(L), bm({ vertexColors: true }), -7.8); g.position.set(13, 17, -42); g.lookAt(0, 0, 0); }
  if (P.mom !== 'noche' && !['espacio', 'volcan'].includes(P.tipo)) { // nubes que se mueven despacio
    const q = rng(21), n = G.userData.nubes = new THREE.Group(), luz = new THREE.Color(P.mom === 'tarde' ? '#ffe3cf' : '#ffffff'), som = luz.clone().lerp(new THREE.Color(P.sky[1]), .4); n.renderOrder = -7.5;
    for (let i = 0; i < 13; i++) { const L = list(), w = 1 + q() * 1.5; for (let u = 0; u < 5; u++) { const x = (u - 2) * w, r = w * (1.15 - Math.abs(u - 2) * .3); put(L, new THREE.CircleGeometry(r, 7), '#' + som.getHexString(), mat4(x, -.28 * w, 0, { sy: .55 })); } for (let u = 0; u < 5; u++) { const x = (u - 2) * w, r = w * (1.15 - Math.abs(u - 2) * .3); put(L, new THREE.CircleGeometry(r, 7), '#' + luz.getHexString(), mat4(x, 0, .01, { sy: .55 })); }
      const m = new THREE.Mesh(geo(L), bm({ vertexColors: true })), a = i / 13 * 6.283 + q() * .3, h = 10 + q() * 17; m.renderOrder = -7.5; m.frustumCulled = false; m.position.set(Math.sin(a) * 42, h, Math.cos(a) * 42); m.lookAt(0, h * .4, 0); n.add(m); } G.add(n); }
  const R = rng(5); [[P.mesa[1], 46, 5.2, -7], [P.mesa[0], 44, 3.4, -6]].forEach(([c, r, hh, o]) => {
    const L = list(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + R() * .15, w = 1.8 + R() * 3, h = hh * (P.cerros ?? 1) * (.35 + R() * .8) * (P.tipo === 'ciudad' ? 1.5 : 1); put(L, P.tipo === 'ciudad' ? new THREE.BoxGeometry(w * 1.1, h + 8, w * 1.1) : new THREE.CylinderGeometry(w * ({ nieve: .06, volcan: .28, selva: .3, playa: .25, espacio: .1 }[P.tipo] ?? .7), w * ({ nieve: 1.35, volcan: 1.4, selva: 1.7, playa: 1.9, espacio: .9 }[P.tipo] ?? 1), h + 8, 6), c, mat4(Math.sin(a) * r, (h - 8) / 2, Math.cos(a) * r, { ry: P.tipo === 'ciudad' ? a : 0 })); }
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
  { n: 'Vikingo', d: 'Aguanta un golpe', c: '#8f9fae', f: L => { limb(L, [0, 0, 0], [0, .14, 0], .56, .55, 1.25, 10); put(L, new THREE.SphereGeometry(.52, 9, 5, 0, 6.2832, 0, 1.5708), 1, mat4(0, .1, 0), .1); box(L, .1, .5, 1.1, 0, .35, 0, 1.25, { top: .5 }); for (const k of [-1, 1]) { limb(L, [k * .45, .3, 0], [k * .88, .46, 0], .16, .13, 1.7, 6); limb(L, [k * .88, .46, 0], [k * .98, 1.0, 0], .13, .01, 1.7, 6); } } },
  { n: 'Birrete', d: 'Tacha una mala', c: '#3d4f8f', f: L => { limb(L, [0, 0, 0], [0, .32, 0], .48, .44, .8, 8); box(L, 1.25, .08, 1.25, 0, .38, 0, 1, { ry: .4 }); ball(L, .08, 0, .46, 0, 2.6, { d: 0 }); limb(L, [0, .44, 0], [.55, .44, -.3], .035, .035, 2.6, 4); limb(L, [.55, .44, -.3], [.6, -.02, -.34], .035, .09, 2.6, 5); } },
  { n: 'Gorro de hielo', d: 'Congela a un rival', c: '#5cc3ee', use: true, f: L => { limb(L, [0, 0, 0], [0, .24, 0], .54, .54, 1.6, 10); limb(L, [0, .24, 0], [0, .62, 0], .5, .38, 1, 9); limb(L, [0, .62, 0], [0, .84, 0], .38, .1, .85, 9); ball(L, .2, 0, .95, 0, 1.7, { j: .1 }); } },
  { n: 'Chef', d: 'Avienta un pastel a la cara', c: '#f4efe6', use: true, f: L => { limb(L, [0, 0, 0], [0, .4, 0], .42, .42, .82, 10); for (let i = 0; i < 6; i++) ball(L, .28, Math.cos(i * 1.047) * .3, .58, Math.sin(i * 1.047) * .3, 1, { d: 1 }); ball(L, .36, 0, .72, 0, 1.03); } },
  { n: 'Policía', d: 'Multa a los de adelante', c: '#2f56b8', use: true, f: L => { limb(L, [0, 0, 0], [0, .2, 0], .48, .5, .5, 10); limb(L, [0, .2, 0], [0, .42, -.02], .5, .68, 1, 10); limb(L, [0, .42, -.02], [0, .5, 0], .68, .5, 1.1, 10); box(L, .7, .05, .4, 0, .04, -.56, .3, { front: .7, rx: -.2 }); ball(L, .13, 0, .3, -.58, 3.2, { d: 0, sz: .5 }); } },
];
const GEO_PASTEL = (() => { const L = list(); limb(L, [0, -.3, 0], [0, 0, 0], .5, .62, '#d99a55', 10); for (let i = 0; i < 6; i++) ball(L, .26, Math.cos(i * 1.047) * .32, .08, Math.sin(i * 1.047) * .32, '#fff8ec', { d: 0 }); ball(L, .32, 0, .18, 0, '#fff8ec', { d: 0 }); ball(L, .13, 0, .5, 0, '#e23b34', { d: 0 }); return geo(L); })();
const GEO_ESTRELLA = (() => { const L = list(); for (let i = 0; i < 4; i++) limb(L, [0, 0, 0], [Math.cos(i * 1.571) * .75, Math.sin(i * 1.571) * .75, 0], .26, .01, i % 2 ? '#dfe5ee' : '#a9b4c4', 4); return geo(L); })();
const MAT_HIELO = new THREE.MeshLambertMaterial({ color: '#9fe4ff', transparent: true, opacity: .55, depthWrite: false, emissive: '#1c5570' });
function banana(L, a) { const p = [[.05, .95], [.26, .8], [.36, .52], [.3, .25], [.14, .08]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]), w = [.05, .13, .16, .13, .04]; for (let i = 0; i < 4; i++) limb(L, p[i], p[i + 1], w[i], w[i + 1], 1 + i * .04, 5); }
SOMBREROS.forEach(h => { const L = list(); h.f(L); h.g = geo(L); h.m = new THREE.MeshLambertMaterial({ vertexColors: true, color: h.c }); });
const mallaSombrero = i => { const m = new THREE.Mesh(SOMBREROS[i].g, SOMBREROS[i].m); m.frustumCulled = false; return m; };
const GEO_BANANA = (() => { const L = list(); banana(L, 0); const g = geo(L); g.translate(0, -.5, -.2); return g; })();
// En la pista brillan de claro a oscuro entre cian, azul, violeta y rosa (sin rojos ni naranjas, que se pierden en el desierto), para que no se confundan con los obstáculos. Ya puestos, recuperan su color.
const BRILLO = { value: 0 };
const mArco = (oro) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = h => { h.uniforms.uT = BRILLO; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAlt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlt = position.y;');
  h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vAlt;').replace('#include <color_fragment>', `#include <color_fragment>
  float luzA = .5 + .5 * sin(uT * 3.2 - vAlt * 3.4); vec3 tono = ${oro ? 'vec3(1., .76, .12)' : 'clamp(abs(mod((.65 + .2 * sin(uT * 1.3 + vAlt * 1.5)) * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.)'};
  diffuseColor.rgb *= mix(tono * ${oro ? '.9' : '.5'}, mix(tono, vec3(1.), .62), luzA);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .5;'); }; m.customProgramCacheKey = () => 'arco' + (oro ? 1 : 0); return m; };
const M_ARCO = mArco(false), M_ORO = mArco(true), M_HALO = new THREE.MeshBasicMaterial({ color: '#4fe3ff', transparent: true, opacity: .75, depthWrite: false, side: THREE.DoubleSide }), M_HALO_ORO = new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide }), GEO_HALO = new THREE.RingGeometry(.75, 1.2, 20);
function brillar(t) { BRILLO.value = t; M_HALO.color.setHSL(.65 + .2 * Math.sin(t * 1.3), 1, .64 + .16 * Math.sin(t * 3.2)); }
function enPista(g, oro) { const o = new THREE.Group(), h = new THREE.Mesh(g, oro ? M_ORO : M_ARCO), a = new THREE.Mesh(GEO_HALO, oro ? M_HALO_ORO : M_HALO); h.scale.setScalar(oro ? 1.7 : 1.5); a.rotation.x = -Math.PI / 2; a.position.y = .06; h.frustumCulled = a.frustumCulled = false; o.add(h, a); o.userData.h = h; return o; }
const sombreroEnPista = i => enPista(SOMBREROS[i].g, false);
// Sombrero dorado del poder Sombrerero
const GEO_ORO = (() => { const L = list(); limb(L, [0, 0, 0], [0, .09, 0], .74, .7, .9, 12); limb(L, [0, .09, 0], [0, .28, 0], .45, .43, .55, 12); limb(L, [0, .28, 0], [0, .92, 0], .43, .52, 1, 12); return geo(L); })();
// Alas del poder Aviador
function alas() { const g = new THREE.Group(); for (const k of [-1, 1]) { const L = list(); limb(L, [0, 0, 0], [k * 1.3, .35, .1], .13, .07, '#ffffff', 5); for (let i = 0; i < 5; i++) box(L, .34, .05, .95 - i * .1, k * (.25 + i * .27), .06 + i * .07, .38 - i * .02, i % 2 ? '#dbe9ff' : '#ffffff'); const m = new THREE.Mesh(geo(L), MAT); m.position.set(k * .3, 1.25, 0); m.userData.k = k; m.frustumCulled = false; g.add(m); } return g; }
// Altura de la coronilla de cada animal, medida con un rayo sobre la malla de la cabeza.
function ponerSombrero(m, id, i) {
  if (m.hatI === i) return; m.hatI = i; if (m.hat) { m.head.remove(m.hat); m.hat = null; } if (m.extra) m.extra.visible = i < 0; if (i < 0) return;
  const G = GEOS[id]; if (G.top === undefined) { const q = new THREE.Mesh(G.h, MAT); G.top = new THREE.Raycaster(new THREE.Vector3(.02, 5, -.1), new THREE.Vector3(0, -1, 0)).intersectObject(q)[0]?.point.y ?? .3; }
  m.hat = mallaSombrero(i); m.hat.position.set(0, G.top - .06, -.1); m.hatY = G.top - .06; m.hatT = 1; m.hat.scale.setScalar({ jirafa: .62, camello: .62, avestruz: .5, tortuga: .7, cocodrilo: .75, elefante: 1, ptero: .5, raton: .6, chihuahua: .62, hamster: .55, capibara: .8, pulpo: .95, pez: .7, trex: .85, vaca: .7 }[id] || .8); m.head.add(m.hat);
}
// Marcas de acierto y error que flotan sobre los rivales
const MARCAS = [['#e23b34', g => { g.moveTo(42, 42); g.lineTo(86, 86); g.moveTo(86, 42); g.lineTo(42, 86); }], ['#2fae57', g => { g.moveTo(36, 66); g.lineTo(56, 86); g.lineTo(92, 44); }]].map(([c, f]) => {
  const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.lineWidth = 16; g.lineCap = g.lineJoin = 'round'; f(g); g.stroke();
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, fog: false, depthTest: false });
});
const GEO_MARCA = new THREE.PlaneGeometry(1.5, 1.5);
function puertaAyuda() { const g = hacerPuerta(['#ffb300', '#ffb300', '#ffb300'], 'oro'); g.userData.oro = true; g.visible = false; return g; }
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

/* ---------- mecha: 2 piernas, 2 brazos y torso con cabina ---------- */
// Cada pieza se dibuja alrededor de su articulación. mini: dónde flota mientras lo armas; lleno: su lugar ya armado.
const PIEZAS = [{ mini: [-.98, .5, .1], lleno: [-.72, 1.75, .05] }, { mini: [.98, .5, .1], lleno: [.72, 1.75, .05] }, { mini: [-1.15, 1.5, -.1], lleno: [-1.38, 2.75, 0] }, { mini: [1.15, 1.5, -.1], lleno: [1.38, 2.75, 0] }, { mini: [0, 2.15, .75], lleno: [0, 0, 0] }];
const _mec = {}, ACERO = '#dfe6ee', OSC = '#33475c';
function geosMecha(c) {
  return _mec[c] ||= PIEZAS.map((_, i) => { const L = list(), k = i % 2 ? 1 : -1;
    if (i < 2) { ball(L, .34, 0, 0, 0, OSC, { d: 0 }); box(L, .5, .8, .56, 0, -.45, -.04, c, { top: .9 }); ball(L, .27, 0, -.88, -.04, '#ffc93c', { d: 0 }); box(L, .62, .72, .66, 0, -1.22, .02, ACERO, { top: .78 }); box(L, .74, .24, 1.12, 0, -1.63, -.12, OSC, { front: .85 }); box(L, .5, .12, .3, 0, -1.48, -.52, '#ffc93c'); }
    else if (i < 4) { box(L, .78, .56, .82, k * .06, .05, 0, c, { top: .8 }); box(L, .5, .1, .84, k * .06, .36, 0, '#ffc93c', { top: .7 }); limb(L, [k * .1, -.15, 0], [k * .16, -.8, -.12], .2, .2, OSC, 6); box(L, .56, .62, .62, k * .16, -.98, -.3, ACERO, { top: .85 }); box(L, .62, .5, .56, k * .14, -1.15, -.78, OSC, { front: .85 }); for (const e of [-.2, 0, .2]) box(L, .14, .2, .24, k * .14 + e, -1.08, -1.1, ACERO); }
    else { box(L, 1.35, .5, .9, 0, 1.75, .05, OSC, { top: 1.1 }); box(L, 1.75, .62, .22, 0, 2.28, -.86, c, { top: 1.08, rx: -.12 }); box(L, 1.75, .8, .22, 0, 2.35, .92, c, { top: 1.05 }); pair(k => { box(L, .2, .62, 1.7, k * .84, 2.25, .03, ACERO, { top: 1 }); box(L, .5, 1.05, .5, k * .45, 2.45, 1.25, OSC, { top: .8 }); limb(L, [k * .45, 1.95, 1.3], [k * .45, 1.62, 1.36], .17, .28, '#ffc93c', 7); limb(L, [k * .8, 2.6, .85], [k * .95, 3.9, 1.0], .06, .02, ACERO, 4); }); box(L, 1.5, .12, 1.6, 0, 1.98, .03, ACERO); box(L, .5, .2, .1, 0, 2.3, -1.02, '#7df3ff'); }
    return geo(L); });
}
function mecha(c) {
  const g = new THREE.Group(), G = geosMecha(c); g.userData.p = G.map(q => { const m = new THREE.Mesh(q, MAT); m.frustumCulled = false; g.add(m); return m; });
  g.userData.f = [-1, 1].map(k => { const f = new THREE.Mesh(new THREE.ConeGeometry(.26, 1.3, 6), neon('#5fe3ff')); f.position.set(k * .45, 1.15, 1.45); f.rotation.x = Math.PI - .25; f.frustumCulled = false; g.add(f); return f; }); return g;
}
// k: 0 suelto, 1 armado. tiene: qué piezas ya se juntaron
function poseMecha(g, m, k, tiene, y, t) {
  const e = k * k * (3 - 2 * k), P = g.userData.p; g.position.y = y;
  P.forEach((q, i) => { const Z = PIEZAS[i], b = (1 - e) * Math.sin(t * 3 + i * 1.9) * .12, s = i === 4 ? .3 + .7 * e : .36 + .64 * e; q.visible = k > 0 || tiene.includes(i); q.scale.setScalar(s); q.position.set(...Z.mini.map((v, j) => v + (Z.lleno[j] - v) * e)); q.position.y += b; if (i === 4) q.position.y -= 2.2 * .3 * (1 - e); q.rotation.set(e * (i < 2 ? Math.sin(m.ph * .75 + i * Math.PI) * .75 : i < 4 ? Math.sin(m.ph * .75 + (i + 1) * Math.PI) * .5 : 0), (1 - e) * (i === 4 ? 0 : Math.sin(t * 1.5 + i) * .5) + (k > 0 && k < 1 ? (1 - e) * 6 : 0), 0); });
  for (const f of g.userData.f) { f.visible = k > .7; f.scale.set(1, .8 + Math.sin(t * 40 + f.position.x) * .3, 1); }
  if (k > 0) { m.body.position.y += 1.62 * e + Math.abs(Math.sin(m.ph * .75)) * .1 * e; m.body.scale.multiplyScalar(1 - .22 * e); m.body.rotation.x *= 1 - e * .7; m.sh.scale.multiplyScalar(1 + .7 * e); }
}
/* ---------- modo Evolución: crestas, cuernos, alas y corona según la etapa (0 a 3) ---------- */
const ESCALA_EVO = [.6, .82, 1.02, 1.22], CABEZA_EVO = [1.38, 1.14, 1, 1];
function vestirEtapa(m, id, n) {
  for (const q of m.evo || []) q.parent.remove(q); m.evo = []; m.leg = null; if (m.c0) { m.mat.color.set('#' + m.c0); m.c0 = null; } m.head.scale.setScalar(CABEZA_EVO[n]); if (!n) return; if (n > 2) { vestirLeyenda(m, id); return; } const G = GEOS[id], rayo = (g, x, z) => new THREE.Raycaster(new THREE.Vector3(x, 8, z), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(g, MAT))[0]?.point.y, pon = (g, p, mat) => { const q = new THREE.Mesh(g, mat); q.frustumCulled = false; p.add(q); m.evo.push(q); return q; };
  G.b.computeBoundingBox(); const B = G.b.boundingBox, L = list(), N = 3 + n, h = [0, .3, .46][n];
  for (let i = 0; i < N; i++) { const z = B.min.z + (B.max.z - B.min.z) * (.16 + .7 * i / (N - 1)), y = rayo(G.b, .01, z); if (y === undefined) continue; const s = h * (1 - Math.abs(i / (N - 1) - .4) * .7); limb(L, [0, y - .08, z], [0, y + s, z + s * .55], s * .42, .01, i % 2 ? 1.55 : 1.25, 4); } pon(geo(L), m.body, m.mat);
  const y = rayo(G.h, .02, -.1) ?? .3; if (n > 1) { const C = list(), s = Math.min(.3, .12 + y * .3); pair(k => { limb(C, [k * s, y - .1, .02], [k * (s + .16), y + .22, .06], .1, .075, .5, 5); limb(C, [k * (s + .16), y + .22, .06], [k * (s + .1), y + .5, -.06], .075, .01, .5, 5); }); pon(geo(C), m.head, m.mat); }
}
const GEO_CHISPA = (() => { const L = list(); put(L, new THREE.OctahedronGeometry(.3), '#ffffff', mat4(0, 0, 0, { sy: 1.35 }), .25); return geo(L); })();
/* ---------- ambiente: lo que flota en el aire de cada mapa ---------- */
// n: cuántas, v: viento [x, y, z], s: tamaño, c: colores, o: vaivén
const AIRE = { desierto: { n: 46, v: [5, .1, 3], s: .5, c: ['#fff0cf', '#ffd296'], o: .5 }, blanco: { n: 40, v: [.4, -.7, 0], s: .6, c: ['#cfd8da', '#ffffff'], o: .6 }, playa: { n: 34, v: [2, .15, 1], s: .5, c: ['#ffffff', '#fff3d6'], o: .9 }, ciudad: { n: 34, v: [1.5, -.9, 1], s: .8, c: ['#ffd9e6', '#ffffff', '#ffe9a8'], o: 1.4 }, nieve: { n: 110, v: [1, -2.6, 1], s: .72, c: ['#ffffff'], o: .6 }, selva: { n: 60, v: [.4, -.5, .5], s: .7, c: ['#ffe36b', '#d8ff8a', '#ff9ec4'], o: 1.3 }, volcan: { n: 80, v: [.8, 2.2, 1], s: .62, c: ['#ff7a1f', '#ffc23a', '#ffe08a'], o: .8 }, espacio: { n: 60, v: [.2, .3, 1], s: .55, c: ['#9ff4ff', '#ffffff', '#ff9ede'], o: .4 } };
