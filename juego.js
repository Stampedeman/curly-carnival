// juego.js: reglas, controles, pantalla dividida, menú y sala en línea.
'use strict';
{
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- ajustes para afinar el juego ---------- */
let FASES = 7; // se elige en el menú
const VIDAS = 3, V_BASE = 24, V_BOOST = 38, V_LENTO = 11, T_BOOST = 4.5, T_LENTO = 2.4;
const L_OBST = 250, L_QUIZ = 205, L_CALMA = 24, INICIO = 45, FINAL = 120, GRAV = 42, SALTO = 14, T_AGACHA = .72;
// Ayuda para rezagados: a qué distancia del líder aparece, a cuántos metros queda la puerta y cuánto dura su turbo
const DIST_AYUDA = 90, L_AYUDA = 125, T_AYUDA = T_BOOST * 2;
// Estela: cada cuántos metros deja un punto, cuánto dura, en cuánto se llena la carga y el impulso máximo según la distancia
const TR = 4, T_ESTELA = 10, CARGA = 2.2, impulsoMax = lejos => clamp(9 + lejos * .06, 9, 20);
// Inteligencia de los rivales: aciertos de cada uno, probabilidad de tropezar en cada obstáculo y provecho de la estela
const IA = [{ n: 'Fácil', a: [.52, .42, .34], f: .28, e: .15 }, { n: 'Normal', a: [.86, .74, .64], f: .1, e: .4 }, { n: 'Difícil', a: [.94, .88, .82], f: .04, e: .7 }, { n: 'Experto', a: [.99, .96, .93], f: .005, e: 1 }];
// En llamas: hace falta racha de aciertos y llevar el impulso al máximo (estela llena o turbo doble)
const RACHA_FUEGO = 2, T_FUEGO = 3.5;
// Final de fotografía: diferencia que cuenta como empate, y cuándo arranca la toma (metros a la meta y entre corredores)
const T_EMPATE = .1, FOTO_META = 28, FOTO_JUNTOS = 7;
// Grieta de Eustaquio: probabilidad de que salga al último lugar en cada puerta (nunca, rara, frecuente), segundos para contestar y fases malditas
const P_GRIETA = [0, .1, .65], L_GRIETA = 52, T_MAGIA = 6, T_REGALO = 2.3, MALDITAS = 2;
// Puestos de sombreros por fase, según la opción del menú
const PUESTOS = [[], [2], [1, 4], [0, 1, 2, 3, 4, 5]];
// Sombreros
const T_RESORTE = 10, SALTO_SUPER = 21.5, T_HELICE = 3, V_HELICE = 32, EMPUJON = 24;
const [RESORTE, HELICE, GUANTE, MAGO, BANANA] = [0, 1, 2, 3, 4];

// Poderes del modo por etapas: se elige uno y sube de nivel con cada victoria. En el nivel 3 se elige un camino (a o b).
const NIVEL_MAX = 5, NIVEL_CAMINO = 3;
const PODERES = {
  imparable: { n: 'Imparable', i: 'M4 5l8 7-8 7zM12 5l8 7-8 7z', col: '#2f9fd8', d: 'Aceleras solo hasta un tope altísimo, aunque arrancas lento. Chocar o fallar una pregunta te deja en cero. No puedes usar estelas.', dos: 'Aceleras 15 % más rápido.', cam: {
    a: { n: 'Cometa', d: ['Tu velocidad máxima sube muchísimo.', 'Casi al tope, atraviesas los obstáculos.', 'Al llegar al tope, sueltas una onda que aturde a los rivales cercanos.'] },
    b: { n: 'Inercia', d: ['Chocar o fallar solo te quita la mitad del impulso.', 'Empiezas cada carrera con medio impulso.', 'Chocar o fallar solo te quita una cuarta parte.'] } } },
  tacleador: { n: 'Tacleador', i: 'M12 1l2.6 6L21 4l-3 6.4 5 3.6-6 .6.6 6.4-5.6-4-5.6 4 .6-6.4-6-.6 5-3.6L3 4l6.4 3z', col: '#f4553f', d: 'Muévete de lado contra un rival: lo frenas y tomas impulso. Las estelas te jalan más. Tras 10, la siguiente es un K.O. de 3 segundos. No usas sombreros hasta el nivel 3.', dos: 'Solo necesitas 8 tacleadas para el K.O.', cam: {
    a: { n: 'Luchador', d: ['Solo necesitas 5 tacleadas para el K.O. y ya puedes usar sombreros.', 'El K.O. dura 4 segundos.', 'Solo necesitas 3 tacleadas para el K.O.'] },
    b: { n: 'Carterista', d: ['Cada tacleada te da velocidad para toda la carrera. Si chocas o fallas, la pierdes. Ya puedes usar sombreros.', 'También le robas el sombrero a tu rival.', 'Robas el doble de velocidad y tacleas de más lejos.'] } } },
  gigante: { n: 'Gigante', i: 'M8 21V11H3l9-9 9 9h-5v10z', col: '#3fae5a', d: 'Creces con cada acierto, hasta el doble de tu tamaño. Mientras más grande, menos te afectan los golpes. Con 5 aciertos aplastas a quien alcances.', dos: 'Creces el doble con cada acierto.', cam: {
    a: { n: 'Terremoto', d: ['Al caer de un salto, aturdes a los rivales cercanos.', 'Tu terremoto llega el doble de lejos.', 'Tu terremoto aturde el doble de tiempo.'] },
    b: { n: 'Coloso', d: ['Rompes rocas y troncos al pasar.', 'Rompes cualquier obstáculo.', 'Tu primer error de cada carrera no te quita vida.'] } } },
};
// Números finos de cada poder según su nivel y camino (sirven igual para rivales)
// base = velocidad de arranque extra, medida con miles de carreras simuladas para que los tres ganen parecido
const AJUSTE = { base: { gigante1: 5.2, imparable1: -4.5, tacleador1: 5.1, gigante2: 5.2, imparable2: -3.8, tacleador2: 6.7, gigante3a: 5.7, gigante3b: 7, imparable3a: -1, imparable3b: -1.8, tacleador3a: 8.7, tacleador3b: 6.1, gigante4a: 5.5, gigante4b: 7.7, imparable4a: 0.1, imparable4b: -4.9, tacleador4a: 9.6, tacleador4b: 6.8, gigante5a: 5.6, gigante5b: 8.2, imparable5a: 1.8, imparable5b: -5.4, tacleador5a: 10.1, tacleador5b: 5.3 }, ritmo: .28, tope: 26, topeA: 33, caza: 1.5, impTac: 1.5, robo: .5, topeRobo: 4.5, zancada: .15 };
const fuerza = p => ({ ...efectos(p), base: AJUSTE.base[p.t + p.n + (p.c || '')] || 0 });
function efectos({ t, n = 1, c } = {}) {
  const A = c === 'a' ? n : 0, B = c === 'b' ? n : 0, K = AJUSTE;
  if (t === 'imparable') return { t, ritmo: K.ritmo * (n > 1 ? 1.15 : 1), tope: A > 2 ? K.topeA : K.tope, guarda: B > 4 ? .75 : B > 2 ? .5 : 0, inicio: B > 3 ? .5 : 0, rompe: A > 3 ? 3 : 0, nova: A > 4 };
  if (t === 'tacleador') return { t, sinHat: n < 3, caza: K.caza, ko: A > 4 ? 3 : A > 2 ? 5 : n > 1 ? 8 : 10, koT: A > 3 ? 4 : 3, imp: K.impTac, robo: B > 4 ? K.robo * 2 : B > 2 ? K.robo : 0, hat: B > 3, lejos: B > 4 ? 6.5 : 4.5 };
  if (t === 'gigante') return { t, crece: n > 1 ? 2 : 1, zan: K.zancada, sismo: A > 3 ? 20 : A > 2 ? 10 : 0, sismoT: A > 4 ? 1 : .5, rompe: B > 3 ? 3 : B > 2 ? 1 : 0, aguanta: B > 4 };
  return {};
}
const nombrePoder = p => PODERES[p.t].n + (p.c ? `, ${PODERES[p.t].cam[p.c].n}` : '');
const TAC_ESPERA = 1, T_TOMA = .5, GIG_MAX = 20, GIG_ESC = .05, GIG_PASO = 5;
// Sombreros en disputa: si dos lo tocan dentro de este margen, se sortea (en línea el margen cubre el retraso de la red)
const T_PAR = .12, T_PAR_RED = .35;
// Parrilla de salida según cuántos corren: [posición x, carril]
const SALIDA = [[[0, 1]], [[-1.5, 0], [1.5, 2]], [[0, 1], [-3, 0], [3, 2]], [[-1.2, 1], [-3.7, 0], [1.2, 1], [3.7, 2]]];
const COLORES = ['#f4553f', '#f26a2a', '#f5b91f', '#a3c93a', '#3fae5a', '#12a59d', '#2f7fd1', '#7a5cc9', '#e0569b', '#a0643c', '#f6f1e7', '#33393f'];
const TECLAS = [
  { t: ['KeyA', 'KeyD', 'KeyW', 'KeyS'], n: 'W A S D', u: ['KeyE'], un: 'E' }, { t: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], n: 'Flechas', u: ['Enter'], un: 'Enter' },
  { t: ['KeyJ', 'KeyL', 'KeyI', 'KeyK'], n: 'I J K L', u: ['KeyO'], un: 'O' }, { t: ['Numpad4', 'Numpad6', 'Numpad8', 'Numpad5'], t2: ['KeyF', 'KeyH', 'KeyT', 'KeyG'], n: 'T F G H o teclado numérico', u: ['KeyY', 'Numpad0'], un: 'Y o 0' }];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('estampida.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('estampida.' + k, JSON.stringify(v)); } catch {} };
const cfg = Object.assign({ mode: 'solo', map: 'desierto', bots: 3, count: 2, name: '', sound: true, music: true, cats: [], hats: 2, rift: 1, fases: 7, tipos: [1, 1, 1, 1, 1], ayuda: 1, ia: 1, p: [{ a: 'zorro', c: '#f26a2a' }, { a: 'conejo', c: '#f2a7bd' }, { a: 'camello', c: '#d9a04a' }, { a: 'elefante', c: '#7d93b8' }] }, load('cfg', {}));
for (const q of cfg.p) if (q.a === 'cerdo') { q.a = 'gato'; if (q.c === '#f0869a') q.c = ANIMALES.gato.c; } // el gato tomó el lugar del cerdo
const okA = a => Object.hasOwn(ANIMALES, a) ? a : 'zorro', okC = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#f26a2a';

/* ---------- sonido ---------- */
let ac, busM, busS, noiseB, music = 'menu', step = 0, nextT = 0;
function tone(f, d = .12, type = 'square', vol = .06, to, at = 0, bus = busS, atk = 0) {
  if (!ac || !(bus === busM ? cfg.music : cfg.sound)) return; const t = Math.max(ac.currentTime, at), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); if (atk) { g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(vol, t + atk); } else g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d);
}
function ruido(d, vol, lp, at = 0, bus = busS, hp = 0) { const t = Math.max(ac.currentTime, at), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseB; n.loop = true; f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || lp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); n.connect(f).connect(g).connect(bus); n.start(t, Math.random() * .5); n.stop(t + d); }
const seq = (fs, gap, ...r) => fs.forEach((f, i) => tone(f, .18, r[0] || 'triangle', r[1] || .13, null, ac ? ac.currentTime + i * gap : 0));
const SFX = { tacle: () => { tone(180, .16, 'square', .1, 70); if (ac && cfg.sound) ruido(.12, .2, 1400); }, pison: () => { tone(95, .3, 'sine', .3, 34); if (ac && cfg.sound) ruido(.2, .25, 500); }, ko: () => { tone(90, .5, 'sawtooth', .16, 30); if (ac && cfg.sound) ruido(.3, .3, 1800); seq([988, 1319], .09, 'square', .05); }, pop: () => tone(260, .13, 'sine', .14, 760), salto: () => tone(300, .18, 'triangle', .1, 620), agacha: () => tone(340, .14, 'triangle', .09, 170), carril: () => tone(520, .05, 'triangle', .05), golpe: () => tone(150, .28, 'sawtooth', .12, 45), bien: () => seq([523, 659, 784, 1047], .07), mal: () => seq([330, 262, 196], .13, 'sawtooth', .07), cuenta: () => tone(440, .15, 'triangle', .14), ya: () => tone(880, .4, 'triangle', .15), meta: () => seq([523, 659, 784, 1047, 784, 1047, 1319], .11), sombrero: () => seq([784, 988, 1175], .05), usar: () => tone(240, .22, 'square', .07, 720), aviso: () => seq([880, 700, 880, 700], .08, 'square', .05), grieta: () => { tone(90, 1.1, 'sawtooth', .07, 900); seq([311, 466, 622, 932], .12, 'sine', .1); }, croac: () => { for (const i of [0, .17]) tone(170, .13, 'sawtooth', .13, 110, ac ? ac.currentTime + i : 0); }, magia: () => seq([523, 622, 784, 988, 1245], .08, 'sine', .11), maldita: () => seq([466, 440, 370, 311], .15, 'sawtooth', .06), foto: () => ac && cfg.sound && (ruido(.09, .3, 0, 0, busS, 2500), ruido(.12, .2, 0, ac.currentTime + .12, busS, 1800)), fuego: () => { if (ac && cfg.sound) ruido(.7, .22, 900); tone(130, .5, 'sawtooth', .07, 420); }, puerta: () => seq([660, 880], .09, 'triangle', .08) };
function sound() {
  try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.connect(ac.destination); busM = ac.createGain(); busS = ac.createGain(); busM.connect(c); busS.connect(c); noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (!document.hidden) ac.resume().catch(() => {}); } catch {}
}
function ponMusica(m) { if (music === m) return; music = m; step = 0; nextT = 0; }
// Voz de cada animal: onda, tono inicial y final, duración, repeticiones, vibrato [ritmo, hondura], aspereza (Hz), ruido y filtro
const VOCES = {
  zorro: { w: 'triangle', f: 720, e: 1.5, d: .11, n: 2, lp: 4000, v: .2, t: '¡Yip!' }, conejo: { w: 'sine', f: 1350, e: 1.35, d: .08, n: 3, lp: 6000, v: .14, t: '¡Iiik!' },
  camello: { w: 'sawtooth', f: 150, e: .75, d: .42, n: 1, vib: [7, 22], am: 14, lp: 800, v: .3, t: '¡Bluaarg!' }, elefante: { w: 'sawtooth', f: 390, e: 1.6, d: .48, n: 1, vib: [26, 28], lp: 2400, v: .15, t: '¡Pruuuu!' },
  jirafa: { w: 'square', f: 230, e: 1.2, d: .3, n: 1, vib: [6, 10], lp: 700, v: .2, t: '¡Mmmuu!' }, leon: { w: 'sawtooth', f: 125, e: .6, d: .55, n: 1, am: 27, ru: .22, lp: 720, v: .34, t: '¡Groaar!' },
  tortuga: { w: 'triangle', f: 310, e: .7, d: .36, n: 1, vib: [4, 14], lp: 1200, v: .24, t: '¡Uuuf!' }, cocodrilo: { w: 'sawtooth', f: 82, e: .9, d: .4, n: 1, am: 19, ru: .16, lp: 560, v: .4, t: '¡Grrrr!' },
  gato: { w: 'sawtooth', f: 610, e: .72, d: .42, n: 1, vib: [5, 34], lp: 1900, v: .17, t: '¡Miau!' }, rino: { w: 'sawtooth', f: 95, e: .7, d: .26, n: 2, ru: .32, lp: 480, v: .34, t: '¡Bufff!' },
  avestruz: { w: 'triangle', f: 460, e: .55, d: .09, n: 4, lp: 1600, v: .24, t: '¡Boc boc!' }, pinguino: { w: 'square', f: 430, e: .85, d: .17, n: 2, am: 33, lp: 1700, v: .13, t: '¡Honk!' } };
// La misma voz cambia según lo que pasa: cae al recibir daño, sube con el turbo y suena corta y alegre al tomar algo.
const ANIMO = { dano: { f: 1.15, e: .5, d: 1.25, n: 1 }, turbo: { f: 1, e: 1.75, d: 1.5 }, objeto: { f: 1.3, e: 1.2, d: .65, n: 2 }, fin: { f: 1.1, e: 1.5, d: 1.2, n: 3 }, fuera: { f: .8, e: .35, d: 2.2, n: 1 } };
function gritar(a, k, vol = 1) {
  if (!ac || !cfg.sound || !VOCES[a]) return; const V = VOCES[a], K = ANIMO[k], n = k === 'turbo' ? V.n : K.n, d = V.d * K.d;
  for (let i = 0; i < n; i++) {
    const t = ac.currentTime + i * (d + .05), o = ac.createOscillator(), L = ac.createBiquadFilter(), g = ac.createGain(), f = V.f * K.f * (1 + i * .1), e = f * (k === 'dano' || k === 'fuera' ? K.e : V.e > 1 ? V.e * (K.e / 1.4) : K.e);
    o.type = V.w; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, e), t + d); L.type = 'lowpass'; L.frequency.value = V.lp; g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(V.v * vol, t + .015); g.gain.setValueAtTime(V.v * vol, t + d * .6); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    const lfo = (hz, depth, to) => { const q = ac.createOscillator(), z = ac.createGain(); q.frequency.value = hz; z.gain.value = depth; q.connect(z).connect(to); q.start(t); q.stop(t + d); };
    if (V.vib) lfo(V.vib[0], V.vib[1], o.frequency); let out = o; if (V.am) { const m = ac.createGain(); m.gain.value = .55; lfo(V.am, .45, m.gain); o.connect(m); out = m; }
    out.connect(L).connect(g).connect(busS); o.start(t); o.stop(t + d); if (V.ru) ruido(d, V.ru * vol, V.lp * 1.4, t);
  }
}
// Suena para quien juega aquí y también, más bajito, cuando un rival cercano grita. Además sale su globito.
function voz(r, k) { if (race.t - (r.gT ?? -9) < .3 && k !== 'fin' && k !== 'fuera') return; r.gT = race.t; decir(r, VOCES[r.a].t, 1); let v = 1; if (r.kind !== 'human') { const g = Math.min(...local().map(h => Math.abs(h.dist - r.dist))); if (g > 45) return; v = .5 * (1 - g / 60); } gritar(r.a, k, v); }
/* música: "carrera" es un ritmo rápido; "menu" es una bossa suave de elevador tropical */
const hz = m => 440 * 2 ** ((m - 69) / 12);
const MEL = [440, 0, 523, 587, 0, 659, 587, 523, 440, 0, 392, 440, 0, 523, 0, 0, 440, 0, 523, 587, 0, 784, 659, 587, 659, 0, 587, 523, 0, 440, 0, 0], BASS = [110, 110, 131, 98];
const ACORDES = [[48, 64, 67, 71], [48, 64, 67, 69], [50, 65, 69, 72], [43, 65, 71, 74], [52, 62, 67, 71], [45, 61, 67, 76], [50, 65, 69, 72], [43, 65, 71, 74]];
const BOSSA = ['76..79..83.', '..79.76.74.', '77..81..84.', '..83.79.77.', '79..76..74.', '73.76..79..', '77.74..72.74', '71.......', '72.76.79..76', '.....7476.', '77..76.74..', '71.74.77...', '76..74.71..', '73..76..81.', '79.77.74..72', '71.74.72...'].map(b => { const o = []; for (let i = 0; i < b.length && o.length < 8;) if (b[i] === '.') { o.push(0); i++; } else { o.push(+b.slice(i, i + 2)); i += 2; } while (o.length < 8) o.push(0); return o; });
const SON = {
  pantano(n, t) { const a = [45, 0, 51, 0, 50, 0, 44, 0][n % 8], b = [69, 0, 0, 75, 0, 74, 0, 0, 68, 0, 0, 0, 63, 0, 0, 0][n % 16]; if (a) tone(hz(a), .3, 'triangle', .1, null, t, busM, .01); if (b) tone(hz(b), .6, 'sine', .05, hz(b) * 1.02, t, busM, .04); return .21; },
  carrera(n, t) { const s = n % 128, m = MEL[s % 32]; if (m && s > 31) tone(m, .16, 'triangle', .035, null, t, busM); if (s % 4 === 0) tone(BASS[s >> 3 & 3], .2, 'triangle', .08, null, t, busM); if (s % 4 === 2) tone(BASS[s >> 3 & 3] * 2, .09, 'square', .012, null, t, busM); return .135; },
  menu(n, t) {
    const s = n % 8, bar = n >> 3, A = ACORDES[bar % 8], m = bar % 24 < 16 ? BOSSA[bar % 24][s] : 0;
    if (s === 0 || s === 4) tone(hz(A[0]), .55, 'triangle', .11, null, t, busM, .01); if (s === 3 || s === 7) tone(hz(A[0] + (s === 3 ? 7 : 0)), .3, 'triangle', .07, null, t, busM, .01);
    if ((bar % 2 ? [2, 5] : [0, 3, 6]).includes(s)) for (const k of A.slice(1)) tone(hz(k), .7, 'sine', .026, null, t + Math.random() * .012, busM, .012);
    if (m) { tone(hz(m), .85, 'sine', .07, null, t, busM, .006); tone(hz(m + 12), .3, 'sine', .022, null, t, busM); tone(hz(m) * 4, .07, 'sine', .012, null, t, busM); } // marimba
    ruido(.05, s % 2 ? .012 : .022, 0, t, busM, 7000); if (s === 3 || s === 6) tone(1150, .035, 'triangle', .02, null, t, busM); return n % 2 ? .25 : .31; // leve swing
  } };
