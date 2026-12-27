// Obstáculos que se mueven, uno por mapa. Solo cambian cómo se ve una casilla que ya estaba ocupada: la fila es la misma para todos,
// así que los choques, los rivales y el modo en línea no cambian. Siempre terminan en su carril con tiempo para esquivarlos.
// c: qué casilla reemplaza (1 se salta, 3 hay que rodearlo). m: cómo llega (cruza desde un lado, rueda hacia ti, cae del cielo).
const MOVILES = {
  desierto: { c: 1, m: 'cruza', y: .72, gira: 'z', f: L => { ball(L, .62, 0, 0, 0, '#b98a3e', { d: 1, j: .25 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, b = i * 1.7; limb(L, [Math.cos(a) * .3, Math.sin(a) * .3, Math.sin(b) * .3], [Math.cos(a + .9) * .85, Math.sin(a + .9) * .85, Math.sin(b + .6) * .7], .06, .03, i % 2 ? '#8a5f2a' : '#d9ad5c', 4); } } },
  blanco: { c: 3, m: 'cruza', y: 0, f: (L, P) => { box(L, 2, 1.9, 2, 0, .95, 0, P.log); box(L, 1.3, 1.2, 1.3, .1, 2.5, 0, P.rock, { ry: .4 }); box(L, 2.04, .22, 2.04, 0, .95, 0, P.bar); } },
  playa: { c: 1, m: 'cruza', y: 0, anda: true, f: L => { ball(L, .72, 0, .62, 0, '#ef4f35', { d: 1, sy: .62, sx: 1.25 }); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) limb(L, [s * .6, .5, -.35 + i * .35], [s * 1.25, .03, -.5 + i * .5], .08, .04, '#c93a26', 4); limb(L, [s * .7, .6, .35], [s * 1.15, .85, .65], .1, .1, '#c93a26', 4); ball(L, .27, s * 1.2, 1, .7, '#ef4f35', { d: 0 }); limb(L, [s * .25, .9, .4], [s * .25, 1.25, .5], .04, .04, '#c93a26', 4); ball(L, .1, s * .25, 1.3, .5, '#1d1b22', { d: 0 }); } } },
  ciudad: { c: 3, m: 'cruza', y: 0, mira: true, f: L => { const c = '#e0453a'; box(L, 2.9, .66, 1.7, 0, .68, 0, c); box(L, 1.6, .62, 1.5, -.1, 1.3, 0, c, { top: .82 }); box(L, 1.2, .4, 1.56, -.1, 1.28, 0, '#26335f'); box(L, .06, .18, 1.2, 1.47, .74, 0, '#fff2b0'); box(L, .06, .16, 1.3, -1.47, .74, 0, '#8e1f1a'); for (const x of [-.9, .9]) for (const z of [-.8, .8]) limb(L, [x, .34, z - .1], [x, .34, z + .1], .34, .34, '#22282e', 8); box(L, .1, .7, .1, -.1, 1.95, 0, '#c9cdcb'); box(L, .9, .4, .08, -.1, 2.4, 0, '#ffd23a'); } },
  nieve: { c: 1, m: 'rueda', y: .82, gira: 'x', f: L => { ball(L, .85, 0, 0, 0, '#ffffff', { d: 1, j: .08 }); for (const [x, y, z] of [[.5, .5, .4], [-.55, -.2, .55], [.1, -.7, -.45], [-.3, .55, -.5]]) ball(L, .24, x, y, z, '#a9cde2', { d: 0 }); limb(L, [.5, .3, -.5], [.95, .6, -.8], .06, .03, '#8a5a3a', 4); } },
  selva: { c: 1, m: 'rueda', y: .58, gira: 'x', f: L => { limb(L, [-1.25, 0, 0], [1.25, 0, 0], .58, .55, '#7a4a2a', 7, .08); for (const s of [-1, 1]) limb(L, [s * 1.24, 0, 0], [s * 1.3, 0, 0], .44, .42, '#e6c592', 7); limb(L, [.4, .4, .1], [.6, .85, .2], .13, .09, '#7a4a2a', 5); box(L, .7, .1, .5, -.5, .54, 0, '#3f9a52'); box(L, .5, .1, .5, .2, -.52, .1, '#3f9a52'); } },
  volcan: { c: 3, m: 'cae', y: 1.1, luz: '#ff7a1f', f: L => { ball(L, 1.15, 0, 0, 0, '#3a2b33', { d: 1, j: .18 }); for (const [x, y, z] of [[.7, .5, .7], [-.6, .7, .6], [0, -.2, 1.05], [-.9, -.3, .3], [.9, -.4, .2], [.1, 1, .2]]) ball(L, .32, x, y, z, '#ff8a2a', { d: 0 }); } },
  espacio: { c: 3, m: 'cae', y: 1.1, luz: '#8ff0ff', f: L => { ball(L, 1.15, 0, 0, 0, '#8f7fc4', { d: 1, j: .2 }); for (const [x, y, z] of [[.6, .5, .75], [-.7, .3, .7], [.1, -.5, .95], [0, .9, .5]]) ball(L, .28, x, y, z, '#35dcb8', { d: 0 }); } }
};
const MAT_SOMOV = new THREE.MeshBasicMaterial({ color: '#1a1420', transparent: true, opacity: .32, depthWrite: false });
// Qué casillas de la pista se mueven en este mapa: Map de fila a { k, lado }
function elegirMoviles(map, t) {
  const M = MOVILES[map], S = new Map(); if (!M || !t.mov) return S; const R = rng(t.seed + 77), T = t.tramos || [];
  for (const w of t.rows) {
    const u = R(), v = R(); if (u > .62) continue; const k = w.c.findIndex((c, i) => c === M.c); if (k < 0 || w.c.every(c => c === w.c[0])) continue;
    if (M.m !== 'rueda' && T.some(q => q.z - 8 < w.z && q.z + q.L + 8 > w.z)) continue; // dentro de un túnel o sobre un puente no cabe
    let lado = v < .5 ? -1 : 1; if (M.m === 'cruza') { const libre = s => w.c.every((c, i) => !c || i === k || (i - k) * s < 0); if (!libre(lado)) lado = -lado; if (!libre(lado)) continue; }
    S.set(w, { k, lado });
  }
  return S;
}
function hacerMovil(map, P, q) {
  const M = MOVILES[map], g = new THREE.Group(), L = list(); M.f(L, P); const m = new THREE.Mesh(geo(L), MAT); m.position.y = M.y; m.frustumCulled = false; g.add(m); const s = new THREE.Mesh(new THREE.CircleGeometry(1.25, 9), MAT_SOMOV); s.rotation.x = -Math.PI / 2; s.position.y = .06; s.frustumCulled = false; g.add(s);
  if (M.mira) m.rotation.y = q.lado > 0 ? Math.PI : 0; if (M.luz) { const L2 = list(); limb(L2, [0, .6, 0], [0, 5.5, 0], .85, .05, M.luz, 6); const e = new THREE.Mesh(geo(L2), MAT_LUZ); e.frustumCulled = false; e.position.y = M.y; g.add(e); g.userData.cola = e; }
  g.userData.mov = { ...q, M, m, s }; return g;
}
// dz: metros que le faltan a quien mira para llegar. Así todos ven lo mismo sin mandar nada por la red.
function moverMovil(g, dz, t, quieto) {
  const { M, m, s, k, lado } = g.userData.mov, x0 = laneX(k), w = g.userData.r; let e = 0;
  if (!quieto) { const [a, b] = M.m === 'rueda' ? [70, 2] : [84, 27]; e = Math.min(1, Math.max(0, (dz - b) / (a - b))); if (M.m !== 'rueda') e = e ** 1.5; }
  g.position.set(x0, 0, -w.z); m.position.y = M.y;
  if (M.m === 'cruza') { const dx = lado * e * (16 - x0 * lado); g.position.x = x0 + dx; if (M.gira) m.rotation[M.gira] = -dx / .72; if (M.gira || M.anda) m.position.y = M.y + Math.abs(Math.sin(dx * (M.anda ? 3 : 1.1))) * Math.min(1, e * 8) * (M.anda ? .14 : .55); if (M.anda) m.rotation.z = Math.sin(dx * 3) * .07 * Math.min(1, e * 8); }
  else if (M.m === 'rueda') { const d = e * 24; g.position.z -= d; m.rotation.x = -d / M.y; }
  else { m.position.y = M.y + e * 30; m.rotation.set(e * 5, e * 3, 0); const c = g.userData.cola; c.visible = e > .01; c.position.y = m.position.y; c.scale.setScalar(1 + Math.sin(t * 25) * .08); s.scale.setScalar(1.15 - e * .75); }
}
