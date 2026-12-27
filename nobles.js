// Los tres poderes de la 1.33: Divo (alfombra roja), Señor de los Sapos (su horda) y Dios Emperador (trono dorado).
const mallaN = (f, luz) => { const L = list(); f(L); const m = new THREE.Mesh(geo(L), luz ? MAT_LUZ : MAT); m.frustumCulled = false; return m; };
const vueltaN = n => Array.from({ length: n }, (_, i) => i / n * 6.283);
// Lentes, boa de plumas y alfombra. alto: a qué altura va la cabeza de ese animal
function hacerDivo() {
  const g = new THREE.Group(), boa = mallaN(L => { const C = ['#ff5fc4', '#ff8fd8', '#e0349f']; vueltaN(14).forEach((a, i) => ball(L, .24, Math.cos(a) * .72, Math.sin(a * 2) * .08, Math.sin(a) * .62, C[i % 3], { d: 0 })); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) ball(L, .22 - i * .015, k * (.62 + i * .1), -.12 - i * .16, .55 + i * .3, C[(i + 1) % 3], { d: 0 }); }), al = new THREE.Mesh(geoAlfombra(), MAT_ALFOMBRA);
  boa.position.y = 1.2; al.position.y = .045; al.frustumCulled = false; al.renderOrder = 1; g.add(boa, al); return { g, boa, al };
}
const lentesDivo = () => mallaN(L => { for (const k of [-1, 1]) { box(L, .4, .26, .1, k * .24, 0, 0, '#1b1b26', { rz: k * .12 }); box(L, .06, .07, .55, k * .45, .05, .26, '#ff5fc4'); } box(L, .16, .07, .1, 0, .05, 0, '#ff5fc4'); });
let _alf; const geoAlfombra = () => _alf ||= (() => { const L = list(); box(L, 2.1, .02, 9, 0, 0, 3.2, '#c3163a'); for (const k of [-1, 1]) box(L, .16, .03, 9, k * .98, .005, 3.2, '#ffd23a'); return geo(L); })(), MAT_ALFOMBRA = new THREE.MeshBasicMaterial({ vertexColors: true });
// Un sapo de la horda, en verde o en rojo
const _sap = {}; function geoSapo(rojo) {
  return _sap[+!!rojo] ||= (() => { const L = list(), c = rojo ? '#d0392b' : '#6b9a2a', b = rojo ? '#f0a08a' : '#c3d67a'; ball(L, .36, 0, .32, 0, c, { d: 1, sy: .8 }); box(L, .56, .15, .42, 0, .2, -.2, '#8a949c', { rx: .1 }); for (const k of [-1, 1]) { ball(L, .13, k * .2, .6, -.14, c, { d: 0 }); box(L, .1, .1, .05, k * .2, .62, -.26, '#14181c'); limb(L, [k * .3, .3, .16], [k * .5, .05, -.04], .13, .07, c, 5); limb(L, [k * .12, .3, -.3], [k * .13, .4, -.33], .05, .01, '#fff6e0', 4); } ball(L, .22, 0, .24, .16, b, { d: 0 }); return geo(L); })();
}
const banderaSapo = () => mallaN(L => { limb(L, [0, 0, 0], [0, 2.5, 0], .06, .05, '#5a3a22', 5); box(L, .95, .62, .05, .5, 2.1, 0, '#c22f22'); ball(L, .2, .5, 2.12, -.04, '#f3f0dc', { d: 0, sy: .8 }); for (const k of [-1, 1]) box(L, .08, .08, .1, .5 + k * .09, 2.15, -.2, '#14181c'); });
const mandibula = () => mallaN(L => { box(L, .72, .2, .5, 0, 0, 0, '#8a949c'); for (const k of [-1, 0, 1]) limb(L, [k * .24, .08, -.2], [k * .24, .34, -.22], .08, .01, '#e8edf0', 4); });
// Halo con rayos, hombreras y trono
function hacerEmperador() {
  const g = new THREE.Group(), halo = mallaN(L => { const n = 14; vueltaN(n).forEach((a, i) => { const r = i % 2 ? 1.12 : 1.42; limb(L, [Math.cos(a) * .78, Math.sin(a) * .78, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], .1, .01, i % 2 ? '#ffd23a' : '#fff0b0', 4); const b = a + 6.283 / n; limb(L, [Math.cos(a) * .78, Math.sin(a) * .78, 0], [Math.cos(b) * .78, Math.sin(b) * .78, 0], .07, .07, '#ffd23a', 4); }); }, true);
  const arm = mallaN(L => { for (const k of [-1, 1]) { ball(L, .4, k * .66, 1.38, .05, '#e0a820', { d: 0, sy: .75 }); box(L, .12, .5, .5, k * .96, 1.3, .05, '#8c1f3c', { rz: k * .2 }); for (let i = 0; i < 3; i++) limb(L, [k * (.55 + i * .12), 1.5, .1 + i * .1], [k * (.75 + i * .2), 2.05 - i * .16, .2 + i * .14], .1, .01, '#ffd23a', 4); } });
  const capa = mallaN(L => box(L, 1.15, 1.25, .07, 0, -.62, 0, '#8c1f3c', { top: .75 }));
  const trono = mallaN(L => { box(L, 1.7, .2, 2, 0, .1, 0, '#e0a820'); box(L, 1.4, .14, 1.7, 0, .25, 0, '#8c1f3c'); for (const k of [-1, 1]) { box(L, .16, .34, 1.7, k * .82, .4, 0, '#e0a820'); limb(L, [k * .82, .5, -.85], [k * .95, .95, -1.05], .13, .02, '#fff0b0', 4); limb(L, [k * .82, .5, .85], [k * 1.15, 1.25, 1], .13, .02, '#ffd23a', 4); for (const z of [-.6, .6]) limb(L, [k * .5, 0, z], [k * .5, -.55, z + .15], .17, .03, '#7fe9ff', 6); } });
  halo.position.set(0, 2.3, .75); capa.position.set(0, 1.45, .75); g.add(arm, capa, halo, trono); return { g, halo, arm, capa, trono };
}
// Luz que marca el carril seguro del Emperador
const MAT_LUZN = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .5, depthWrite: false }), GEO_LUZN = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })();
// Nivel 5: la versión de gala, siempre puesta
MAXIMO.moda = () => { const g = new THREE.Group(), M = vueltaN(4).map(a => { const m = mallaN(L => { for (let i = 0; i < 4; i++) limb(L, [0, 0, 0], [Math.cos(i * 1.571) * .3, Math.sin(i * 1.571) * .3, 0], .08, .01, i % 2 ? '#ffd6f2' : '#ffffff', 4); }, true); m.userData.a = a; g.add(m); return m; }); return { g, f: t => { for (const m of M) { const u = (t * .9 + m.userData.a) % 1; m.position.set(Math.cos(m.userData.a + (t | 0)) * 1.4, 1.3 + Math.sin(m.userData.a * 3 + (t | 0)) * .7, .3 + Math.sin(m.userData.a) * .8); m.scale.setScalar(Math.sin(u * Math.PI) * 1.3); m.rotation.z = u * 2; } } }; };
MAXIMO.sapos = () => { const b = banderaSapo(), g = new THREE.Group(); g.add(b); b.position.set(-.5, .7, .55); return { g, f: t => { b.rotation.set(-.12 - Math.sin(t * 9) * .05, Math.sin(t * 7) * .12, .1); } }; };
MAXIMO.emperador = () => { const g = new THREE.Group(), M = vueltaN(6).map(a => { const m = mallaN(L => limb(L, [0, -.2, 0], [0, .22, 0], .09, .01, '#ffe27a', 4), true); m.userData.a = a; g.add(m); return m; }); return { g, f: t => { for (const m of M) { const u = (t * .5 + m.userData.a) % 1, a = m.userData.a; m.position.set(Math.cos(a) * 1.25, u * 2.7, Math.sin(a) * 1.25); m.scale.setScalar(Math.sin(u * Math.PI)); } } }; };
// Dónde van los lentes y la mandíbula en cada cara: [_, alto, fondo, tamaño]
const ROSTRO = { zorro: [0, .16, -.46, 1.1], conejo: [0, .16, -.45, 1.25], camello: [0, .16, -.32, .75], elefante: [0, .2, -.54, 1.6], jirafa: [0, .13, -.32, .75], leon: [0, .2, -.6, 1], tortuga: [0, .28, -.6, .85], cocodrilo: [0, .29, -.44, .9], gato: [0, .17, -.54, .85], rino: [0, .12, -.52, 1.1], avestruz: [0, .12, -.24, .7], pinguino: [0, .2, -.47, .9], pez: [0, .17, -.42, 1.5], pulpo: [0, .3, -.76, 1.15], trex: [0, .26, -.38, 1.3], ptero: [0, .1, -.24, .8], vaca: [0, .18, -.44, 1], hamster: [0, .2, -.54, .9], raton: [0, .13, -.4, .8], chihuahua: [0, .1, -.46, .85], capibara: [0, .2, -.4, 1.2] };

// Imparable: el aire se parte al frente del animal. g crece con el impulso y se enciende al embestir
const MAT_VIENTO = new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide });
let _cuna; const geoCuna = () => _cuna ||= (() => { const g = new THREE.ConeGeometry(1.5, 2.5, 7, 1, true); g.rotateX(-Math.PI / 2); return g; })();
function hacerImparable() {
  const g = new THREE.Group(), cuna = new THREE.Mesh(geoCuna(), MAT_VIENTO), rayas = mallaN(L => { for (const [x, y, z, l] of [[-1.15, 1.7, .4, 2.6], [1.15, 1.1, .7, 3], [-1, .5, .9, 2.4], [1.05, 2, .2, 2]]) box(L, .07, .07, l, x, y, z + l / 2, '#8fe0ff'); }, true);
  cuna.position.set(0, 1.2, -1.1); cuna.frustumCulled = false; g.add(cuna, rayas); return { g, cuna, rayas };
}