setInterval(() => {
  if (!ac || ac.state !== 'running' || !music || !cfg.music || (race && race.paused)) { nextT = 0; return; }
  if (nextT < ac.currentTime) nextT = ac.currentTime + .06; while (nextT < ac.currentTime + .4) nextT += SON[music](step++, nextT);
}, 90);
for (const n of ['pointerdown', 'keydown']) addEventListener(n, sound, true); // el navegador solo deja sonar tras el primer toque
document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend().catch(() => {}); else ac?.resume().catch(() => {}); });

/* ---------- escena ---------- */
let R3; try { R3 = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, alpha: true }); } catch { $('play').textContent = 'Tu navegador no tiene WebGL'; throw new Error('sin WebGL'); }
R3.autoClear = false; R3.setClearColor(0, 0);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 300), world = new THREE.Group(), actors = new THREE.Group();
const sun = new THREE.DirectionalLight('#fff4e0', .72), hemi = new THREE.HemisphereLight('#ffffff', '#f3d2b4', .5); scene.add(sun, sun.target, hemi, world, actors);
scene.fog = new THREE.Fog('#fff', 70, 215); let W = 0, H = 0, sky, hatObj = [], chunks = [], obst = [], gates = [];
const resize = () => { W = innerWidth; H = innerHeight; R3.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R3.setSize(W, H, false); if (race) placeViews(); };
const thumbs = {};
function makeThumbs() {
  const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .75), c = new THREE.PerspectiveCamera(30, 1.25, .1, 50); s.add(l, new THREE.HemisphereLight('#fff', '#f3d2b4', .5)); l.position.set(-3, 6, -6);
  R3.setPixelRatio(1); R3.setSize(200, 160, false);
  for (const id in ANIMALES) { const m = hacerAnimal(id, ANIMALES[id].c); m.sh.visible = false; s.add(m.root); const b = new THREE.Box3().setFromObject(m.root), o = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length(); c.position.copy(o).add(new THREE.Vector3(-.62, .32, -.85).normalize().multiplyScalar(r * 1.85)); c.lookAt(o); R3.clear(); R3.render(s, c); thumbs[id] = $('cv').toDataURL(); s.remove(m.root); }
  SOMBREROS.forEach((h, i) => { const m = mallaSombrero(i); s.add(m); c.position.set(-1.5, 1.5, -2.6); c.lookAt(0, .5, 0); R3.clear(); R3.render(s, c); h.img = $('cv').toDataURL(); s.remove(m); });
}
// Partículas: polvo, escombros y confeti
const NP = 160, bits = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.2), new THREE.MeshLambertMaterial({}), NP), bp = Array.from({ length: NP }, () => ({ l: 0 })); let bi = 0; bits.frustumCulled = false; scene.add(bits);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _k = new THREE.Color(); bits.setColorAt(0, _k);
function spray(n, x, y, z, col, pw = 6, fz = 0) { for (let i = 0; i < n; i++) { const b = bp[bi]; Object.assign(b, { x: x + (Math.random() - .5), y, z, vx: (Math.random() - .5) * pw, vy: Math.random() * pw, vz: fz + (Math.random() - .5) * pw, l: 1, s: .5 + Math.random() * 1.2 }); bits.setColorAt(bi, _k.set(Array.isArray(col) ? col[i % col.length] : col)); bi = (bi + 1) % NP; } bits.instanceColor.needsUpdate = true; }
function bitsStep(dt) { bp.forEach((b, i) => { if (b.l > 0) { b.l -= dt * 1.3; b.vy -= 14 * dt; b.x += b.vx * dt; b.y = Math.max(.08, b.y + b.vy * dt); b.z += b.vz * dt; } const s = Math.max(0, b.l) * (b.s || 0); _m.compose(_p.set(b.x || 0, b.y || 0, b.z || 0), _q.setFromEuler(_e.set(b.l * 9, b.l * 7, i)), _s.set(s, s, s)); bits.setMatrixAt(i, _m); }); bits.instanceMatrix.needsUpdate = true; }

function luces(map, mom) { // cambia cielo y luz sin rehacer el terreno
  const P = ambiente(map, mom); if (sky) scene.remove(sky); scene.fog.color.set(P.fog); sun.color.set(P.luz[0]); hemi.groundColor.set(P.luz[1]); hemi.color.set(P.hemi); [sun.intensity, hemi.intensity] = P.int; scene.P = P; sky = cielo(P); scene.add(sky); return P;
}
function buildWorld(map, t, carriles = 3) { // t = pista o null (menú)
  for (const c of [...world.children]) { world.remove(c); c.traverse(o => o.geometry?.dispose()); }
  const P = luces(map, t ? momentoDe(t.seed) : 'dia'); obst = []; hatObj = []; gates = []; chunks = [];
  const total = t ? t.total : 1200, R = rng(t ? t.seed : 11);
  for (let i = -1; i <= Math.ceil(total / CH) + 2; i++) { const m = terreno(i, P, R, total, carriles); world.add(m); chunks.push(m); }
  if (!t) return;
  const O = geosObst(P); t.rows.forEach(r => { const all = r.c.join(''), full = O[all] && all.length === 3; r.m = []; (full ? [1] : [0, 1, 2]).forEach(k => { if (!r.c[k]) return; const m = new THREE.Mesh(O[full ? all : r.c[k]], MAT); m.position.set(laneX(k), 0, -r.z); m.frustumCulled = false; m.userData = { r, k: full ? -1 : k }; world.add(m); obst.push(m); }); });
  t.hats.forEach(h => { const g = sombreroEnPista(h.h); g.position.set(laneX(h.k), 0, -h.z); g.userData.it = h; world.add(g); hatObj.push(g); });
  const arc = arco(PUERTAS, 3.9); t.gates.forEach(z => { const g = new THREE.Group(); g.add(arc.clone()); letras.forEach((l, k) => { const m = new THREE.Mesh(panel, l); m.position.set(laneX(k), 1.85, 0); g.add(m); }); g.position.z = -z; g.traverse(o => o.frustumCulled = false); world.add(g); gates.push(g); });
  const f = meta(); f.position.z = -t.total; f.frustumCulled = false; world.add(f); gates.push(f);
}

/* ---------- opciones de la carrera ---------- */
// Un solo filtro para lo guardado, lo elegido y lo que manda el anfitrión por la red.
const entero = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d;
const opciones = o => ({ map: Object.hasOwn(MAPAS, o?.map) ? o.map : 'desierto', hats: entero(o?.hats, 0, 3, 2), rift: entero(o?.rift, 0, 2, 1), fases: [3, 5, 7, 10].includes(o?.fases) ? o.fases : 7, ayuda: entero(o?.ayuda, 0, 1, 1), ia: entero(o?.ia, 0, 3, 1), tipos: SOMBREROS.map((_, i) => Array.isArray(o?.tipos) && o.tipos[i] === 0 ? 0 : 1) });
/* ---------- pista y preguntas ---------- */
const TEMAS = [...new Set(PREGUNTAS.map(q => q[0]))].sort((a, b) => (b === 'Cultura general') - (a === 'Cultura general') || a.localeCompare(b, 'es'));
const misTemas = () => { const c = Array.isArray(cfg.cats) ? cfg.cats.filter(t => TEMAS.includes(t)) : []; return c.length ? c : TEMAS; };
// Reparte las fases entre los temas elegidos y deja para el final las preguntas que ya salieron hace poco.
// Cada corredor recibe su propia lista: nunca coincide con la de otro en la misma fase.
function elegirPreguntas(n = 1, mios = n) {
  const FASES = opciones(cfg).fases;
  let seen = load('vistas', []); if (!Array.isArray(seen)) seen = []; const age = i => { const k = seen.indexOf(i); return k < 0 ? 1e6 : k; };
  const T = [...misTemas()].sort(() => Math.random() - .5), pools = T.map(t => PREGUNTAS.map((_, i) => i).filter(i => PREGUNTAS[i][0] === t).sort(() => Math.random() - .5).sort((a, b) => age(b) - age(a))), uso = {}, L = [];
  for (let c = 0; c < n; c++) { const own = []; for (let k = 0; k < FASES; k++) { const ok = pools[(k + c) % T.length].filter(i => !own.includes(i) && !L.some(o => o[k] === i)), i = ok.reduce((m, x) => (uso[x] || 0) < (uso[m] || 0) ? x : m); own.push(i); uso[i] = (uso[i] || 0) + 1; } L.push(own); }
  const nuevas = [...new Set(L.slice(0, mios).flat())]; save('vistas', [...nuevas, ...seen.filter(i => !nuevas.includes(i))].slice(0, 700)); return L;
}
const pregunta = (r, q) => r.hq[q] || PREGUNTAS[race.q[r.i][q]];
function hacerPista(seed, solo, op) {
  const R = rng(seed), rows = [], gz = []; let z = INICIO;
  const fila = f => { const a = R(), k = R() * 3 | 0, o = (k + 1 + (R() * 2 | 0)) % 3, c = [0, 0, 0];
    if (a < .15) return [1, 1, 1]; if (a < .28) return [2, 2, 2];
    c[k] = 1 + (R() * 3 | 0); if (R() < .35 + f * .09) c[o] = 1 + (R() * 3 | 0); if (f > 1 && R() < .15 + f * .06) { const l = 3 - k - o; c[l] = 1 + (R() * 2 | 0); }
    return c; };
  for (let f = 0; f < FASES; f++) { const gap = 35 - Math.min(f, 6), end = z + L_OBST; for (let y = z + 12; y < end; y += gap + R() * 5) rows.push({ z: y, c: fila(Math.min(f, 6)) }); z = end + L_QUIZ; gz.push(z); z += L_CALMA; }
  for (let y = z + 14; y < z + FINAL - 25; y += 31) rows.push({ z: y, c: fila(6) });
  // Puestos de sombreros por fase, cada uno con dos a elegir. Sin rivales solo salen los que te ayudan a ti.
  const H = rng(seed + 5), hats = [], tipos = [0, 1, 2, 3, 4].filter(i => op.tipos[i] && (!solo || i <= HELICE));
  if (tipos.length) gz.forEach((g, f) => { const F = rows.filter(w => w.z < g && w.z > (gz[f - 1] || 0)); for (const n of PUESTOS[op.hats]) { if (!F[n + 1]) continue; const a = H() * 3 | 0, b = (a + 1 + (H() * 2 | 0)) % 3, u = H() * tipos.length | 0, v = (u + 1 + (H() * (tipos.length - 1) | 0)) % tipos.length, y = (F[n].z + F[n + 1].z) / 2; hats.push({ z: y, k: a, h: tipos[u] }, { z: y, k: b, h: tipos[v] }); } });
  return { seed, rows, hats, gates: gz, total: z + FINAL };
}
const orden = (seed, q, i = 0) => { const R = rng(seed + q * 101 + i * 7919), a = [0, 1, 2]; for (let k = 2; k; k--) { const j = R() * (k + 1) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };

/* ---------- carrera ---------- */
let race = null, views = [];
const GEO_ARO = new THREE.RingGeometry(1.15, 1.4, 20);
function startRace(o) { // o: {seed,q,map,players:[{kind,name,a,c,keys,peer}],id?}
  o = { ...o, ...opciones(o) }; FASES = o.fases; sound(); const t = o.pista || hacerPista(o.seed, o.players.length < 2, o); if (o.pista) FASES = t.gates.length; if (!simular.on) buildWorld(o.map, t); actors.clear(); ponMusica('carrera');
  race = { ...o, ...t, traps: [], shots: [], ondas: [], toma: null, foto: null, fotoYa: !!o.tuto, pares: {}, piqueT: 4, t: -3.4, cd: 4, paused: false, over: false, racers: o.players.map((p, i) => {
    const m = hacerAnimal(p.a, p.c); actors.add(m.root);
    return { ...p, i, m, dist: 0, x: SALIDA[o.players.length - 1][i][0], lane: SALIDA[o.players.length - 1][i][1], off: (i - (o.players.length - 1) / 2) * .4, y: 0, vy: 0, duck: 0, v: 0, boost: 0, slow: 0, inv: 0, lives: VIDAS, streak: 0, ok: 0, st: 'run', time: 0, qi: 0, ri: 0, hits: new Set(), clr: new Set(), hat: -1, hatT: 0, sup: 0, imp: 0, kb: 0, help: null, helpAt: -1, fx: [], fxn: 0, tr: [], tri: -1, est: 0, esq: new Set(), hq: {}, gri: null, dim: null, pase: -1, lean: 0, acc: IA[o.ia].a[i % 3], fuego: 0, pod: p.pod || null, P: fuerza(p.pod || {}), rob: 0, aguante: 0, sisT: -9, pide: null, k: p.k || 1, ac: 0, tac: p.tac || 0, gig: p.gig || 0, tacT: {}, gap: {}, ko: 0, R: rng(o.seed + i * 77) };
  }) };
  $('inicio').hidden = $('menu').hidden = $('end').hidden = $('pause').hidden = true; $('pauseB').hidden = !!o.tuto; $('hud').classList.toggle('tuto', !!o.tuto); makeViews(); document.activeElement?.blur();
  for (const q of race.racers) { q.ac = (q.P.inicio || 0) * (q.P.tope || 0); if (q.pod) { const m = new THREE.Mesh(GEO_ARO, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .06; m.frustumCulled = false; if (q.view) q.m.root.add(m); else { q.ins = insignia(q.pod.t, PODERES[q.pod.t].i); q.ins.position.y = q.m.head.position.y + 1.25; q.m.root.add(q.ins); } } }
}
function local() { return race.racers.filter(r => r.kind === 'human'); }
// Quienes cruzan a menos de T_EMPATE del primero están empatados: deciden aciertos, luego vidas, luego obstáculos esquivados.
function empatados() { const D = race.racers.filter(r => r.st === 'done'); if (!D.length) return []; const t0 = Math.min(...D.map(r => r.time)); return D.filter(r => r.time - t0 <= T_EMPATE); }
function ranking() {
  const E = empatados(), key = r => E.includes(r) ? [0, -r.ok, -r.lives, -nEsq(r), r.time] : r.st === 'done' ? [1, r.time] : r.st === 'run' ? [2, -r.dist] : [3, -r.dist], K = new Map(race.racers.map(r => [r, key(r)]));
  return [...race.racers].sort((a, b) => { const x = K.get(a), y = K.get(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; });
}
const nEsq = r => typeof r.esq === 'number' ? r.esq : r.esq.size;

function act(r, a) {
  if (!r || race.paused || r.st !== 'run' || race.t < 0) return; const h = r.kind === 'human'; if (r.dim) { if (a < 2) contestar(r, a); return; }
  if (r.ko > 0) { forcejear(r); return; } if (a < 2) { if (r.P.ko) taclear(r, a ? 1 : -1); const l = clamp(r.lane + (a ? 1 : -1), 0, 2); if (l !== r.lane) { r.lane = l; h && SFX.carril(); } }
  else if (a === 2) { if (r.y < .01) { r.vy = r.sup ? SALTO_SUPER : SALTO; r.y = .02; r.duck = 0; h && SFX.salto(); } else r.buf = .16; }
  else if (a === 4) usar(r);
  else { if (r.duck <= 0) h && SFX.agacha(); r.duck = T_AGACHA; if (r.y > .05) r.vy = Math.min(r.vy, -20); }
}
function bot(r) {
  const gp = race.gates[r.qi], lejosP = gp === undefined || gp - r.dist > 45;
  if (r.P.ko && lejosP && !r.boost && r.R() < .05) { const T = race.racers.find(q => q !== r && vivo(q) && !q.boost && Math.abs(q.dist - r.dist) < r.P.lejos && Math.abs(q.x + q.off - r.x - r.off) < 4.2 && race.t - (r.tacT[q.i] ?? -9) >= TAC_ESPERA); if (T) { const d = T.x + T.off > r.x + r.off ? 1 : -1, l = clamp(r.lane + d, 0, 2), w = race.rows[r.ri]; if (!(w && w.z > r.dist - 2 && w.z - r.dist < r.v * .8 && w.c[l])) { act(r, d > 0 ? 1 : 0); return; } } }
  if (r.P.sismo && r.y < .01 && race.t - r.sisT > 2.5 && r.R() < .02 && race.racers.some(q => q !== r && vivo(q) && Math.abs(q.dist - r.dist) < r.P.sismo)) act(r, 2);
  if (r.hat === GUANTE || r.hat === MAGO) { const near = race.racers.some(q => q !== r && q.st === 'run' && (r.hat === GUANTE ? q.dist > r.dist && q.dist < r.dist + 70 : q.dist < r.dist && q.dist > r.dist - 70)); if (r.R() < (near ? .012 : .0006)) act(r, 4); }
  if (r.gri) { if (r.pg !== r.gri) { r.pg = r.gri; r.goG = r.R() < .85; } if (r.goG && r.lane !== r.gri.k && r.R() < .08) act(r, r.gri.k > r.lane ? 1 : 0); return; }
  if (r.help) { if (r.lane !== r.help.goal && r.help.z - r.dist < 80 && r.R() < .08) act(r, r.help.goal > r.lane ? 1 : 0); return; }
  const g = race.gates[r.qi];
  if (g !== undefined && g - r.dist < L_QUIZ - r.R() * 60 - 25) { if (r.pq !== r.qi) { r.pq = r.qi; const good = r.R() < r.acc * (r.hq[r.qi] ? .5 : 1), or = orden(race.seed, r.qi, r.i); r.goal = or.indexOf(good ? 0 : 1 + (r.R() * 2 | 0)); } if (r.lane !== r.goal && r.R() < .06) act(r, r.goal > r.lane ? 1 : 0); return; }
  const w = race.rows[r.ri], ht = race.hats.find(h => !h.off && h.z > r.dist && h.z < r.dist + 16);
  if (ht && !(w && w.z > r.dist - 1 && w.z < ht.z)) { if (r.ph !== ht) { r.ph = ht; r.wantHat = r.R() < .55 && r.hat < 0 && !r.pide && !r.P.sinHat; } if (r.wantHat && r.lane !== ht.k) { if (Math.abs(r.x - laneX(r.lane)) < .4) act(r, ht.k > r.lane ? 1 : 0); return; } }
  seguir(r, w); if (!w || w.z < r.dist) return; const d = w.z - r.dist; if (d > r.v * .95) return;
  if (r.pr !== r.ri) { r.pr = r.ri; r.miss = r.R() < IA[race.ia].f; } if (r.miss) return;
  const c = w.c[r.lane]; if (!c || (r.P.rompe >= c && !(r.P.tope && r.ac < r.P.tope * .9))) return; const free = [0, 1, 2].filter(k => !w.c[k]).sort((a, b) => Math.abs(a - r.lane) - Math.abs(b - r.lane))[0] ?? (c === 3 ? [0, 1, 2].find(k => w.c[k] !== 3) : undefined);
  if (free !== undefined) { if (Math.abs(r.x - laneX(r.lane)) < .4) act(r, free > r.lane ? 1 : 0); } else if (c === 1 && d < r.v * .27) { if (r.y < .01) act(r, 2); } else if (c === 2 && d < r.v * .3 && r.duck <= 0) act(r, 3);
}
/* en llamas */
function encender(r, dt) {
  const ya = r.fuego > 0; if (r.streak >= RACHA_FUEGO && !r.dim && (r.est >= 1 || r.boost > T_BOOST)) r.fuego = T_FUEGO; else r.fuego = Math.max(0, r.fuego - dt); if (!r.fuego) return;
  if (!ya) { r.decF = 0; if (r.kind === 'human') { SFX.fuego(); say(r, '¡En llamas!', 'red', 1); } }
  if ((r.decF -= dt) <= 0) { r.decF = 4.5 + r.R() * 2; let i; do i = Math.random() * FUEGO.length | 0; while (i === race.ultF); race.ultF = i; emitir(r, ['f', i]); }
}
const LUMBRE = ['#ff3b1f', '#ff8a1c', '#ffd23a'].map(c => new THREE.Color(c));
function verFuego(r, dt) { // cuerpo encendido, llamas y chispas; se dibuja igual para rivales y jugadores en línea
  const on = r.fuego > 0 && r.st === 'run' && !r.dim; if (on && !r.flM) { r.flM = llamas(); r.m.root.add(r.flM); } if (!r.flM) return; r.flM.visible = on; r.m.mat.emissive.set(on ? '#ff3a00' : '#000000').multiplyScalar(on ? .42 + Math.sin(race.t * 23) * .12 : 0); if (!on) return;
  for (const c of r.flM.children) { const k = .75 + Math.sin(race.t * 17 + c.userData.f) * .4; c.scale.set(1, k, 1); c.position.y = c.userData.y + r.y; } if (Math.random() < dt * 26) spray(1, r.x + r.off, 1 + r.y, pz(r) + .5, ['#ff3b1f', '#ff8a1c', '#ffd23a'][Math.random() * 3 | 0], 5, 1);
}
/* estela: seguir los puntitos de otro corredor carga un impulso que crece mientras no te salgas */
function estela(r, dt) {
  const P = r.P; if (P.ritmo) { const a = r.ac; r.ac = Math.min(P.tope, a + P.ritmo * dt); if (P.nova && a < P.tope && r.ac >= P.tope) { sacudir(r, 16, 1, '¡Supernova!'); } r.est = r.ac / P.tope; return r.ac; }
  const k = Math.round((r.dist + 1) / TR); let far = 0;
  for (const q of race.racers) { if (q === r || q.dist < r.dist + (r.kind === 'bot' ? 15 : 3)) continue; const s = q.tr[k]; if (s && race.t - s.t < T_ESTELA && Math.abs(s.x - r.x) < 1.2) far = Math.max(far, q.dist - r.dist); }
  if (far) { r.lejos = far; r.est = Math.min(1, r.est + dt / CARGA); if ((r.tic = (r.tic || 0) - dt) <= 0) { r.tic = .16; spray(1, r.x + r.off, .5, pz(r) - 1, '#ffffff', 3, -r.v * .7); if (r.kind === 'human') tone(420 + r.est * 620, .05, 'sine', .035); } }
  else r.est = Math.max(0, r.est - dt / .9);
  return r.est * impulsoMax(r.lejos || 0) * (r.kind === 'bot' ? IA[race.ia].e : 1) * (r.P.caza || 1);
}
function dejarEstela(r) { const i = Math.floor((r.dist - 1) / TR); if (i < r.tri || i > r.tri + 9 || r.dim) r.tri = i; for (; r.tri < i; r.tri++) r.tr[r.tri + 1] = { x: r.x, t: race.t, f: r.fuego > 0 }; }
const N_EST = 72, GEO_EST = new THREE.BoxGeometry(.28, .28, .28);
function pintarEstela(r) {
  if (!r.trM) { r.trM = new THREE.InstancedMesh(GEO_EST, new THREE.MeshBasicMaterial({}), N_EST * 2); r.trC = new THREE.Color(r.c).lerp(new THREE.Color('#ffffff'), .25); r.trM.frustumCulled = false; actors.add(r.trM); }
  for (let j = 0; j < N_EST; j++) { const i = r.tri - j, s = r.tr[i], a = s ? 1 - (race.t - s.t) / T_ESTELA : 0, z = Math.max(0, a) ** .5; for (const u of [0, 1]) { const fu = s?.f, al = fu ? Math.abs(Math.sin(race.t * 9 + i * 2.3 + u)) : 0; r.trM.setColorAt(j * 2 + u, fu ? LUMBRE[(i + u + (race.t * 8 | 0)) % 3] : r.trC); const w = (i * 37 + u * 53) % 17 / 17 - .5, e = z * (u ? .75 : 1.25) * (fu ? Math.min(1.8, .5 + (race.t - s.t) * 1.6) : 1); _m.compose(_p.set(s ? s.x + r.off + w * .9 : 0, .28 + Math.sin(race.t * 4 + i + u * 2) * .1 + u * .25 + al * .45, -(i + u * .5) * TR), _q.setFromEuler(_e.set(0, i, 0)), _s.set(e, e * (1 + al), e)); r.trM.setMatrixAt(j * 2 + u, _m); } }
  r.trM.instanceMatrix.needsUpdate = r.trM.instanceColor.needsUpdate = true;
}
// Un bot sin obstáculos cerca a veces se mete en la estela de quien va adelante.
function seguir(r, w) { if (r.R() > .012 || (w && w.z - r.dist < r.v * 1.15 && w.z > r.dist)) return; const k = Math.round((r.dist + 6) / TR), q = rivales(r).find(q => q.dist > r.dist + 6 && q.tr[k] && race.t - q.tr[k].t < T_ESTELA); if (!q) return; const l = clamp(Math.round(q.tr[k].x / LANE) + 1, 0, 2); if (l !== r.lane) act(r, l > r.lane ? 1 : 0); }
function stepRacer(r, dt) {
  if (r.kind === 'net') { netStep(r, dt); return; }
  if (r.st === 'out') { r.v = 0; return; }
  if (r.dim) { stepDim(r, dt); return; }
  if (r.ko > 0) { r.ko = Math.max(0, r.ko - dt * (r.kind === 'bot' ? 1 + [.25, .45, .65, .85][race.ia] : 1)); r.v = 0; r.y = Math.max(0, r.y - 14 * dt); r.vy = 0; if (!r.ko) r.inv = .9; return; }
  if (r.kind === 'bot' && r.st === 'run') bot(r);
  for (const k of ['boost', 'slow', 'inv', 'duck', 'buf', 'sup', 'imp']) r[k] = Math.max(0, (r[k] || 0) - dt);
  const ex = r.st === 'run' ? estela(r, dt) : 0, pas = (r.P.zan || 0) * r.gig + r.rob + (r.P.base || 0), goal = r.st === 'done' ? (r.dist > race.total + 26 ? 0 : 13) : r.slow ? V_LENTO : r.boost ? V_BOOST + ex * .6 + pas : ((r.imp ? V_HELICE : V_BASE) + ex + pas) * r.k;
  r.v += clamp(goal - r.v, -45 * dt, (r.boost ? 40 : 17) * dt); const was = r.dist; r.dist += r.v * dt;
  if (r.hatT > 0 && (r.hatT -= dt) <= 0) r.hat = -1;
  if (r.kb > 0) { const k = Math.min(r.kb, 75 * dt); r.kb -= k; r.v = 5; r.dist = Math.max((race.gates[r.qi - 1] ?? 0) + 1, was - k); while (r.ri > 0 && race.rows[r.ri - 1]?.z > r.dist) r.ri--; }
  const dx = laneX(r.lane) - r.x; r.x += dx * Math.min(1, dt * 14); r.lean += (clamp(dx, -2, 2) - r.lean) * Math.min(1, dt * 14);
  if (r.y > 0 || r.vy > 0) { r.vy -= GRAV * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = r.vy = 0; dust(r, 4); if (r.P.sismo && race.t - r.sisT > 2.5 && r.st === 'run') { r.sisT = race.t; sacudir(r, r.P.sismo, r.P.sismoT, '¡Terremoto!'); } if (r.buf) act(r, 2); } }
  if (r.st !== 'run') return; if (r.P.zan) aplastar(r);
  while (race.rows[r.ri] && race.rows[r.ri].z + .6 < was) { const w = race.rows[r.ri++]; if (!r.hits.has(w)) r.esq.add(w); }
  const w = race.rows[r.ri];
  if (w && r.dist > w.z - .6 && !r.hits.has(w)) for (let k = 0; k < 3; k++) { const c = w.c[k]; if (!c || Math.abs(r.x - laneX(k)) > 1.25) continue; if (c === 1 ? r.y < .8 : c === 2 ? r.duck <= 0 && r.y < 3 : r.y < 3.3) { if (!romper(r, w, k, c)) crash(r, w, k, c); break; } }
  for (const h of race.hats) if (r.dist >= h.z - .5 && was < h.z + .5 && !h.off && !(race.tuto && r.kind === 'bot') && r.hat < 0 && !r.pide && Math.abs(r.x - laneX(h.k)) < 1.3) { if (!r.P.sinHat) pedir(r, h); else if (r.view && !r.dijo) { r.dijo = true; say(r, 'Sombreros: desde el nivel 3', '', 1.2); } }
  for (const t of race.traps) if (t.src !== r && !t.off && was < t.z && r.dist >= t.z && Math.abs(r.x - laneX(t.k)) < 1.4 && r.y < .9) { t.off = true; if (race.id) emitir(r, ['x', t.id]); spray(22, r.x, .4, -t.z, [SOMBREROS[MAGO].c, '#ffffff'], 8, -8); golpear(r, '¡Caíste en una trampa!', 1.5); }
  if (r.gri && r.dist >= r.gri.z) { const g = r.gri; r.gri = null; if (Math.abs(r.x - laneX(g.k)) < 1.5) { entrar(r); return; } }
  ayuda(r); const g = race.gates[r.qi]; if (g !== undefined && r.dist >= g) answer(r);
  if (r.dist >= race.total) { r.st = 'done'; r.time = race.t - (r.dist - race.total) / Math.max(1, r.v); r.boost = r.slow = 0; voz(r, 'fin'); if (r.kind === 'human') { SFX.meta(); spray(50, r.x, 3, -r.dist - 6, COLORES, 9); } }
}
const pz = r => -r.dist;
/* ayuda para rezagados: solo la ve y la recibe quien va muy atrás, una vez por fase */
function ayuda(r) {
  const h = r.help, g = race.gates[r.qi];
  if (h) { if (r.dist < h.z) return; const lane = clamp(Math.round(r.x / LANE) + 1, 0, 2), good = h.or[lane] === 0; r.help = null; r.last = { Q: h.Q, or: h.or, key: h.key, lane, good, help: true, t: race.t }; marca(r, good);
    if (good) { crecer(r); voz(r, 'turbo'); r.boost = T_AYUDA; r.slow = 0; spray(34, r.x, 1.5, pz(r) - 3, ['#ffb300', '#ffffff'], 9, -r.v); }
    if (r.kind === 'human') good ? (SFX.bien(), say(r, '¡Turbo doble!', 'sun', 1.4)) : (SFX.mal(), say(r, 'Sin turbo, ¡sigue!', '', 1.2)); return; }
  if (!race.ayuda || r.helpAt === r.qi || r.boost || r.gri || g === undefined || g - L_QUIZ - r.dist < L_AYUDA + 15) return;
  if (Math.max(...race.racers.map(q => q.st === 'out' ? 0 : q.dist)) - r.dist < DIST_AYUDA) return;
  const Q = FACILES[Math.random() * FACILES.length | 0], or = orden(Math.random() * 1e9 | 0, 0); r.helpAt = r.qi;
  r.help = { z: r.dist + L_AYUDA, Q: ['Pregunta de ayuda: turbo doble', ...Q], or, key: 'a' + r.qi + Q[0], goal: or.indexOf(r.R() < .85 ? 0 : 1) };
  for (const w of race.rows) if (w.z > r.dist - 1 && w.z < r.help.z + 16) { r.hits.add(w); r.clr.add(w); } // camino libre mientras lees
}
const marca = (r, ok) => { r.mk = ok ? 1 : 0; r.mkT = 1.8; };
/* sombreros */
// Solo cabe uno a la vez. Quien lo toca lo pide; si alguien más lo toca casi al mismo tiempo, se sortea entre ellos.
function pedir(r, h, t = race.t) {
  h.c ||= []; if (h.c.some(x => x.r === r)) return; h.c.push({ r, t }); h.tc ??= race.t; if (r.kind !== 'net') { r.pide = h; if (race.id) emitir(r, ['h', race.hats.indexOf(h), Math.round(t * 100) / 100]); return; }
  if (h.off && h.de && h.de.r !== r && h.de.r.kind !== 'net') { const w = sorteo(h, [h.de, { r, t }]); if (w.r === r) { const y = h.de.r; h.de = w; if (y.hatDe === h && y.hat >= 0) { y.hat = -1; y.hatT = y.sup = y.imp = 0; } if (y.kind === 'human') say(y, `¡Se lo llevó ${r.name}!`, 'red', 1); } } // aviso tardío de la red
}
function sorteo(h, C) { const t0 = Math.min(...C.map(c => c.t)), E = C.filter(c => c.t - t0 <= (race.id ? .5 : T_PAR)).sort((a, b) => a.r.i - b.r.i); return E[race.id ? rng(race.seed + race.hats.indexOf(h) * 31)() * E.length | 0 : Math.random() * E.length | 0]; }
function repartir() {
  for (const h of race.hats) { if (!h.c || h.off || race.t - h.tc < (race.id ? T_PAR_RED : T_PAR)) continue; const w = h.de = sorteo(h, h.c); h.off = true;
    for (const { r } of h.c) { r.pide = null; if (r === w.r) { if (r.kind !== 'net' && r.st === 'run') { tomar(r, h); r.hatDe = h; } } else if (r.kind === 'human') say(r, `¡Se lo llevó ${w.r.name}!`, 'red', 1); } }
}
function tomar(r, h) {
  h.off = true; voz(r, 'objeto'); r.hat = h.h; r.sup = 0; r.hatT = 0; spray(12, r.x + r.off, 1.8, pz(r) - 1, SOMBREROS[h.h].c, 6, -r.v); const hu = r.kind === 'human', S = SOMBREROS[h.h]; if (hu) SFX.sombrero();
  if (h.h === RESORTE) r.sup = r.hatT = T_RESORTE; else if (h.h === HELICE) { r.gT = -9; voz(r, 'turbo'); r.imp = r.hatT = T_HELICE; r.slow = 0; } else if (h.h === BANANA) { r.hatT = 2; const T = rivales(r); if (T.length) emitir(r, ['m', T[0].i, T[1 % T.length].i, T[2 % T.length].i]); }
  if (hu) say(r, S.d, 'sun', 1.1);
}
// Rivales en orden de prioridad: primero los de adelante (el más cercano antes) y luego los de atrás.
const rivales = r => race.racers.filter(q => q !== r && q.st === 'run' && !q.dim).sort((a, b) => { const x = a.dist - r.dist, y = b.dist - r.dist; return (x < 0) - (y < 0) || Math.abs(x) - Math.abs(y); });
// Sin sombrero, el mismo botón infla al animal un instante y suelta su ruido o un emoji.
function presumir(r) { if (race.t - (r.preT ?? -9) < .9) return; r.preT = race.t; emitir(r, ['g', Math.random() < .5 ? -1 : Math.random() * GESTOS.length | 0]); }
const INFLA = .5; function inflar(r) { const u = (race.t - (r.infT ?? -9)) / INFLA; if (u >= 0 && u < 1) r.m.body.scale.multiplyScalar(1 + Math.sin(u * Math.PI) * .6); }
function usar(r) {
  if (r.hat < 0) { presumir(r); return; }
  if (r.hat === GUANTE) { const T = rivales(r); if (!T.length) return; emitir(r, ['p', (T.find(q => q.dist > r.dist && !q.boost) || T[0]).i]); }
  else if (r.hat === MAGO) { emitir(r, ['t', Math.round(r.dist * 10) / 10, clamp(Math.round(r.x / LANE) + 1, 0, 2)]); if (r.kind === 'human') say(r, 'Trampa puesta', '', .9); }
  else return; r.hat = -1; if (r.kind === 'human') SFX.usar();
}
// Cada ataque es un evento numerado; en línea se reenvía a los demás dentro de la presencia.
function emitir(r, e) { const v = [++r.fxn, ...e]; r.fx = [...r.fx, v].slice(-10); aplicar(r, v); }
function aplicar(r, [n, tipo, ...a]) {
  const T = i => race.racers[i];
  if (tipo === 'm') a.slice(0, 3).forEach((i, k) => { if (T(i) && T(i) !== r) disparo(r, T(i), false, k); });
  else if (tipo === 'p') { if (T(a[0]) && T(a[0]) !== r) disparo(r, T(a[0]), true, 0); }
  else if (tipo === 't') { const m = new THREE.Mesh(GEO_TRAMPA, MAT_TRAMPA), z = num(a[0], 0, race.total), k = num(a[1], 0, 2) | 0; m.rotation.x = -Math.PI / 2; m.position.set(laneX(k), .07, -z); m.frustumCulled = false; actors.add(m); race.traps.push({ id: r.i * 1000 + n, src: r, z, k, m }); }
  else if (tipo === 'i') { const t = PIQUES[a[0]]; if (t) { decir(r, t, 2.3); if (cerca(r)) gritar(r.a, 'objeto', .35); } }
  else if (tipo === 'g') { r.infT = race.t; if (GESTOS[a[0]]) { decir(r, GESTOS[a[0]], 1.5); if (cerca(r)) SFX.pop(); } else { r.gT = -9; voz(r, 'objeto'); } }
  else if (tipo === 'f') { const t = FUEGO[a[0]]; if (t) { decir(r, t, 2.4); if (cerca(r)) gritar(r.a, 'turbo', .5); } }
  else if (tipo === 'e') eustaquio(r, a[0]);
  else if (tipo === 'h') { const h = race.hats[a[0]]; if (h) pedir(r, h, num(a[1], -5, 9999)); }
  else if (tipo === 'x') { const t = race.traps.find(t => t.id === a[0]); if (t) t.off = true; }
}
function disparo(src, T, glove, k) { const m = new THREE.Mesh(glove ? SOMBREROS[GUANTE].g : GEO_BANANA, SOMBREROS[glove ? GUANTE : BANANA].m); m.scale.setScalar(glove ? 1.5 : 1.7); m.frustumCulled = false; actors.add(m); race.shots.push({ src, T, glove, m, d: src.dist, x: src.x + (k - 1) * (glove ? 0 : 1.2), wait: k * .28, life: 9, dir: Math.sign(T.dist - src.dist) || 1 }); }
function stepShots(dt) {
  for (const s of race.shots) {
    const T = s.T; if ((s.wait -= dt) > 0) { s.m.visible = false; s.d = s.src.dist; s.dir = Math.sign(T.dist - s.d) || 1; continue; }
    s.d += s.dir > 0 ? Math.max(s.glove ? 95 : 62, T.v + 30) * dt : -(s.glove ? 60 : 28) * dt; s.x += (T.x - s.x) * Math.min(1, dt * (s.glove ? 20 : 3.2)); s.life -= dt; const gap = (T.dist - s.d) * s.dir;
    if (!s.glove && !s.warn && gap < 42 && T.kind === 'human' && T.st === 'run') { s.warn = true; say(T, '¡Banana! Salta', 'red', .8); SFX.aviso(); }
    if (T.st !== 'run' || T.dim || s.life < 0) s.off = true;
    else if (gap <= 0) { s.off = true; const da = s.glove || (Math.abs(s.x - T.x) < 1.4 && T.y < 1.3); spray(14, s.x, 1.2, -s.d, SOMBREROS[s.glove ? GUANTE : BANANA].c, 8, -T.v * .6); if (da && T.kind !== 'net') { if (s.glove && !T.boost && !T.inv) T.kb = EMPUJON * (1 - defensa(T)); golpear(T, s.glove ? '¡Te empujaron!' : '¡Te dieron!', s.glove ? 0 : .8); } }
    s.m.position.set(s.x, s.glove ? .4 : 1.2, -s.d); s.m.rotation.set(s.glove ? -Math.PI / 2 : s.life * 13, s.dir < 0 ? Math.PI : 0, 0); s.m.visible = true;
  }
  for (const k of ['shots', 'traps']) race[k] = race[k].filter(o => { if (o.off) actors.remove(o.m); return !o.off; });
}
// El turbo protege de todo; justo después de un golpe tampoco te pueden volver a dar.
function golpear(r, t, lento) { const h = r.kind === 'human'; if (r.boost) { h && say(r, '¡El turbo te protege!', 'sun', .8); return; } if (r.inv) return; voz(r, 'dano'); r.v = 5; r.inv = 1.4; r.imp = 0; r.slow = Math.max(r.slow, lento * (1 - defensa(r))); if (h) { SFX.golpe(); r.shake = .4; say(r, t, 'red', 1.1); } }
function dust(r, n) { spray(n, r.x + r.off, .1, pz(r) + .7, scene.P.dash, 3, 2); }
function crash(r, w, k, c) {
  r.hits.add(w); r.hk = k; spray(16, r.x + r.off, 1, pz(r) - 1, [scene.P.rock, scene.P.log, c === 2 ? scene.P.bar : scene.P.cactus][c === 3 ? 2 : c - 1 ? 2 : 0], 9, -r.v * .5);
  if (r.boost) { if (r.kind === 'human') tone(220, .12, 'square', .06, 90); return; } // con turbo atraviesas todo
  if (r.inv) return; r.ac *= r.P.guarda || 0; r.rob = 0; voz(r, 'dano'); r.v = 6; r.inv = 1.1; if (r.kind === 'human') { SFX.golpe(); r.shake = .35; }
}
function answer(r) {
  if (r.pase === r.qi) { r.qi++; return; } // recién teletransportado: esta puerta no cuenta
  const q = r.qi++, or = orden(race.seed, q, r.i), lane = clamp(Math.round(r.x / LANE) + 1, 0, 2), good = or[lane] === 0; r.last = { Q: pregunta(r, q), hard: !!r.hq[q], or, key: q, lane, good, t: race.t }; r.help = null; marca(r, good); const h = r.kind === 'human';
  if (good) { crecer(r); voz(r, 'turbo'); r.ok++; r.streak++; r.boost = Math.max(r.boost, T_BOOST); r.slow = 0; spray(26, r.x + r.off, 1.5, pz(r) - 3, [PUERTAS[lane], '#ffffff'], 9, -r.v); let t = '¡Turbo!'; if (r.streak % 3 === 0 && r.lives < VIDAS) { r.lives++; t = '¡Turbo y vida extra!'; } h && (SFX.bien(), say(r, t, 'sun', 1.3)); }
  else { voz(r, r.lives < 2 ? 'fuera' : 'dano'); r.streak = 0; r.ac *= r.P.guarda || 0; r.rob = 0; if (r.P.aguanta && !r.aguante) { r.aguante = 1; r.salvo = true; } else { r.lives--; r.salvo = false; } r.boost = r.imp = 0; r.slow = T_LENTO; r.inv = .9; r.v = V_LENTO; h && (SFX.mal(), r.shake = .3); if (r.lives <= 0) { r.st = 'out'; h && say(r, 'Sin vidas', 'red', 99); } else h && say(r, r.salvo ? '¡Aguantaste!' : 'Pierdes una vida', r.salvo ? 'sun' : 'red', 1.3); }
  abrirGrieta(r);
}

/* ---------- poderes del modo por etapas ---------- */
const vivo = q => q.st === 'run' && !q.dim && !(q.ko > 0);
const suena = (r, f) => { if (cerca(r)) f(); }, avisa = (r, t, c, s) => { if (r.view) say(r, t, c, s); };
function taclear(r, dir) { // al moverte de lado contra alguien que va junto a ti; saltar o llevar turbo lo evita
  const P = r.P, lado = q => (q.x + q.off - r.x - r.off) * dir, T = race.racers.filter(q => q !== r && vivo(q) && !q.boost && q.y < 1 && Math.abs(q.dist - r.dist) < P.lejos && lado(q) > -.9 && lado(q) < 4.2 && race.t - (r.tacT[q.i] ?? -9) >= TAC_ESPERA).sort((a, b) => Math.abs(lado(a)) - Math.abs(lado(b)))[0]; if (!T) return;
  r.tacT[T.i] = race.t; r.imp = Math.max(r.imp, P.imp); r.rob = Math.min(AJUSTE.topeRobo * (P.robo > AJUSTE.robo ? 1.5 : 1), r.rob + P.robo); if (P.hat && T.hat >= 0 && r.hat < 0 && !r.pide) { r.hat = T.hat; r.hatT = T.hatT; r.sup = T.sup; T.hat = -1; T.hatT = T.sup = 0; }
  if (r.tac >= P.ko) { r.tac = 0; aturdir(T, P.koT); suena(T, SFX.ko); if (r.view || T.view) { race.toma = { a: r, b: T, t: 0, dir, tipo: Math.random() * 3 | 0 }; for (const v of views) if (v.r === r || v.r === T) destello(v, 'golpe'); } else decir(T, '💫', P.koT); avisa(r, '¡K.O.!', 'red', 1); avisa(T, '¡Te noquearon!', 'red', 1.4); return; }
  r.tac++; const df = defensa(T), firme = T.P.crece && T.gig >= 10; if (!firme) T.lane = clamp(T.lane + dir, 0, 2); T.v = Math.min(T.v, 10 + 14 * df); T.slow = Math.max(T.slow, .7 * (1 - df)); T.imp = 0; T.inv = Math.max(T.inv, .75); voz(T, 'dano'); suena(T, SFX.tacle); spray(12, (r.x + T.x) / 2, 1.2, pz(T), ['#ffffff', T.c], 7, -r.v * .8); r.shake = .15;
  avisa(r, r.tac >= P.ko ? '¡K.O. listo!' : `Tacleada ${r.tac}`, r.tac >= P.ko ? 'red' : 'sun', .7); avisa(T, '¡Te taclearon!', 'red', .7);
}
// Cada toque o tecla acorta el aturdimiento; mientras más rápido, antes te levantas
const PULSO = .17;
function forcejear(r) { const t = performance.now(); if (race.toma || t - (r.pulT || 0) < 45) return; r.pulT = t; r.ko = Math.max(.02, r.ko - PULSO); r.infT = race.t; spray(3, r.x + r.off, 1, pz(r), ['#ffffff', r.c], 6); tone(260 + 420 * (1 - r.ko / r.koMax), .06, 'square', .05); }
const defensa = r => r.P.crece ? .2 + .4 * r.gig / GIG_MAX : 0; // Gigante aguanta más mientras más crece
function aturdir(q, t, plano) { q.ko = q.koMax = t * (1 - defensa(q)); q.plano = !!plano; q.gT = race.t; q.boost = q.imp = 0; }
function crecer(r) { if (!r.P.crece || r.gig >= GIG_MAX) return; const a = r.gig / GIG_PASO | 0; r.gig = Math.min(GIG_MAX, r.gig + r.P.crece); const b = r.gig / GIG_PASO | 0; r.infT = race.t; if (b > a && r.view) r.view.sayQ = [a ? '¡Pisas más fuerte!' : '¡Ya puedes aplastar!', 'sun', 1.2]; }
const GEO_ONDA = new THREE.RingGeometry(.8, 1, 18);
function onda(x, z, k = 1, c = '#ffffff') { const m = new THREE.Mesh(GEO_ONDA, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, .12, z); m.frustumCulled = false; actors.add(m); race.ondas.push({ m, t: 0, k }); }
function aplastar(r) { // se dispara al alcanzar a alguien que iba adelante
  for (const q of race.racers) { if (q === r) continue; const g = q.dist - r.dist, antes = r.gap[q.i] ?? g; r.gap[q.i] = g; if (r.gig < GIG_PASO || !vivo(q) || q.boost || q.inv || !(antes > 1.2 && g <= 1.2)) continue;
    aturdir(q, Math.floor(r.gig / GIG_PASO) * .5, true); voz(q, 'dano'); suena(q, SFX.pison); r.shake = .25; spray(16, q.x + q.off, .3, pz(q), [scene.P.dash, q.c], 8, -r.v * .5); avisa(r, '¡Aplastado!', 'sun', .7); avisa(q, '¡Te aplastaron!', 'red', .8); onda(q.x + q.off, pz(q)); }
}
function sacudir(r, radio, t, texto) { // onda que aturde a quien esté cerca y en el suelo
  let n = 0; for (const q of race.racers) if (q !== r && vivo(q) && !q.boost && !q.inv && q.y < .6 && Math.abs(q.dist - r.dist) < radio) { aturdir(q, t, true); voz(q, 'dano'); avisa(q, texto, 'red', .8); n++; }
  onda(r.x + r.off, pz(r), radio / 6, PODERES[r.pod.t].col); suena(r, SFX.pison); r.shake = .25; spray(14, r.x + r.off, .2, pz(r), scene.P.dash, 8, -r.v * .8); if (n) avisa(r, texto, 'sun', .8);
}
function romper(r, w, k, c) { // Cometa casi al tope y Coloso pasan a través
  if (!r.P.rompe || c > r.P.rompe || (r.P.tope && r.ac < r.P.tope * .85)) return false; r.hits.add(w); r.hk = k; spray(18, r.x + r.off, 1, pz(r) - 1, [scene.P.rock, scene.P.log, PODERES[r.pod.t].col], 10, -r.v * .6); suena(r, SFX.pison); r.shake = .12; return true;
}
function posePoder(r) { // tamaño, aplastado y noqueado; se aplica después de la pose normal
  r.esc = (r.esc ?? 1) + (1 + r.gig * GIG_ESC - (r.esc ?? 1)) * .06; r.m.root.scale.setScalar(r.esc); if (!(r.ko > 0)) return; const b = r.m.body, k = Math.min(1, r.ko * 6);
  if (r.plano) { b.scale.y *= 1 - .8 * k; b.scale.x *= 1 + .4 * k; b.scale.z *= 1 + .25 * k; } else { b.rotation.z = 1.5 * k; b.position.y = .45 * k; }
}
function poseToma() { // medio segundo de cabezazo, patada giratoria o llave
  const { a, b, t, dir, tipo } = race.toma, u = Math.min(1, t / T_TOMA), z = pz(a), A = a.m, B = b.m, x = clamp(a.x + a.off, -2.4, 2.4), g = clamp((u - .35) / .65, 0, 1), arco = Math.sin(g * Math.PI);
  A.root.position.set(x, 0, z); B.root.position.set(x + dir * 1.9, 0, z); A.body.rotation.set(0, 0, 0); B.body.rotation.set(0, 0, 0); A.body.position.y = B.body.position.y = 0;
  if (tipo === 0) { A.root.position.x = x + dir * (u < .35 ? -.9 + u * 5.4 : 1 - g * .5); A.body.rotation.set(0, -dir * 1.35, 0); A.body.position.y = Math.sin(Math.min(1, u * 2) * Math.PI) * .5; B.root.position.x += dir * g * 1.7; B.body.position.y = arco * 1.6; B.body.rotation.z = -dir * g * 6; }
  else if (tipo === 1) { A.body.rotation.y = -dir * u * 9.4; A.body.position.y = Math.sin(u * Math.PI) * 1; B.root.position.x += dir * g * 1.5; B.body.position.y = arco * 1.9; B.body.rotation.x = g * 6.3; }
  else { const q = Math.min(1, u * 1.15) * Math.PI; A.body.rotation.x = -Math.sin(q) * .5; B.root.position.x = x + dir * Math.cos(q) * 1.9; B.body.position.y = Math.sin(q) * 2.6; B.body.rotation.z = dir * q; }
}
function camToma(v) { const T = race.toma, u = calm ? .5 : Math.min(1, T.t / T_TOMA), asp = v.w / v.h, x = clamp(T.a.x + T.a.off, -2.4, 2.4) + T.dir * 1.5, z = pz(T.a), l = (10.2 - 2.6 * u) * (asp < .95 ? 1.4 : 1); cam.clearViewOffset(); cam.aspect = asp; cam.fov = 46; cam.position.set(x - T.dir * l * .2, 1.7 + u * .4, z - l); cam.lookAt(x, 1.7, z); cam.updateProjectionMatrix(); }

/* ---------- piques codo a codo ---------- */
const decir = (r, t, s) => { r.gl = { t, s, d: race.t }; };
const cerca = r => local().some(h => !h.dim && Math.abs(h.dist - r.dist) < 40);
function piques(dt) {
  if (race.tuto) return; if (race.resp && race.t > race.resp.t) { const { r } = race.resp; race.resp = null; if (r.st === 'run' && !r.dim) picar(r); }
  const A = race.racers.filter(r => r.st === 'run' && !r.dim);
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
    const a = A[i], b = A[j], k = a.i + '-' + b.i; if (Math.abs(a.dist - b.dist) > 3) { race.pares[k] = 0; continue; }
    if ((race.pares[k] = (race.pares[k] || 0) + dt) < .5 || race.t < race.piqueT || !cerca(a)) continue;
    const [x, y] = Math.random() < .5 ? [a, b] : [b, a], q = x.kind !== 'net' ? x : y; if (q.kind === 'net') continue;
    picar(q); const o = q === x ? y : x; if (o.kind !== 'net' && Math.random() < .75) race.resp = { r: o, t: race.t + 1.3 }; race.piqueT = race.t + 5 + Math.random() * 4;
  }
}
function picar(r) { let i; do i = Math.random() * PIQUES.length | 0; while (i === race.ultPique); race.ultPique = i; emitir(r, ['i', i]); }

/* ---------- la dimensión de Eustaquio II ---------- */
let PAN = null;
function abrirGrieta(r) { // se tira el dado al pasar una puerta y solo para quien va en último lugar; una vez por carrera
  const g = race.gates[r.qi], vivos = race.racers.filter(q => q.st === 'run'); if (r.st !== 'run' || r.yaG || g === undefined || vivos.length < 2 || vivos.some(q => q !== r && q.dist < r.dist) || Math.random() >= (P_GRIETA[race.rift] ?? 0)) return;
  r.yaG = true; r.helpAt = r.qi; r.gri = { z: r.dist + L_GRIETA, k: Math.random() * 3 | 0 }; for (const w of race.rows) if (w.z > r.dist && w.z < r.gri.z + 6) { r.hits.add(w); r.clr.add(w); }
  if (r.kind === 'human') { r.view.sayQ = ['¡Una grieta dimensional!', 'mag', 1.6]; SFX.grieta(); }
}
function entrar(r) {
  const Q = EUSTAQUIO[Math.random() * EUSTAQUIO.length | 0]; r.dim = { t: 0, rt: 0, Q: ['Eustaquio II, rey del pantano, pregunta', ...Q], or: Math.random() < .5 ? [0, 1] : [1, 0], pick: -1, key: 'e' + race.t, goal: Math.random() < .5 ? 0 : 1 };
  Object.assign(r, { boost: 0, slow: 0, imp: 0, kb: 0, est: 0, duck: 0, y: 0, vy: 0, help: null }); emitir(r, ['e', 0]);
  if (r.kind === 'human') { PAN ||= pantano(); r.dim.m = hacerAnimal(r.a, r.c); r.dim.m.sh.position.y = .1; PAN.s.add(r.dim.m.root); destello(r.view, 'mag'); SFX.croac(); if (local().length === 1) ponMusica('pantano'); }
}
function contestar(r, k) { const d = r.dim; if (d.pick >= 0 || d.t < .5) return; d.pick = k; d.bien = d.or[k] === 0; if (r.kind === 'human') d.bien ? SFX.magia() : SFX.maldita(); }
function stepDim(r, dt) { // mientras tanto avanza a velocidad normal en la pista, sin pasarse de la siguiente pregunta
  const d = r.dim, g = race.gates[r.qi]; d.t += dt; r.v = V_BASE; r.dist = Math.max(r.dist, Math.min(r.dist + V_BASE * dt, g - L_QUIZ + 15)); if (r.kind === 'bot' && d.t > 3) contestar(r, d.goal);
  if (d.pick < 0) { if (d.t > T_MAGIA) contestar(r, d.or.indexOf(1)); return; } if ((d.rt += dt) < T_REGALO) return;
  if (d.m) { PAN.s.remove(d.m.root); destello(r.view, 'mag'); if (local().length === 1) ponMusica('carrera'); } const bien = d.bien; r.dim = null; r.inv = 1.6; r.lane = 1; r.x = 0;
  if (bien) { const L = race.racers.filter(q => q !== r && q.st === 'run'); if (L.length) r.dist = Math.max(r.dist, Math.min(race.total - 12, Math.max(...L.map(q => q.dist)) + 4)); r.qi = race.gates.filter(z => z <= r.dist).length; const n = race.gates[r.qi]; if (n - r.dist < 110) r.pase = r.qi; }
  r.helpAt = r.qi; r.ri = race.rows.findIndex(w => w.z > r.dist); if (r.ri < 0) r.ri = race.rows.length; for (const w of race.rows) if (w.z > r.dist - 2 && w.z < r.dist + 16) { r.hits.add(w); r.clr.add(w); }
  emitir(r, ['e', bien ? 1 : 2]);
}
function eustaquio(r, k) { // 0 entra, 1 vuelve en primer lugar, 2 maldice a los demás
  if (k === 2) for (const q of race.racers) { if (q === r || q.kind === 'net' || q.st !== 'run') continue; const g = race.gates[q.qi], d = q.qi + (g - q.dist < L_QUIZ + 5 ? 1 : 0); for (let i = d; i < Math.min(FASES, d + MALDITAS); i++) if (!q.hq[i]) { let Q; do Q = DIFICILES[Math.random() * DIFICILES.length | 0]; while (Object.values(q.hq).some(h => h[1] === Q[0])); q.hq[i] = ['maldición de Eustaquio, súper difícil', ...Q]; } }
  for (const h of local()) { if (h.st !== 'run' || h.dim) continue; if (h === r) say(h, k === 1 ? '¡Al primer lugar!' : 'Los demás están malditos', 'mag', 1.7); else if (k) { say(h, k === 1 ? `¡${r.name} salió de la grieta!` : 'Eustaquio II te maldijo', 'mag', 1.7); k === 2 && SFX.maldita(); } }
}
function drawDim(v, dt) {
  const r = v.r, d = r.dim, t = d.t + d.rt, asp = v.w / v.h, n = asp < .95 ? 1.35 : 1, y = H - v.y - v.h; R3.setViewport(v.x, y, v.w, v.h); R3.setScissor(v.x, y, v.w, v.h);
  for (const q of race.racers) if (q.dim?.m) q.dim.m.root.visible = q === r; const run = t * 17, lado = d.pick < 0 ? 0 : d.pick ? 1.5 : -1.5, dx = lado - (d.x || 0); d.x = (d.x || 0) + dx * Math.min(1, dt * 7); d.m.root.position.x = d.x;
  animar(d.m, { v: 22, y: d.pick >= 0 && d.bien ? Math.abs(Math.sin(d.rt * 5)) * 1.1 : 0, vy: 0, duck: 0, st: 'run', inv: 0, lean: clamp(dx, -1.5, 1.5) }, dt); for (const g of PAN.tramos) g.position.z = run % L_PANTANO - g.userData.i * L_PANTANO;
  // Eustaquio flota delante de ti sobre su nenúfar, de tres cuartos para que se le vea el perfil
  const e = PAN.rana, q = e.userData.cuerpo, bot = Math.abs(Math.sin(t * 4)), pop = d.pick >= 0 ? Math.abs(Math.sin(d.rt * 9)) * .1 : 0; e.position.set(Math.sin(t * 1.1) * .7, .55 + Math.sin(t * 2.3) * .15, -8.2); e.rotation.z = Math.sin(t * 1.7) * .05; q.position.y = bot * .5; q.rotation.y = -.5 + Math.sin(t * .8) * .22; q.scale.set(1.08 - bot * .05, .84 + bot * .1 + pop, 1);
  PAN.objetos.forEach((o, i) => { o.visible = d.pick >= 0 && (d.bien ? 0 : 1) === i; o.position.set(0, 3.1 + Math.sin(t * 4) * .15, -2.2); o.rotation.y = t * 2.2; const k = Math.min(1.15, d.rt * 4); o.scale.set(k, k, k); });
  for (let i = 0; i < 60; i++) { _m.makeTranslation(Math.sin(i * 9.1 + t * .3) * 12, 1.2 + (i % 7) * .7 + Math.sin(t * 2 + i) * .3, -14 + (i * 7.3 % 20)); PAN.F.setMatrixAt(i, _m); } PAN.F.instanceMatrix.needsUpdate = true;
  cam.clearViewOffset(); cam.aspect = asp; cam.fov = 52; cam.position.set(Math.sin(t * .5) * .5, 3.5 * n, 6.6 * n); cam.lookAt(0, v.h < 420 ? 3.1 : 2.9, -6); cam.updateProjectionMatrix(); PAN.sky.position.copy(cam.position); PAN.sky.position.y -= 1; R3.render(PAN.s, cam);
}

/* ---------- final de fotografía ---------- */
// Devuelve a qué velocidad corre el tiempo. En línea no se puede frenar el reloj de los demás, así que ahí solo hay cámara y veredicto.
function foto(real) {
  if (race.fotoYa) return 1; let f = race.foto; const R = race.racers;
  if (!f) {
    if (R.some(r => r.st === 'done')) { race.fotoYa = true; return 1; }
    const A = R.filter(r => r.st === 'run' && !r.dim), m = Math.max(...A.map(r => r.dist)); if (!(race.total - m < FOTO_META)) return 1;
    const g = A.filter(r => m - r.dist < FOTO_JUNTOS); if (g.length < 2) return 1; f = race.foto = { g, fase: 0, t: 0 }; for (const v of views) if (g.includes(v.r)) { v.big.className = 'big'; v.d.classList.add('cine'); destello(v, 'flash'); }
  }
  f.t += real; const D = R.filter(r => r.st === 'done');
  // Al cruzar, la pantalla queda en blanco el instante que tarda en decidirse el empate; al abrirse ya está el ganador.
  if (f.fase === 0 && D.length) { f.fase = 1; f.t0 = race.t; for (const v of views) if (f.g.includes(v.r)) v.fl.className = 'fl espera'; SFX.foto(); }
  if (f.fase === 1 && (f.g.every(r => r.st !== 'run') || race.t > f.t0 + T_EMPATE + .1)) { f.fase = 2; f.t = 0; veredicto(f); f.win.gT = -9; voz(f.win, 'fin'); f.win.gl.s = 1.8; for (const v of views) if (f.g.includes(v.r)) { v.d.classList.add('gano'); destello(v, 'flash'); } }
  if (f.fase === 2 && f.t > 4.2) { for (const v of views) v.d.classList.remove('cine', 'gano'); race.foto = null; race.fotoYa = true; return 1; }
  return race.id || f.fase ? 1 : .3;
}
const datosE = r => [r.ok, r.lives, nEsq(r)];
function notaEmpate() { // siempre se explica quién gana un empate y por qué
  const [a, b] = ranking().filter(r => empatados().includes(r)); if (!b) return ''; const A = datosE(a), B = datosE(b), por = A.findIndex((x, i) => x !== B[i]), yo = a.name === 'Tú', d = Math.abs(a.time - b.time).toFixed(2);
  return por < 0 ? `Empate total: ${a.name} ${yo ? 'cruzaste' : 'cruzó'} una nariz antes.` : `Foto final, llegaron con ${d} s de diferencia: ${a.name} ${yo ? 'ganas' : 'gana'} por ${['aciertos', 'vidas', 'obstáculos esquivados'][por]}, ${A[por]} a ${B[por]}.`;
}
function veredicto(f) {
  const E = ranking().filter(r => empatados().includes(r)), [a, b] = E, V = datosE, N = ['aciertos', 'vidas', 'esquivados']; let por = -1;
  if (b) por = V(a).findIndex((x, i) => x !== V(b)[i]); const G = b ? E : ranking().filter(r => f.g.includes(r)).slice(0, 4);
  f.win = G[0]; race.nota = b ? notaEmpate() : `${G[0].name} ${G[0].name === 'Tú' ? 'cruzaste' : 'cruzó'} antes por muy poco.`;
  for (const v of views) if (f.g.includes(v.r)) { const th = el('div', { className: 'fr' }, el('span'), ...N.map((n, i) => el('span', { textContent: n, className: i === por ? 'cl' : '' }))); v.foto.replaceChildren(el('b', { textContent: f.win === v.r ? '¡Ganaste!' : `¡Gana ${f.win.name}!` }), el('p', { textContent: race.nota }), th, ...G.map((r, i) => { const d = el('span', { className: 'dot' }); d.style.background = r.c; return el('div', { className: 'fr' + (i ? '' : ' gana') }, el('span', {}, d, r.name), ...V(r).map((x, i) => el('span', { textContent: x, className: i === por ? 'cl' : '' }))); })); }
}
function camFoto(v) {
  const f = race.foto, asp = v.w / v.h; if (f.win) { // retrato del ganador, de frente
    const q = f.win.m, p = q.root.position, h = q.head.position.y, a = (asp < .95 ? .3 : .55) + (calm ? 0 : f.t * .1), l = 2.25 * (h + 1.6) * (asp < .95 ? 1.25 : 1); cam.clearViewOffset(); cam.aspect = asp; cam.fov = 44; cam.position.set(p.x + Math.sin(a) * l, h * .6 + .9, pz(f.win) - Math.cos(a) * l); cam.lookAt(p.x, (h + 1.5) / 2 - l * .1, pz(f.win)); cam.updateProjectionMatrix(); return;
  }
  const k = calm ? 1 : Math.min(1, f.t / 2.6), n = asp < .95 ? 1.45 : 1, A = f.g.filter(r => r.dist < race.total + 9), d = A.length ? A.reduce((s, r) => s + r.dist, 0) / A.length : race.total, z = -Math.min(d, race.total + 3); if (f.fase === 0) f.k = k; const u = f.fase ? 1 : f.k;
  cam.clearViewOffset(); cam.aspect = asp; cam.fov = (52 - 17 * u) * n; cam.position.set(12 - 2.5 * u, 2.6 - .7 * u, z + 1.5 - 3 * u); cam.lookAt(0, f.fase > 1 ? .4 : 1.4, z); cam.updateProjectionMatrix();
}
function destello(v, c) { if (!v) return; v.fl.className = 'fl'; void v.fl.offsetWidth; v.fl.className = 'fl on ' + c; }

/* ---------- vistas y HUD ---------- */
const TOUCH = matchMedia('(pointer:coarse)').matches;
const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12V6l4-3 5 4 5-4 4 3v6z"/></svg>';
function makeViews() {
  $('hud').replaceChildren(); const L = local(); document.body.classList.toggle('solo', L.length === 1);
  views = L.map(r => { const d = el('div', { className: 'view' }); d.innerHTML = `<div class="top"><div class="pos"></div><div class="prog"></div><div class="lives"></div></div><div class="quiz"><div class="ask"><small></small><span></span><em></em></div><div class="opts"><button></button><button></button><button></button></div></div><div class="vi"></div><div class="fl"></div><div class="foto"></div><div class="big"></div><div class="est"><span>Estela</span><i><b></b></i></div><button class="hat" tabindex="-1" hidden><img alt=""><span><b></b><small></small></span></button><div class="pod"></div><div class="libre"><b></b><i><u></u></i></div><div class="hint"></div>`;
    const f = s => d.querySelector(s), v = { r, d, pos: f('.pos'), prog: f('.prog'), lives: f('.lives'), quiz: f('.quiz'), cat: f('.ask small'), ask: f('.ask span'), bar: f('.ask em'), opts: [...d.querySelectorAll('.opts button')], big: f('.big'), hint: f('.hint'), fl: f('.fl'), foto: f('.foto'), pod: f('.pod'), lib: f('.libre'), libT: f('.libre b'), libB: f('.libre u'), est: f('.est'), estB: f('.est b'), estT: f('.est span'), hat: f('.hat'), hatI: f('.hat img'), hatN: f('.hat b'), hatD: f('.hat small'), hg: puertaAyuda(), gg: grieta() }; world.add(v.hg, v.gg); v.hat.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); act(r, 4); };
    v.prog.append(...race.gates.map(g => { const i = el('i'); i.style.left = g / race.total * 100 + '%'; return i; })); v.dots = race.racers.map(q => { const b = el('b'); b.style.background = q.c; if (q === r) { b.className = 'me'; b.style.zIndex = 2; } v.prog.append(b); return b; });
    v.opts.forEach((b, k) => { b.tabIndex = -1; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (r.dim) { if (!race.paused && k < 2) contestar(r, k); } else if (r.ko > 0) act(r, 4); else if (r.st === 'run' && !race.paused) r.lane = k; }; });
    v.hint.textContent = L.length === 1 ? (TOUCH ? 'Desliza: izquierda, derecha, arriba para saltar, abajo para agacharte. Toca para usar el sombrero; si no traes, presumes' : 'Flechas o WASD: muévete, salta (arriba) y agáchate (abajo). Sombrero o presumir: E o Enter') : `${r.name}: ${r.keys.n}. Sombrero: ${r.keys.un}`;
    $('hud').append(d); r.view = v; return v; }); placeViews();
}
function placeViews() {
  const n = views.length, wide = W >= H, [cx, cy] = n === 1 ? [1, 1] : n === 4 ? [2, 2] : wide ? [n, 1] : [1, n];
  views.forEach((v, i) => { v.w = W / cx; v.h = H / cy; v.x = i % cx * v.w; v.y = (i / cx | 0) * v.h; Object.assign(v.d.style, { left: v.x + 'px', top: v.y + 'px', width: v.w + 'px', height: v.h + 'px' }); });
}
function say(r, t, cls, s) { const v = r.view; if (!v) return; v.big.textContent = t; v.big.className = 'big'; void v.big.offsetWidth; v.big.className = 'big on ' + (cls || ''); v.sayT = s; }
const set = (o, k, e, v) => { if (o[k] !== v) { o[k] = v; e(v); } };
function hud(v, dt) {
  const r = v.r, rk = ranking().indexOf(r) + 1; set(v, '_p', x => v.pos.textContent = x + 'º', rk); set(v, '_l', x => v.lives.innerHTML = Array.from({ length: VIDAS }, (_, i) => i < x ? heart : heart.replace('<svg', '<svg class="no"')).join(''), r.lives);
  race.racers.forEach((q, i) => { v.dots[i].style.left = clamp(q.dist / race.total, 0, 1) * 100 + '%'; v.dots[i].style.opacity = q.st === 'out' ? .3 : 1; });
  if (v.sayT > 0 && (v.sayT -= dt) <= 0) v.big.className = 'big'; v.hint.hidden = race.t > 4 || !!race.tuto || race.etapa > 1; v.pod.hidden = !v.hint.hidden;
  const kk = r.ko > 0 && r.koMax >= .8 && !race.toma; v.lib.classList.toggle('on', kk); if (kk) { v.libT.textContent = TOUCH ? '¡Toca rápido para levantarte!' : '¡Teclea rápido para levantarte!'; v.libB.style.transform = `scaleX(${1 - r.ko / r.koMax})`; }
  if (r.pod) set(v, '_pw', () => { const P = r.P, L = [[`${PODERES[r.pod.t].n} nivel ${r.pod.n}`, 0]]; if (P.ko) L.push([r.tac >= P.ko ? '¡K.O. listo!' : `Tacleadas ${r.tac} de ${P.ko}`, r.tac >= P.ko]); if (P.robo) L.push([`Velocidad +${r.rob}`, r.rob > 0]); if (P.zan) L.push([`Tamaño +${Math.round(r.gig * GIG_ESC * 100)} %`, r.gig >= GIG_PASO]); v.pod.replaceChildren(...L.map(([t, on]) => el('span', { textContent: t, className: on ? 'on' : '' }))); }, r.tac + '/' + r.gig + '/' + r.rob);
  const g = race.gates[r.qi], fin = !r.dim && r.last && race.t - r.last.t < 1.9, h = r.help, run = r.st === 'run';
  if (v.sayQ && !(v.sayT > .3)) { say(r, ...v.sayQ); v.sayQ = null; }
  if (r.st === 'done' && !r.anun && !(race.foto && race.foto.fase < 3) && race.t > r.time + T_EMPATE + .15) { r.anun = true; say(r, `¡${rk}º lugar!`, 'sun', 9); }
  const lq = clamp(r.v * 6.5, L_QUIZ, 330), D = r.dim, c = D ? { Q: D.Q, or: D.or, key: D.key, dim: true, left: 1 - D.t / T_MAGIA } : fin ? r.last : run && h ? { Q: h.Q, or: h.or, key: h.key, help: true, left: (h.z - r.dist) / L_AYUDA } : run && g - r.dist < lq ? { Q: pregunta(r, r.qi), hard: !!r.hq[r.qi], or: orden(race.seed, r.qi, r.i), key: r.qi, left: (g - r.dist) / lq } : null;
  v.quiz.classList.toggle('on', !!c); v.quiz.classList.toggle('fin', !!fin);
  if (c) {
    set(v, '_q', k => { v.quiz.classList.toggle('help', !!c.help); v.quiz.classList.toggle('magia', !!(c.dim || c.hard)); v.quiz.classList.toggle('dos', !!c.dim); v.cat.textContent = c.help || c.dim ? c.Q[0] : `Fase ${k + 1} de ${FASES}: ${c.Q[0]}`; v.ask.textContent = c.Q[1]; v.opts.forEach((b, i) => { b.hidden = c.dim && i > 1; b.textContent = c.Q[2 + c.or[i]] ?? ''; }); SFX.puerta(); }, c.key);
    v.bar.style.transform = `scaleX(${fin ? 0 : clamp(c.left, 0, 1)})`;
    v.opts.forEach((b, k) => { b.className = D ? (k === D.pick ? 'sel' : D.pick >= 0 ? 'no' : '') : fin ? (c.or[k] === 0 ? 'ok' : k === c.lane ? 'bad' : '') : k === r.lane ? 'sel' : ''; });
  }
  v.d.classList.toggle('endim', !!D);
  if (D) { if (D.pick >= 0 && !D.dijo) { D.dijo = true; say(r, D.bien ? '¡Le agradó! Ganas su corona' : 'No le agradó. Ganas su pergamino maldito', 'mag', T_REGALO); } else if (!D.hi) { D.hi = true; say(r, '', '', .1); } }
  v.est.classList.toggle('on', run && (r.est > .03 || r.fuego > 0)); v.est.classList.toggle('max', r.est >= 1); v.est.classList.toggle('lum', r.fuego > 0); set(v, '_f', x => v.estT.textContent = x ? '¡En llamas!' : r.P.ritmo ? 'Impulso' : 'Estela', r.fuego > 0); v.estB.style.transform = `scaleX(${r.est})`;
  const S = SOMBREROS[r.hat]; set(v, '_h', i => { v.hat.hidden = i < 0; if (S) { v.hatI.src = S.img; v.hatN.textContent = S.n; v.hat.classList.toggle('use', !!S.use); } }, run && !D ? r.hat : -1);
  if (S) set(v, '_d', t => v.hatD.textContent = t, S.use ? (views.length > 1 ? `Úsalo: ${r.keys.un}` : TOUCH ? 'Toca para usarlo' : 'Úsalo: E o Enter') : r.hat === BANANA ? S.d : `${S.d}: ${Math.ceil(r.hatT)} s`);
}
function drawView(v, dt) {
  if (v.r.dim) { drawDim(v, dt); return; }
  const TM = race.toma && (race.toma.a === v.r || race.toma.b === v.r);
  const FT = race.foto && race.foto.g.includes(v.r) && race.foto;
  const r = v.r, x = v.x, y = H - v.y - v.h, asp = v.w / v.h, d = r.dist, z = -d; R3.setViewport(x, y, v.w, v.h); R3.setScissor(x, y, v.w, v.h);
  for (const c of chunks) { const a = c.userData.i * CH; c.visible = a + CH > d - (FT?.win ? 170 : 25) && a < d + 220; }
  for (const m of obst) { const o = m.userData; m.visible = o.r.z > d - 4 && o.r.z < d + 200 && !r.clr.has(o.r) && !(r.hits.has(o.r) && (o.k < 0 || o.k === clamp(Math.round(r.x / LANE) + 1, 0, 2) || r.hk === o.k)); }
  for (const g of hatObj) { const h = g.userData.it; g.visible = h.z > d - 1.5 && h.z < d + 200 && !h.off; g.userData.h.position.y = 1 + Math.sin(race.t * 3 + h.z) * .15; g.userData.h.rotation.y = race.t * 1.8; }
  for (const w of views) w.hg.visible = w === v && !!r.help; if (r.help) v.hg.position.z = -r.help.z;
  v.gg.visible = !!r.gri; for (const w of views) if (w !== v) w.gg.visible = false; if (r.gri) { v.gg.position.set(laneX(r.gri.k), 0, -r.gri.z); v.gg.userData.giro.forEach((q, i) => q.rotation.z = race.t * (i % 2 ? -3 : 2) * (i + 1)); }
  for (const t of race.traps) t.m.visible = t.src === r; // la trampa solo la ve quien la puso
  for (const g of gates) g.visible = -g.position.z > d - 12 && -g.position.z < d + 215;
  for (const q of race.racers) { const b = d - q.dist; q.m.mat.opacity = !FT && q !== r && b > .8 && b < 12 ? .22 : 1; q.m.root.visible = Math.abs(b) < 215 && !q.dim && !(FT?.win && FT.win !== q); if (q.trM) q.trM.visible = !FT?.win; if (q.m.hat) q.m.hat.visible = q.m.mat.opacity === 1; if (q.ins) q.ins.visible = !FT && !TM && !(q.mkT > 0) && !(b > .8) && b > -60 && !(q.gl && race.t - q.gl.d < q.gl.s); if (q.mkM) q.mkM.visible = !FT?.win && q !== r && q.mkT > 0 && !(b > .8); }
  const narrow = asp < .95 ? Math.min(1.9, (.95 / asp) ** .55) : v.h < 420 ? 1.22 : 1; v.cx = (v.cx ?? r.x) + (r.x + r.off - (v.cx ?? r.x)) * Math.min(1, dt * 8); v.fov = (v.fov || 58) + (((r.boost || r.imp) && !calm ? (r.boost ? 74 : 66) : 58 + (calm ? 0 : r.est * 9)) - (v.fov || 58)) * Math.min(1, dt * 4);
  r.shake = Math.max(0, (r.shake || 0) - dt); const s = calm ? 0 : r.shake * Math.sin(race.t * 70) * .5;
  cam.clearViewOffset(); cam.fov = v.fov; cam.aspect = asp; const sal = race.t < 0 && race.racers.length > 3 && asp < .95 ? Math.min(1, -race.t) : 0, lj = narrow * (1 + .2 * ((r.esc ?? 1) - 1) + .3 * sal); // se aleja si creciste y, en la salida, para que quepan todos
  v.d.classList.toggle('ko', !!TM); if (TM) { for (const m of obst) m.visible = false; for (const g of hatObj) g.visible = false; for (const q of race.racers) { const e = q === race.toma.a || q === race.toma.b; q.m.root.visible = e; q.m.mat.opacity = 1; if (q.trM) q.trM.visible = false; } camToma(v); ponerGlobos(v, true); paint(-1); return; }
  if (FT) { camFoto(v); ponerGlobos(v, FT); const k = sun.intensity; if (FT.win) sun.intensity = k + .25; paint(FT.win ? -1 : 1); sun.intensity = k; return; }
  if (r.st === 'done') { v.orb = Math.min(2.6, (v.orb || 0) + dt * 1.1); cam.position.set(r.x + Math.sin(v.orb) * 7 * narrow, 3.2, z + Math.cos(v.orb) * 7 * narrow); cam.lookAt(r.x, 1.3, z); }
  else { cam.position.set(v.cx * .82 * (1 - sal) + s, 4.7 * lj + r.y * .25, z + 7.6 * lj); cam.lookAt(v.cx * .9 * (1 - sal), 1.5, z - 9); }
  if (v.h < 420) cam.setViewOffset(v.w, v.h, 0, -v.h * .06, v.w, v.h); // deja ver las puertas bajo la pregunta
  cam.updateProjectionMatrix(); ponerGlobos(v); paint(1);
}
// Pone cada globo sobre la cabeza de quien habla, de frente a la cámara de esta vista y sin salirse de la pantalla.
function ponerGlobos(v, FT) {
  cam.updateMatrixWorld(); const tan = Math.tan(cam.fov * Math.PI / 360), ya = [];
  for (const q of race.racers) {
    const on = q.gl && race.t - q.gl.d < q.gl.s && q.m.root.visible; if (on && !q.glM) { q.glM = hacerGlobo(); actors.add(q.glM.m, q.glM.p); } if (!q.glM) continue; const { m, p } = q.glM; m.visible = p.visible = false; if (!on) continue;
    const mat = globo(q.gl.t), { w: W0, h: H0 } = mat.userData, own = q === v.r && !FT && q.st === 'run', hy = (q.m.head.position.y + q.m.body.position.y + .55) * q.m.root.scale.y, x = q.x + q.off, z = pz(q) + q.m.head.position.z, T = new THREE.Vector3(x, hy, z).applyMatrix4(cam.matrixWorldInverse), D = -T.z; if (D < 1.5 || (!own && Math.abs(T.x) > D * tan * cam.aspect)) continue;
    const by = new THREE.Vector3(x, hy + (own ? .65 : .4), z).applyMatrix4(cam.matrixWorldInverse).y, hw = D * tan * cam.aspect, e = Math.min(1, (race.t - q.gl.d) * 8 + .3) * (own ? .8 : 1), s = Math.min(e, hw * (FT ? .9 : 1.88) / W0), w = W0 * s, h = H0 * s, cx = clamp(T.x, w / 2 - hw * .96, hw * .96 - w / 2); let cy = Math.min(by + h / 2, D * tan * (FT ? .8 : .97) - h / 2);
    for (const o of ya) if (Math.abs(o.D - D) < 6 && Math.abs(o.cx - cx) < (o.w + w) / 2 && Math.abs(o.cy - cy) < (o.h + h) / 2) cy = o.cy + (o.h + h) / 2 + .05; ya.push({ cx, cy, w, h, D });
    m.material = mat; m.visible = true; m.position.set(cx, cy, T.z).applyMatrix4(cam.matrixWorld); m.quaternion.copy(cam.quaternion); m.scale.set(w, h, 1);
    const b = cy - h / 2 + .05 * s, bx = clamp(T.x, cx - w / 2 + .4 * s, cx + w / 2 - .4 * s), P = p.geometry.attributes.position; if (T.y > b - .05) continue; const k = .1 * s, y2 = T.y + (b - T.y) * .22, x2 = T.x + (bx - T.x) * .22;
    P.array.set([bx - .2 * s, b, T.z, bx + .2 * s, b, T.z, T.x, T.y, T.z, bx - .13 * s, b + k * .6, T.z, bx + .13 * s, b + k * .6, T.z, x2, y2, T.z]); P.needsUpdate = true; p.matrix.copy(cam.matrixWorld); p.matrixWorldNeedsUpdate = true; p.visible = true;
  }
}
function paint(back) { sky.position.copy(cam.position); sky.position.y -= 1; sun.position.copy(cam.position).add(_p.set(back * 5, 9, back * 6)); sun.target.position.copy(cam.position); sun.target.updateMatrixWorld(); R3.render(scene, cam); }

/* ---------- bucle ---------- */
let last = performance.now(), md = 300, menuActors = [], sendT = 0, resT = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = Math.max(0, (now - last) / 1000), dtR = Math.min(.05, real); let dt = dtR; last = now; R3.setScissorTest(false); R3.clear(); R3.setScissorTest(true);
  if (peli) { peliFrame(dt); return; } if (!race) { menuFrame(dt); return; }
  if (!race.paused) {
    const esc = race.t > 0 ? foto(dtR) : 1; dt *= esc * (race.tuto ? guiar(dtR) : 1); if (race.toma) { dt = 0; if ((race.toma.t += dtR) > T_TOMA) { decir(race.toma.b, '💫', race.toma.b.ko); race.toma = null; } } race.t += race.id ? real : dt; const c = Math.ceil(-race.t);
    if (race.t < 0) { if (c < race.cd && c > 0) { race.cd = c; SFX.cuenta(); views.forEach(v => say(v.r, String(c), '', 1.1)); } } else {
      if (race.cd > 0) { race.cd = 0; SFX.ya(); views.forEach(v => say(v.r, '¡Corre!', 'sun', .8)); }
      for (const r of race.racers) { const n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) stepRacer(r, dt / n); if (r.kind !== 'net' && r.st === 'run') encender(r, dt); dejarEstela(r); pintarEstela(r); verFuego(r, dt); if ((r.boost || r.imp) && Math.random() < .7) dust(r, 1); else if (!r.dim && r.y < .05 && r.v > 15 && Math.random() < .12) dust(r, 1); }
    }
    if (race.t > 0) { repartir(); stepShots(dt); piques(dt); }
    for (const r of race.racers) { ponerSombrero(r.m, r.a, r.st === 'out' ? -1 : r.hat); if (r.m.hat && r.hat === HELICE) r.m.hat.rotation.y += dt * 25; if (r.mkT > 0) { r.mkT -= dt; if (!r.mkM) { r.mkM = new THREE.Mesh(GEO_MARCA, MARCAS[0]); r.mkM.frustumCulled = false; r.mkM.renderOrder = 9; r.m.root.add(r.mkM); } r.mkM.material = MARCAS[r.mk]; r.mkM.position.y = 3.7 + r.y; }
      animar(r.m, r, dt); inflar(r); posePoder(r); if (race.foto?.win === r) { r.m.body.position.y += Math.abs(Math.sin(race.foto.t * 6)) * .7; if (Math.random() < dt * 14) spray(3, r.x + r.off, 4, pz(r), COLORES, 5); } r.m.root.position.set(r.x + r.off, 0, pz(r)); }
    if (race.toma) poseToma(); race.ondas = race.ondas.filter(o => { o.t += dt * 2.4; const k = (1 + o.t * 5) * o.k; o.m.scale.set(k, k, 1); o.m.material.opacity = Math.max(0, .8 - o.t * .8); if (o.t >= 1) actors.remove(o.m); return o.t < 1; }); bitsStep(dt);
    if (race.id && (sendT += real) > .06) { sendT = 0; netSend(); }
    if (!race.over && local().every(r => r.st !== 'run')) { race.wait = (race.wait || 0) + dtR; if (race.tuto) { if (race.wait > 1.2) { finTuto(); return; } } else if (race.wait > 2.6 && !race.foto) finish(); }
    if (race.over && (resT -= dt) < 0) { resT = .3; results(); }
  }
  for (const v of views) { hud(v, race.paused ? 0 : dt); drawView(v, race.paused ? 0 : dt); }
}
function menuFrame(dt) {
  const n = menuActors.length; if (!n || !sky) return; md += dt * 15; if (md > 1000) md = 300; const mob = W <= 760 || W <= H, z = -md, ini = paso === 'inicio', px = i => (i + (n < 3 ? 1 : 0) - 1.5) * LANE, i0 = cfg.mode === 'local' ? tab : 0;
  menuActors.forEach((m, i) => { m.root.position.set(px(i), 0, z); animar(m, { v: 15, y: 0, vy: 0, duck: 0, st: 'run', inv: 0 }, dt); if (Math.random() < .08) spray(1, m.root.position.x, .1, m.root.position.z + 1, scene.P.dash, 3, 2); }); bitsStep(dt);
  for (const c of chunks) { const a = c.userData.i * CH; c.visible = a + CH > md - 215 && a < md + 40; }
  const rad = ini ? (mob ? 13.5 * Math.max(1, (.72 / (W / H)) ** .85) : 15.5) : 6.6 + n * 1.2, a = ini ? .4 : .55, f = ini ? 0 : px(i0) * (n > 1 ? .5 : 1); cam.fov = 45; cam.aspect = W / H; cam.position.set(f - Math.sin(a) * rad, 2.5, z - Math.cos(a) * rad); cam.lookAt(f, 1.35, z);
  const p = $(ini ? 'botones' : 'menu').getBoundingClientRect(); mob ? cam.setViewOffset(W, H, 0, p.height / 2, W, H) : cam.setViewOffset(W, H, -(ini ? p.right * .95 : p.width) / 2, 0, W, H); if (mob) { cam.fov = 62; }
  cam.updateProjectionMatrix(); R3.setViewport(0, 0, W, H); R3.setScissor(0, 0, W, H); paint(-1);
}

/* ---------- final ---------- */
const mmss = t => `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const claveMejor = () => 'mejor' + (FASES === 7 ? '' : FASES); // un récord por cada largo de carrera
function finish() {
  race.nota = notaEmpate() || race.nota; if (race.etapa) { finEtapa(); return; }
  race.over = true; ponMusica('menu'); const L = local(), r = L[0], rk = ranking(); let note = '';
  if (L.length === 1) { $('endT').textContent = r.st === 'out' ? 'Te quedaste sin vidas' : rk.indexOf(r) === 0 && race.racers.length > 1 ? '¡Ganaste la carrera!' : '¡Llegaste a la meta!';
    if (r.st === 'done') { const b = load(claveMejor(), 0); if (!b || r.time < b) { save(claveMejor(), r.time); note = b ? `Nuevo mejor tiempo. El anterior era ${mmss(b)}.` : 'Es tu primer tiempo guardado.'; } else note = `Tu mejor tiempo sigue siendo ${mmss(b)}.`; } else note = `Recorriste el ${Math.round(r.dist / race.total * 100)} % de la carrera. Tres aciertos seguidos te devuelven una vida.`; }
  else { const w = rk[0]; $('endT').textContent = w.st === 'done' ? `Gana ${w.name}` : 'Nadie llegó a la meta'; }
  note = [race.nota, note].filter(Boolean).join(' '); $('resNote').textContent = note; $('resNote').hidden = !note; $('again').textContent = race.id ? 'Volver a la sala' : 'Correr otra vez'; $('toMenu').hidden = false; $('pauseB').hidden = true; $('end').hidden = $('pause').hidden = false; $('pause').hidden = true; $('temasFin').hidden = !!race.id; $('poderes').hidden = true; $('end').classList.remove('etapas'); $('toMenu').textContent = 'Volver al menú'; $('again').disabled = false; temas('temas2', misTemas()); resT = 0; results(); $('again').focus({ preventScroll: true }); $('end').scrollTop = 0;
}
function results() { $('res').replaceChildren(...ranking().map((r, i) => { const d = el('span', { className: 'dot' }); d.style.background = r.c; return el('li', { className: r.kind === 'human' ? 'me' : '' }, el('b', { textContent: i + 1 + 'º' }), d, el('span', { className: 'n' }, r.name, r.pod ? el('small', { textContent: `${nombrePoder(r.pod)}, nivel ${r.pod.n}` }) : ''), el('span', { className: 't' }, r.st === 'done' ? mmss(r.time) : r.st === 'out' ? 'Eliminado' : 'Corriendo…', el('small', { textContent: `${r.ok} de ${FASES} aciertos, ${r.lives} ${r.lives === 1 ? 'vida' : 'vidas'}, ${nEsq(r)} esquivados` }))); })); }
function toMenu(p = 'inicio') { for (const q of race?.racers || []) if (q.dim?.m) PAN.s.remove(q.dim.m.root); race = null; tour = null; ponMusica('menu'); views = []; $('hud').replaceChildren(); $('guia').hidden = $('salta').hidden = $('end').hidden = $('pause').hidden = $('pauseB').hidden = true; paso = p; menuWorld(); draw(); }

/* ---------- carrera por etapas ---------- */
// Se elige un poder al empezar y evoluciona con cada victoria. Los rivales llevan los suyos, siempre del mismo nivel.
let tour = null;
// Colores de los rivales: nunca parecidos al tuyo ni entre ellos
const _dc = (a, b) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return Math.hypot(...A.map((x, i) => x - B[i])); };
function rivalesDe(yo, n) { const usados = [okC(yo.c)]; return azar(Object.keys(ANIMALES).filter(a => a !== yo.a)).slice(0, n).map(a => { let c = ANIMALES[a].c; if (usados.some(u => _dc(u, c) < 95)) c = azar(COLORES).sort((p, q) => Math.min(150, ...usados.map(u => _dc(u, q))) - Math.min(150, ...usados.map(u => _dc(u, p))))[0]; usados.push(c); return { kind: 'bot', name: ANIMALES[a].n, a, c }; }); }
function etapa() {
  const n = tour.n, mapas = Object.keys(MAPAS).filter(m => m !== tour.map), map = tour.map = n === 1 ? cfg.map : mapas[Math.random() * mapas.length | 0], ia = Math.min(3, n >> 1), k = 1 + Math.min(.2, Math.max(0, n - 5) * .02), me = cfg.p[0], nv = Math.min(NIVEL_MAX, n);
  const PW = Object.keys(PODERES).sort(() => Math.random() - .5), gig = gigRival(n), players = [{ kind: 'human', name: 'Tú', a: okA(me.a), c: okC(me.c), pod: { ...tour.pod }, tac: tour.tac, gig: tour.gig }, ...rivalesDe(me, 3).map((q, i) => ({ ...q, k, gig: PW[i] === 'gigante' ? gig : 0, pod: { t: PW[i], n: nv, c: nv >= NIVEL_CAMINO ? 'ab'[Math.random() * 2 | 0] : null } }))];
  startRace({ seed: Math.random() * 1e9 | 0, q: elegirPreguntas(4, 1), ...opciones(cfg), map, ia, players }); race.etapa = n; if (n > 1) { say(race.racers[0], `Etapa ${n}`, 'sun', 1.2); race.t = -4.4; } for (const q of race.racers) if (q.kind === 'bot') decir(q, nombrePoder(q.pod), 4);
}
const gigRival = n => Math.min(GIG_MAX, Math.round((n - 1) * Math.min(7, cfg.fases) * .75 * (n > 2 ? 1.6 : 1)));
/* tarjetas de poder, con retrato de tu propio animal */
let fotos = {}, fotosDe = '';
function retratos() {
  const me = cfg.p[0], id = me.a + me.c; if (fotosDe === id) return; fotosDe = id; fotos = {}; const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .75), c = new THREE.PerspectiveCamera(30, 1.2, .1, 60); s.add(l, new THREE.HemisphereLight('#fff', '#cfd8e6', .55)); l.position.set(-3, 6, -6); R3.setPixelRatio(1); R3.setSize(480, 400, false); R3.setScissorTest(false); R3.setViewport(0, 0, 480, 400);
  const otro = me.a === 'conejo' ? 'gato' : 'conejo', toma = (k, arma, cx = 0, cy = 1.5, lejos = 9.5) => { const g = new THREE.Group(), A = hacerAnimal(okA(me.a), okC(me.c)), caja = (x, y, z, a, b, d, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, d), new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); g.add(m); return m; }, pose = (m, e = {}) => animar(m, { v: 22, y: 0, vy: 0, duck: 0, st: 'run', inv: 0, ...e }, .13); g.add(A.root); arma({ g, A, caja, pose, rival: () => { const B = hacerAnimal(otro, ANIMALES[otro].c); g.add(B.root); pose(B); B.sh.visible = false; return B; } }); s.add(g); lejos *= .7; c.position.set(cx - lejos * .62, cy + lejos * .3, -lejos * .78); c.lookAt(cx, cy, 0); R3.clear(); R3.render(s, c); fotos[k] = $('cv').toDataURL(); s.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); };
  const rayas = f => [[-1.3, 2.3, 3, 3.4], [1.2, 1.5, 3.4, 3], [-.9, .7, 3.6, 4], [1.3, 2.9, 2.8, 2.4]].forEach(([x, y, z, L]) => f.caja(x, y, z, .16, .16, L, '#ffffff')), rocas = f => [[-1.9, .5, -1, .7], [1.8, 1.1, -1.4, .55], [-1.4, 1.9, -1.6, .4], [1.2, 2.3, -.6, .35]].forEach(([x, y, z, t]) => { f.caja(x, y, z, t, t, t, '#8c5a3c').rotation.set(x, y, z); }), aro = (f, k, y = .08) => { const m = new THREE.Mesh(GEO_ONDA, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.scale.set(k, k, 1); f.g.add(m); };
  toma('imparable', f => { f.pose(f.A); rayas(f); }, 0, 1.4, 11); toma('imparable-a', f => { f.pose(f.A); rayas(f); f.A.root.add(llamas()); f.A.mat.emissive.set('#ff3a00').multiplyScalar(.35); }, 0, 1.4, 11); toma('imparable-b', f => { f.pose(f.A); rayas(f); const e = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5, 1), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .32, depthWrite: false, flatShading: true })); e.position.y = 1.4; f.g.add(e); }, 0, 1.5, 13.5);
  toma('tacleador', f => { f.pose(f.A); f.A.root.rotation.y = -1.2; f.A.root.position.x = -.9; const B = f.rival(); B.root.position.set(1.9, .9, 0); B.body.rotation.z = -.9; }, .35, 1.7, 12.5); toma('tacleador-a', f => { f.pose(f.A, { v: 0 }); const B = f.rival(); B.root.position.set(0, 5.6, 0); B.body.rotation.z = Math.PI; }, 0, 3, 17); toma('tacleador-b', f => { f.pose(f.A); ponerSombrero(f.A, okA(me.a), HELICE); [GUANTE, MAGO, RESORTE].forEach((h, i) => { const m = mallaSombrero(h); m.position.set([-2, 2, 1.7][i], [2.2, 2.7, .7][i], .4); m.scale.setScalar(1.1); f.g.add(m); }); }, 0, 1.8, 12);
  toma('gigante', f => { f.pose(f.A); f.A.root.scale.setScalar(1.5); const B = f.rival(); B.root.position.set(-2.1, 0, -1.7); B.body.scale.set(1.3, .22, 1.2); }, 0, 1.9, 13.5); toma('gigante-a', f => { f.pose(f.A, { y: 1.1, vy: -5 }); f.A.root.scale.setScalar(1.35); f.A.sh.visible = false; aro(f, 2.2); aro(f, 3.4, .05); rocas(f); }, 0, 1.9, 15.5); toma('gigante-b', f => { f.pose(f.A); f.A.root.scale.setScalar(1.4); rocas(f); f.caja(-1.7, .5, -2.4, 2.3, .55, .55, '#7c3f2a').rotation.z = .5; f.caja(1.6, .7, -2.3, 2.1, .55, .55, '#7c3f2a').rotation.z = -.6; }, 0, 1.8, 13.5);
  R3.setScissorTest(true); resize();
}
function carta(id, { foto, col, sup, n, d, cls = '' }, alElegir) {
  const b = el(alElegir ? 'button' : 'div', { id, className: 'carta ' + cls }), im = el('div', { className: 'im' }); im.style.background = col; im.append(el('img', { src: fotos[foto], alt: '' })); if (sup) im.append(el('em', { textContent: sup })); b.append(im, el('div', {}, el('b', { textContent: n }), el('p', { textContent: d })));
  if (alElegir) { b.setAttribute('aria-pressed', false); b.onclick = () => { for (const x of $('poderes').children) x.setAttribute('aria-pressed', x === b); $('again').disabled = false; SFX.sombrero(); alElegir(); }; } return b;
}
function hojaPoder(cartas) { const D = $('poderes'); $('end').classList.add('etapas'); $('temasFin').hidden = true; D.hidden = !cartas.length; D.className = 'n' + cartas.length; D.replaceChildren(...cartas); $('resNote').hidden = false; $('toMenu').hidden = false; $('end').hidden = false; $('end').scrollTop = 0; }
function elegirPoder() { // antes de la primera carrera
  if (race) toMenu('poder'); else { paso = 'poder'; draw(); } retratos(); let sel = null; $('endT').textContent = 'Poderes'; $('resNote').textContent = 'Elige uno. Sube de nivel cada vez que ganas, y tus rivales también traen el suyo.'; $('res').replaceChildren(); $('again').disabled = true; $('again').textContent = 'Elige un poder'; $('toMenu').textContent = 'Atrás';
  hojaPoder(Object.entries(PODERES).map(([k, P]) => carta('poder-' + k, { foto: k, col: P.col, n: P.n, d: P.d }, () => { sel = k; $('again').textContent = `Correr con ${P.n}`; })));
  sigue = () => { tour = { n: 1, pod: { t: sel, n: 1, c: null }, tac: 0, gig: 0 }; etapa(); }; $('poderes').firstChild.focus({ preventScroll: true });
}
function finEtapa() {
  const me = local()[0], gana = me.st === 'done' && ranking()[0] === me, n = race.etapa, mejor = load('etapaMax', 0), B = $('again'), pod = tour.pod, P = PODERES[pod.t], nv = pod.n + 1, sube = gana && nv <= NIVEL_MAX, cruce = sube && nv === NIVEL_CAMINO; race.over = true; ponMusica('menu'); tour.tac = me.tac; tour.gig = me.gig; if (gana && n > mejor) save('etapaMax', n); if (sube) retratos();
  $('endT').textContent = gana ? `¡Etapa ${n} superada!` : me.st === 'out' ? 'Te quedaste sin vidas' : 'No ganaste esta etapa'; let sel = null;
  $('resNote').textContent = [race.nota, cruce ? `${P.n} llegó al nivel 3. Elige su camino: ya no podrás cambiarlo.` : sube ? `${P.n} subió al nivel ${nv}. Tus rivales también.` : gana ? 'Tu poder ya está al máximo. Los rivales vienen más rápidos.' : `Llegaste a la etapa ${n}. ${n - 1 > mejor || !mejor ? '' : `Tu mejor marca: ${mejor} ${mejor === 1 ? 'etapa superada' : 'etapas superadas'}. `}Hay que llegar en primer lugar para avanzar.`].filter(Boolean).join(' ');
  const nivel = (k, sup, cls) => { const C = pod.c && P.cam[pod.c]; return carta('nivel-' + k, { foto: pod.t + (k >= NIVEL_CAMINO && pod.c ? '-' + pod.c : ''), col: P.col, sup, cls, n: k >= NIVEL_CAMINO && C ? `${C.n} ${k}` : `${P.n} ${k}`, d: k === 1 ? P.d : k === 2 ? P.dos : C ? C.d[k - NIVEL_CAMINO] : 'Elegirás entre dos caminos.' }); };
  B.disabled = cruce; B.textContent = cruce ? 'Elige un camino' : gana ? `Correr la etapa ${n + 1}` : 'Empezar de nuevo'; $('toMenu').textContent = 'Volver al menú';
  hojaPoder(cruce ? ['a', 'b'].map(c => carta('camino-' + c, { foto: pod.t + '-' + c, col: P.col, n: P.cam[c].n, d: `${P.cam[c].d[0]} Después: ${P.cam[c].d[1][0].toLowerCase()}${P.cam[c].d[1].slice(1)}` }, () => { sel = c; B.textContent = `Correr la etapa ${n + 1}`; })) : sube ? [nivel(nv - 1, 'Ya lo tienes', 'ya'), nivel(nv, '¡Nuevo!', 'nuevo'), ...(nv < NIVEL_MAX ? [nivel(nv + 1, 'Si ganas otra vez', 'luego')] : [])] : []);
  sigue = () => { if (!gana) { elegirPoder(); return; } if (sube) pod.n = nv; if (sel) pod.c = sel; tour.n = n + 1; etapa(); };
  $('pauseB').hidden = $('pause').hidden = true; resT = 0; results(); (cruce ? $('poderes').firstChild : B).focus({ preventScroll: true });
}
let sigue = null;

/* ---------- tutorial guiado ---------- */
// Una pista corta donde el tiempo se detiene hasta que haces cada movimiento.
const Q_TUTO = Math.max(0, PREGUNTAS.findIndex(q => q[1] === '¿Qué animal es el mejor amigo del hombre?'));
let alTerminar = null;
function tutorial(fin) {
  alTerminar = fin; let seed = 1; while (momentoDe(seed) !== 'dia') seed++;
  const pista = { seed, rows: [{ z: 80, c: [0, 3, 0] }, { z: 150, c: [1, 1, 1] }, { z: 220, c: [2, 2, 2] }], hats: [0, 1, 2].map(k => ({ z: 275, k, h: GUANTE })), gates: [540], total: 1010 };
  startRace({ seed, q: [[Q_TUTO], [Q_TUTO]], ...opciones(cfg), map: 'desierto', ayuda: 0, rift: 0, ia: 0, pista, tuto: { p: 0, t: 0 }, players: [{ kind: 'human', name: 'Tú', a: 'zorro', c: ANIMALES.zorro.c }, { kind: 'bot', name: 'Conejo', a: 'conejo', c: ANIMALES.conejo.c }] });
  const yo = race.racers[0], b = race.racers[1]; yo.lane = 1; yo.x = 0; b.dist = 45; b.lane = 2; b.x = LANE; b.tri = 11; $('guia').hidden = $('salta').hidden = false; $('saltaT').textContent = 'Mantén para saltar el tutorial'; salir = () => finTuto();
}
const teclas = (t, k) => TOUCH ? t : k;
const PASOS = [
  { z: 80, d: 18, g: 'lado', t: teclas('Desliza a un lado para esquivar', 'Esquiva con las flechas ← →'), ok: r => r.lane !== 1 },
  { z: 150, d: 6.5, g: 'arriba', t: teclas('Desliza hacia arriba para saltar', 'Salta con la flecha ↑'), ok: r => r.y > 0 || r.vy > 0 },
  { z: 220, d: 6.5, g: 'abajo', t: teclas('Desliza hacia abajo para agacharte', 'Agáchate con la flecha ↓'), ok: r => r.duck > 0 },
  { t: 'Los sombreros dan poderes. ¡Agarra ese guante!', fin: r => r.hat === GUANTE || r.dist > 290 },
  { d: 1e9, z: 0, g: 'toque', t: teclas('Toca la pantalla para lanzarlo', 'Lánzalo con E o Enter'), ok: r => r.hat < 0, fin: r => r.hat < 0 },
  { z: 540, d: 45, g: 'lado', t: 'Métete en la puerta de la respuesta correcta', ok: r => orden(race.seed, 0, 0)[r.lane] === 0, fin: r => r.qi > 0 },
  { t: '¡Acertaste! Ganas turbo. Si fallas, pierdes una vida', fin: r => !r.boost },
  { t: 'Sigue los puntitos de otro corredor: agarras velocidad', ini: r => { const b = race.racers[1]; Object.assign(b, { dist: r.dist + 42, lane: r.lane, x: laneX(r.lane), y: 7, vy: 0, v: V_BASE, boost: 0, slow: 0, qi: 1, st: 'run' }); b.tri = Math.floor((b.dist - 1) / TR); for (let i = Math.floor(r.dist / TR); i <= b.tri; i++) b.tr[i] = { x: b.x, t: race.t }; }, fin: (r, t) => r.est >= .95 || t > 7 },
  { t: '¡Listo! Llega primero a la meta', fin: () => false }];
function guiar(dt) { // devuelve 0 para congelar el tiempo
  const T = race.tuto, r = race.racers[0], G = $('guia'); if (race.t < 0) { G.hidden = true; return 1; } let P = PASOS[T.p]; T.t += dt;
  if (P.fin ? P.fin(r, T.t) : r.dist > P.z + 1) { if (T.p !== 3 || r.hat === GUANTE) T.p++; else T.p += 2; P = PASOS[T.p]; T.t = 0; P.ini?.(r); }
  const cerca = !P.z || P.z - r.dist < 70 || P.d > 1e3 || (T.p === 5 && P.z - r.dist < L_QUIZ), alto = P.ok && P.z - r.dist < P.d && !P.ok(r); G.hidden = !cerca || r.st !== 'run'; set(T, '_g', () => { $('guiaT').textContent = P.t; $('gesto').className = P.g || ''; $('gesto').hidden = !P.g; }, T.p); G.classList.toggle('alto', !!alto); return alto ? 0 : 1;
}
function finTuto() { save('tuto', 1); const f = alTerminar; toMenu('inicio'); f?.(); }

/* ---------- animación de entrada ---------- */
// El zorro cruza el desierto, ve el letrero del Gran Premio y se pone a estudiar. Termina en el tutorial.
let peli = null, salir = null;
function animacion(fin) {
  sound(); buildWorld('desierto', null); actors.clear(); $('inicio').hidden = $('menu').hidden = true; $('cinta').hidden = $('salta').hidden = false; $('saltaT').textContent = 'Mantén para saltar la animación'; ponMusica('menu');
  const z = -420, m = hacerAnimal('zorro', ANIMALES.zorro.c), L = letrero(['conejo', 'elefante', 'jirafa', 'leon', 'tortuga'].map(a => Object.assign(new Image(), { src: thumbs[a] }))); L.position.set(5.4, 0, z - 13); L.rotation.y = -.32;
  const abierto = libroAbierto('#2f7fd1'), pilas = [torreLibros(5), torreLibros(7, 3), torreLibros(3, 1)], torre = torreLibros(9, 2), vallas = Array.from({ length: 5 }, (_, i) => torreLibros(2, i)), copa = trofeo(1.2), gl = new THREE.Mesh(GEO_GLOBO, globo('🏆')); gl.frustumCulled = false; gl.renderOrder = 10;
  actors.add(m.root, L, abierto, ...pilas, torre, ...vallas, copa, gl); const fuera = () => { peli = null; actors.clear(); $('cinta').hidden = $('salta').hidden = true; fin(); }; salir = fuera; peli = { t: 0, z, m, L, abierto, pilas, torre, vallas, copa, gl, toma: -1, fin: fuera };
}
const TOMAS = [4.6, 7.8, 10.4, 12.8, 15, 17.2, 19.2]; // segundo en que termina cada toma
function peliFrame(dt) {
  const C = peli, { z, m } = C; C.t += dt; let k = TOMAS.findIndex(x => C.t < x); if (k < 0) { C.fin(); return; }
  const t = C.t - (TOMAS[k - 1] || 0), nueva = k !== C.toma; C.toma = k; const asp = W / H, n = asp < .95 ? 1.45 : 1; let v = 0, y = 0, x = 0, fz = z, globito = null, r = { vy: 0, duck: 0, st: 'run', inv: 0 }, giro = 0;
  if (nueva) { if (k > 2) { const f = $('corte'); f.className = ''; void f.offsetWidth; f.className = 'on'; tone(520 + k * 60, .12, 'triangle', .08); } if (k === 3) { luces('desierto', 'tarde'); ponMusica('carrera'); } if (k === 4) luces('desierto', 'noche'); if (k === 5) luces('desierto', 'dia'); if (k === 6) { luces('desierto', 'tarde'); SFX.meta(); } if (k === 2) SFX.sombrero(); }
  C.L.visible = k < 3; C.abierto.visible = k === 3 || k === 5; C.pilas.forEach(q => q.visible = k === 3 || k === 5); C.torre.visible = k === 5; C.vallas.forEach(q => q.visible = k === 4); C.copa.visible = false;
  cam.clearViewOffset(); cam.aspect = asp; cam.fov = 44; const mira = (px, py, pz, ax, ay, az) => { cam.position.set(px, py, pz); cam.lookAt(ax, ay, az); };
  if (k === 0) { v = 5; fz = z + 34 - t * 5; const e = t / 4.6; mira(-6.5 * n + e * 2, 2.2 - e * .5, fz - 5 + e * 3, 0, 1.2, fz); }
  else if (k === 1) { v = Math.max(0, 5 - t * 2.4); fz = z + 5.2 - Math.min(t, 2.08) * 5 + Math.min(t, 2.08) ** 2 * 1.2; giro = -.28 * Math.min(1, t); mira(-2.6, 3.1, fz + 7.5 * n - t * .5, 2.6, 2.9, z - 13); }
  else if (k === 2) { fz = z; giro = 0; y = t < 1.1 ? 0 : Math.abs(Math.sin((t - 1.1) * 6)) * .8; mira(2.4, 1.9, z - 6.6 * n + t * .3, 0, 2.2, z); globito = t < 1 ? '❗' : '🏆'; }
  else if (k === 3) { C.abierto.scale.setScalar(.72); C.abierto.position.set(0, .62, z - 1.95); C.abierto.rotation.set(-.75, 0, 0); C.abierto.userData.hoja.rotation.y = -((t * 1.6) % 1) * Math.PI; [[-1.9, .6], [1.5, 2.1], [-1.6, -1.7]].forEach(([a, b], i) => C.pilas[i].position.set(a, 0, z + b)); mira(5.4 * n - t * .5, 3, z - 4.2 * n, 0, 1.75, z - .5); globito = '📖'; }
  else if (k === 4) { v = 17; fz = z - t * 17; C.vallas.forEach((q, i) => q.position.set(0, 0, z - 6 - i * 9.5)); const u = ((z - fz + 1.4) / 9.5) % 1; y = Math.sin(u * Math.PI) * 1.7; r.vy = Math.cos(u * Math.PI) * 9; mira(-7.6 * n, 2.4, fz - 4, 0, 2.1, fz - .8); globito = '💪'; }
  else if (k === 5) { const h = Math.min(1, t / 1.5); C.torre.position.set(0, -2.9 * (1 - h), z); y = 2.86 * h; C.abierto.position.set(0, y + .66, z - 1.9); C.abierto.rotation.set(-.75, 0, Math.sin(t * 5) * .06); C.abierto.userData.hoja.rotation.y = -((t * 2.4) % 1) * Math.PI; [[-2.4, .4], [2.4, .3], [3.4, -1]].forEach(([a, b], i) => C.pilas[i].position.set(a, 0, z + b)); mira(6.4 * n, 2 + h * 1.8, z - 6 * n, 0, 1.7 + y * .62, z); globito = '🧠'; }
  else { v = 16; fz = z - t * 16; mira(1.5, 1.2, fz - 7.8 * n + t * 1, 0, 1.95, fz); globito = '😤'; }
  m.root.position.set(x, 0, fz); r.v = v; r.y = y; animar(m, r, dt); m.root.rotation.y = giro; if (k === 3 || k === 5) { m.head.rotation.x = -.12 + Math.sin(t * 7) * .05; m.sh.visible = k === 3; } else m.sh.visible = true;
  if (v > 10 && Math.random() < .3) spray(1, x, .1, fz + .8, scene.P.dash, 3, 2); if (C.gl.visible = !!globito) { const g = globo(globito), e = Math.min(1, t * 6); C.gl.material = g; C.gl.scale.set(g.userData.w * e, g.userData.h * e, 1); C.gl.position.set(x, m.head.position.y + y + 1.45, fz + m.head.position.z); C.gl.quaternion.copy(cam.quaternion); if (nueva || (k === 2 && t > 1 && !C.pop)) { SFX.pop(); C.pop = k === 2 && t > 1; } }
  bitsStep(dt); for (const c of chunks) { const a = c.userData.i * CH; c.visible = a + CH > -fz - 160 && a < -fz + 200; }
  cam.updateProjectionMatrix(); R3.setViewport(0, 0, W, H); R3.setScissor(0, 0, W, H); paint(k === 1 ? 1 : -1);
}
// Saltar exige mantener presionado, para que no pase por accidente
{ const b = $('salta'); let h = 0; const quita = () => { clearTimeout(h); h = 0; b.classList.remove('on'); }, pon = () => { if (h || b.hidden) return; b.classList.add('on'); h = setTimeout(() => { quita(); salir?.(); }, 900); };
  b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} pon(); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = b.onblur = quita; b.oncontextmenu = e => e.preventDefault();
  const es = e => !b.hidden && (e.code === 'Escape' || (e.target === b && (e.code === 'Enter' || e.code === 'Space'))); addEventListener('keydown', e => { if (es(e)) { e.preventDefault(); pon(); } }); addEventListener('keyup', e => { if (es(e)) quita(); }); }
function togglePause(on) { if (!race || race.over) return; if (race.tuto && $('pause').hidden && on !== true) return; on ??= $('pause').hidden; $('pause').hidden = !on; race.paused = on && !race.id; $('pt').textContent = race.id ? 'La carrera sigue' : 'Pausa'; sonidos(); if (on) $('resume').focus(); else document.activeElement?.blur(); }

/* ---------- menú ---------- */
let tab = 0, paso = 'inicio'; const cur = () => cfg.p[cfg.mode === 'local' ? tab : 0];
function menuWorld() { buildWorld(cfg.map, null, 4); menuCast(); }
const azar = L => [...L].sort(() => Math.random() - .5), _co = azar(COLORES), ELENCO = azar(Object.keys(ANIMALES)).slice(0, 4).map((a, i) => ({ a, c: _co[i] })); // distinto cada vez que se abre el juego
function menuCast() { actors.clear(); menuActors = (paso === 'inicio' ? ELENCO : cfg.mode === 'local' ? cfg.p.slice(0, cfg.count) : [cfg.p[0]]).map(p => { const m = hacerAnimal(okA(p.a), okC(p.c)); actors.add(m.root); return m; }); }
const seg = (id, items, val, fn) => $(id).replaceChildren(...items.map(([v, t]) => { const b = el('button', { textContent: t, id: `${id}-${v}` }); b.setAttribute('aria-pressed', v === val); b.onclick = () => { fn(v); save('cfg', cfg); draw(); $(`${id}-${v}`)?.focus(); }; return b; }));
function draw() {
  const ini = paso === 'inicio', M = cfg.mode, loc = M === 'local', ult = !loc || tab === cfg.count - 1; $('inicio').hidden = !ini || !!race || !!peli; $('menu').hidden = ini || paso === 'poder' || !!race || !!peli; sonidos(); if (ini) { $('inicio').querySelectorAll('button').forEach(b => b.disabled = false); return; }
  $('titulo').textContent = paso === 'animal' ? 'Tu personaje' : M === 'online' ? 'Tu sala' : 'La carrera'; $('paso').textContent = `Paso ${paso === 'animal' ? 1 : 2} de ${M === 'etapas' ? 3 : 2}`; $('sAnimal').hidden = paso !== 'animal'; $('sCarrera').hidden = paso !== 'carrera';
  const o = $('opt'); o.replaceChildren(); $('optR').replaceChildren(); $('online').hidden = M !== 'online'; $('tabs').hidden = !loc; $('mapBox').hidden = $('iaBox').hidden = M === 'etapas'; $('notaE').hidden = M !== 'etapas';
  if (M === 'etapas') $('notaE').textContent = `Eliges un poder y sube de nivel con cada victoria. Tus rivales también traen poderes y mejoran en cada etapa.${load('etapaMax', 0) ? ` Tu mejor marca: etapa ${load('etapaMax', 0)} superada.` : ''}`;
  if (M === 'solo') { $('optR').append(el('div', { className: 'lab', textContent: 'Rivales' }), el('div', { className: 'seg', id: 'bots' })); seg('bots', [[0, 'Ninguno'], [1, '1'], [2, '2'], [3, '3']], cfg.bots, v => cfg.bots = v); }
  if (loc) { o.append(el('div', { className: 'lab', textContent: 'Jugadores' }), el('div', { className: 'seg', id: 'count' })); seg('count', [[2, '2'], [3, '3'], [4, '4']], cfg.count, v => { cfg.count = v; tab = Math.min(tab, v - 1); menuCast(); }); seg('tabs', cfg.p.slice(0, cfg.count).map((_, i) => [i, 'Jugador ' + (i + 1)]), tab, v => tab = v); }
  const p = cur(); $('animals').replaceChildren(...Object.entries(ANIMALES).map(([id, a]) => { const b = el('button', { id: 'an-' + id }, el('img', { src: thumbs[id], alt: '' }), a.n); b.setAttribute('aria-pressed', id === p.a); b.onclick = () => { p.a = id; p.c = a.c; sound(); gritar(id, 'objeto'); changed(); $('an-' + id).focus({ preventScroll: true }); }; return b; }));
  const cs = COLORES.includes(p.c) ? COLORES : [p.c, ...COLORES.slice(0, 11)]; $('colors').replaceChildren(...cs.map((c, i) => { const b = el('button', { id: 'co-' + i }); b.style.background = c; b.setAttribute('aria-label', 'Color ' + (i + 1)); b.setAttribute('aria-pressed', c === p.c); b.onclick = () => { p.c = c; changed(); $('co-' + i)?.focus(); }; return b; }));
  $('help').hidden = !loc || paso !== 'animal'; $('help').textContent = cfg.p.slice(0, cfg.count).map((_, i) => `Jugador ${i + 1}: ${TECLAS[i].n}, poder con ${TECLAS[i].un}`).join('. ') + '. En pantalla táctil, cada quien desliza en su parte.';
  $('play').disabled = false; $('play').textContent = paso === 'carrera' && M !== 'etapas' ? 'Correr' : ult || paso === 'carrera' ? 'Siguiente' : `Siguiente: Jugador ${tab + 2}`; if (paso === 'carrera' && M === 'online') drawRoom(true); else drawCarrera();
}
const ir = p => { paso = p; menuCast(); draw(); $('body').scrollTop = 0; };
function avanzar() { if (paso === 'carrera') { play(); return; } if (cfg.mode === 'local' && tab < cfg.count - 1) { tab++; draw(); $('body').scrollTop = 0; } else ir('carrera'); }
function atras() { if (paso === 'carrera') { leaveRoom(); netMsg = ''; ir('animal'); } else if (cfg.mode === 'local' && tab > 0) { tab--; draw(); } else ir('inicio'); }
function elegirModo(m) { cfg.mode = m; save('cfg', cfg); tab = 0; if (load('tuto', 0)) ir('animal'); else presentar(() => ir('animal')); }
const presentar = fin => animacion(() => tutorial(fin));
/* sección Carrera: temas, mapa y sombreros. En línea manda el anfitrión y los demás solo lo ven. */
function temas(id, val, off) {
  const all = val.length === TEMAS.length, go = f => { f(); save('cfg', cfg); netMe(); drawCarrera(); if (!$('end').hidden) temas('temas2', misTemas()); };
  $(id).replaceChildren(...[null, ...TEMAS].map((t, i) => { const b = el('button', { id: `${id}-${i}`, textContent: t || 'Todos', disabled: off }); b.setAttribute('aria-pressed', t ? !all && val.includes(t) : all); b.onclick = () => { go(() => { cfg.cats = t ? (all ? [t] : val.includes(t) ? val.filter(x => x !== t) : [...val, t]) : []; }); $(`${id}-${i}`)?.focus(); }; return b; }));
}
function drawCarrera() {
  const h = net && folks()[0], guest = !!h && h.peer !== myPeer(), P = guest ? h.presence : null, k = P && Array.isArray(P.k) ? P.k.map(i => TEMAS[i]).filter(Boolean) : [];
  const val = P ? (k.length ? k : TEMAS) : misTemas(), O = opciones(P ? P.o : cfg), pon = k => v => { cfg[k] = v; netMe(); }, siNo = [[1, 'Sí'], [0, 'No']];
  temas('temas', val, guest); seg('map', Object.entries(MAPAS).map(([k, m]) => [k, m.n]), O.map, v => { cfg.map = v; menuWorld(); netMe(); });
  seg('fases', [3, 5, 7, 10].map(n => [n, String(n)]), O.fases, pon('fases')); seg('ayuda', siNo, O.ayuda, pon('ayuda')); seg('rift', [[0, 'Nunca'], [1, 'Rara'], [2, 'Frecuente']], O.rift, pon('rift'));
  seg('hats', [[0, 'Ninguno'], [1, 'Pocos'], [2, 'Normal'], [3, 'Muchos']], O.hats, pon('hats')); seg('ia', IA.map((x, i) => [i, x.n]), O.ia, pon('ia')); $('iaBox').hidden = cfg.mode !== 'solo' || !cfg.bots; if (cfg.mode === 'etapas') $('mapBox').hidden = true;
  $('tipos').replaceChildren(...SOMBREROS.map((h, i) => { const b = el('button', { id: 'tipos-' + i, title: h.d, disabled: guest || !O.hats }, el('img', { src: h.img, alt: '' }), h.n); b.setAttribute('aria-pressed', !!O.tipos[i]); b.onclick = () => { cfg.tipos = O.tipos.map((x, j) => j === i ? 1 - x : x); save('cfg', cfg); netMe(); drawCarrera(); $('tipos-' + i).focus(); }; return b; }));
  for (const b of document.querySelectorAll('#map button,#hats button,#rift button,#fases button,#ayuda button')) b.disabled = guest; $('jefe').hidden = !guest;
}
function sonidos() { for (const [id, k, t] of [['musB', 'music', 'Música'], ['musP', 'music', 'Música'], ['mute', 'sound', 'Efectos'], ['musI', 'music', 'Música'], ['muteI', 'sound', 'Efectos']]) { $(id).textContent = `${t}: ${cfg[k] ? 'sí' : 'no'}`; $(id).setAttribute('aria-pressed', !!cfg[k]); $(id).onclick = () => { cfg[k] = !cfg[k]; save('cfg', cfg); sound(); sonidos(); }; } }
const changed = () => { const y = $('body').scrollTop; save('cfg', cfg); menuCast(); draw(); $('body').scrollTop = y; netMe(); };
function play() {
  sound(); if (cfg.mode === 'online') { hostGo(); return; } if (cfg.mode === 'etapas') { elegirPoder(); return; }
  const seed = Math.random() * 1e9 | 0, players = [];
  if (cfg.mode === 'local') for (let i = 0; i < cfg.count; i++) players.push({ kind: 'human', name: 'Jugador ' + (i + 1), a: okA(cfg.p[i].a), c: okC(cfg.p[i].c), keys: TECLAS[i] });
  else { players.push({ kind: 'human', name: 'Tú', a: okA(cfg.p[0].a), c: okC(cfg.p[0].c) }); players.push(...rivalesDe(cfg.p[0], cfg.bots)); }
  startRace({ seed, q: elegirPreguntas(players.length, cfg.mode === 'local' ? players.length : 1), ...opciones(cfg), players });
}

/* ---------- en línea: todo viaja como "presencia" dentro de una sala con código ---------- */
let roomSig = '', api, net = null, code = '', born = 0, lastGo = '', netMsg = '', unsub, busy = false;
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : a;
const folks = () => net ? net.peers().filter(p => p.kind === 'viewer' && p.presence.t).sort((a, b) => a.presence.t - b.presence.t || (a.peer < b.peer ? -1 : 1)) : [];
const myPeer = () => net?.peers().find(p => p.sameTab)?.peer;
const pname = p => str(p.presence.n, 14).trim() || 'Sin nombre';
const netMe = () => net?.presence({ n: cfg.name.slice(0, 14), a: cfg.p[0].a, c: cfg.p[0].c, t: born, k: misTemas().length === TEMAS.length ? [] : misTemas().map(t => TEMAS.indexOf(t)), o: opciones(cfg) }).catch(() => {});
async function enter(c) {
  c = c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (c.length < 3) { netMsg = 'Escribe el código de la sala.'; drawRoom(); return; } if (busy) return;
  busy = true; netMsg = 'Conectando…'; drawRoom();
  try {
    api ||= await window.claude?.use?.('room'); if (!api) throw 0;
    net = await api.join('estampida-' + c.toLowerCase()); code = c; born = Date.now(); lastGo = ''; netMsg = ''; netMe(); unsub = net.onPeers(onPeers, () => { net = null; netMsg = 'Se perdió la conexión con la sala.'; if (!race) draw(); });
  } catch { net = null; netMsg = 'El modo en línea llega pronto a esta página. Por ahora pueden jugar juntos en Misma pantalla.'; }
  busy = false; if (cfg.mode !== 'online') leaveRoom(); else if (!race) drawRoom();
}
function leaveRoom() { unsub?.(); net?.leave().catch(() => {}); net = null; code = ''; }
function drawRoom(force) {
  const sig = JSON.stringify([busy, netMsg, code, !!net, folks().map(p => [p.peer, p.presence.n, p.presence.c, p.presence.k, p.presence.o])]); if (!force && sig === roomSig) return; roomSig = sig; drawCarrera();
  const o = $('online'), b = $('play'); if (cfg.mode !== 'online' || race || paso !== 'carrera') return;
  if (!net) {
    const keep = document.activeElement?.id, cv = $('code')?.value || ''; const nm = el('input', { type: 'text', id: 'name', maxLength: 14, value: cfg.name, placeholder: 'Tu nombre', autocomplete: 'off' }); nm.setAttribute('aria-label', 'Tu nombre'); nm.oninput = () => { cfg.name = nm.value; save('cfg', cfg); };
    const cd = el('input', { type: 'text', id: 'code', maxLength: 6, value: cv, placeholder: 'Código', autocomplete: 'off' }); cd.setAttribute('aria-label', 'Código de la sala'); cd.onkeydown = e => { if (e.key === 'Enter') enter(cd.value); };
    const j = el('button', { className: 'alt', textContent: 'Entrar', id: 'join', disabled: busy, onclick: () => enter(cd.value) }), n = el('button', { className: 'alt', id: 'new', textContent: 'Crear sala nueva', disabled: busy, onclick: () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; enter(Array.from({ length: 4 }, () => A[Math.random() * A.length | 0]).join('')); } }); n.style.width = '100%'; n.style.marginTop = '8px';
    const row = el('div', { className: 'row' }, cd, j); row.style.marginTop = '8px'; o.replaceChildren(el('div', { className: 'lab', textContent: 'Sala' }), nm, row, n, el('p', { id: 'msg', role: 'status', textContent: netMsg })); if (keep) $(keep)?.focus(); b.disabled = true; b.textContent = 'Crea o entra a una sala'; return;
  }
  const f = folks(), me = myPeer(), host = f[0]?.peer === me; const out = el('button', { className: 'alt', id: 'leave', textContent: 'Salir de la sala', onclick: () => { leaveRoom(); netMsg = ''; draw(); } });
  o.replaceChildren(el('div', { className: 'lab', textContent: 'Código de la sala' }), el('div', { id: 'code2', textContent: code }), el('ul', { id: 'peers' }, ...f.slice(0, 4).map((p, i) => { const d = el('span', { className: 'dot' }); d.style.background = okC(p.presence.c); return el('li', {}, d, `${pname(p)}${p.peer === me ? ' (tú)' : ''}${i ? '' : ', anfitrión'}`); })), el('p', { id: 'msg', role: 'status', textContent: f.findIndex(p => p.peer === me) > 3 ? 'La sala está llena: caben 4 jugadores.' : f.length < 2 ? 'Comparte el juego y este código. Pueden entrar hasta 4 jugadores.' : '' }), out);
  b.disabled = !host; b.textContent = host ? (f.length > 1 ? `Correr con ${Math.min(4, f.length)} jugadores` : 'Correr') : 'Espera al anfitrión';
}
function hostGo() { const f = folks(); if (!net || f[0]?.peer !== myPeer()) return; const go = { id: Math.random().toString(36).slice(2, 10), seed: Math.random() * 1e9 | 0, q: elegirPreguntas(Math.min(4, f.length)), ...opciones(cfg), ps: f.slice(0, 4).map(p => p.peer) }; net.presence({ go }).catch(() => {}); tryGo(go); }
function tryGo(g) {
  const me = myPeer(); if (!g || typeof g !== 'object' || !str(g.id, 20) || g.id === lastGo || !Array.isArray(g.ps) || !g.ps.includes(me) || !Array.isArray(g.q) || g.q.length < g.ps.length || !g.q.every(l => Array.isArray(l) && l.length === opciones(g).fases && l.every(i => Number.isInteger(i) && PREGUNTAS[i]))) return;
  lastGo = g.id; const f = folks(); startRace({ id: g.id, seed: num(g.seed, 0, 1e9) | 0, q: g.q, ...opciones(g), players: g.ps.slice(0, 4).map(id => { const p = f.find(x => x.peer === id); return { kind: id === me ? 'human' : 'net', peer: id, name: p ? pname(p) : 'Jugador', a: okA(p?.presence.a), c: okC(p?.presence.c) }; }) });
}
function onPeers(ch) {
  const h = folks()[0]; if (h) tryGo(h.presence.go);
  if (race?.id) for (const r of race.racers) if (r.kind === 'net') { const p = ch.peers.find(x => x.peer === r.peer), s = p?.presence.r; if (!p) { if (ch.left.some(x => x.peer === r.peer)) { r.gone = true; if (r.st === 'run') r.st = 'out'; } } else if (Array.isArray(s) && s[0] === race.id && s !== r.raw) { r.raw = s; r.net = { d: num(s[1], 0, race.total + 60), x: num(s[2], -4, 4), y: num(s[3], 0, 7), du: s[4] ? 1 : 0, v: num(s[5], 0, 60) }; const lv = num(s[6], 0, VIDAS), ok = num(s[9], 0, FASES) | 0; if (ok > r.ok) marca(r, true); else if (lv < r.lives) marca(r, false); if (ok > r.ok || (s[10] && !r.boost)) voz(r, 'turbo'); else if (lv < r.lives || (s[13] && !r.hurt)) voz(r, 'dano'); else if (s[11] >= 0 && s[11] !== r.hat) voz(r, 'objeto'); r.hurt = !!s[13]; r.dim = s[14] ? { net: true } : null; r.esq = num(s[15], 0, 999) | 0; r.fuego = s[16] ? 1 : 0; r.lives = lv; r.st = ['run', 'done', 'out'].includes(s[7]) ? s[7] : 'run'; r.time = num(s[8], 0, 3600); r.ok = ok; r.boost = s[10] ? 1 : 0; r.hat = SOMBREROS[s[11]] ? s[11] : -1; if (Array.isArray(s[12])) for (const e of s[12].slice(-10)) if (Array.isArray(e) && Number.isInteger(e[0]) && e[0] > r.fxn) { r.fxn = e[0]; aplicar(r, e); } } }
  if (!race) drawRoom();
}
function netSend() { const r = local()[0], f = n => Math.round(n * 100) / 100; net?.presence({ r: [race.id, f(r.dist), f(r.x), f(r.y), r.duck > 0 ? 1 : 0, f(r.v), r.lives, r.st, f(r.time), r.ok, r.boost ? 1 : 0, r.hat, r.fx, r.inv > .3 ? 1 : 0, r.dim ? 1 : 0, nEsq(r), r.fuego > 0 ? 1 : 0] }).catch(() => {}); }
function netStep(r, dt) { const n = r.net; if (!n || r.gone) { r.v = 0; return; } r.v = r.st === 'out' ? 0 : n.v; n.d += r.v * dt; if (n.d - r.dist > 40) r.dist = n.d; r.dist += r.v * dt + (n.d - r.v * dt - r.dist) * Math.min(1, dt * 8); r.lean += (clamp(n.x - r.x, -2, 2) - r.lean) * Math.min(1, dt * 12); r.x += (n.x - r.x) * Math.min(1, dt * 14); r.y += (n.y - r.y) * Math.min(1, dt * 20); r.duck = n.du; }

/* ---------- controles ---------- */
addEventListener('keydown', e => {
  if (!race || e.target.tagName === 'INPUT') return; const L = local();
  if (e.code === 'Escape' || e.code === 'KeyP') { togglePause(); return; } if (race.paused || race.over || !$('pause').hidden) return;
  L.forEach((r, i) => { let a = (L.length > 1 ? r.keys.t : TECLAS[0].t).indexOf(e.code); if (L.length === 1 && a < 0) { a = TECLAS[1].t.indexOf(e.code); if (e.code === 'Space') a = 2; } if (L.length === 4 && i === 3 && a < 0) a = e.code === 'Numpad2' ? 3 : r.keys.t2.indexOf(e.code); if ((L.length > 1 ? r.keys.u : ['KeyE', 'Enter', 'ShiftLeft', 'ShiftRight']).includes(e.code)) a = 4; if (a >= 0) { e.preventDefault(); if (!e.repeat || (a === 3 && !(r.ko > 0))) act(r, a); } });
});
const touches = new Map(), cv = $('cv');
cv.addEventListener('pointerdown', e => { if (!race) return; const v = views.find(v => e.clientX >= v.x && e.clientX < v.x + v.w && e.clientY >= v.y && e.clientY < v.y + v.h); if (v) touches.set(e.pointerId, { x: e.clientX, y: e.clientY, r: v.r }); });
cv.addEventListener('pointermove', e => { const t = touches.get(e.pointerId); if (!t || !race) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; act(t.r, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 0) : dy < 0 ? 2 : 3); touches.delete(e.pointerId); });
cv.addEventListener('pointerup', e => { const t = touches.get(e.pointerId); if (t && race) act(t.r, 4); touches.delete(e.pointerId); }); // toque sin deslizar: usar sombrero
cv.addEventListener('pointercancel', e => touches.delete(e.pointerId));
document.addEventListener('visibilitychange', () => { if (document.hidden && race && !race.tuto && !race.id && !race.paused) togglePause(true); });
$('play').onclick = avanzar; $('atras').onclick = atras; for (const m of ['solo', 'etapas', 'local', 'online']) $('mode-' + m).onclick = () => elegirModo(m); $('verTuto').onclick = () => presentar(null); $('pauseB').onclick = () => togglePause(true); $('resume').onclick = () => togglePause(false); $('quit').onclick = () => { if (race?.id) leaveRoom(); toMenu(); }; $('toMenu').onclick = () => { if (!race) { $('end').hidden = true; ir('carrera'); return; } if (race.id) leaveRoom(); toMenu(); }; $('again').onclick = () => race?.id ? toMenu('carrera') : !race || race.etapa ? sigue() : play();
addEventListener('resize', resize);

makeThumbs(); resize(); menuWorld(); draw(); requestAnimationFrame(frame);
// Carreras simuladas sin dibujar, para medir si los poderes están parejos: __juego.sim(20, 3, 1)
function simular(veces, nivel, ia, fases = 7) {
  simular.on = true; const G = {}; for (let v = 0; v < veces; v++) { const T = azar(Object.keys(PODERES)), n = nivel, an = Object.keys(ANIMALES), F = [...T, T[0]];
    startRace({ seed: Math.random() * 1e9 | 0, q: elegirPreguntas(4, 1), ...opciones(cfg), fases, rift: 0, map: 'blanco', ia, players: F.map((t, i) => ({ kind: 'bot', name: t, a: an[i], c: '#888888', pod: { t, n, c: n > 2 ? 'ab'[Math.random() * 2 | 0] : null }, gig: t === 'gigante' ? Math.min(GIG_MAX, Math.round((n - 1) * fases * .75 * (n > 2 ? 1.6 : 1))) : 0 })) });
    race.paused = false; race.fotoYa = true; race.t = .01; for (const r of race.racers) r.acc = IA[ia].a[1]; let k = 0; while (race.racers.some(r => r.st === 'run') && k++ < 20000) { race.t += .02; for (const r of race.racers) { stepRacer(r, .02); if (r.st === 'run') encender(r, .02); dejarEstela(r); } repartir(); stepShots(.02); }
    ranking().forEach((r, i) => { for (const g of [r.pod.t, r.pod.t + '-' + (r.pod.c || '')]) { const o = G[g] ||= { c: 0, g: 0, t: 0, td: 0, out: 0 }; o.c++; if (!i) o.g++; if (r.st === 'done') { o.t += r.time; o.td++; } else o.out++; } }); }
  simular.on = false; if (simular.crudo) { race.paused = true; race = null; return G; }
  race.paused = true; race = null; return Object.fromEntries(Object.entries(G).map(([k, o]) => [k, `${Math.round(o.g / o.c * 100)}% (${o.c}) ${(o.t / o.td).toFixed(1)}s fuera ${Math.round(o.out / o.c * 100)}%`]));
}
window.__juego = { play, sim: simular, AJUSTE, retratos, get fotos() { return fotos; }, elegirPoder, pedir, repartir, ir, tutorial, animacion, taclear, tomar, get tour() { return tour; }, get peli() { return peli; }, get paso() { return paso; }, finish, VOCES, cam, scene, globo, opciones, cfg, pregunta, ranking, entrar, abrirGrieta, picar, nEsq, gritar, elegirPreguntas, PUESTOS, get audio() { return { state: ac?.state, music, step }; }, get race() { return race; }, act, orden }; // para pruebas desde la consola
}
