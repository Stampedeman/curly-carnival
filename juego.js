// juego.js: reglas, controles, pantalla dividida, menú y sala en línea.
'use strict';
{
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const VERSION = '1.41'; // sube con cada entrega; se ve en la esquina de la pantalla de inicio
/* ---------- ajustes para afinar el juego ---------- */
let FASES = 7; // se elige en el menú
const VIDAS = 3, V_BASE = 24, V_BOOST = 38, V_LENTO = 11, T_BOOST = 4.5, T_LENTO = 2.4;
let L_QUIZ = 205; // crece con el tiempo de lectura
const L_OBST = 250, L_CALMA = 24, INICIO = 45, FINAL = 120, GRAV = 42, SALTO = 14, T_AGACHA = .72;
// Ayuda para rezagados: a qué distancia del líder aparece, a cuántos metros queda la puerta y cuánto dura su turbo
let L_AYUDA = 125; const LEER = [1, 1.35, 1.7]; // cuánto se alarga cada pregunta: normal, más tiempo, mucho más
const DIST_AYUDA = 90, T_AYUDA = T_BOOST * 2;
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
const [RESORTE, HELICE, GUANTE, MAGO, BANANA, CASCO, BIRRETE, HIELO, CHEF, POLICIA] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const T_CASCO = 15, T_HIELO = 1.6, T_PASTEL = 3.5, SOLOS = [RESORTE, HELICE, CASCO, BIRRETE]; // SOLOS: los que sirven aunque corras sin rivales

// Poderes del modo por etapas: se elige uno y sube de nivel con cada victoria. En el nivel 3 se elige un camino (a o b).
const NIVEL_MAX = 5, NIVEL_CAMINO = 3;
const PODERES = {
  imparable: { n: 'Imparable', i: 'M4 5l8 7-8 7zM12 5l8 7-8 7z', col: '#2f9fd8', d: 'Mientras corres te aceleras, y cada acierto te da más impulso. Con la barra llena, toca para embestir 4 segundos: vuelas por la pista, rompes todo y avientas a tus rivales. Chocar o fallar te quita un tercio.', dos: 'Tu impulso se llena 20 % más rápido.', cam: {
    a: { n: 'Cometa', d: ['Tu embestida dura 1.5 segundos más.', 'Embistes todavía más rápido.', 'Al embestir, sueltas una onda que aturde a los rivales cercanos.'] },
    b: { n: 'Inercia', d: ['Chocar o fallar casi no te quita impulso.', 'Empiezas cada carrera con medio impulso.', 'Después de embestir conservas la mitad del impulso.'] } } },
  tacleador: { n: 'Tacleador', i: 'M12 1l2.6 6L21 4l-3 6.4 5 3.6-6 .6.6 6.4-5.6-4-5.6 4 .6-6.4-6-.6 5-3.6L3 4l6.4 3z', col: '#f4553f', d: 'Muévete de lado contra un rival: lo frenas y tomas impulso. Las estelas te jalan más. Tras 10, la siguiente es un K.O. de 3 segundos. No usas sombreros hasta el nivel 3.', dos: 'Solo necesitas 8 tacleadas para el K.O.', cam: {
    a: { n: 'Luchador', d: ['Solo necesitas 5 tacleadas para el K.O. y ya puedes usar sombreros.', 'El K.O. dura 4 segundos.', 'Solo necesitas 3 tacleadas para el K.O.'] },
    b: { n: 'Carterista', d: ['Cada tacleada te da velocidad para toda la carrera. Si chocas o fallas, la pierdes. Ya puedes usar sombreros.', 'También le robas el sombrero a tu rival.', 'Robas el doble de velocidad y tacleas de más lejos.'] } } },
  gigante: { n: 'Gigante', i: 'M8 21V11H3l9-9 9 9h-5v10z', col: '#3fae5a', d: 'Creces con cada acierto, hasta el doble de tu tamaño. Mientras más grande, menos te afectan los golpes. Con 5 aciertos aplastas a quien alcances.', dos: 'Creces el doble con cada acierto.', cam: {
    a: { n: 'Terremoto', d: ['Al caer de un salto, aturdes a los rivales cercanos.', 'Tu terremoto llega el doble de lejos.', 'Tu terremoto aturde el doble de tiempo.'] },
    b: { n: 'Coloso', d: ['Rompes rocas y troncos al pasar.', 'Rompes cualquier obstáculo.', 'Tu primer error de cada carrera no te quita vida.'] } } },
  fantasma: { n: 'Fantasma', i: 'M12 2a7 7 0 0 0-7 7v12l3-2 2 2 2-2 2 2 2-2 3 2V9a7 7 0 0 0-7-7zM9.5 8a1.5 1.5 0 0 1 0 3a1.5 1.5 0 0 1 0-3zM14.5 8a1.5 1.5 0 0 1 0 3a1.5 1.5 0 0 1 0-3z', col: '#8d74d8', d: 'Tócalo cuando quieras: eres fantasma por 2.5 segundos, atraviesas los obstáculos y nadie te puede golpear. Se recarga en 8 segundos.', dos: 'Eres fantasma 1 segundo más.', cam: {
    a: { n: 'Espectro', d: ['Corres más rápido mientras eres fantasma.', 'Al desvanecerte, asustas y aturdes a los rivales cercanos.', 'Se recarga en 6 segundos.'] },
    b: { n: 'Travieso', d: ['Si rebasas a alguien siendo fantasma, lo frenas y tomas impulso.', 'También le robas el sombrero.', 'También lo dejas aturdido.'] } } },
  relampago: { n: 'Relámpago', i: 'M13 1L4 14h6l-1 9 10-14h-7z', col: '#e8a90c', d: 'Cada obstáculo que pasas sin chocar te da una carga. Con 5 cargas, le cae un rayo al rival más cercano: lo frena y a ti te impulsa. Si chocas, pierdes las cargas.', dos: 'Solo necesitas 4 cargas.', cam: {
    a: { n: 'Tormenta', d: ['El rayo le cae a 2 rivales.', 'El rayo les cae a todos.', 'El rayo aturde 1 segundo.'] },
    b: { n: 'Batería', d: ['Cada carga también te da velocidad, hasta que chocas o fallas.', 'Empiezas cada carrera con el rayo casi listo.', 'Cada carga te da el doble de velocidad.'] } } },
  sabio: { n: 'Sabio', i: 'M2 4c5-1 8 0 9 2v14c-1-2-4-3-9-2zM22 4c-5-1-8 0-9 2v14c1-2 4-3 9-2z', col: '#d8568f', d: 'En cada pregunta se tacha una respuesta incorrecta. O apuesta antes de verla: contestas sin ayuda, pero acertar te da el doble de turbo.', dos: 'Tu turbo por acertar dura 1 segundo más.', cam: {
    a: { n: 'Erudito', d: ['Cada acierto seguido alarga más tu turbo.', 'Con 2 aciertos seguidos recuperas una vida.', 'Tu primer error de cada carrera no te quita vida.'] },
    b: { n: 'Profesor', d: ['Si aciertas, el rival más cercano recibe una pregunta súper difícil.', 'Ahora la reciben 2 rivales.', 'Ahora la reciben todos.'] } } },
  vaquero: { n: 'Vaquero', i: 'M11 2a8 6 0 1 0 .01 0zM11 4.5a5.5 3.5 0 1 1-.01 0zM16 12l5 9-2.5 1.5-5-9z', col: '#b5743a', d: 'Tócalo para lanzar el lazo a quien vaya adelante en tu carril: lo jalas hacia atrás y tú sales impulsado. Se recarga en 6 segundos, o en 9 si fallas.', dos: 'El lazo se recarga en 4.5 segundos.', cam: {
    a: { n: 'Arriero', d: ['También lazas a otro rival, esté en el carril que esté.', 'Tu lazo llega el doble de lejos.', 'Quien cae en tu lazo queda aturdido.'] },
    b: { n: 'Jinete', d: ['El impulso de cada lazo te dura el doble.', 'Tu lazo también le roba el sombrero.', 'El lazo se recarga en 3 segundos.'] } } },
  sombrerero: { n: 'Sombrerero', i: 'M7 3h10v11h5v4H2v-4h5z', col: '#12a59d', d: 'En cada fase aparece un sombrero dorado que solo tú puedes ver y tomar: te da un turbo de 2.5 segundos.', dos: 'El turbo del sombrero dorado dura 1 segundo más.', cam: {
    a: { n: 'Coleccionista', d: ['Aparecen 2 sombreros dorados por fase.', 'Los alcanzas desde el carril de al lado.', 'Aparecen 3 por fase.'] },
    b: { n: 'Ilusionista', d: ['Al tomarlo, encoges por 3 segundos al rival más cercano: se vuelve lento.', 'Encoges a 2 rivales.', 'Encoges a todos.'] } } },
  aviador: { n: 'Aviador', i: 'M12 8L2 4c0 6 3 10 8 11l2 5 2-5c5-1 8-5 8-11z', col: '#4b6be0', d: 'Al saltar abres las alas y planeas 1.5 segundos sobre cualquier obstáculo. Se recarga en 6 segundos. Agáchate para bajar antes.', dos: 'Planeas medio segundo más.', cam: {
    a: { n: 'Halcón', d: ['Vuelas mucho más rápido.', 'Tus alas se recargan en 3.5 segundos.', 'Al aterrizar, aturdes a los rivales cercanos.'] },
    b: { n: 'Paloma', d: ['Al volar sobre un rival, le cae una sorpresa que lo frena.', 'Planeas 1 segundo más.', 'Tu sorpresa también lo aturde.'] } } },
  relojero: { n: 'Relojero', i: 'M12 1a11 11 0 1 0 .01 0zM12 4a8 8 0 1 1-.01 0zM11 6h2.2v5.4l3.6 2.1-1.1 1.9L11 12.7z', col: '#3c9d8f', d: 'Una vez por fase, si chocas, el tiempo regresa y sigues como si nada. Ahí se queda un eco tuyo que estorba a los de atrás.', dos: 'Ahora son 2 veces por fase.', cam: {
    a: { n: 'Pausa', d: ['Al acertar, el rival más cercano corre en cámara lenta por 2 segundos.', 'Afecta a 2 rivales.', 'Afecta a todos y dura 3 segundos.'] },
    b: { n: 'Eterno', d: ['Tu primera respuesta equivocada de cada carrera no te cuesta vida ni velocidad.', 'Te perdona 2 respuestas por carrera.', 'Te perdona 3 respuestas por carrera.'] } } },
  ninja: { n: 'Ninja', i: 'M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z', col: '#5b6478', d: 'Cambiar de carril te da un impulso. Se recarga en 2.5 segundos.', dos: 'Se recarga en 1.8 segundos.', cam: {
    a: { n: 'Shuriken', d: ['Cada 4 impulsos lanzas una estrella que frena al rival de adelante.', 'Lanzas una cada 3 impulsos.', 'La estrella también lo aturde.'] },
    b: { n: 'Sombra', d: ['Durante el impulso atraviesas los obstáculos.', 'Si pasas junto a un rival con tu impulso, lo frenas.', 'Se recarga en 1.2 segundos.'] } } },
  iman: { n: 'Imán', i: 'M3 2h6v10a3 3 0 0 0 6 0V2h6v10a9 9 0 0 1-18 0z', col: '#d2443c', d: 'Las estelas de los rivales te jalan aunque vayas en otro carril, a media fuerza. En su carril te jalan completo. También atraes los sombreros del carril de al lado.', dos: 'Desde otro carril te jalan todavía más.', cam: {
    a: { n: 'Atracción', d: ['Con la estela al máximo, frenas al rival que llevas adelante.', 'Frenas a los 2 de adelante.', 'Tu estela te da 25 % más velocidad.'] },
    b: { n: 'Repulsión', d: ['Cada 6 segundos empujas hacia atrás a quien venga cerca detrás de ti.', 'Tu empujón llega el doble de lejos.', 'Tu empujón también aturde.'] } } },
  mecha: { n: 'Mecha', i: 'M9 1h6v4h5l2 7h-3l-1-3v5h-2v9h-4v-6h-1v6H7v-9H6V9L5 12H2l2-7h5zM10.5 2.5v1.5h3V2.5z', col: '#4f7fd0', d: 'En la pista hay piezas doradas que solo tú ves. Junta 5 y te subes a un mecha por 6 segundos: corres más, rompes todo y nadie te golpea. Si chocas, pierdes una pieza.', dos: 'Solo necesitas 4 piezas.', cam: {
    a: { n: 'Titán', d: ['Tu mecha dura 3 segundos más.', 'Al armarlo, su pisada aturde a los rivales cercanos.', 'Aplastas a cada rival que rebasas.'] },
    b: { n: 'Cazador', d: ['Tu mecha corre mucho más rápido.', 'Dispara un misil al rival de adelante cada 2 segundos.', 'Solo necesitas 3 piezas.'] } } },
};
Object.assign(PODERES, {
  moda: { n: 'Divo', i: 'M1 7h10l1 1.500 1-1.500h10v4.500a4.700 4.700 0 0 1-9.400 0h-3.200A4.700 4.700 0 0 1 1 11.500z', col: '#d63ac0', d: 'Esquivar y acertar te da estilo. Con 6 puntos, toca para sacar la alfombra roja: por 4 segundos corres mucho más y nadie te puede golpear. Si chocas, te despeinas y pierdes 2.', dos: 'Solo necesitas 5 puntos de estilo.', cam: {
    a: { n: 'Supermodelo', d: ['Tu alfombra dura 1.5 segundos más.', 'Corres todavía más rápido en la alfombra.', 'Después de posar conservas la mitad de tu estilo.'] },
    b: { n: 'Prepotente', d: ['Al posar, los rivales cercanos se quedan admirándote y corren lento.', 'También te admiran los que van lejos.', 'Quien te admira te regala su sombrero.'] } } },
  sapos: { n: 'Señor de los Sapos', i: 'M6.500 2A4 4 0 0 1 10.300 5h3.400A4 4 0 1 1 20 9.500c1.500 1 2.500 2.500 2.500 4.500h-21c0-2 1-3.500 2.500-4.500A4 4 0 0 1 6.500 2zM1.500 16h21c-.500 4-4.500 6-10.500 6S2 20 1.500 16z', col: '#5f8f22', d: 'Cada acierto y cada 3 obstáculos esquivados reclutas un sapo, hasta 5. Cada uno te hace más rápido. Con 3 o más, toca para gritar ¡CROAC!: embisten 3 segundos y rompen todo. Si chocas, uno se va.', dos: 'Reclutas un sapo cada 2 obstáculos.', cam: {
    a: { n: 'Gran Jefe', d: ['Tu horda crece hasta 8 sapos.', 'La embestida dura 1.5 segundos más.', 'Tu grito aturde a los rivales cercanos.'] },
    b: { n: 'Chatarrero', d: ['Pintas a tus sapos de rojo, y los rojos corren más.', 'Si vas a chocar, un sapo se sacrifica y sigues sin frenar.', 'Empiezas cada carrera con 3 sapos.'] } } },
  emperador: { n: 'Dios Emperador', i: 'M12 1l2 5 4-3-.500 5L22 7l-3 5H5L2 7l4.500 1L6 3l4 3zM5 14h14v3H5zM3 19h18v4H3z', col: '#8c1f3c', d: 'Una luz dorada que solo tú ves marca el carril seguro. Correr sobre ella te llena de fe. Con la fe llena, toca para subir a tu trono: por 4.5 segundos vuelas sobre todo y nadie te toca.', dos: 'Tu fe se llena más rápido.', cam: {
    a: { n: 'Trono Eterno', d: ['Tu trono dura 1.5 segundos más.', 'Tu trono vuela más rápido.', 'Si fallas una pregunta con media fe o más, gastas la fe en vez de frenarte.'] },
    b: { n: 'Cruzada', d: ['Al subir al trono, los rivales cercanos de adelante se arrodillan: corren lento.', 'Se arrodillan todos los de adelante.', 'Quien se arrodilla queda aturdido un momento.'] } } },
});
/* ---------- cartas y combinaciones ---------- */
// Cartas: antes de correr eliges 1 de 3 poderes y, después de cada carrera, lo mejoras; una sola vez puedes combinarlo con otro.
// Un poder es { t, n, c, s }: cuál, nivel, camino y el poder que se le combinó. s da una versión pequeña que trabaja sola, sin botón.
const TOQUES = {
  imparable: { c: 'Impulso', d: 'Si no chocas ni fallas, corres cada vez más.' },
  tacleador: { c: 'Codazo', d: 'Si cambias de carril junto a un rival, lo frenas. Se recarga en 5 segundos.' },
  gigante: { c: 'Grandulón', d: 'Con cada acierto creces un poco y los golpes te afectan menos.' },
  fantasma: { c: 'Espanto', d: 'Al acertar te vuelves fantasma por un momento y atraviesas todo.' },
  relampago: { c: 'Chispazo', d: 'Cada 2 aciertos le cae un rayo al rival de adelante.' },
  sabio: { c: 'Aplicado', d: 'Tus turbos por acertar duran más.' },
  vaquero: { c: 'Jalón', d: 'Al acertar, lazas al rival de adelante y te jalas hacia él.' },
  sombrerero: { c: 'Perchero', d: 'Cada 2 aciertos te cae un sombrero, si no traes uno.' },
  aviador: { c: 'Planeador', d: 'Un salto cada 6 segundos te deja flotando sobre los obstáculos.' },
  relojero: { c: 'Segundero', d: 'Una vez por carrera, si chocas, el tiempo regresa.' },
  ninja: { c: 'Escurridizo', d: 'Cambiar de carril te da un pequeño impulso cada 4 segundos.' },
  iman: { c: 'Magnético', d: 'Atrapas sombreros del carril de al lado y las estelas se te cargan más rápido.' },
  mecha: { c: 'Blindaje', d: 'Cada 8 obstáculos esquivados armas un escudo que aguanta un choque.' },
  moda: { c: 'Glamour', d: 'Cuando aciertas, los rivales cercanos se te quedan viendo y corren lento.' },
  sapos: { c: 'Sapitos', d: 'Cada acierto recluta un sapito, hasta 3. Cada uno te da velocidad y chocar espanta a uno.' },
  emperador: { c: 'Bendición', d: 'Una vez por carrera, si fallas una pregunta, no te frenas.' },
};
// Corrección de velocidad para que ninguna combinación gane de más; sale de carreras simuladas
const PESO_T = { imparable: -.95, tacleador: .25, gigante: .15, fantasma: .4, relampago: .1, sabio: -.3, vaquero: .25, sombrerero: .2, aviador: .4, relojero: 0, ninja: .1, iman: .15, mecha: .15, moda: .15, sapos: -.65, emperador: .15 };
const PESO_F = { mechasapo: -.5, robo: -.15, trueno: -.1, tiempo: .15 }; // sale de carreras simuladas, como PESO_T
// Los combos secretos: cada 2 aciertos llega su momento especial, que dura unos segundos y se activa solo
const T_FUSION = 5, enFu = r => race.t > 0 && race.t < r.fuFin, rompeFu = r => enFu(r) && !!COMBOS[r.fu].rompe;
function fusionar(r) { // corre en todos los aparatos; los golpes solo los reparte el dueño
  const C = COMBOS[r.fu]; if (!C) return; r.fuFin = race.t + T_FUSION; r.fuC = .5; r.infT = race.t; onda(r.x + r.off, pz(r), 2.4, C.col); spray(26, r.x + r.off, 1.4, pz(r), [C.col, '#ffffff', '#ffd23a'], 10, -r.v * .6); suena(r, r.fu === 'mechasapo' ? SFX.mecha : r.fu === 'titan' ? SFX.pison : r.fu === 'trueno' ? SFX.rayo : SFX.magia); voz(r, 'turbo'); avisa(r, `¡${C.n}!`, 'sun', 1.2); decir(r, una(Math.random, C.di), 1.8);
  if (r.kind === 'net') return; r.slow = 0; const L = rivales(r).filter(q => vivo(q) && !q.boost && !q.inv);
  if (r.fu === 'leyenda') { r.fan = Math.max(r.fan, T_FUSION - 1); [0, 1, 2].forEach(k => emitir(r, ['E', R2(Math.max(0, r.dist - 2 - k * 5)), (r.lane + k) % 3])); }
  else if (r.fu === 'trueno') for (const q of L.filter(q => q.dist > r.dist && q.dist < r.dist + 150).slice(0, 3)) { const k = 1 - defensa(q); q.v = Math.min(q.v, 9 + 12 * (1 - k)); q.slow = Math.max(q.slow, .8 * k); q.imp = 0; herir(q); rayo(q); suena(q, SFX.rayo); avisa(q, '¡Te cayó un rayo!', 'red', .9); }
  else if (r.fu === 'tiempo') for (const q of L.filter(q => Math.abs(q.dist - r.dist) < 90)) { q.len = Math.max(q.len, 1.6 * (1 - defensa(q))); q.imp = 0; herir(q); decir(q, '🐌', 1.4); avisa(q, '¡Vas en cámara lenta!', 'red', 1); }
  else if (r.fu === 'robo') { let n = 0; for (const q of L.filter(q => q.hat >= 0 && Math.abs(q.dist - r.dist) < 90).slice(0, 3)) { q.hat = -1; herir(q); n++; decir(q, '😱', 1.2); avisa(q, '¡Te robaron el sombrero!', 'red', 1); } r.imp = Math.max(r.imp, .8 + n * .5); if (r.hat < 0 && !r.pide) { const H = race.hats.filter(h => !h.c); tomar(r, { h: H.length ? H[r.R() * H.length | 0].h : HELICE }); } }
}
function fusionCuadro(r, dt) {
  if (r.fu === 'mechasapo' && (r.fuC -= dt) <= 0) { r.fuC = 1.3; onda(r.x + r.off, pz(r), 1.8, '#a6d64a'); r.shake = Math.max(r.shake || 0, .06); suena(r, SFX.pison); for (const q of rivales(r)) if (vivo(q) && !q.boost && !q.inv && q.y < .6 && Math.abs(q.dist - r.dist) < 12) { q.slow = Math.max(q.slow, .8 * (1 - defensa(q))); q.imp = 0; herir(q); avisa(q, '¡Pisotón!', 'red', .7); } }
  if (r.fu === 'titan') for (const q of rivales(r)) if (vivo(q) && !q.boost && !q.inv && Math.abs(q.dist - r.dist) < 4) { q.kb += 7 * (1 - defensa(q)); q.slow = Math.max(q.slow, .7 * (1 - defensa(q))); q.imp = 0; herir(q); spray(12, q.x + q.off, 1, pz(q), ['#ffffff', q.c], 8, -r.v * .5); suena(q, SFX.tacle); suena(r, SFX.tacle); avisa(q, '¡Te aventó un titán!', 'red', .9); }
}
function vestirFusion(r) {
  const m = r.m, va = r.st !== 'out' && !(r.ko > 0); r.fuK = clamp(r.fuK + (enFu(r) && r.st === 'run' && !(r.mec > 0) && !trono(r) ? .05 : -.07), 0, 1); const k = r.fuK * r.fuK * (3 - 2 * r.fuK), t = race.t + r.i;
  if (!r.fuM) { const M = r.fuM = LOOK_COMBO[r.fu](), c = ROSTRO[r.a] || [0, .1, -.62]; r.fuG = new THREE.Group(); r.fuG.add(M.g); m.root.add(r.fuG); if (M.cara && r.per !== 'presumido') { M.ce = M.cara(); M.ce.position.set(0, c[1], c[2]); M.ce.scale.setScalar(c[3] || 1); m.head.add(M.ce); } }
  const M = r.fuM, h = M.f(t, k); r.fuG.visible = va; if (M.ce) M.ce.visible = va && r.hat < 0; r.fuG.position.y = r.y; if (M.suelo) M.suelo.position.y = .12 - r.y; if (M.monta) { m.body.position.y += (M.monta + h) * k; m.body.scale.multiplyScalar(1 - .2 * k); }
  if (r.fu === 'leyenda') { if (k > 0 && !M.co) M.co = [-1, 1].map(s => { const q = hacerAnimal(r.a, r.c); q.mat.transparent = true; q.sh.visible = false; r.fuG.add(q.root); q.root.userData.s = s; return q; }); for (const q of M.co || []) { q.root.visible = k > .02; if (q.root.visible) { q.ph = m.ph; animar(q, { v: r.v, y: 0, vy: 0, duck: 0, st: 'run', inv: 0 }, 0); q.mat.opacity = .5 * k; q.root.position.set(q.root.userData.s * 1.9 * k, 0, .5 * k); } } }
}
const combosYa = () => load('combos', {}) || {}, nCombos = () => Object.keys(COMBOS).filter(k => combosYa()[k]).length;
const esToque = (s, t) => typeof s === 'string' && s !== t && Object.hasOwn(TOQUES, s) && combinan(t, s) ? s : null;

/* ---------- lo que hacen en la carrera ---------- */
const velToque = r => (PESO_T[r.Q] || 0) + (r.Q === 'imparable' ? r.qV : r.Q === 'sapos' ? r.qN * .4 : 0) + (r.fu ? (PESO_F[r.fu] || 0) + (enFu(r) ? COMBOS[r.fu].v : 0) : 0);
function luzT(r, t) { const c = PODERES[r.Q].col; onda(r.x + r.off, pz(r), 1.3, c); spray(8, r.x + r.off, 1.2, pz(r), [c, '#ffffff'], 6, -r.v * .5); if (t) avisa(r, t, 'sun', .7); }
function toqueCuadro(r, dt) {
  if (r.fu && enFu(r)) fusionCuadro(r, dt);
  if (r.qT > 0) r.qT = Math.max(0, r.qT - dt);
  if (r.Q === 'imparable' && race.t > 0) r.qV = Math.min(1.2, r.qV + dt * .04);
  else if (r.Q === 'fantasma' && r.fan > 0 && !r.P.cada) r.fan = Math.max(0, r.fan - dt);
  else if (r.Q === 'aviador' && r.qF > 0) { r.qF = Math.max(0, r.qF - dt); r.vuel = r.qF; r.vy = 0; r.y += (Math.max(3.2, r.y) - r.y) * Math.min(1, dt * 7); }
}
function toqueAcierto(r) {
  if (r.fu && ++r.fuN >= 2) { r.fuN = 0; emitir(r, ['C']); }
  const cerca2 = (a, b) => rivales(r).filter(q => vivo(q) && !q.boost && !q.inv && q.dist > r.dist + a && q.dist < r.dist + b);
  switch (r.Q) {
    case 'gigante': r.qN = Math.min(5, r.qN + 1); r.infT = race.t; break;
    case 'sapos': r.qN = Math.min(3, r.qN + 1); if (r.view) SFX.pop(); break;
    case 'fantasma': r.fan = Math.max(r.fan, T_BOOST + 1.6); luzT(r); break;
    case 'relampago': if (++r.qN >= 2) { const q = cerca2(0, 120)[0]; if (!q) return; r.qN = 0; const k = 1 - defensa(q); q.v = Math.min(q.v, 9 + 12 * (1 - k)); q.slow = Math.max(q.slow, .8 * k); q.imp = 0; herir(q); rayo(q); suena(q, SFX.rayo); suena(r, SFX.rayo); avisa(q, '¡Te cayó un rayo!', 'red', .9); } break;
    case 'vaquero': { const q = cerca2(0, 60)[0]; r.imp = Math.max(r.imp, .8); if (!q) return; q.kb += 7 * (1 - defensa(q)); q.imp = 0; herir(q); lazo(r, q); suena(q, SFX.lazo); suena(r, SFX.lazo); avisa(q, '¡Te lazaron!', 'red', .8); } break;
    case 'sombrerero': if (++r.qN >= 2 && r.hat < 0 && !r.pide) { r.qN = 0; const H = race.hats.filter(h => !h.c); tomar(r, { h: H.length ? H[r.R() * H.length | 0].h : HELICE }); } break;
    case 'moda': { const L = rivales(r).filter(q => vivo(q) && !q.boost && Math.abs(q.dist - r.dist) < 25); luzT(r); for (const q of L.slice(0, 3)) { q.len = Math.max(q.len, 1.1 * (1 - defensa(q))); q.imp = 0; herir(q); decir(q, '😍', 1.2); } } break;
  }
}
// ¿Lo salvó de fallar? Solo la bendición, una vez
function toqueFallo(r) {
  if (r.Q === 'imparable') r.qV *= .5; if (r.Q !== 'emperador' || r.qN) return false;
  r.qN = 1; if (r.a !== 'capibara') r.streak = 0; luzT(r); suena(r, SFX.magia); avisa(r, '¡Bendición!', 'sun', 1.2); return true;
}
// ¿Lo salvó del choque?
function toqueChoque(r) {
  if (r.Q === 'imparable') r.qV *= .5; else if (r.Q === 'sapos' && r.qN) r.qN--;
  const s = r.Q === 'relojero' && !r.qN ? '¡El tiempo regresa!' : r.Q === 'mecha' && r.qN >= 8 ? '¡Blindaje!' : ''; if (!s) return false;
  r.qN = r.Q === 'mecha' ? 0 : 1; r.inv = 1; luzT(r); suena(r, r.Q === 'mecha' ? SFX.pison : SFX.magia); avisa(r, s, 'sun', .8); return true;
}
const toqueLibre = r => { if (r.Q === 'mecha' && r.qN < 8 && ++r.qN === 8 && r.view) { SFX.pieza(); say(r, '¡Blindaje listo!', 'sun', .7); } };
function toqueCarril(r) {
  if (r.qT > 0 || race.t <= 0) return;
  if (r.Q === 'ninja') { r.qT = 4; r.imp = Math.max(r.imp, .45); spray(4, r.x + r.off, 1, pz(r) + .5, ['#2b3040', PODERES.ninja.col], 4, -r.v * .5); }
  else if (r.Q === 'tacleador') { const q = race.racers.find(q => q !== r && !amigo(r, q) && vivo(q) && !q.boost && !q.inv && q.lane === r.lane && Math.abs(q.dist - r.dist) < 4); if (!q) return; r.qT = 5; r.imp = Math.max(r.imp, .7); q.slow = Math.max(q.slow, .6 * (1 - defensa(q))); q.imp = 0; herir(q); suena(q, SFX.tacle); suena(r, SFX.tacle); avisa(r, '¡Codazo!', 'sun', .6); avisa(q, '¡Te dieron un codazo!', 'red', .8); }
}
const toqueSalto = r => { if (r.Q === 'aviador' && !(r.qT > 0) && race.t > 0) { r.qT = 6; r.qF = .7; r.vuel = .7; r.gap = {}; } };
// Lo que se le ve puesto: sapitos que lo siguen, lentes o una aureola
function vestirToque(r) {
  const m = r.m, va = r.st !== 'out', c = ROSTRO[r.a] || [0, .1, -.62];
  if (r.Q === 'sapos') { if (!r.qM) { r.qM = Array.from({ length: 3 }, () => { const q = new THREE.Mesh(geoSapo(false), MAT); q.frustumCulled = false; actors.add(q); return q; }); } const n = r.kind === 'net' ? 1 : r.qN; r.qM.forEach((q, i) => { q.visible = va && i < n && m.root.visible; const h = Math.abs(Math.sin(race.t * 8 + i * 1.7)); q.position.x += (r.x + r.off + [-.75, .75, 0][i] - q.position.x) * .3; q.position.z = pz(r) + [1.5, 1.7, 2.3][i]; q.position.y = h * .4; q.scale.setScalar(.65); }); }
  else if (r.Q === 'moda' && !r.per) { if (!r.qM) { r.qM = lentesDivo(); r.qM.position.set(0, c[1], c[2]); r.qM.scale.setScalar(c[3] || 1); m.head.add(r.qM); } }
  else if (r.Q === 'emperador') { if (!r.qM) { r.qM = mallaN(L => vueltaN(10).forEach(a => { const b = a + .628; limb(L, [Math.cos(a) * .42, 0, Math.sin(a) * .42], [Math.cos(b) * .42, 0, Math.sin(b) * .42], .06, .06, '#ffd23a', 4); }), true); m.head.add(r.qM); } r.qM.visible = !r.qN && r.hat < 0; r.qM.position.y = (c[1] || .2) + .85; }
  else if (r.Q === 'mecha') { if (!r.qM) { r.qM = mallaN(L => { box(L, 1.1, .9, .12, 0, 0, 0, '#5b7fd1'); box(L, .5, .4, .14, 0, 0, 0, '#dfe8f2'); }); r.qM.position.set(0, 1.1, -1.25); m.root.add(r.qM); } r.qM.visible = r.qN >= 8 && va; r.qM.position.y = 1.1 + r.y; }
}

/* ---------- elegir y aplicar ---------- */
// Lo elegido viaja como texto: 'm' mejora ('m:a' con camino), 's:ninja' combina, 'c:moda:b' cambia, 'd:sapos:a' ruleta dorada
const caminoAzar = () => 'ab'[Math.random() * 2 | 0], nombreP = p => (p.c ? PODERES[p.t].cam[p.c] : PODERES[p.t]).n, nombreF = p => comboDe(p) ? COMBOS[comboDe(p)].n : nombreP(p);
function aplicarCarta(pod, codigo) { // el poder no se cambia y solo admite una combinación
  const [q, x, y] = String(codigo || 'm').split(':'), p = { ...pod, s: pod.s || null }, junta = !p.s && (q === 's' || q === 'd') && esToque(x, p.t); if (junta) p.s = x; if (junta && q === 's') return p;
  p.n = Math.min(NIVEL_MAX, p.n + 1); if (p.n >= NIVEL_CAMINO && !p.c) p.c = (q === 'd' ? y : x) === 'b' ? 'b' : 'a'; return p;
}
// Parejas que no van. Imparable con Imán no tiene sentido (lo pidió así el autor); Tacleador no usa sombreros hasta el nivel 3
const NO_VA = { imparable: ['iman'], iman: ['imparable'], tacleador: ['sombrerero'] }, combinan = (t, x) => x !== t && !NO_VA[t]?.includes(x), parejasDe = t => Object.keys(PODERES).filter(k => combinan(t, k));
// Con quién se fusiona un poder, si es que tiene pareja secreta
const pareja = t => { const C = Object.values(COMBOS).find(c => c.p.includes(t)); return C ? C.p.find(x => x !== t) : null; };
// Los rivales también deciden cuándo combinar
function decideRival(pod) { const X = azar(parejasDe(pod.t)), par = pareja(pod.t); return !pod.s && (pod.n >= NIVEL_MAX || Math.random() < .32) ? 's:' + (par && Math.random() < .12 ? par : X[0]) : pod.n < NIVEL_MAX ? 'm:' + caminoAzar() : ''; }
const queHizo = c => ({ s: 'Combinó', m: 'Mejoró' })[c?.[0]] || '';
function pasoRival(q) { const c = decideRival(q.pod); q.que = queHizo(c); if (c) q.pod = aplicarCarta(q.pod, c); return q; }
const podRival = (t, pasos) => { const q = { pod: { t, n: 1, c: null, s: null } }; for (let i = 0; i < pasos; i++) pasoRival(q); return q.pod; };
// Una nueva generación de rivales con poderes distintos entre ellos
function rivalesPod(H, n, pasos = 0, fuera = []) { const T = azar(Object.keys(PODERES).filter(k => !fuera.includes(k))); return rivalesDe(H, n).map((q, i) => ({ ...q, pod: podRival(T[i % T.length], pasos) })); }
function correRival(q) { const { pod, que, ...r } = q; return { ...r, pod: { ...pod }, gig: pod.t === 'gigante' ? gigRival(pod.n) : 0 }; }

/* ---------- pantallas ---------- */
const SVG_DORADA = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160"><g transform="translate(100 82)"><circle r="66" fill="#12343b"/>${Array.from({ length: 8 }, (_, i) => `<path d="M0 0L${(Math.cos(i * .785) * 58).toFixed(1)} ${(Math.sin(i * .785) * 58).toFixed(1)}A58 58 0 0 1 ${(Math.cos(i * .785 + .785) * 58).toFixed(1)} ${(Math.sin(i * .785 + .785) * 58).toFixed(1)}z" fill="${i % 2 ? '#fff6d8' : '#ff8a1c'}"/>`).join('')}<circle r="15" fill="#12343b"/><path d="M-13 -80h26l-13 26z" fill="#e23b34" stroke="#12343b" stroke-width="4"/></g></svg>`);
function cartaDe(codigo, pod, fn) {
  const [q, x] = codigo.split(':'), P = PODERES[q === 'm' || q === 'd' ? pod.t : x], id = 'op-' + q; let o;
  if (q === 'm') { const n = pod.n + 1, C = pod.c && P.cam[pod.c]; o = { foto: pod.t + (C ? '-' + pod.c : ''), col: P.col, sup: n === NIVEL_MAX ? 'Forma máxima' : 'Mejorar', n: `${C ? C.n : P.n} ${n}`, d: n === NIVEL_CAMINO && !C ? `Abre un camino: ${P.cam.a.n} o ${P.cam.b.n}.` : C ? C.d[n - NIVEL_CAMINO] : P.dos }; }
  else if (q === 's') { const f = comboDe({ ...pod, s: x }), ya = f && combosYa()[f]; o = ya ? { foto: 'f-' + f, col: COMBOS[f].col, sup: 'Combo', n: COMBOS[f].n, d: COMBOS[f].d } : { foto: x, col: P.col, sup: f ? 'Combo secreto' : 'Combinar', n: TOQUES[x].c, d: TOQUES[x].d + (f ? ' Y algo más…' : ''), cls: f ? 'secreto' : '' }; }
  else { fotos.dorada = SVG_DORADA; o = { foto: 'dorada', col: '#ffc62e', sup: 'Suerte', n: 'Ruleta dorada', d: 'Subes un nivel y además te regala una combinación al azar.' }; }
  const c = carta(id, o, fn); c.dataset.q = q; return c;
}
// Las 3 opciones después de una carrera, mientras no hayas combinado. Se guardan en el poder para que no cambien si la pantalla se vuelve a pintar
function ofertaMejora(pod) {
  if (pod.of) return pod.of; const par = pareja(pod.t), K = azar(parejasDe(pod.t).filter(k => k !== par)), L = K.slice(0, 3).map(k => 's:' + k); if (par && Math.random() < .5) L[Math.random() * 2 | 0] = 's:' + par;
  return pod.of = pod.n >= NIVEL_MAX ? L : ['m', L[0], Math.random() < .16 ? 'd' : L[1]];
}
// ¿Hay algo que elegir? Ya combinado, el poder sube solo y nada más se detiene a elegir camino en el nivel 3
const abreCamino = pod => pod.n + 1 === NIVEL_CAMINO && !pod.c, hayCarta = pod => !pod.s || abreCamino(pod);
const avance = pod => { const n = pod.n + 1, P = PODERES[pod.t]; return hayCarta(pod) ? '' : n > NIVEL_MAX ? `${nombreF(pod)} está al máximo.` : `${nombreF(pod)} sube al nivel ${n}: ${(d => d[0].toLowerCase() + d.slice(1))(n < NIVEL_CAMINO ? P.dos : P.cam[pod.c].d[n - NIVEL_CAMINO])}`; };
function hojaCartas(titulo, nota) { if (race) race.elige = true; $('endT').textContent = titulo; $('resNote').textContent = nota; $('res').replaceChildren(); $('podio').hidden = $('porque').hidden = $('otra').hidden = $('logros').hidden = $('verRepe').hidden = $('repasar').hidden = true; $('tira').hidden = true; }
function ponCartas(L) { hojaPoder(L); $('poderes').className += ' mesa'; L.forEach((c, i) => { c.style.setProperty('--i', i); c.addEventListener('click', () => $('again').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })); }); SFX.carril?.(); }
// Pantalla de mejora. listo(codigo) recibe lo que se eligió
function mejorar(quien, pod, { titulo, boton }, listo) {
  if (!hayCarta(pod)) { listo('m'); return; } retratos(quien); const B = $('again'), foco = () => $('poderes').firstChild.focus({ preventScroll: true }); let sel = null;
  // Si la combinación fue un combo secreto, se presenta antes de seguir
  const fin = c => { delete pod.of; const p = aplicarCarta(pod, c), f = !pod.s && comboDe(p); if (!f) { listo(c); return; } const ya = combosYa(), nuevo = !ya[f], C = COMBOS[f]; if (nuevo) save('combos', { ...ya, [f]: 1 }); retratos(quien); hojaCartas(nuevo ? '¡Combo secreto!' : C.n, `${PODERES[C.p[0]].n} + ${PODERES[C.p[1]].n}`); ponCartas([carta('fusion', { foto: 'f-' + f, col: C.col, sup: nuevo ? 'Nuevo en tu Álbum' : 'Combo', n: C.n, d: `Cada 2 aciertos: ${C.d[0].toLowerCase()}${C.d.slice(1)}`, cls: 'fusion' })]); SFX.meta(); B.disabled = false; B.textContent = boton; sigue = () => listo(c); B.focus({ preventScroll: true }); };
  const camino = pre => { if (!abreCamino(pod)) { fin(pre); return; } let k = null; retratos(quien); hojaCartas('Elige tu camino', `${nombreF(pod)} llega al nivel 3. Ya no podrás cambiar de camino.`); ponCartas(cartasCamino(pod, x => { k = x; B.textContent = boton; })); B.disabled = true; B.textContent = 'Elige un camino'; sigue = () => { if (k) fin(`${pre}:${k}`); }; foco(); };
  if (pod.s) { camino('m'); return; }
  hojaCartas(titulo || 'Elige una carta', `Traes ${nombreP(pod)} ${pod.n}. Solo puedes combinarlo una vez.`); ponCartas(ofertaMejora(pod).map(c => cartaDe(c, pod, () => { sel = c; B.textContent = c === 'd' ? 'Ir a la ruleta' : c === 'm' && abreCamino(pod) ? 'Elegir camino' : boton; }))); B.disabled = true; B.textContent = 'Elige una carta';
  sigue = () => { if (!sel) return; if (sel === 'd') { hojaCartas('Ruleta dorada', 'Gírala con el dedo o con el botón. Lo que caiga se combina con tu poder para siempre.'); ruletaDorada(parejasDe(pod.t), x => camino('d:' + x)); } else if (sel === 'm') camino('m'); else fin(sel); }; foco();
}
// Quiénes corren contra ti y qué traen
function pintarTira(L, titulo) {
  const D = $('tira'); D.hidden = !L?.length; if (D.hidden) return; caras(L); D.replaceChildren(el('b', { textContent: titulo }), el('ul', {}, ...L.map(q => { const li = el('li', {}, el('img', { src: cara(q), alt: q.name }), poderDe(q.pod)); li.title = `${q.name}: ${nombreP(q.pod)} ${q.pod.n}`; return li; })));
}

// Números finos de cada poder según su nivel y camino (sirven igual para rivales)
// base = velocidad de arranque extra, medida con miles de carreras simuladas para que todos ganen parecido
const AJUSTE = { base: { mecha1: 5.0, mecha2: 4.1, mecha3a: 3.9, mecha3b: 3.0, mecha4a: 3.9, mecha4b: 2.4, mecha5a: 4.2, mecha5b: 2.1, gigante1: 4.3, imparable1: 1.1, tacleador1: 3.5, fantasma1: 5.6, relampago1: 4.4, sabio1: 3.0, vaquero1: 4.3, sombrerero1: 3.7, aviador1: 5.2, relojero1: 5.4, ninja1: 4.9, iman1: 5.0, gigante2: 3.2, imparable2: 1.5, tacleador2: 4.3, fantasma2: 6.1, relampago2: 5.1, sabio2: 2.7, vaquero2: 5.0, sombrerero2: 3.3, aviador2: 5.7, relojero2: 5.8, ninja2: 5.6, iman2: 5.7, gigante3a: 2.3, gigante3b: 3.2, imparable3a: 2.2, imparable3b: 2.4, tacleador3a: 5.2, tacleador3b: 2.6, fantasma3a: 5.8, fantasma3b: 6.7, relampago3a: 5.4, relampago3b: 2.4, sabio3a: 1.7, sabio3b: 2.1, vaquero3a: 5.8, vaquero3b: 5.5, sombrerero3a: 2.9, sombrerero3b: 4.3, aviador3a: 6.0, aviador3b: 6.8, relojero3a: 6.9, relojero3b: 6.9, ninja3a: 6.3, ninja3b: 6.4, iman3a: 6.2, iman3b: 5.9, gigante4a: 2.0, gigante4b: 3.5, imparable4a: 2.0, imparable4b: 3.2, tacleador4a: 5.7, tacleador4b: 2.9, fantasma4a: 5.9, fantasma4b: 7.3, relampago4a: 6.4, relampago4b: 3.2, sabio4a: 1.8, sabio4b: 0.2, vaquero4a: 6.0, vaquero4b: 5.8, sombrerero4a: 3.4, sombrerero4b: 4.0, aviador4a: 6.2, aviador4b: 7.1, relojero4a: 7.4, relojero4b: 7.1, ninja4a: 6.6, ninja4b: 7.0, iman4a: 6.8, iman4b: 6.2, gigante5a: 2.7, gigante5b: 3.8, imparable5a: 2.2, imparable5b: 2.3, tacleador5a: 6.0, tacleador5b: 1.4, fantasma5a: 5.9, fantasma5b: 7.8, relampago5a: 6.1, relampago5b: 2.8, sabio5a: 2.5, sabio5b: -2.9, vaquero5a: 5.8, vaquero5b: 6.1, sombrerero5a: 3.0, sombrerero5b: 4.5, aviador5a: 6.3, aviador5b: 7.5, relojero5a: 8.0, relojero5b: 7.3, ninja5a: 6.8, ninja5b: 7.4, iman5a: 7.1, iman5b: 6.4, emperador1: 4.6, moda1: 3.5, sapos1: 2.7, emperador4a: 5.1, emperador4b: 6.3, moda4a: 3.6, moda4b: 4.7, sapos4a: 2.5, sapos4b: 3.4, emperador5a: 5.3, emperador5b: 6.5, moda5a: 3.6, moda5b: 5.2, sapos5a: 2.6, sapos5b: 3.7, emperador2: 5.2, moda2: 4.2, sapos2: 3.1, emperador3a: 5.6, emperador3b: 5.9, moda3a: 4.0, moda3b: 4.8, sapos3a: 2.8, sapos3b: 3.3 }, sinVidas: { mecha1: -0.6, gigante1: -0.5, imparable1: -.4, tacleador1: -0.6, fantasma1: -0.4, relampago1: -0.4, sabio1: -0.5, vaquero1: -0.7, sombrerero1: -0.1, aviador1: -0.9, relojero1: -0.6, ninja1: -0.6, iman1: -0.3, mecha2: -0.8, gigante2: -0.6, imparable2: -.7, tacleador2: -0.5, fantasma2: -0.5, relampago2: -0.7, sabio2: -0.6, vaquero2: -0.8, sombrerero2: 0.2, aviador2: -0.6, relojero2: -0.6, ninja2: -0.8, iman2: -0.6, mecha3a: -0.3, mecha3b: -0.6, gigante3a: 0.4, gigante3b: 0.1, imparable3a: -.4, imparable3b: -.2, fantasma3b: 0.3, relampago3a: 0.6, relampago3b: -0.2, sabio3a: 0.1, sabio3b: 0.6, vaquero3a: -0.3, sombrerero3a: 0.6, sombrerero3b: -0.2, aviador3a: -0.3, aviador3b: -0.4, relojero3a: -0.1, relojero3b: -0.1, ninja3a: 0.1, iman3a: -0.2, iman3b: -0.3, mecha4b: -0.2, gigante4a: -0.2, gigante4b: 0.1, imparable4a: -.6, imparable4b: -.5, tacleador4a: -0.1, tacleador4b: 0.1, fantasma4a: -0.3, fantasma4b: 0.3, relampago4a: -0.2, relampago4b: -0.4, sabio4a: 0.1, sabio4b: 1.4, vaquero4a: -0.1, vaquero4b: -0.3, sombrerero4a: 0.2, sombrerero4b: 0.5, aviador4a: -0.1, aviador4b: -0.5, relojero4a: -0.2, relojero4b: 0.1, ninja4a: -0.1, ninja4b: -0.2, iman4a: 0.1, iman4b: -0.1, mecha5a: -0.4, mecha5b: -0.1, gigante5a: -0.6, gigante5b: 0.3, imparable5a: -.4, imparable5b: -.2, tacleador5a: -0.1, tacleador5b: -0.2, fantasma5a: -0.1, fantasma5b: -0.1, relampago5a: -0.1, relampago5b: 0.2, sabio5a: -0.5, sabio5b: 3.8, vaquero5a: 0.1, sombrerero5a: 0.3, sombrerero5b: 0.5, aviador5b: -0.2, relojero5a: -0.7, relojero5b: -0.1, ninja5b: -0.4, iman5a: -0.4, iman5b: -0.2, emperador3a: 0.2, emperador3b: 0.2, moda3a: -0.5, moda3b: -0.5, sapos3a: -0.2, sapos3b: -1.0, emperador5a: -0.3, emperador5b: -0.2, moda5a: -0.8, moda5b: -0.3, sapos5a: -0.4, sapos5b: -0.3, emperador4a: -0.2, emperador4b: -0.5, moda4a: -0.9, moda4b: -0.1, sapos4a: -0.6, sapos4b: -0.4, emperador2: -0.9, moda2: -0.9, sapos2: -1.0, emperador1: -0.4, moda1: -0.7, sapos1: -1.0 }, caza: 1.5, impTac: 1.5, robo: .5, topeRobo: 4.5, zancada: .15 };
// sinVidas: corrección aparte para Carrera por etapas, donde nadie queda fuera a media carrera
const fuerza = (p, sinV) => { const k = p.t + p.n + (p.c || ''); return { ...efectos(p), base: (AJUSTE.base[k] || 0) + (sinV ? AJUSTE.sinVidas[k] || 0 : 0) }; };
function efectos({ t, n = 1, c } = {}) {
  const A = c === 'a' ? n : 0, B = c === 'b' ? n : 0, K = AJUSTE;
  if (t === 'imparable') return { t, embiste: true, meta: 100, llena: 4.2 * (n > 1 ? 1.2 : 1) * (7 / FASES) ** (FASES < 7 ? .15 : .5), sv: 3.5, espT: A > 2 ? 5.5 : 4, ev: A > 3 ? 14 : 10, onda: A > 4, guarda: B > 2 ? .9 : .67, iniG: B > 3 ? 50 : 0, sobra: B > 4 ? .5 : .2 };
  if (t === 'tacleador') return { t, sinHat: n < 3, caza: K.caza, ko: A > 4 ? 3 : A > 2 ? 5 : n > 1 ? 8 : 10, koT: A > 3 ? 4 : 3, imp: K.impTac, robo: B > 4 ? K.robo * 2 : B > 2 ? K.robo : 0, hat: B > 3, lejos: B > 4 ? 6.5 : 4.5 };
  if (t === 'gigante') return { t, crece: n > 1 ? 2 : 1, zan: K.zancada, sismo: A > 3 ? 20 : A > 2 ? 10 : 0, sismoT: A > 4 ? 1 : .5, rompe: B > 3 ? 3 : B > 2 ? 1 : 0, aguanta: B > 4 };
  if (t === 'fantasma') return { t, cada: A > 4 ? 6 : 8, dura: n > 1 ? 3.5 : 2.5, fv: A > 2 ? 4 : 0, susto: A > 3, bromas: B > 2, hatF: B > 3, asusta: B > 4 };
  if (t === 'relampago') return { t, carga: n > 1 ? 4 : 5, alc: A > 3 ? 3 : A > 2 ? 2 : 1, rayoT: A > 4 ? 1 : 0, bat: B > 4 ? .4 : B > 2 ? .2 : 0, listo: B > 3 };
  if (t === 'sabio') return { t, tacha: true, apuesta: true, extra: n > 1 ? 1 : 0, racha: A > 2 ? .5 : 0, vida: A > 3 ? 2 : 3, aguanta: A > 4, prof: B > 2 ? B - 2 : 0 };
  if (t === 'vaquero') return { t, lazo: B > 4 ? 3 : n > 1 ? 4.5 : 6, lejosL: A > 3 ? 90 : 45, nL: A > 2 ? 2 : 1, enreda: A > 4 ? .8 : 0, impL: B > 2 ? 2.4 : 1.2, hatL: B > 3 };
  if (t === 'sombrerero') return { t, oro: A > 4 ? 3 : A > 2 ? 2 : 1, oroT: n > 1 ? 3.5 : 2.5, oroR: A > 3 ? 4.2 : 1.3, encoge: B > 2 ? B - 2 : 0 };
  if (t === 'aviador') return { t, vuela: (n > 1 ? 2 : 1.5) + (B > 3 ? 1 : 0), vv: A > 2 ? 6 : 2, esperaV: A > 3 ? 3.5 : 6, picada: A > 4, bromas: B > 2, asusta: B > 4, ave: true };
  if (t === 'relojero') return { t, eco: true, regresa: n > 1 ? 2 : 1, lenta: A > 4 ? 3 : A > 2 ? A - 2 : 0, lentaT: A > 4 ? 3 : 2, segunda: B > 2 ? B - 2 : 0 };
  if (t === 'ninja') return { t, dash: B > 4 ? 1.2 : n > 1 ? 1.8 : 2.5, kunai: A > 3 ? 3 : A > 2 ? 4 : 0, kunT: A > 4 ? .8 : 0, sombra: B > 2 ? .7 : 0, roza: B > 3 };
  if (t === 'iman') return { t, iman: n > 1 ? .75 : .5, caza: A > 4 ? 1.25 : 1, atrae: A > 3 ? 2 : A > 2 ? 1 : 0, repele: B > 3 ? 30 : B > 2 ? 15 : 0, repT: B > 4 ? .6 : 0 };
  if (t === 'mecha') return { t, pie: B > 4 ? 3 : n > 1 ? 4 : 5, pf: 4, mecT: A > 2 ? 9 : 6, mv: B > 2 ? 8 : 4, pisada: A > 3, pisa: A > 4, misil: B > 3 };
  if (t === 'moda') return { t, moda: true, meta: n > 1 ? 5 : 6, espT: A > 2 ? 5.5 : 4, ev: A > 3 ? 9 : 6, sobra: A > 4 ? .5 : 0, admira: B > 3 ? 90 : B > 2 ? 22 : 0, regalo: B > 4 };
  if (t === 'sapos') return { t, sapos: A > 2 ? 8 : 5, cadaS: n > 1 ? 2 : 3, sv: B > 2 ? .75 : .5, espT: A > 3 ? 4.5 : 3, ev: 5, grito: A > 4, rojo: B > 2, escudo: B > 3, iniS: B > 4 ? 3 : 0 };
  if (t === 'emperador') return { t, luz: true, meta: n > 1 ? 150 : 185, espT: A > 2 ? 6 : 4.5, ev: A > 3 ? 8 : 4, protege: A > 4, cruz: B > 3 ? 120 : B > 2 ? 45 : 0, cruzT: B > 4 ? .5 : 0 };
  return {};
}
const trono = r => r.esp > 0 && !r.P.moda; // la embestida y el trono pasan sobre los obstáculos; la alfombra no
// Cada animal: velocidad (v, metros por segundo sobre la base), aceleración y salto de 1 a 5, y una habilidad propia.
// La velocidad se ajustó con carreras simuladas: los animales con mejor habilidad o arranque corren un poco menos.
const ACEL = [.45, .7, 1, 1.4, 2], BRINCO = [.93, .965, 1, 1.05, 1.1];
const RASGOS = {
  zorro: { v: -0.06, a: 4, s: 3, n: 'Escurridizo', d: 'Si esquiva en el último momento, toma impulso.' }, conejo: { v: 0.04, a: 5, s: 5, n: 'Doble salto', d: 'Puede saltar otra vez en el aire.' },
  camello: { v: 0.17, a: 2, s: 2, n: 'Aguantador', d: 'Se recupera de choques y errores en la mitad del tiempo.' }, elefante: { v: 0.20, a: 2, s: 1, n: 'Piel gruesa', d: 'Los golpes de los rivales le afectan 35 % menos.' },
  jirafa: { v: 0.14, a: 2, s: 4, n: 'Cuello largo', d: 'Alcanza los sombreros del carril de al lado.' }, leon: { v: 0.11, a: 3, s: 3, n: 'Rugido', d: 'Cuando acierta, su rugido frena a los rivales cercanos.' },
  tortuga: { v: 0.04, a: 3, s: 1, n: 'Caparazón', d: 'Los choques casi no la frenan.' }, cocodrilo: { v: -0.51, a: 4, s: 1, n: 'Al acecho', d: 'Corre más rápido si tiene un rival cerca adelante.' },
  gato: { v: -0.06, a: 4, s: 5, n: 'Siete vidas', d: 'Empieza con una vida extra.' }, rino: { v: 0.03, a: 1, s: 2, n: 'Embestida', d: 'Sus turbos duran medio segundo más.' },
  avestruz: { v: 0.47, a: 1, s: 4, n: 'Salida veloz', d: 'Arranca la carrera con un turbo de 2 segundos.' }, pinguino: { v: -0.07, a: 3, s: 2, n: 'Barrigazo', d: 'Al agacharse se desliza y toma impulso, cada 6 segundos.' },
  pez: { v: -0.05, a: 4, s: 3, n: 'Contracorriente', d: 'Las estelas de los rivales se le cargan en la mitad del tiempo.' }, pulpo: { v: 0.05, a: 3, s: 2, n: 'Ocho brazos', d: 'Sus sombreros de tiempo duran la mitad más, y los que se lanzan los usa dos veces.' },
  trex: { v: 0.32, a: 1, s: 2, n: 'Mandíbula', d: 'En cada fase, se come el primer obstáculo con el que choca.' }, ptero: { v: 0.11, a: 3, s: 5, n: 'Planeo', d: 'Cae despacio, así que sus saltos llegan más lejos.' },
  vaca: { v: 0.19, a: 2, s: 1, n: 'Leche fresca', d: 'A mitad de la carrera recupera una vida.' }, hamster: { v: -0.78, a: 5, s: 2, n: 'En su rueda', d: 'Mientras más tiempo pasa sin chocar ni fallar, más rápido corre.' },
  raton: { v: 0.02, a: 5, s: 3, n: 'Chiquito', d: 'Pasa por debajo de las barreras sin agacharse.' }, chihuahua: { v: -0.05, a: 4, s: 3, n: 'Coraje', d: 'Si choca o lo golpean, se enoja y sale disparado.' },
  capibara: { v: 0.05, a: 3, s: 2, n: 'Pura calma', d: 'Fallar una pregunta no le rompe la racha de aciertos.' } };
const nivelV = v => clamp(Math.round(3 + v / .2), 1, 5), conAyuda = (r, q) => r.P.tacha && r.apuQ !== q, ambas = (r, q) => conAyuda(r, q) && r.bir === q, tachada = (r, q) => conAyuda(r, q) || r.bir === q ? esVF(pregunta(r, q)) ? 1 : 1 + (race.seed + q + r.i) % 2 : 0;
const TAC_ESPERA = 1, T_TOMA = .5, GIG_MAX = 20, GIG_ESC = .05, GIG_PASO = 5;
// Sombreros en disputa: si dos lo tocan dentro de este margen, se sortea (en línea el margen cubre el retraso de la red)
const T_PAR = .12, T_PAR_RED = .35;
// Parrilla de salida según cuántos corren: [posición x, carril]
const SALIDA = [[[0, 1]], [[-1.5, 0], [1.5, 2]], [[0, 1], [-3, 0], [3, 2]], [[-1.2, 1], [-3.7, 0], [1.2, 1], [3.7, 2]]];
const COLORES = ['#f4553f', '#f26a2a', '#f5b91f', '#a3c93a', '#3fae5a', '#12a59d', '#2f7fd1', '#7a5cc9', '#e0569b', '#a0643c', '#f6f1e7', '#33393f'];
const TECLAS = [
  { t: ['KeyA', 'KeyD', 'KeyW', 'KeyS'], n: 'W A S D', u: ['KeyE'], un: 'E' }, { t: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], n: 'Flechas', u: ['Enter'], un: 'Enter' },
  { t: ['KeyJ', 'KeyL', 'KeyI', 'KeyK'], n: 'I J K L', u: ['KeyO'], un: 'O' }, { t: ['Numpad4', 'Numpad6', 'Numpad8', 'Numpad5'], t2: ['KeyF', 'KeyH', 'KeyT', 'KeyG'], n: 'T F G H o teclado numérico', u: ['KeyY', 'Numpad0'], un: 'Y o 0' }];
const azar = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }; // mezcla pareja
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('estampida.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('estampida.' + k, JSON.stringify(v)); } catch {} };
const cfg = { mode: 'solo', map: 'desierto', bots: 3, rivE: 10, count: 2, name: '', sound: true, music: true, cats: [], hats: 2, rift: 1, fases: 7, tipos: SOMBREROS.map(() => 1), ayuda: 1, ia: 1, npcs: 0, evoN: 1, omo: 0, onpc: 2, opod: 0, poderes: 0, evo: 2, dif: 1, sorp: 1, forma: 1, jefe: 1, vis: 1, eq: 0, eqJ: 0, repe: 1, leer: 0, volM: 80, volS: 80, vib: 1, p: [{ a: 'zorro', c: '#f26a2a' }, { a: 'conejo', c: '#f2a7bd' }, { a: 'camello', c: '#d9a04a' }, { a: 'elefante', c: '#7d93b8' }] };
{ // lo guardado solo entra si tiene la forma correcta: un dato dañado no debe impedir que el juego abra
  const G = load('cfg', {}), forma = x => x === null ? 'nulo' : Array.isArray(x) ? 'lista' : typeof x;
  if (forma(G) === 'object') for (const k in G) if (!(k in cfg) || forma(G[k]) === forma(cfg[k])) cfg[k] = k !== 'p' ? G[k] : cfg.p.map((d, i) => { const q = G.p[i]; return q && typeof q.a === 'string' ? { ...q, c: typeof q.c === 'string' ? q.c : d.c } : d; });
  if (!['solo', 'local', 'etapas', 'evo', 'aventura', 'online'].includes(cfg.mode)) cfg.mode = 'solo'; if (cfg.map !== 'azar' && !MAPAS[cfg.map]) cfg.map = 'desierto';
  cfg.p.forEach((q, i) => { if (q.a !== 'azar' && q.a !== 'cerdo' && !Object.hasOwn(ANIMALES, q.a)) Object.assign(q, { a: ['zorro', 'conejo', 'camello', 'elefante'][i], c: '#f26a2a' }); });
}
for (const q of cfg.p) if (q.a === 'cerdo') { q.a = 'gato'; if (q.c === '#f0869a') q.c = ANIMALES.gato.c; } // el gato tomó el lugar del cerdo
// Personaje al azar: 'azar' se cambia por un animal concreto antes de correr y se conserva mientras dure la partida
let suerte = []; const AZAR = 'azar', unAnimal = (no = []) => azar(Object.keys(ANIMALES).filter(a => !no.includes(a)))[0];
const fija = (p, i = 0) => { if (p.a !== AZAR) return p; const a = suerte[i] ||= unAnimal([...suerte, ...cfg.p.map(q => q.a)]); return { ...p, a, c: p.c || ANIMALES[a].c }; };
const nj = () => cfg.mode === 'local' ? cfg.count : cfg.mode === 'evo' ? entero(cfg.evoN, 1, 4, 1) : 1; // cuántos juegan en esta pantalla
const okA = a => Object.hasOwn(ANIMALES, a) ? a : 'zorro', okC = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#f26a2a';

/* ---------- sonido ---------- */
let ac, busM, busS, noiseB, music = 'menu', step = 0, nextT = 0;
function tone(f, d = .12, type = 'square', vol = .06, to, at = 0, bus = busS, atk = 0) {
  if (!ac || !(bus === busM ? cfg.music : cfg.sound)) return; const t = Math.max(ac.currentTime, at), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); if (atk) { g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(vol, t + atk); } else g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d);
}
function ruido(d, vol, lp, at = 0, bus = busS, hp = 0) { const t = Math.max(ac.currentTime, at), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseB; n.loop = true; f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || lp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); n.connect(f).connect(g).connect(bus); n.start(t, Math.random() * .5); n.stop(t + d); }
const seq = (fs, gap, ...r) => fs.forEach((f, i) => f && tone(f, .18, r[0] || 'triangle', r[1] || .13, null, ac ? ac.currentTime + i * gap : 0));
const SFX = { nivel: () => seq([784, 988, 1319], .055, 'triangle', .1), evoluciona: () => { seq([523, 659, 784, 1047, 1319, 1568, 2093], .075, 'triangle', .14); seq([262, 330, 392, 523], .15, 'square', .035); tone(180, 1, 'sine', .14, 900); if (ac && cfg.sound) ruido(.9, .1, 0, ac.currentTime + .1, busS, 5000); },
  rompe: () => { if (!ac || !cfg.sound) return; const t = ac.currentTime; ruido(.22, .26, 2400); for (let i = 0; i < 4; i++) ruido(.05, .11, 0, t + .05 + i * .055, busS, 2600 + i * 700); tone(170, .16, 'triangle', .16, 60); }, viento: () => { if (!ac || !cfg.sound) return; ruido(.75, .15, 1500); tone(130, .65, 'sawtooth', .035, 420); }, rebase: () => { tone(620, .13, 'triangle', .085, 1120); if (ac && cfg.sound) ruido(.18, .07, 2200); }, rebasado: () => tone(430, .16, 'triangle', .05, 250), boton: () => { tone(560, .05, 'triangle', .08, 760); },
  paso: r => { if (!ac || !cfg.sound) return; if (r.mK > .5) { tone(80, .12, 'sine', .17, 38); ruido(.08, .09, 700); return; } const k = { nieve: [0, 1800, .022], playa: [520, 0, .05], ciudad: [900, 0, .045] }[mapaSon] || [420, 0, .055]; ruido(.045, k[2], k[0] || 0, 0, busS, k[1]); }, pieza: () => { seq([880, 1175, 1568], .05, 'square', .035); tone(240, .09, 'triangle', .12, 120); }, mecha: () => { if (ac && cfg.sound) { const t = ac.currentTime; for (let i = 0; i < 4; i++) { ruido(.07, .2, 900, t + i * .11); tone(110 + i * 40, .1, 'square', .07, null, t + i * .11); } ruido(.8, .16, 1600, t + .45); } tone(70, 1.1, 'sawtooth', .13, 330, ac ? ac.currentTime + .4 : 0); seq([0, 0, 0, 0, 659, 880, 1319], .11, 'square', .05); }, desarma: () => { tone(300, .5, 'sawtooth', .08, 60); if (ac && cfg.sound) ruido(.3, .16, 1200); }, lazo: () => { tone(900, .16, 'triangle', .1, 260); if (ac && cfg.sound) ruido(.12, .16, 0, ac.currentTime + .1, busS, 1500); }, rayo: () => { tone(1400, .25, 'sawtooth', .09, 90); if (ac && cfg.sound) ruido(.35, .3, 2600); }, tic: v => tone(700 + v * 300, .035, 'square', .045), toco: () => { seq([523, 659, 784, 1047, 1319], .08, 'triangle', .13); tone(110, .4, 'sine', .2, 50); },  tacle: () => { tone(180, .16, 'square', .1, 70); if (ac && cfg.sound) ruido(.12, .2, 1400); }, pison: () => { tone(95, .3, 'sine', .3, 34); if (ac && cfg.sound) ruido(.2, .25, 500); }, ko: () => { tone(90, .5, 'sawtooth', .16, 30); if (ac && cfg.sound) ruido(.3, .3, 1800); seq([988, 1319], .09, 'square', .05); }, pop: () => tone(260, .13, 'sine', .14, 760), salto: () => tone(300, .18, 'triangle', .1, 620), agacha: () => tone(340, .14, 'triangle', .09, 170), carril: () => tone(520, .05, 'triangle', .05), golpe: () => tone(150, .28, 'sawtooth', .12, 45), bien: () => seq([523, 659, 784, 1047], .07), mal: () => seq([330, 262, 196], .13, 'sawtooth', .07), cuenta: () => tone(440, .15, 'triangle', .14), ya: () => tone(880, .4, 'triangle', .15), meta: () => seq([523, 659, 784, 1047, 784, 1047, 1319], .11), sombrero: () => seq([784, 988, 1175], .05), usar: () => tone(240, .22, 'square', .07, 720), aviso: () => seq([880, 700, 880, 700], .08, 'square', .05), grieta: () => { tone(90, 1.1, 'sawtooth', .07, 900); seq([311, 466, 622, 932], .12, 'sine', .1); }, croac: () => { for (const i of [0, .17]) tone(170, .13, 'sawtooth', .13, 110, ac ? ac.currentTime + i : 0); }, magia: () => seq([523, 622, 784, 988, 1245], .08, 'sine', .11), maldita: () => seq([466, 440, 370, 311], .15, 'sawtooth', .06), foto: () => ac && cfg.sound && (ruido(.09, .3, 0, 0, busS, 2500), ruido(.12, .2, 0, ac.currentTime + .12, busS, 1800)), fuego: () => { if (ac && cfg.sound) ruido(.7, .22, 900); tone(130, .5, 'sawtooth', .07, 420); }, puerta: () => seq([660, 880], .09, 'triangle', .08) };
function sound() {
  try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.connect(ac.destination); busM = ac.createGain(); busS = ac.createGain(); filM = ac.createBiquadFilter(); filM.type = 'lowpass'; filM.frequency.value = 18000; busM.connect(filM).connect(c); busS.connect(c); volumen(); noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (!document.hidden) ac.resume().catch(() => {}); } catch {}
}
let filM = null, filV = 0; // la música se oye apagada mientras lees una pregunta y se abre al contestar
function apagarMusica(si) { if (!ac || si === filV) return; filV = si; filM.frequency.setTargetAtTime(si === 2 ? 420 : si === 3 ? 1700 : si ? 850 : 18000, ac.currentTime, si ? .12 : .06); }
const volumen = () => { if (!ac) return; busM.gain.value = (cfg.volM ?? 80) / 80; busS.gain.value = (cfg.volS ?? 80) / 80; };
function ponMusica(m) { if (music === m) return; music = m; step = 0; nextT = 0; }
// Voz de cada animal: onda, tono inicial y final, duración, repeticiones, vibrato [ritmo, hondura], aspereza (Hz), ruido y filtro
const VOCES = {
  zorro: { w: 'triangle', f: 720, e: 1.5, d: .11, n: 2, lp: 4000, v: .2, t: '¡Yip!' }, conejo: { w: 'sine', f: 1350, e: 1.35, d: .08, n: 3, lp: 6000, v: .14, t: '¡Iiik!' },
  camello: { w: 'sawtooth', f: 150, e: .75, d: .42, n: 1, vib: [7, 22], am: 14, lp: 800, v: .3, t: '¡Bluaarg!' }, elefante: { w: 'sawtooth', f: 390, e: 1.6, d: .48, n: 1, vib: [26, 28], lp: 2400, v: .15, t: '¡Pruuuu!' },
  jirafa: { w: 'square', f: 230, e: 1.2, d: .3, n: 1, vib: [6, 10], lp: 700, v: .2, t: '¡Hmmmm!' }, leon: { w: 'sawtooth', f: 125, e: .6, d: .55, n: 1, am: 27, ru: .22, lp: 720, v: .34, t: '¡Groaar!' },
  tortuga: { w: 'triangle', f: 310, e: .7, d: .36, n: 1, vib: [4, 14], lp: 1200, v: .24, t: '¡Uuuf!' }, cocodrilo: { w: 'sawtooth', f: 82, e: .9, d: .4, n: 1, am: 19, ru: .16, lp: 560, v: .4, t: '¡Grrrr!' },
  gato: { w: 'sawtooth', f: 610, e: .72, d: .42, n: 1, vib: [5, 34], lp: 1900, v: .17, t: '¡Miau!' }, rino: { w: 'sawtooth', f: 95, e: .7, d: .26, n: 2, ru: .32, lp: 480, v: .34, t: '¡Bufff!' },
  avestruz: { w: 'triangle', f: 460, e: .55, d: .09, n: 4, lp: 1600, v: .24, t: '¡Boc boc!' }, pinguino: { w: 'square', f: 430, e: .85, d: .17, n: 2, am: 33, lp: 1700, v: .13, t: '¡Honk!' },
  pez: { w: 'sine', f: 360, e: 1.9, d: .07, n: 4, lp: 2400, v: .26, t: '¡Blub blub!' }, pulpo: { w: 'sine', f: 250, e: .6, d: .2, n: 2, vib: [9, 60], lp: 1500, v: .28, t: '¡Bloop!' },
  trex: { w: 'sawtooth', f: 96, e: .55, d: .75, n: 1, am: 22, ru: .34, lp: 640, v: .4, t: '¡RAAAWR!' }, ptero: { w: 'sawtooth', f: 980, e: .6, d: .36, n: 1, am: 46, lp: 3400, v: .12, t: '¡Skriii!' },
  vaca: { w: 'sawtooth', f: 165, e: .8, d: .62, n: 1, vib: [5, 7], lp: 620, v: .36, t: '¡Muuuu!' }, hamster: { w: 'sine', f: 1650, e: 1.25, d: .06, n: 5, lp: 7000, v: .12, t: '¡Cui cui!' },
  raton: { w: 'triangle', f: 2150, e: 1.3, d: .05, n: 3, lp: 8000, v: .12, t: '¡Ñic ñic!' }, chihuahua: { w: 'square', f: 760, e: .62, d: .075, n: 4, lp: 2600, v: .13, ru: .06, t: '¡Guau guau!' }, capibara: { w: 'sine', f: 880, e: 1.45, d: .16, n: 2, vib: [11, 26], lp: 3000, v: .2, t: '¡Cuiii!' } };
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
const esBot = r => r.kind === 'bot' || r.deBot >= 0;
function voz(r, k) { if (k === 'dano' && muchos()) r.paz = Math.max(r.paz, race.t + 3.5); if (muchos() && esBot(r) && k !== 'fin' && race.t < (race.vozT || 0)) { decir(r, VOCES[r.a].t, 1); return; } if (esBot(r)) race.vozT = race.t + .5; if (race.t - (r.gT ?? -9) < .3 && k !== 'fin' && k !== 'fuera') return; r.gT = race.t; decir(r, VOCES[r.a].t, 1); let v = 1; if (r.kind !== 'human') { const g = Math.min(...local().map(h => Math.abs(h.dist - r.dist))); if (g > 45) return; v = .5 * (1 - g / 60); } gritar(r.a, k, v); }
/* música: "carrera" es un ritmo rápido; "menu" es una bossa suave de elevador tropical */
const hz = m => 440 * 2 ** ((m - 69) / 12);
const ACORDES = [[48, 64, 67, 71], [48, 64, 67, 69], [50, 65, 69, 72], [43, 65, 71, 74], [52, 62, 67, 71], [45, 61, 67, 76], [50, 65, 69, 72], [43, 65, 71, 74]];
const BOSSA = ['76..79..83.', '..79.76.74.', '77..81..84.', '..83.79.77.', '79..76..74.', '73.76..79..', '77.74..72.74', '71.......', '72.76.79..76', '.....7476.', '77..76.74..', '71.74.77...', '76..74.71..', '73..76..81.', '79.77.74..72', '71.74.72...'].map(b => { const o = []; for (let i = 0; i < b.length && o.length < 8;) if (b[i] === '.') { o.push(0); i++; } else { o.push(+b.slice(i, i + 2)); i += 2; } while (o.length < 8) o.push(0); return o; });
// Una pieza por mapa: b = bajo de cada compás (negativo = acorde menor), l = melodía en semitonos desde La (base 36), k bombo, c caja, g bajo, a acordes
const mel = L => L.map(s => [...s].map(c => c === '.' ? null : parseInt(c, 36)));
const PISTAS = {
  desierto: { p: .132, w: 'triangle', vo: .055, b: [-45, 43, 41, 40], k: 'x.....x.x.......', c: '....x.......x..x', g: 'x..x..o.x..x..o.', a: '..x...x...x...x.', l: mel(['0.3.7...8.7.3...', '2.5.a...7.5.2...', '0.3.8...7.5.3...', 'b.8.7...2.b.....', 'c...b.c.7...3...', 'a...7.a.5...2...', '8...7.8.3...0...', '7.8.b...e.......']) },
  playa: { p: .124, w: 'sine', vo: .085, b: [48, 53, 55, 48], k: 'x...x...x...x...', c: '......x.......x.', g: 'x..5..x...5.x...', a: '..x..x..x..x..x.', l: mel(['3..7..a..7..3.a.', '8..c..f..c..8.c.', 'a..e..h..e..a.e.', 'f..a..7..a..3...', '7.7.a...f..c.a..', '8.8.c...h..f.c..', 'e.e.h...a..e.7..', 'f...a...f.......']) },
  ciudad: { p: .13, w: 'square', vo: .022, b: [-45, -45, -50, 43], bw: 'sawtooth', k: 'x..x..x...x..x..', c: '....x.......x...', g: 'x..x..ox..5.x.o.', a: '....x..x......x.', l: mel(['0..0.3.5..7.a...', '7..5.3.0........', '5..5.8.c..a.8...', 'a..7.5.2........', 'c.c..a.c..f.c...', 'a..7..5.7.......', 'h.f.c.8..c.f....', 'e.c.a.7..a......']) },
  nieve: { p: .136, w: 'sine', vo: .075, lar: 3, b: [48, -45, 53, 55], k: 'x.......x.......', c: '....x.......x...', g: 'x.....5.x.....o.', a: '..x...x...x...x.', l: mel(['f...a...7...a...', 'c...f...j...f...', 'c...8...f...c...', 'e...h...m...h...', 'r.q.m...j...f...', 'o.m.j...f...c...', 'k.j.f...c...8...', 'm...j...h...e...']) },
  selva: { p: .122, w: 'sine', vo: .085, tam: 1, b: [-50, -50, 48, -45], k: 'x..x..x.x..x..x.', c: '..x..x....x..xxx', g: 'x..x..x...o.x...', a: '....x.....x.....', l: mel(['5.5.8.5.c.8.5...', '5.5.8.5.f.c.8...', '3.3.7.3.a.7.3...', '0.0.3.0.7.3.0...', 'h.f.c.f.h...c...', 'h.f.c.8.c.......', 'f.c.a.7.a...3...', 'c.a.7.3.0.......']) },
  volcan: { p: .118, w: 'sawtooth', vo: .022, b: [-40, -40, 41, 38], bw: 'sawtooth', k: 'x.x...x.x.x...x.', c: '....x.......x...', g: 'x.xxx.xxx.xxx.o5', a: 'x.......x.......', l: mel(['7.7.a.7.e.7.a.9.', '7.7.a.7.e.a.7...', '8.8.c.8.f.8.c...', '5.5.9.5.c.9.5...', 'j...i.j.e...a...', 'j...m.j.e.......', 'k...j.k.f...c...', 'h...e.h.c.9.....']) },
  espacio: { p: .126, w: 'triangle', vo: .05, b: [-45, 41, 48, 43], bw: 'sawtooth', k: 'x...x...x...x...', c: '....x.......x...', g: 'x.o.x.o.x.o.x.o.', a: '..x...x...x...x.', l: mel(['0.7.c.f.j.f.c.7.', '8.c.f.k.o.k.f.c.', '3.a.f.j.m.j.f.a.', 'a.e.h.m.q.m.h.e.', 'j...f...c...f...', 'k...f...c...8...', 'm...j...f...a...', 'q...m...h.......']) },
  blanco: { p: .14, w: 'sine', vo: .075, lar: 2.6, b: [48, -52, 53, 55], k: 'x.......x.......', c: '............x...', g: 'x.......5.......', a: '..x...x...x...x.', l: mel(['3...7...a...7...', '7...a...e...a...', '8...c...f...c...', 'a...e...h...e...', 'f.....e.a...7...', 'e.....a.7...2...', 'c.....f.8...c...', 'e...h...a.......']) } };
let mapaSon = 'desierto';
const subida = () => !race || race.over || race.tuto ? 0 : Math.max(0, ...local().map(r => r.st !== 'run' ? 0 : r.qi >= FASES ? 2 : r.qi === FASES - 1 ? 1 : 0)); // 1: falta la última pregunta, 2: recta final
const SON = {
  pantano(n, t) { const a = [45, 0, 51, 0, 50, 0, 44, 0][n % 8], b = [69, 0, 0, 75, 0, 74, 0, 0, 68, 0, 0, 0, 63, 0, 0, 0][n % 16]; if (a) tone(hz(a), .3, 'triangle', .1, null, t, busM, .01); if (b) tone(hz(b), .6, 'sine', .05, hz(b) * 1.02, t, busM, .04); return .21; },
  carrera(n, t) {
    const E = PISTAS[mapaSon] || PISTAS.desierto, s = n % 16, c = n >> 4, k = c & 3, v = c >> 2, B = E.b[k], sube = subida(), fin = sube > 0, corte = v % 4 === 3 && k === 0, may = B > 0, b = Math.abs(B) + sube * 2, L = E.l[(v & 1) * 4 % E.l.length + k], x = L[s];
    if (E.k[s] === 'x' && !corte) { tone(140, .13, 'sine', .2, 42, t, busM); } if (E.c[s] === 'x' && !corte && n > 31) { ruido(.1, .055, 0, t, busM, E.tam ? 900 : 1700); tone(E.tam ? 150 : 210, .07, 'triangle', .05, E.tam ? 90 : 140, t, busM); }
    if ((s % 2 === 0 || fin) && n > 15) ruido(s % 4 === 2 ? .06 : .025, s % 4 === 2 ? .024 : .013, 0, t, busM, 7500);
    if (E.g[s] !== '.') tone(hz(b + (E.g[s] === 'o' ? 12 : E.g[s] === '5' ? 7 : 0) - (b > 47 ? 12 : 0)), E.p * 1.7, E.bw || 'triangle', E.bw ? .035 : .12, null, t, busM, .006);
    if (E.a[s] === 'x' && n > 15) for (const q of [12, may ? 16 : 15, 19]) tone(hz(b + q), E.p * 1.3, 'triangle', .017, null, t, busM, .004);
    if (x !== null && n > 31) { const f = hz(57 + sube * 2 + x + (v % 4 === 3 ? 12 : 0)); tone(f, E.p * (E.lar || 1.6), E.w, E.vo, null, t, busM, .005); tone(f, E.p * 1.2, E.w, E.vo * .3, null, t + E.p * 3, busM, .005); if (E.w === 'sine') tone(f * 4, .05, 'sine', E.vo * .25, null, t, busM); }
    if (sube > 1) { if (s % 4 === 0 && E.k[s] !== 'x') tone(140, .11, 'sine', .15, 42, t, busM); if (s % 4 === 2) ruido(.09, .02, 0, t, busM, 6000); if (k === 3 && s > 11) ruido(.06, .025 + (s - 11) * .012, 0, t, busM, 1600); }
    return E.p * [1, .92, .86][sube]; },
  pelea(n, t) { // tambores y bajo tenso; sube de ánimo mientras avanza la pelea
    const s = n % 16, b = [40, 40, 43, 38][(n >> 4) & 3], v = n >> 6; if ([0, 3, 6, 8, 11, 14].includes(s)) tone(120, .14, 'sine', .22, 40, t, busM); if (s === 4 || s === 12) { ruido(.11, .06, 0, t, busM, 1700); tone(200, .08, 'triangle', .06, 120, t, busM); }
    if (s % 2 === 0) { tone(hz(b + (s === 6 ? 12 : s === 14 ? 7 : 0)), .17, 'sawtooth', .034, null, t, busM, .005); ruido(.025, .013, 0, t, busM, 7500); } if (s % 4 === 2) for (const q of [12, 15, 19]) tone(hz(b + q), .11, 'triangle', .02, null, t, busM);
    const m = ['0..0..3.5..3..0.', '7..7..8.7..5..3.', '0..0..3.5..7..a.', 'c..a..8.7...5...'][(n >> 4) & 3][s]; if (v && m !== '.') { const f = hz(64 + parseInt(m, 16) + (b === 43 ? 3 : b === 38 ? -2 : 0)); tone(f, .2, 'square', .024, null, t, busM, .004); tone(f / 2, .2, 'triangle', .05, null, t, busM, .004); } return .118; },
  duelo(n, t) { const s = n % 8; if (s === 0 || s === 1) tone(62, .5, 'sine', .3, 34, t, busM); if (s === 0) { tone(hz(38), 1.8, 'sawtooth', .02, null, t, busM, .3); tone(hz(45), 1.8, 'triangle', .035, null, t, busM, .3); } if (s % 2 === 0) tone(1700, .03, 'square', .012, null, t, busM); return .25; },
  menu(n, t) {
    const s = n % 8, bar = n >> 3, A = ACORDES[bar % 8], m = bar % 24 < 16 ? BOSSA[bar % 24][s] : 0;
    if (s === 0 || s === 4) tone(hz(A[0]), .55, 'triangle', .11, null, t, busM, .01); if (s === 3 || s === 7) tone(hz(A[0] + (s === 3 ? 7 : 0)), .3, 'triangle', .07, null, t, busM, .01);
    if ((bar % 2 ? [2, 5] : [0, 3, 6]).includes(s)) for (const k of A.slice(1)) tone(hz(k), .7, 'sine', .026, null, t + Math.random() * .012, busM, .012);
    if (m) { tone(hz(m), .85, 'sine', .07, null, t, busM, .006); tone(hz(m + 12), .3, 'sine', .022, null, t, busM); tone(hz(m) * 4, .07, 'sine', .012, null, t, busM); } // marimba
    ruido(.05, s % 2 ? .012 : .022, 0, t, busM, 7000); if (s === 3 || s === 6) tone(1150, .035, 'triangle', .02, null, t, busM); return n % 2 ? .25 : .31; // leve swing
  } };
setInterval(() => {
  $('oye').hidden = !cfg.music || suenaYa();
  if (!ac || ac.state !== 'running' || !music || !cfg.music || (race && race.paused)) { nextT = 0; return; }
  if (nextT < ac.currentTime) nextT = ac.currentTime + .06; while (nextT < ac.currentTime + .4) nextT += SON[music](step++, nextT);
}, 90);
// El navegador solo deja sonar tras un toque; en iPad y celular cuenta al soltar el dedo, no al apoyarlo.
let sonaba = false; const suenaYa = () => ac?.state === 'running';
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { sonaba = suenaYa(); }, true);
for (const n of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => { if (!suenaYa()) sound(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend().catch(() => {}); else ac?.resume().catch(() => {}); });

/* ---------- escena ---------- */
let R3; try { R3 = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, alpha: true }); } catch { $('ya').textContent = $('play').textContent = 'Tu navegador no puede mostrar 3D'; $('ya').style.fontSize = '20px'; throw new Error('sin WebGL'); }
R3.autoClear = false; R3.setClearColor(0, 0);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 300), world = new THREE.Group(), actors = new THREE.Group();
const sun = new THREE.DirectionalLight('#fff4e0', .72), hemi = new THREE.HemisphereLight('#ffffff', '#f3d2b4', .5); scene.add(sun, sun.target, hemi, world, actors);
scene.fog = new THREE.Fog('#fff', 70, 215); let W = 0, H = 0, sky, hatObj = [], chunks = [], obst = [], gates = [], zonaObj = [], tramoObj = [];
// Si el aparato no alcanza a dibujar fluido, baja un poco la nitidez antes que la velocidad
let nitidez = Math.min(devicePixelRatio || 1, 2), msM = 0, nM = 0;
function medir(s) { if (!race || race.paused || s > .25 || nitidez <= 1) { msM = nM = 0; return; } msM += s; if (++nM < 90) return; if (msM / nM > .024) { nitidez = Math.max(1, nitidez - .35); resize(); } msM = nM = 0; }
const resize = () => { W = innerWidth; H = innerHeight; R3.setPixelRatio(nitidez); R3.setSize(W, H, false); if (race) placeViews(); };
const thumbs = {};
const FOTOMAPA = {};
function fotosMapas() { // una foto real de cada mapa
  R3.setPixelRatio(1); R3.setSize(280, 160, false); R3.setScissorTest(false); R3.setViewport(0, 0, 280, 160); cam.clearViewOffset(); cam.fov = 56; cam.aspect = 1.75; let s0 = 1; while (momentoDe(s0) !== 'dia') s0++;
  for (const id in MAPAS) { const P = luces(id, 'dia'), R = rng(7), L = []; for (let i = 0; i < 4; i++) { const m = terreno(i, P, R, 1200, 3); world.add(m); L.push(m); } const O = geosObst(P); for (const [k, x, z] of [[1, -1, -30], [2, 1, -38], [3, 0, -52]]) { const m = new THREE.Mesh(O[k], MAT); m.position.set(x * LANE, 0, z); world.add(m); L.push(m); } cam.position.set(5.5, 7, -10); cam.lookAt(-1.5, 2.2, -45); cam.updateProjectionMatrix(); R3.clear(); paint(-1); FOTOMAPA[id] = $('cv').toDataURL('image/jpeg', .85); for (const m of L) { world.remove(m); m.traverse(o => o.geometry?.dispose()); } }
  R3.setScissorTest(true);
}
function makeThumbs() {
  const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .75), c = new THREE.PerspectiveCamera(30, 1.25, .1, 50); s.add(l, new THREE.HemisphereLight('#fff', '#f3d2b4', .5)); l.position.set(-3, 6, -6);
  R3.setPixelRatio(1); R3.setSize(200, 160, false);
  for (const id in ANIMALES) { const m = hacerAnimal(id, ANIMALES[id].c); m.sh.visible = false; s.add(m.root); const b = new THREE.Box3().setFromObject(m.root), o = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length(); c.position.copy(o).add(new THREE.Vector3(-.62, .32, -.85).normalize().multiplyScalar(r * 1.85)); c.lookAt(o); R3.clear(); R3.render(s, c); thumbs[id] = $('cv').toDataURL(); s.remove(m.root); }
  SOMBREROS.forEach((h, i) => { const m = mallaSombrero(i); s.add(m); c.position.set(-1.5, 1.5, -2.6); c.lookAt(0, .5, 0); R3.clear(); R3.render(s, c); h.img = $('cv').toDataURL(); s.remove(m); });
}
// Partículas: polvo, escombros y confeti
const NP = 260, bits = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.2), new THREE.MeshLambertMaterial({}), NP), bp = Array.from({ length: NP }, () => ({ l: 0 })); let bi = 0; bits.frustumCulled = false; scene.add(bits);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _k = new THREE.Color(); bits.setColorAt(0, _k);
function spray(n, x, y, z, col, pw = 6, fz = 0, tam = 1) { for (let i = 0; i < n; i++) { const b = bp[bi]; Object.assign(b, { x: x + (Math.random() - .5), y, z, vx: (Math.random() - .5) * pw, vy: Math.random() * pw, vz: fz + (Math.random() - .5) * pw, l: 1, s: (.5 + Math.random() * 1.2) * tam }); bits.setColorAt(bi, _k.set(Array.isArray(col) ? col[i % col.length] : col)); bi = (bi + 1) % NP; } bits.instanceColor.needsUpdate = true; }
function bitsStep(dt) { bp.forEach((b, i) => { if (b.l > 0) { b.l -= dt * 1.3; b.vy -= 14 * dt; b.x += b.vx * dt; b.y = Math.max(.08, b.y + b.vy * dt); b.z += b.vz * dt; } const s = Math.max(0, b.l) * (b.s || 0); _m.compose(_p.set(b.x || 0, b.y || 0, b.z || 0), _q.setFromEuler(_e.set(b.l * 9, b.l * 7, i)), _s.set(s, s, s)); bits.setMatrixAt(i, _m); }); bits.instanceMatrix.needsUpdate = true; }

// Rayas de velocidad alrededor de la cámara con el turbo, y lo que flota en el aire de cada mapa
const N_RAYA = 34, rayas = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, .035, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false }), N_RAYA), sR = Array.from({ length: N_RAYA }, () => { const a = Math.random() * 6.283, k = 3.6 + Math.random() * 6; return [Math.cos(a) * k * 1.25, Math.sin(a) * k + 1.5, Math.random() * 60, 3 + Math.random() * 6]; }); rayas.frustumCulled = false; rayas.visible = false; scene.add(rayas);
function pintarRayas(v, dt) {
  const r = v.r, k = calm ? 0 : r.st !== 'run' || r.dim ? 0 : r.boost ? .3 : r.imp || r.mec > 0 ? .2 : 0; v.rk = (v.rk || 0) + (k - (v.rk || 0)) * Math.min(1, dt * 7); rayas.visible = v.rk > .02; if (!rayas.visible) return; rayas.material.opacity = v.rk; rayas.material.color.set(r.fuego > 0 ? '#ffb25e' : race.map === 'blanco' && momentoDe(race.seed) === 'dia' ? '#9fb4ba' : '#ffffff');
  sR.forEach(([x, y, z, l], i) => { const q = (z - race.t * 95 % 60 + 120) % 60; _m.compose(_p.set(cam.position.x + x, Math.max(.15, cam.position.y - 3 + y), cam.position.z - 58 + (58 - q) - 1), _q.identity(), _s.set(1, 1, l * (.5 + v.rk))); rayas.setMatrixAt(i, _m); }); rayas.instanceMatrix.needsUpdate = true;
}
const N_AIRE = 110, aire = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.13), new THREE.MeshBasicMaterial({}), N_AIRE), sA = Array.from({ length: N_AIRE }, () => [Math.random(), Math.random(), Math.random(), .5 + Math.random()]); aire.frustumCulled = false; aire.setColorAt(0, _k); scene.add(aire); let relojA = 0;
function ponerAire(map) { const A = scene.A = AIRE[map] || AIRE.desierto; aire.count = A.n; for (let i = 0; i < A.n; i++) aire.setColorAt(i, _k.set(A.c[i % A.c.length])); aire.instanceColor.needsUpdate = true; }
function pintarAire() { // una caja de 34 x 13 x 46 que se repite alrededor de la cámara
  const A = scene.A; if (!A) return; const t = calm ? 0 : relojA, mod = (v, n) => (v % n + n) % n, c = cam.position, b = c.z - 21;
  for (let i = 0; i < A.n; i++) { const [a, h, z, s] = sA[i], x = mod(a * 34 + t * A.v[0] * s + Math.sin(t * .9 + i) * A.o - c.x, 34) - 17 + c.x, y = mod(h * 13 + t * A.v[1] * s, 13) + .1, q = mod(z * 46 + t * A.v[2] - b, 46) - 23 + b, e = A.s * s * Math.min(1, Math.hypot(q - c.z, x - c.x) / 7); _m.compose(_p.set(x, y, q), _q.setFromEuler(_e.set(t * 1.7 + i, t * 1.1 + i * 2, 0)), _s.set(e, e * .7, e)); aire.setMatrixAt(i, _m); } aire.instanceMatrix.needsUpdate = true;
}
function luces(map, mom) { // cambia cielo y luz sin rehacer el terreno
  const P = ambiente(map, mom); if (sky) { scene.remove(sky); sky.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); } scene.fog.color.set(P.fog); sun.color.set(P.luz[0]); hemi.groundColor.set(P.luz[1]); hemi.color.set(P.hemi); [sun.intensity, hemi.intensity] = P.int; scene.P = P; ponerAire(map); sky = cielo(P); scene.add(sky); return P;
}
function buildWorld(map, t, carriles = 3) { // t = pista o null (menú)
  for (const c of [...world.children]) { world.remove(c); c.traverse(o => o.geometry?.dispose()); }
  const P = luces(map, t ? momentoDe(t.seed) : 'dia'); obst = []; hatObj = []; gates = []; chunks = []; zonaObj = []; tramoObj = [];
  const total = t ? t.total : 1200, R = rng(t ? t.seed : 11);
  for (let i = -1; i <= Math.ceil(total / CH) + 2; i++) { const m = terreno(i, P, R, total, carriles, t?.tramos?.length ? t.tramos : null); world.add(m); chunks.push(m); }
  if (!t) return;
  const MV = elegirMoviles(map, t), O = geosObst(P); t.rows.forEach(r => { const all = r.c.join(''), full = O[all] && all.length === 3; r.m = []; (full ? [1] : [0, 1, 2]).forEach(k => { if (!r.c[k]) return; const mv = MV.get(r); if (mv?.k === k) { const g = hacerMovil(map, P, mv); g.position.set(laneX(k), 0, -r.z); Object.assign(g.userData, { r, k }); world.add(g); obst.push(g); return; } const m = new THREE.Mesh(O[full ? all : r.c[k]], MAT); m.position.set(laneX(k), 0, -r.z); m.frustumCulled = false; m.userData = { r, k: full ? -1 : k }; world.add(m); obst.push(m); }); });
  t.hats.forEach(h => { const g = sombreroEnPista(h.h); g.position.set(laneX(h.k), 0, -h.z); g.userData.it = h; world.add(g); hatObj.push(g); });
  zonaObj = t.zonas.map(q => { const g = mallaZona(q); g.userData.q = q; world.add(g); return g; });
  tramoObj = (t.tramos || []).map(q => { const g = mallaTramo(q, P, map); world.add(g); return g; });
  t.gates.forEach(z => { const g = hacerPuerta(); g.position.z = -z; world.add(g); gates.push(g); });
  const f = meta(); f.position.z = -t.total; f.frustumCulled = false; world.add(f); gates.push(f);
}

/* ---------- opciones de la carrera ---------- */
// Un solo filtro para lo guardado, lo elegido y lo que manda el anfitrión por la red.
const entero = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d;
const opciones = o => ({ map: o?.map === AZAR || Object.hasOwn(MAPAS, o?.map) ? o.map : 'desierto', hats: entero(o?.hats, 0, 3, 2), rift: entero(o?.rift, 0, 2, 1), fases: [3, 5, 7, 10].includes(o?.fases) ? o.fases : 7, ayuda: entero(o?.ayuda, 0, 1, 1), ia: entero(o?.ia, 0, 3, 1), dif: entero(o?.dif, 0, 2, 1), sorp: entero(o?.sorp, 0, 1, 1), forma: entero(o?.forma, 0, 1, 1), jefe: entero(o?.jefe, 0, 2, 1), vis: entero(o?.vis, 0, 1, 1), per: entero(o?.per, 0, 1, 1), leer: entero(o?.leer, 0, 2, 0), tipos: SOMBREROS.map((_, i) => Array.isArray(o?.tipos) && o.tipos[i] === 0 ? 0 : 1) });
const NIVELES = ['', 'fácil', 'media', 'difícil'], metaNivel = (k, n, d) => { const u = n > 1 ? k / (n - 1) : 0; return d === 0 ? 1 : d === 2 ? (u < .34 ? 2 : 3) : u < .3 ? 1 : u < .75 ? 2 : 3; }; // qué tan difícil toca en cada fase
/* ---------- pista y preguntas ---------- */
const TEMAS = [...new Set(PREGUNTAS.map(q => q[0]))].sort((a, b) => (b === 'Cultura general') - (a === 'Cultura general') || a.localeCompare(b, 'es'));
const misTemas = () => { const c = Array.isArray(cfg.cats) ? cfg.cats.filter(t => TEMAS.includes(t)) : []; return c.length ? c : TEMAS; };
// Reparte las fases entre los temas elegidos y deja para el final las preguntas que ya salieron hace poco.
// Cada corredor recibe su propia lista: nunca coincide con la de otro en la misma fase.
function elegirPreguntas(n = 1, mios = n, op = cfg) {
  const { fases: FASES, dif, vis } = opciones(op);
  let seen = load('vistas', []); if (!Array.isArray(seen)) seen = []; const age = i => { const k = seen.indexOf(i); return k < 0 ? 1e6 : k; };
  const T = [...misTemas()].sort(() => Math.random() - .5), pools = T.map(t => PREGUNTAS.map((_, i) => i).filter(i => PREGUNTAS[i][0] === t && (vis || !PREGUNTAS[i].tipo)).sort(() => Math.random() - .5).sort((a, b) => age(b) - age(a))), uso = {}, L = [];
  for (let c = 0; c < n; c++) { const own = []; for (let k = 0; k < FASES; k++) { const ok = pools[(k + c) % T.length].filter(i => !own.includes(i) && !L.some(o => o[k] === i)), quiero = metaNivel(k, FASES, dif), qv = vis && Math.random() < .3, ult = PREGUNTAS[own[k - 1]]?.tipo, precio = x => (uso[x] || 0) * 10 + (!!PREGUNTAS[x].tipo === qv ? 0 : 1.4) + (ult && PREGUNTAS[x].tipo === ult ? 1 : 0) + Math.abs(NIVEL_Q[x] - quiero) + (age(x) < 150 ? 1.5 : 0), i = ok.reduce((m, x) => precio(x) < precio(m) ? x : m); own.push(i); uso[i] = (uso[i] || 0) + 1; } L.push(own); }
  const nuevas = [...new Set(L.slice(0, mios).flat())]; save('vistas', [...nuevas, ...seen.filter(i => !nuevas.includes(i))].slice(0, 1600)); return L;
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
  const H = rng(seed + 5), hats = [], tipos = SOMBREROS.map((_, i) => i).filter(i => op.tipos[i] && (!solo || SOLOS.includes(i)));
  if (tipos.length) gz.forEach((g, f) => { const F = rows.filter(w => w.z < g && w.z > (gz[f - 1] || 0)); for (const n of PUESTOS[op.hats]) { if (!F[n + 1]) continue; const a = H() * 3 | 0, b = (a + 1 + (H() * 2 | 0)) % 3, u = H() * tipos.length | 0, v = (u + 1 + (H() * (tipos.length - 1) | 0)) % tipos.length, y = (F[n].z + F[n + 1].z) / 2; hats.push({ z: y, k: a, h: tipos[u] }, { z: y, k: b, h: tipos[v] }); } });
  const zonas = op.sorp ? ponerZonas(seed, op.map, rows, gz, hats) : [];
  return { seed, rows, hats, gates: gz, total: z + FINAL, mov: !!op.sorp, zonas, tramos: op.forma ? ponerTramos(seed, gz, zonas, L_QUIZ) : [] };
}
// Dos sorpresas del mapa por fase, siempre entre dos filas de obstáculos y nunca junto a un sombrero o una puerta
function ponerZonas(seed, map, rows, gz, hats) {
  const S = SORPRESAS[map], R = rng(seed + 303), L = []; if (!S || !S.n) return L;
  gz.forEach((g, f) => { const F = rows.filter(w => w.z < g && w.z > (gz[f - 1] || 0)), H = []; for (let i = f ? 0 : 1; i < F.length - 1; i++) if (!hats.some(h => h.z > F[i].z && h.z < F[i + 1].z)) H.push(i); for (let n = 0; n < 2 && H.length; n++) { const i = H.splice(R() * H.length | 0, 1)[0], a = F[i].z, b = F[i + 1].z, k = R() * (4 - S.n) | 0; L.push({ t: S.t, L: S.L, z: S.t === 'hongo' ? b - 10 : (a + b) / 2 - S.L / 2 + 1, ks: Array.from({ length: S.n }, (_, j) => k + j), c: ['#f4553f', '#2f7fd1', '#3fae5a', '#e0569b', '#7a5cc9', '#f5a21f'][R() * 6 | 0], d: R() < .5 ? -1 : 1 }); } });
  return L.sort((a, b) => a.z - b.z);
}
const orden = (seed, q, i = 0) => { const R = rng(seed + q * 101 + i * 7919), a = [0, 1, 2]; for (let k = 2; k; k--) { const j = R() * (k + 1) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };

const ordenQ = (r, q) => { const Q = pregunta(r, q); return esVF(Q) ? ordenVF(Q) : orden(race.seed, q, r.i); };
/* ---------- carrera ---------- */
let race = null, views = [];
// Con más de 4 corredores la salida es una parrilla: filas de 3, una por carril. g es el lugar en la fila de salida.
const FILA = 4.6, muchos = () => race.racers.length > 4;
function salida(n, i, g) { if (n <= 4) { const [x, l] = SALIDA[n - 1][i]; return [x, l, 0]; } g ??= i ? i <= 4 ? i - 1 : i : 4; return [laneX(g % 3), g % 3, (Math.ceil(n / 3) - 1 - (g / 3 | 0)) * FILA]; }
// En carreras con muchos, quienes van encimados se abren un poco hacia los lados
function abrirse(dt) {
  if (!muchos() || race.duelo) return; const R = race.racers.filter(r => r.st === 'run' && !r.dim);
  for (const r of R) { let e = 0; for (const q of R) if (q !== r && Math.abs(q.dist - r.dist) < 2.6 && Math.abs(q.x - r.x) < 1.3) { const d = r.x + r.off - q.x - q.off; if (Math.abs(d) < 1.5) e += (d || r.i - q.i) > 0 ? 1 : -1; } if (r.view) continue; r.off = clamp(r.off + (e ? clamp(e, -1, 1) * 2.4 : (r.off0 - r.off) * 1.5) * dt, -.95, .95); }
}
// Qué tan cargado está el poder, de 0 a 1
function cargaPoder(r) {
  const P = r.P, q = P.espT ? r.esp > 0 ? r.esp / P.espT : P.sapos ? r.nP / P.sapos : r.glo / P.meta : P.pie ? r.mec > 0 ? r.mec / P.mecT : r.nP / P.pie : P.ko ? r.tac / P.ko : P.zan ? r.gig / GIG_MAX : P.cada ? r.fan > 0 ? 1 : 1 - r.fanC / P.cada : P.carga ? r.car / P.carga : P.vuela ? r.vuel > 0 ? r.vuel / P.vuela : 1 - r.vuelC / P.esperaV : P.lazo ? 1 - r.lazC / P.lazo : P.oro ? r.oro.filter(h => !h.off && h.z > r.dist).length / Math.max(1, r.oro.length) : P.regresa ? (P.regresa - (r.relQ === r.qi ? r.relN : 0)) / P.regresa : P.dash ? 1 - r.ninC / P.dash : P.repele ? 1 - r.repC / 6 : P.iman ? r.est : P.apuesta ? r.apuQ === r.qi ? 1 : P.racha ? r.streak / 3 : 0 : 0;
  return Math.round(clamp(q, 0, 1) * 24) / 24;
}
// En Carrera por etapas no hay vidas (race.sinV): fallar solo quita velocidad. Lo que dependía de las vidas hace otra cosa.
const SIN_VIDAS = { 'Tu primer error de cada carrera no te quita vida.': 'Tu primer error de cada carrera no te frena.', 'Con 2 aciertos seguidos recuperas una vida.': 'Cada 2 aciertos seguidos, tu turbo dura 1.5 segundos más.', 'no te cuesta vida ni velocidad': 'no te frena', 'Empieza con una vida extra.': 'Siempre cae de pie: su primer error de cada carrera no la frena.', 'A mitad de la carrera recupera una vida.': 'A mitad de la carrera toma un turbo de 2.5 segundos.' };
const minus = t => t[0].toLowerCase() + t.slice(1), sinVida = t => { if (cfg.mode !== 'etapas' && cfg.mode !== 'evo') return t; for (const [a, b] of Object.entries(SIN_VIDAS)) t = t.replace(a, b).replace(minus(a), minus(b)); return t; };
const perdona = r => (r.P.segunda || 0) + (race.sinV ? (r.P.aguanta ? 1 : 0) + (r.a === 'gato' ? 1 : 0) : 0), T_RACHA = 1.5, premioRacha = r => Math.min(1.5, .5 * Math.max(0, r.streak - 3)); // sin fallar, cada turbo dura más
/* ---------- modo Evolución: empiezas de cría, juntas chispas, subes de nivel y evolucionas ---------- */
let AJ_EVO = .86, XP_BIEN = 22, XP_MAL = 20; const ETAPAS_EVO = ['Cría', 'Joven', 'Adulto', 'Legendario'], NIVEL_EVO = 10, etapaDe = n => n >= 10 ? 3 : n >= 7 ? 2 : n >= 4 ? 1 : 0;
const costoEvo = n => (10 + 3 * n) * FASES / 7 * AJ_EVO, metaLeg = r => Math.ceil(FASES * .8) - (r && FASES > 3 && r.ok && r.qi === r.ok ? 1 : 0), // aciertos que exige la forma legendaria
  TIRA = 5, VEL_NIVEL = .42; // chispas que pide cada nivel y velocidad que da
// Cada mejora es una puerta: te la quedas metiéndote en ella
const MEJORAS = [
  { n: 'Más velocidad', f: r => { r.P.base = (r.P.base || 0) + 1.6; } }, { n: 'Turbo más largo', f: r => { r.P.extra = (r.P.extra || 0) + 1.5; } },
  { n: 'Imán de chispas', u: 1, f: r => { r.iman2 = true; } }, { n: 'Doble salto', u: 1, f: r => { r.salta2 = true; } },
  { n: 'Romper rocas y troncos', u: 1, f: r => { r.P.rompe = 1; } }, { n: 'Perdona un choque por fase', u: 1, f: r => { r.P.regresa = 1; } },
  { n: 'Estelas más fuertes', u: 1, f: r => { r.P.caza = 1.35; } }, { n: 'Más chispas', u: 1, f: r => { r.doble = true; } } ];
function ponerChispas(t, seed) { // hileras que llevan al carril libre, y arcos sobre lo que se salta
  const R = rng(seed + 909), L = [], F = t.rows; F.forEach((w, i) => { const a = F[i - 1]?.z ?? w.z - 30; if (w.z - a > 60) return; const lib = [0, 1, 2].filter(k => !w.c[k]), k = lib.length ? lib[R() * lib.length | 0] : [0, 1, 2].find(k => w.c[k] === 1) ?? 1, arco = w.c[k] === 1;
    for (let u = 0; u < 5; u++) L.push(arco ? { z: w.z - 6 + u * 3, k, y: .9 + Math.sin((u + .5) / 5 * Math.PI) * 1.9 } : { z: w.z - 13 + u * 3.4, k, y: .9 }); });
  return L.filter(h => !t.gates.some(g => h.z > g - 60 && h.z < g + 12)).sort((a, b) => a.z - b.z);
}
function ganarXp(r, n) {
  if (!race.evo || r.niv >= NIVEL_EVO) return; r.xp += n * (r.doble ? 1.35 : 1);
  while (r.niv < NIVEL_EVO && r.xp >= costoEvo(r.niv)) { if (r.niv === NIVEL_EVO - 1 && r.ok < metaLeg(r)) { r.xp = costoEvo(r.niv); return; } r.xp -= costoEvo(r.niv); r.niv++; r.P.base = (r.P.base || 0) + VEL_NIVEL; const e = etapaDe(r.niv); if (e > r.eta) evolucionar(r, e); else { r.infT = race.t; if (r.view) { SFX.nivel(); r.view.sayQ = [`Nivel ${r.niv}`, 'sun', .7]; } } }
}
function tirarChispas(r, c = TIRA) { if (!race.evo || r.niv >= NIVEL_EVO) return; const n = Math.min(r.xp, c); if (n <= 0) return; r.xp -= n; spray(Math.min(24, n * 3 | 0), r.x + r.off, 1.4, pz(r), ['#5fe9ff', '#ffffff'], 9, -r.v * .3, 1.5); }
function evolucionar(r, e) {
  r.eta = e; r.evT = race.t; r.inv = Math.max(r.inv, 1.4); r.slow = 0; r.imp = Math.max(r.imp, 2); if (e < 3) r.mejP++; else { DONES[LEGENDARIOS[r.a].don].f(r); r.inv = Math.max(r.inv, 2.2); r.imp = Math.max(r.imp, 3); } if (simular.on) return; vestirEtapa(r.m, r.a, e); onda(r.x + r.off, pz(r), 2.6, e > 2 ? '#ffd23a' : r.c); spray(34, r.x + r.off, 1.4, pz(r), ['#ffffff', '#ffd23a', r.c], 11, -r.v); suena(r, SFX.evoluciona); voz(r, 'turbo');
  if (r.view) { destello(r.view, 'flash'); r.view.sayQ = null; say(r, e > 2 ? `¡${LEGENDARIOS[r.a].n}!` : `¡Evolucionaste a ${ETAPAS_EVO[e]}!`, 'sun', e > 2 ? 2.4 : 1.6); if (e > 2) r.view.sayQ = [DONES[LEGENDARIOS[r.a].don].c, 'sun', 1.4]; } decir(r, e > 2 ? '👑' : '✨', 1.6); if (e > 2) { for (const c of [LEGENDARIOS[r.a].luz, LEGENDARIOS[r.a].c]) spray(40, r.x + r.off, 1.6, pz(r), c, 14, -r.v, 1.6); onda(r.x + r.off, pz(r), 4, LEGENDARIOS[r.a].luz); }
}
function chispear(r, was) {
  const C = race.chi; while (r.ci < C.length && C[r.ci].z < was) r.ci++;
  for (let i = r.ci; i < C.length && C[i].z <= r.dist; i++) { const h = C[i]; if (Math.abs(r.x - laneX(h.k)) > (r.iman2 ? 4.2 : 1.35) || (!r.iman2 && Math.abs(r.y + .9 - h.y) > 1.7)) continue; ganarXp(r, 1); r.chN = (r.chN || 0) + 1; if (r.view) { h.off = true; r.cad = race.t - (r.cadT || 0) < .8 ? Math.min(12, r.cad + 1) : 0; r.cadT = race.t; tone(hz([72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98, 100][r.cad]), .09, 'triangle', .07); spray(2, laneX(h.k), h.y, -h.z - 1, ['#7df3ff', '#ffffff'], 4, -r.v); } }
}
// Al evolucionar se abren tres puertas con mejoras; se elige con el carril
function abrirMejora(r) {
  const g = race.gates[r.qi]; if (!r.mejP || r.help || r.gri || r.dim || g === undefined || g - L_QUIZ * 1.4 - r.dist < L_AYUDA + 15) return; const T = azar(MEJORAS.map((_, i) => i).filter(i => !(MEJORAS[i].u && r.mej.includes(i)) && !(r.a === 'conejo' && i === 3))).slice(0, 3); r.mejP--;
  r.help = { z: r.dist + L_AYUDA, Q: ['Evolucionaste', 'Elige tu mejora', ...T.map(i => MEJORAS[i].n)], or: [0, 1, 2], key: 'm' + r.mej.length + '-' + r.qi, goal: r.R() * 3 | 0, mej: T }; for (const w of race.rows) if (w.z > r.dist - 1 && w.z < r.help.z + 16) { r.hits.add(w); r.clr.add(w); }
}
function pintarChispas(d) {
  const C = race.chi; if (!C) return; if (!race.mChi) { race.mChi = new THREE.InstancedMesh(GEO_CHISPA, new THREE.MeshBasicMaterial({ color: '#5fe9ff', vertexColors: true }), 90); race.mChi.frustumCulled = false; actors.add(race.mChi); }
  let n = 0; for (const h of C) { if (h.off || h.z < d - 1 || h.z > d + 170) continue; if (n >= 90) break; _m.compose(_p.set(laneX(h.k), h.y + Math.sin(race.t * 4 + h.z) * .08, -h.z), _q.setFromEuler(_e.set(0, race.t * 3 + h.z, .15)), _s.set(1, 1, 1)); race.mChi.setMatrixAt(n++, _m); } race.mChi.count = n; race.mChi.instanceMatrix.needsUpdate = true;
}
// Suelta de la memoria gráfica lo que se usó en la carrera anterior; lo que se comparte vuelve a subir solo
function vaciar() { actors.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); actors.clear(); }
function startRace(o) { // o: {seed,q,map,players:[{kind,name,a,c,keys,peer}],id?}
  o = { ...o, ...opciones(o) }; const jefeOn = conJefe(o); if (o.map === AZAR) { const M = Object.keys(MAPAS); o.map = M[rng(o.seed + 77)() * M.length | 0]; } FASES = o.fases; L_QUIZ = 205 * LEER[o.leer]; L_AYUDA = 125 * LEER[o.leer]; PELEA.T = 12 * LEER[o.leer]; PELEA.lee = 2 * LEER[o.leer]; sound(); const t = o.pista || hacerPista(o.seed, o.players.length < 2, o); if (o.pista) FASES = t.gates.length; if (!simular.on) buildWorld(o.map, t); vaciar(); mapaSon = o.map; music = null; ponMusica('carrera');
  race = { ...o, ...t, jefeOn, evo: !!o.evo, chi: o.evo ? ponerChispas(t, o.seed) : null, sinV: !!o.sinV, rep: new Map(), traps: [], shots: [], ondas: [], toma: null, foto: null, fotoYa: !!o.tuto, pares: {}, piqueT: 4, t: -3.4, cd: 4, paused: false, over: false, racers: o.players.map((p, i) => {
    const m = hacerAnimal(p.a, p.c); actors.add(m.root);
    return { ...p, i, m, dist: salida(o.players.length, i, p.g)[2], x: salida(o.players.length, i, p.g)[0], lane: salida(o.players.length, i, p.g)[1], off: o.players.length > 4 ? p.kind === 'human' ? 0 : ((i * 2) % 5 - 2) * .16 : (i - (o.players.length - 1) / 2) * .4, res: [], paz: 0, y: 0, vy: 0, duck: 0, v: 0, boost: 0, slow: 0, inv: 0, lives: VIDAS, streak: 0, ok: 0, st: 'run', time: 0, qi: 0, ri: 0, hits: new Set(), clr: new Set(), hat: -1, hatT: 0, sup: 0, imp: 0, kb: 0, help: null, helpAt: -1, fx: [], fxn: 0, tr: [], tri: -1, est: 0, esq: new Set(), hq: {}, gri: null, dim: null, pase: -1, lean: 0, acc: IA[o.ia].a[i % 3], fuego: 0, pod: p.pod || null, P: fuerza(p.pod || {}, !!o.sinV), rob: 0, aguante: 0, sisT: -9, pide: null, k: p.k || 1, ac: 0, tac: p.tac || 0, gig: p.gig || 0, tacT: {}, gap: {}, ko: 0, fan: 0, vuel: 0, vuelC: 0, lazC: 5, enc: 0, oro: [], fanC: 4, car: 0, len: 0, cie: 0, rue: 0, ninC: 0, nk: 0, som: 0, repC: 6, xp: 0, niv: 1, eta: 0, mejP: 0, mej: [], ci: 0, evT: -9, Q: esToque(p.pod?.s, p.pod?.t), fu: comboDe(p.pod), fuN: 0, fuFin: 0, fuC: 0, fuK: 0, qN: 0, qT: 0, qV: 0, qF: 0, nP: 0, glo: 0, esp: 0, sapN: 0, mec: 0, mK: 0, misC: 0, segU: 0, relQ: -1, relN: 0, bir: -1, apuQ: -1, vioQ: -1, apD: -1, ecoN: 0, mord: -1, hieT: 0, zi: 0, zp: null, jd: null, jv: false, jat: null, jatT: 3, jc: 0, choq: 0, nH: 0, maxS: 0, gala: null, tinte: null, R: rng(o.seed + i * 77) };
  }) };
  if (race.per && (!simular.on || simular.per)) for (const q of race.racers) if (esBot(q)) { q.per = CARACTER[q.a]; q.pT = 6 + q.i * 1.7; q.pN = q.pR = q.pV = q.pJ = 0; }
  for (const q of race.racers) q.off0 = q.off; { const y = o.tuto || simular.on ? null : local()[0]; if (y) y.gala = misPremios(); for (const q of race.racers) if (q.kind === 'net' && q.deBot < 0) q.gala = okPremios(q.x0); for (const q of race.racers) if (q.per) q.gala = { e: '', s: q.per, f: '' }; for (const q of race.racers) q.fest = q.gala?.f || FESTEJO[q.a]; } if (!simular.on) bustos(race.racers);
  $('reglas').hidden = $('inicio').hidden = $('menu').hidden = $('end').hidden = $('pause').hidden = true; $('pauseB').hidden = !!o.tuto; $('hud').classList.toggle('tuto', !!o.tuto); makeViews(); document.activeElement?.blur();
  for (const q of race.racers) { q.glo = q.P.iniG || 0; q.A = RASGOS[q.a]; q.vm = VIDAS + (q.a === 'gato' && !race.sinV ? 1 : 0); q.lives = q.vm; if (q.P.listo) q.car = q.P.carga - 1; if (q.P.oro || q.P.pie) ponerOro(q); if (q.P.luz) ponerLuz(q); if (q.P.iniS) q.nP = q.P.iniS; if (race.evo) { q.esc = ESCALA_EVO[0]; if (!simular.on) vestirEtapa(q.m, q.a, 0); } if (race.eq && !simular.on) aroEq(q); if (q.pod) { if (!q.view || views.length > 1) { q.ins = insignia(q.pod.t, PODERES[q.pod.t].i); q.ins.scale.setScalar(.62); q.ins.position.y = q.m.head.position.y + 1; q.m.root.add(q.ins); } } }
}
function local() { return race.racers.filter(r => r.kind === 'human'); }
// Quienes cruzan a menos de T_EMPATE del primero están empatados: deciden aciertos, luego vidas, luego obstáculos esquivados.
function empatados() { const D = race.racers.filter(r => r.st === 'done'); if (!D.length) return []; const t0 = Math.min(...D.map(r => r.time)); return D.filter(r => r.time - t0 <= T_EMPATE); }
function ranking() {
  if (race.ordP) return race.ordP;
  const E = empatados(), key = r => E.includes(r) ? [0, -r.ok, -r.lives, -nEsq(r), r.time] : r.st === 'done' ? [1, r.time] : r.st === 'run' ? [2, -r.dist] : [3, -r.dist], K = new Map(race.racers.map(r => [r, key(r)]));
  return [...race.racers].sort((a, b) => { const x = K.get(a), y = K.get(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; });
}
const nEsq = r => typeof r.esq === 'number' ? r.esq : r.esq.size;

function act(r, a) {
  if (!r || r.kind === 'net' || race.paused || r.st !== 'run' || race.t < 0) return; const h = r.kind === 'human'; if (r.dim) { if (a < 2) contestar(r, a); return; }
  if (r.ko > 0) { forcejear(r); return; } if (a < 2) { if (r.P.ko) taclear(r, a ? 1 : -1); const l = clamp(r.lane + (a ? 1 : -1), 0, 2); if (l !== r.lane) { r.cl = race.t; r.cl0 = r.lane; r.lane = l; h && SFX.carril(); if (r.P.dash) correrse(r); if (r.Q) toqueCarril(r); } }
  else if (a === 2) { if (r.y < .01) { r.vy = r.sup ? SALTO_SUPER : SALTO * BRINCO[r.A.s - 1]; r.y = .02; r.duck = 0; r.dj = false; h && SFX.salto(); if (r.P.vuela && r.vuelC <= 0) { r.vuel = r.P.vuela; r.volo = true; r.gap = {}; h && tone(420, .5, 'sine', .08, 900); } else if (r.Q) toqueSalto(r); } else if ((r.a === 'conejo' || r.salta2) && !r.dj) { r.dj = true; mover(r.m, 'trompo'); r.vy = SALTO * .95; r.duck = 0; spray(6, r.x + r.off, r.y, pz(r), '#ffffff', 4); h && SFX.salto(); } else r.buf = .16; }
  else if (a === 4) usar(r); else if (a === 5) usar(r, true); else if (a === 6) activar(r);
  else { if (r.duck <= 0) h && SFX.agacha(); if (r.a === 'pinguino' && race.t - (r.desl ?? -9) > 6) { r.desl = race.t; r.imp = Math.max(r.imp, .9); dust(r, 8); avisa(r, '¡Barrigazo!', 'sun', .7); } r.duck = T_AGACHA; if (r.vuel > 0) { r.vuel = r.qF = 0; r.vuelC = r.P.esperaV; } if (r.y > .05) r.vy = Math.min(r.vy, -20); }
}
const pasa = (r, w) => r.a === 'raton' ? w.c.map(c => c === 2 ? 0 : c) : w.c; // al ratón no le estorban las barreras
function bot(r) {
  if (r.per && conducta(r)) return;
  const gp = race.gates[r.qi], lejosP = gp === undefined || gp - r.dist > 45;
  if (r.P.ko && lejosP && !r.boost && r.R() < .05) { const T = race.racers.find(q => q !== r && !amigo(r, q) && vivo(q) && !q.boost && Math.abs(q.dist - r.dist) < r.P.lejos && Math.abs(q.x + q.off - r.x - r.off) < 4.2 && race.t - (r.tacT[q.i] ?? -9) >= TAC_ESPERA); if (T) { const d = T.x + T.off > r.x + r.off ? 1 : -1, l = clamp(r.lane + d, 0, 2), w = race.rows[r.ri]; if (!(w && w.z > r.dist - 2 && w.z - r.dist < r.v * .8 && w.c[l])) { act(r, d > 0 ? 1 : 0); return; } } }
  if (r.P.sismo && r.y < .01 && race.t - r.sisT > 2.5 && r.R() < .02 && race.racers.some(q => q !== r && !amigo(r, q) && vivo(q) && Math.abs(q.dist - r.dist) < r.P.sismo)) act(r, 2);
  if (SOMBREROS[r.hat]?.use) { const near = race.racers.some(q => q !== r && q.st === 'run' && (r.hat !== MAGO ? q.dist > r.dist && q.dist < r.dist + 70 : q.dist < r.dist && q.dist > r.dist - 70)); if (r.R() < (near ? .012 : .0006)) act(r, 4); }
  if (r.gri) { if (r.pg !== r.gri) { r.pg = r.gri; r.goG = r.R() < .85; } if (r.goG && r.lane !== r.gri.k && r.R() < .08) act(r, r.gri.k > r.lane ? 1 : 0); return; }
  if (r.help) { if (r.lane !== r.help.goal && r.help.z - r.dist < 80 && r.R() < .08) act(r, r.help.goal > r.lane ? 1 : 0); return; }
  const g = race.gates[r.qi];
  if (g !== undefined && g - r.dist < L_QUIZ - r.R() * 60 - 25) { if (r.pq !== r.qi) { r.pq = r.qi; const x = tachada(r, r.qi), p = clamp((r.acc + (r.per ? PERSONAS[r.per].a : 0) + (simular.on ? 0 : [0, .05, 0, -.07][NIVEL_Q[race.q[r.i][r.qi]]] || 0)) * (r.hq[r.qi] ? .5 : 1), 0, .97), good = r.R() < (ambas(r, r.qi) ? 1 : x ? 1 - (1 - p) * .5 : p), or = ordenQ(r, r.qi), azarM = 1 + (r.R() * 2 | 0); r.goal = or.indexOf(good ? 0 : esVF(pregunta(r, r.qi)) ? 1 : x ? 3 - x : azarM); if (r.per === 'copion') copiarle(r); } if (r.lane !== r.goal && r.R() < .06) act(r, r.goal > r.lane ? 1 : 0); return; }
  const ec = race.traps.find(t => t.eco && t.src !== r && !amigo(t.src, r) && t.k === r.lane && t.z > r.dist && t.z - r.dist < r.v * .9); if (ec && r.R() < .035) { const w = race.rows[r.ri], l = azar([r.lane - 1, r.lane + 1].filter(k => k >= 0 && k < 3)).find(k => !(w && w.z > r.dist - 1 && w.z - r.dist < r.v * .9 && pasa(r, w)[k])); if (l !== undefined) { act(r, l > r.lane ? 1 : 0); return; } }
  const wo = race.rows[r.ri], od = r.oro.find(h => !h.off && h.z > r.dist && h.z < r.dist + 20); if (od && !(wo && wo.z > r.dist - 1 && wo.z < od.z)) { if (r.lane !== od.k && Math.abs(r.x - laneX(r.lane)) < .4) act(r, od.k > r.lane ? 1 : 0); return; }
  if (r.vuel > 0) return; if (r.P.vuela && r.vuelC <= 0 && r.y < .01 && wo && wo.z - r.dist > r.v * .36 && wo.z - r.dist < r.v * .6) { act(r, 2); return; }
  if (r.P.dash && r.ninC <= 0 && r.R() < .03 && Math.abs(r.x - laneX(r.lane)) < .4) { const l = azar([r.lane - 1, r.lane + 1].filter(k => k >= 0 && k < 3))[0]; if (!(wo && wo.z > r.dist - 1 && wo.z - r.dist < r.v * 1.1 && pasa(r, wo)[l])) { act(r, l > r.lane ? 1 : 0); return; } }
  const w = race.rows[r.ri], ht = race.hats.find(h => !h.off && h.z > r.dist && h.z < r.dist + 16);
  if (ht && !(w && w.z > r.dist - 1 && w.z < ht.z)) { if (r.ph !== ht) { r.ph = ht; r.wantHat = r.R() < .55 && r.hat < 0 && !r.pide && !r.P.sinHat; } if (r.wantHat && r.lane !== ht.k) { if (Math.abs(r.x - laneX(r.lane)) < .4) act(r, ht.k > r.lane ? 1 : 0); return; } }
  if (race.chi && r.R() < .035) { const h = race.chi[r.ci + 2]; if (h && h.k !== r.lane && h.z > r.dist && h.z < r.dist + 24 && !(w && w.z > r.dist && w.z - r.dist < r.v * 1.1 && w.c[h.k]) && Math.abs(r.x - laneX(r.lane)) < .4) { act(r, h.k > r.lane ? 1 : 0); return; } }
  const ja = r.jat; if (ja && ja.k === r.lane && ja.z - r.dist < r.v * .8 && r.y < .1) { if (r.jm !== ja) { r.jm = ja; r.jmal = r.R() < IA[race.ia].f * 1.5; } if (!r.jmal) { const l = azar([r.lane - 1, r.lane + 1].filter(k => k >= 0 && k < 3))[0]; act(r, l > r.lane ? 1 : 0); return; } }
  if (zonaBot(r, w)) return; if (r.P.luz && !(r.esp > 0) && r.R() < .05 && Math.abs(r.x - laneX(r.lane)) < .4) { const s = luzEn(r); if (s && s.k !== r.lane) { act(r, s.k > r.lane ? 1 : 0); return; } } if (!r.P.luz) seguir(r, w); if (r.a === 'pinguino' && race.t - (r.desl ?? -9) > 6 && r.y < .01 && r.R() < .02 && !(w && w.z > r.dist && w.z - r.dist < r.v * 1.2)) act(r, 3); if (!w || w.z < r.dist) return; const d = w.z - r.dist; if (r.fan > d / r.v + .1) return; if (d > r.v * .95) return;
  if (r.pr !== r.ri) { r.pr = r.ri; r.miss = r.R() < IA[race.ia].f * (r.per ? PERSONAS[r.per].f * (race.t < (r.eno || 0) ? 4 : 1) : 1) + (r.cie > 0 ? .5 : 0); } if (r.miss) return;
  const wc = pasa(r, w), c = wc[r.lane]; if (!c || r.mec > 1 || (r.esp > 1 && trono(r)) || r.fuFin - race.t > 1 && rompeFu(r) || (r.P.rompe >= c)) return; const free = [0, 1, 2].filter(k => !wc[k]).sort((a, b) => Math.abs(a - r.lane) - Math.abs(b - r.lane))[0] ?? (c === 3 ? [0, 1, 2].find(k => w.c[k] !== 3) : undefined);
  if (free !== undefined) { if (Math.abs(r.x - laneX(r.lane)) < .4) act(r, free > r.lane ? 1 : 0); } else if (c === 1 && d < r.v * .27) { if (r.y < .01) act(r, 2); } else if (c === 2 && d < r.v * .3 && r.duck <= 0) act(r, 3);
}
// La puerta se hace pedazos al atravesarla
function romperPuerta(r, z, col) { if (!cerca(r)) return; spray(r.view ? 30 : 10, r.x + r.off, 1.9, -z - 1.5, col, 12, -r.v * .85, 2.1); if (r.view) SFX.rompe(); }
/* en llamas */
function encender(r, dt) {
  const ya = r.fuego > 0; if (r.streak >= RACHA_FUEGO && !r.dim && (r.est >= 1 || (r.boost > 0 && race.t < (r.dobT || 0)))) r.fuego = T_FUEGO; else r.fuego = Math.max(0, r.fuego - dt); if (!r.fuego) return;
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
  const P = r.P; const k = Math.round((r.dist + 1) / TR); let far = 0, tope = 1;
  for (const q of race.racers) { if (q === r || q.dist < r.dist + (r.kind === 'bot' ? 15 : 3)) continue; const s = q.tr[k]; if (!s || race.t - s.t >= T_ESTELA) continue; const suya = Math.abs(s.x - r.x) < 1.2; if (!suya && !P.iman) continue; if (!far) tope = 0; tope = Math.max(tope, suya ? 1 : P.iman); far = Math.max(far, q.dist - r.dist); }
  if (far) { r.lejos = far; r.est = r.est > tope ? Math.max(tope, r.est - dt / .9) : Math.min(tope, r.est + dt / CARGA * (r.a === 'pez' ? 2 : 1) * (r.Q === 'iman' ? 1.6 : 1)); if ((r.tic = (r.tic || 0) - dt) <= 0) { r.tic = .16; spray(1, r.x + r.off, .5, pz(r) - 1, '#ffffff', 3, -r.v * .7); if (r.kind === 'human') tone(420 + r.est * 620, .05, 'sine', .035); } }
  else r.est = Math.max(0, r.est - dt / .9);
  return r.est * impulsoMax(r.lejos || 0) * (r.kind === 'bot' ? r.per === 'copion' ? Math.max(.8, IA[race.ia].e) : IA[race.ia].e : 1) * (r.P.caza || 1);
}
function dejarEstela(r) { const i = Math.floor((r.dist - 1) / TR); if (i < r.tri || i > r.tri + 9 || r.dim) r.tri = i; for (; r.tri < i; r.tri++) r.tr[r.tri + 1] = { x: r.x, t: race.t, f: r.fuego > 0, c: r.tinte }; }
const N_EST = 72, GEO_EST = new THREE.BoxGeometry(.28, .28, .28);
function pintarEstela(r) {
  if (!r.trM) { r.trM = new THREE.InstancedMesh(ESTELAS[r.gala?.e]?.g || GEO_EST, new THREE.MeshBasicMaterial({}), N_EST * 2); r.trC = new THREE.Color(r.c).lerp(new THREE.Color('#ffffff'), .25); r.trM.frustumCulled = false; actors.add(r.trM); }
  const yo = views.length === 1 ? views[0].r : null; for (let j = 0; j < N_EST; j++) { const i = r.tri - j, s = r.tr[i], a = s ? 1 - (race.t - s.t) / T_ESTELA : 0, z = Math.max(0, a) ** .5; for (const u of [0, 1]) { const fu = s?.f, dz = yo ? yo.dist - i * TR : 0, al = fu ? Math.abs(Math.sin(race.t * 9 + i * 2.3 + u)) : 0; r.trM.setColorAt(j * 2 + u, fu ? LUMBRE[(i + u + (race.t * 8 | 0)) % 3] : s?.c || (r.gala?.e ? ESTELAS[r.gala.e].f(_k, i, u, race.t) : r.trC)); const w = (i * 37 + u * 53) % 17 / 17 - .5, fig = !!ESTELAS[r.gala?.e]?.g, e = z * (dz > -4 ? clamp(1 - (dz + 4) / 9, 0, 1) * .8 : 1) * (u ? .7 : 1.1) * (fu ? Math.min(1.8, .5 + (race.t - s.t) * 1.6) : 1); _m.compose(_p.set(s ? s.x + r.off + w * .9 : 0, .28 + Math.sin(race.t * 4 + i + u * 2) * .1 + u * .25 + al * .45, -(i + u * .5) * TR), _q.setFromEuler(_e.set(0, fig ? Math.sin(race.t * 3 + i) * .7 : i, 0)), _s.set(e, e * (1 + al), e)); r.trM.setMatrixAt(j * 2 + u, _m); } }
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
  if (r.st === 'run') pasivas(r, dt); const ex = r.st === 'run' ? estela(r, dt) : 0, pas = (r.P.zan || 0) * r.gig + r.rob + (r.P.base || 0) + r.A.v + (r.fan > 0 ? r.P.fv || 0 : 0) + (r.acecha ? 1.3 : 0) + (r.vuel > 0 ? r.P.vv || 0 : 0) + (r.mec > 0 ? r.P.mv : 0) + (r.esp > 0 ? r.P.ev || 0 : 0) + (r.P.sapos ? r.nP * r.P.sv : r.P.embiste ? r.glo / 100 * r.P.sv : 0) + (r.Q ? velToque(r) : 0) + r.rue * .9 + (r.per ? PERSONAS[r.per].v + r.pV : 0), goal = r.st === 'done' ? (r.dist > race.total + 26 - filaMeta(r) ? 0 : 13) : r.slow ? V_LENTO : r.boost ? V_BOOST + ex * .6 + pas : ((r.imp ? V_HELICE : V_BASE) + ex + pas) * r.k * (r.enc > 0 || r.len > 0 ? .72 : 1);
  r.v += clamp(goal - r.v, -45 * dt, (r.boost ? 40 : 17) * ACEL[r.A.a - 1] * dt); const was = r.dist; r.dist += r.v * dt;
  if (r.hatT > 0 && (r.hatT -= dt) <= 0) r.hat = -1;
  if (r.kb > 0) { const k = Math.min(r.kb, 75 * dt); r.kb -= k; r.v = 5; r.dist = Math.max((race.gates[r.qi - 1] ?? 0) + 1, was - k); while (r.ri > 0 && race.rows[r.ri - 1]?.z > r.dist) r.ri--; }
  const hielo = r.zp?.t === 'hielo' && r.y < .05, dx = r.st === 'done' ? puesto(r) - r.off - r.x : laneX(r.lane) - r.x; r.x += dx * Math.min(1, dt * (r.st === 'done' ? 5 : hielo ? 4.6 : 14)); r.lean += (clamp(dx, -2, 2) - r.lean) * Math.min(1, dt * 14);
  if (r.vuel <= 0 && (r.y > 0 || r.vy > 0)) { r.vy -= GRAV * (race.sorp && race.map === 'espacio' && !r.sup ? .62 : 1) * (r.a === 'ptero' && r.vy < 0 && r.duck <= 0 ? .45 : 1) * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = r.vy = 0; dust(r, 4); if (r.volo) { r.volo = false; if (r.P.picada && r.st === 'run') sacudir(r, 12, .6, '¡En picada!'); } if (r.P.sismo && race.t - r.sisT > 2.5 && r.st === 'run') { r.sisT = race.t; sacudir(r, r.P.sismo, r.P.sismoT, '¡Terremoto!'); } if (r.buf) act(r, 2); } }
  if (r.st !== 'run') return; if (race.jefeOn) { stepJefe(r, dt, was); } if (race.sorp && !race.tuto) pisar(r, was); if (r.P.zan) aplastar(r);
  while (race.rows[r.ri] && race.rows[r.ri].z + .6 < was) { const w = race.rows[r.ri++]; if (!r.hits.has(w)) { r.esq.add(w); libre(r, w); } }
  const w = race.rows[r.ri];
  if (w && r.dist > w.z - .6 && !r.hits.has(w)) for (let k = 0; k < 3; k++) { const c = w.c[k]; if (!c || Math.abs(r.x - laneX(k)) > 1.25) continue; if (c === 1 ? r.y < .8 : c === 2 ? r.a !== 'raton' && r.duck <= 0 && r.y < 3 : r.y < 3.3) { if (!romper(r, w, k, c)) crash(r, w, k, c); break; } }
  for (const h of race.hats) if (r.dist >= h.z - .5 && was < h.z + .5 && !h.off && !(race.tuto && r.kind === 'bot') && r.hat < 0 && !r.pide && Math.abs(r.x - laneX(h.k)) < (r.a === 'jirafa' || r.P.iman || r.Q === 'iman' ? 4.2 : 1.3)) { if (!r.P.sinHat) pedir(r, h); else if (r.view && !r.dijo) { r.dijo = true; say(r, 'Sombreros: desde el nivel 3', '', 1.2); } }
  if (race.chi) { chispear(r, was); abrirMejora(r); }
  for (const h of r.oro) if (!h.off && r.dist >= h.z - .5 && was < h.z + .5 && Math.abs(r.x - laneX(h.k)) < (r.P.oroR || 1.3)) tomarOro(r, h);
  for (const t of race.traps) if (t.src !== r && !amigo(t.src, r) && !t.off && was < t.z && r.dist >= t.z && Math.abs(r.x - laneX(t.k)) < 1.4 && r.y < (t.eco ? 2 : .9)) { t.off = true; if (race.id) emitir(r, ['x', t.id]); spray(22, r.x, t.eco ? 1.2 : .4, -t.z, [t.eco ? PODERES.relojero.col : SOMBREROS[MAGO].c, '#ffffff'], 8, -8); t.eco ? golpear(r, '¡Chocaste con un eco!', .7) : golpear(r, '¡Caíste en una trampa!', 1.5); }
  if (r.gri && r.dist >= r.gri.z) { const g = r.gri; r.gri = null; if (Math.abs(r.x - laneX(g.k)) < 1.5) { entrar(r); return; } }
  ayuda(r); const g = race.gates[r.qi]; if (g !== undefined && r.dist >= g) answer(r);
  if (r.dist >= race.total) { r.st = 'done'; if (r.jd !== null && !r.jv) { r.jat = null; if (r.view && views.length < 2) ponMusica('carrera'); } r.time = race.t - (r.dist - race.total) / Math.max(1, r.v); r.boost = r.slow = r.enc = r.vuel = r.esp = r.fuFin = 0; voz(r, 'fin'); if (r.kind === 'human') { SFX.meta(); spray(50, r.x, 3, -r.dist - 6, COLORES, 9); } }
}
const pz = r => -r.dist;
/* ---------- repetición de la mejor jugada ---------- */
// Guarda los últimos 5 segundos de todos los corredores; cada momento bueno compite por ser la jugada de la carrera.
const CINTA = 100, conRepe = () => !!cfg.repe && !race.id && !race.evo && !race.tuto && !simular.on, NUMT = ['', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
function jugada(r, n, p, q) { if (!conRepe() || r.kind !== 'human' || race.t < 1) return; p += r.dist / race.total * .8; if (p <= (race.mejor?.p || 0)) return; race.mejor = { p, n, i: r.i, q: q?.i ?? -1, t: race.t, fin: race.t + 1.15 }; }
function grabar(dt) {
  if (!conRepe() || race.eqFin) return; if ((race.cT = (race.cT || 0) - dt) > 0) return; race.cT = .045; const C = race.cinta ||= []; C.push({ t: race.t, R: race.racers.map(r => ({ x: r.x + r.off, y: r.y, d: r.dist, k: r.duck, v: r.v, vy: r.vy, b: r.boost, s: r.st, o: r.ko > 0 ? r.plano ? 2 : 1 : 0, h: r.hat, e: r.esc ?? 1, l: r.lean, f: r.fuego > 0, m: r.dim ? 1 : 0, g: r.m.gs ? [r.m.gs.k, r.m.gs.t] : null })) }); if (C.length > CINTA) C.shift();
  const M = race.mejor; if (M && !M.C && race.t >= M.fin) M.C = C.filter(c => c.t > M.t - 2.3);
  for (const r of local()) { if (r.st !== 'run' || r.dim) { r.reb = null; continue; } const A = race.racers.filter(q => q !== r && q.st === 'run' && !q.dim), S = new Set(A.filter(q => q.dist > r.dist).map(q => q.i)); if (r.reb && r.pase !== r.qi - 1) for (const i of r.reb) if (!S.has(i) && race.racers[i].st === 'run' && !(race.racers[i].ko > 0)) (r.rebs ||= []).push([race.t, i]); r.reb = S; const L = r.rebs = (r.rebs || []).filter(q => race.t - q[0] < 1.6), n = new Set(L.map(q => q[1])).size; if (n) jugada(r, n > 1 ? `¡Rebasaste a ${NUMT[n] || n} de un jalón!` : `Rebasaste a ${race.racers[L[L.length - 1][1]].name}`, n * 1.3 + (S.size ? 0 : .9), race.racers[L[L.length - 1][1]]); }
}
let finRepe = null; const hayRepe = () => !!race && conRepe() && race.mejor?.C?.length > 12;
function repetir(fin) {
  const M = race.mejor, C = M.C; finRepe = fin; race.repe = { M, C, t: C[0].t, t1: C[C.length - 1].t, k: 0 }; document.body.classList.add('repite'); $('hud').hidden = true; $('repe').hidden = false; $('repeN').textContent = local().length > 1 ? `${race.racers[M.i].name}: ${M.n[0] === '¡' ? M.n : minus(M.n)}` : M.n; ponMusica('duelo'); tone(900, .5, 'sawtooth', .05, 120); if (race.jefe3) race.jefe3.g.visible = false; for (const r of race.racers) { r.gsR = r.m.gs; if (r.mkM) r.mkM.visible = false; if (r.glM) r.glM.m.visible = r.glM.p.visible = false; if (r.ins) r.ins.visible = false; if (r.hieM) r.hieM.visible = false; }
  const s = document.activeElement; s?.blur?.();
}
function cuadroRepe(dt) {
  const P = race.repe, { C, M } = P; P.t += dt * .52; if (P.t >= P.t1) { cortarRepe(); return; } while (P.k < C.length - 2 && C[P.k + 1].t <= P.t) P.k++; const A = C[P.k], B = C[P.k + 1], u = clamp((P.t - A.t) / Math.max(.001, B.t - A.t), 0, 1), L = (a, b) => a + (b - a) * u, S = A.R.map((a, i) => { const b = B.R[i]; return { ...a, x: L(a.x, b.x), y: L(a.y, b.y), d: L(a.d, b.d), v: a.v, l: L(a.l, b.l) }; }), yo = S[M.i], ot = S[M.q];
  race.racers.forEach((r, i) => { const s = S[i], m = r.m; ponerSombrero(m, r.a, s.h); m.gs = s.g ? { k: s.g[0], t: s.g[1] + (P.t - A.t), d: DURA[s.g[0]] } : null; animar(m, { v: s.v, y: s.y, vy: s.vy, duck: s.k, st: 'run', inv: 0, lean: s.l, boost: s.b, imp: 0, slow: 0 }, dt * .52); m.root.scale.setScalar(s.e); m.root.position.set(s.x, 0, -s.d); m.root.visible = !s.m && s.s !== 'out' && Math.abs(s.d - yo.d) < 60; m.mat.opacity = 1; if (s.o === 2) { m.body.scale.y *= .2; m.body.scale.x *= 1.4; } else if (s.o) { m.body.rotation.z = 1.5; m.body.position.y = .45; } if (r.trM) r.trM.visible = false; if (r.flM) r.flM.visible = s.f; if (s.b > 0 && Math.random() < dt * 40) spray(1, s.x, .2, -s.d + .8, [scene.P.dash, '#ffffff'], 4, 3); });
  const w = (P.t - C[0].t) / (P.t1 - C[0].t), a = -1.05 + w * 1.25, n = W < H ? 1.35 : 1, l = 8.6 * n - Math.sin(w * Math.PI) * 1.6, f = P.f = (P.f ?? yo.x) + (yo.x * .75 + (ot && Math.abs(ot.d - yo.d) < 12 ? ot.x * .25 : 0) - (P.f ?? yo.x)) * Math.min(1, dt * 6), z = -yo.d; 
  for (const c of chunks) { const q = c.userData.i * CH; c.visible = q + CH > yo.d - 130 && q < yo.d + 40; } for (const m of obst) { const o = m.userData; m.visible = o.r.z > yo.d - 90 && o.r.z < yo.d + 30 && Math.abs(-o.r.z - (z - Math.cos(a) * l)) > 3 && !race.racers[M.i].hits.has(o.r); } for (const t of race.traps) t.m.visible = false; for (const g of hatObj) g.visible = false; for (const g of gates) g.visible = -g.position.z > yo.d - .5 && -g.position.z < yo.d + 5; for (const g of tramoObj) { const q = g.userData.q; g.visible = q.z + q.L > yo.d - 60 && q.z < yo.d + 40; } for (const g of zonaObj) g.visible = Math.abs(-g.position.z - yo.d) < 90; for (const v of views) { v.hg.visible = v.gg.visible = false; if (v.mira3) v.mira3.visible = false; if (v.pr) v.pr.g.visible = false; } for (const o of race.ondas) o.m.visible = false; if (race.mChi) race.mChi.visible = false;
  if (M.jf && race.jefe3) { const J = race.jefe3, k = clamp((P.t - M.t) / .9, 0, 1); J.g.visible = true; J.f(P.t * 1.25, 1 - k * .5); J.g.position.set(-1, 0, z + 11 + k * 9); J.cuerpo.rotation.x = k * 1.3; }
  bitsStep(dt * .6); cam.clearViewOffset(); cam.aspect = W / H; cam.fov = 48; cam.position.set(clamp(f + Math.sin(a) * l, -4.6, 4.6), 1.5 + w * .9, z - Math.cos(a) * l); cam.lookAt(f, 1.35 + yo.y * .5, z); cam.updateProjectionMatrix(); R3.setViewport(0, 0, W, H); R3.setScissor(0, 0, W, H); rayas.visible = false; paint(-1);
}
function cortarRepe() { if (!race?.repe) return; race.repe = null; if (race.jefe3) race.jefe3.g.visible = false; document.body.classList.remove('repite'); $('repe').hidden = true; $('hud').hidden = false; for (const r of race.racers) { r.m.gs = r.gsR; r.m.root.visible = true; } ponMusica('menu'); const f = finRepe; finRepe = null; f?.(); }
/* ---------- jefes: en las últimas fases te persigue un gigante. Acertar lo aleja, fallar lo acerca ---------- */
// r.jd: metros que te separan de él (null = todavía no sale). Cada corredor trae su propia persecución; los NPC la llevan sin dibujarse.
const JD0 = 26, JDMAX = 42, iniJefe = () => FASES - (FASES > 5 ? 4 : 3), conJefe = o => !o.tuto && !o.sinJ && o.jefe > 0 && (o.jefe > 1 || rng(o.seed + 505)() < .5);
const jefeN = () => JEFES[race.map], elJefe = m => m ? `${jefeN().el[0].toUpperCase() + jefeN().el.slice(1)} ${jefeN().n}` : `${jefeN().el} ${jefeN().n}`, alJefe = () => jefeN().el === 'el' ? `al ${jefeN().n}` : `a la ${jefeN().n}`;
function rugir(k = 1) { // varias voces desafinadas, de grave a más grave, con aire encima
  if (!ac || !cfg.sound) return; const [a, b] = jefeN().voz, t = ac.currentTime; for (const [m, v, w] of [[1, .15, 'sawtooth'], [1.06, .12, 'sawtooth'], [.5, .2, 'square'], [2.12, .035, 'sawtooth']]) tone(a * m * k, 1.5, w, v, b * m * k, t, busS, .07); ruido(1.3, .2, 520, t); ruido(.9, .035, 0, t + .1, busS, 2400); tone(34, 1.6, 'sine', .3, 24, t, busS, .05);
}
const latir = c => { tone(56, .13, 'sine', .3 * c, 34); if (ac) tone(50, .15, 'sine', .22 * c, 30, ac.currentTime + .19); }, suelta = (r, L, s) => { if (r.view && !race.tuto) decir(r, una(Math.random, L), s); };
// Con un jefe cerca se va la luz
let luzBaja = false; const enPenumbra = (k, f, frente) => { const a = sun.intensity, b = hemi.intensity, c = scene.fog.color.clone(); luzBaja = !!frente; sun.intensity *= 1 - (frente ? -.3 : .3) * k; hemi.intensity *= 1 - .48 * k; scene.fog.color.multiplyScalar(1 - .5 * k); f(); luzBaja = false; sun.intensity = a; hemi.intensity = b; scene.fog.color.copy(c); };
function toma3(r, k, d) { const v = r.view; if (!v) return; v.jt = { k, t: 0, d: calm ? Math.min(d, 1.3) : d }; }
function stepJefe(r, dt, was) {
  if (!race.jefeOn || r.jv) return; const z0 = race.gates[iniJefe()] + 6;
  if (r.jd === null) { if (r.dist < z0 || r.qi <= iniJefe()) return; r.jd = JD0; r.jatT = 3.4; r.inv = Math.max(r.inv, 2.6); if (r.view) { toma3(r, 'intro', views.length > 1 || race.id ? 1.5 : 2.4); r.view.sayQ = null; say(r, `¡${jefeN().n}!`, 'red', 2.2); r.view.sayQ = ['Acierta para alejarlo', 'sun', 1.5]; rugir(); vibra([80, 40, 120]); if (views.length < 2) ponMusica('pelea'); } return; }
  r.jd = Math.max(0, r.jd - .65 * dt); if (r.jd <= 0) { if (alFrente(r)) r.jd = 4; else atrapar(r); }
  const a = r.jat; if (a) { a.t += dt; if (was < a.z && r.dist >= a.z) { r.jat = null; const da = Math.abs(r.x - laneX(a.k)) < 1.35 && r.y < 1.5; if (r.view) { spray(20, laneX(a.k), .6, -a.z, jefeN().c, 9, -r.v * .5, 1.5); tone(110, .22, 'triangle', .2, 45); r.shake = Math.max(r.shake || 0, .16); } if (da && !r.boost && !r.inv && !(r.fan > 0) && !(r.som > 0) && !(r.mec > 0) && !(r.esp > 0) && !aguanta(r)) { r.jd -= 6; r.v = Math.min(r.v, 14); r.slow = Math.max(r.slow, .5 * (1 - defensa(r))); r.inv = .9; voz(r, 'dano'); mover(r.m, 'rebote'); avisa(r, '¡Te dio!', 'red', .8); if (r.view) { SFX.golpe(); destello(r.view, 'rojo'); vibra(60); } } else if (!da) { r.jesq = (r.jesq || 0) + 1; if (r.view) SFX.viento(); } } return; }
  if ((r.jatT -= dt) > 0 || r.help || r.ko > 0) return; // busca un hueco entre dos filas para lanzar algo
  const F = race.rows, v = Math.max(22, r.v); for (let i = r.ri; i < F.length - 1 && F[i].z < r.dist + v * 2.4; i++) { const z = (F[i].z + F[i + 1].z) / 2; if (z < r.dist + v * 1.15 || F[i + 1].z - F[i].z < 24 || F[i + 1].z - F[i].z > 60 || race.zonas.some(q => q.z - 7 < z && q.z + q.L + 7 > z) || race.hats.some(q => !q.off && Math.abs(q.z - z) < 5)) continue; r.jat = { z, k: r.R() < .6 ? r.lane : r.R() * 3 | 0, t: 0, z0: r.dist }; r.jatT = 3 + r.R() * 1.6; if (r.view) { r.view.jq = race.t; tone(700, .13, 'square', .05, 420); if (!r.jdijo) { r.jdijo = true; say(r, jefeN().t, 'red', 1); } } return; }
  r.jatT = .5;
}
// Es un solo jefe y viene por detrás: no puede morder a quien va delante de todas las personas, y a quien rebasa sí se lo lleva
const persona = q => q.kind === 'human' || (q.kind === 'net' && !esBot(q)), alFrente = r => { if (r.kind !== 'bot') return false; const P = race.racers.filter(q => persona(q) && q.st === 'run' && !q.dim); return P.length > 0 && P.every(q => q.dist < r.dist + 3); }, colaJefe = jd => 4.1 + jd * .62;
function cazar() {
  if (!race.jefeOn || race.duelo || race.racers.some(q => q.pre)) return;
  for (const h of race.racers) {
    if (!persona(h) || h.st !== 'run' || h.dim) continue; const jd = h.kind === 'net' ? h.jdN ?? -1 : h.jv ? -1 : h.jd ?? -1; if (jd < 0 || h.view?.jt || race.t - (h.jIni ??= race.t) < .7 || race.t < (h.jPaz || 0)) continue;
    const B = h.dist - colaJefe(jd); let p = null; for (const q of race.racers) if (q.kind === 'bot' && vivo(q) && !q.boost && q.dist < h.dist - 3 && q.dist < B + 2 && q.dist > B - 110 && race.t - (q.jcT ?? -99) > 18 && (!p || q.dist > p.dist)) p = q;
    if (p) { atrapar(p); h.jPaz = race.t + 5.5; if (h.kind !== 'net') h.jd = Math.min(JDMAX, h.jd + 4); return; }
  }
}
function atrapar(r) {
  if (r.jd !== null) r.jd = 19; r.jc = (r.jc || 0) + 1; r.jcT = race.t; if (r.boost || r.mec > 0 || r.esp > 0) return; r.v = 4; r.slow = Math.max(r.slow, 1.7); r.imp = 0; r.inv = Math.max(r.inv, 2.8); r.jat = null; voz(r, 'dano'); tirarChispas(r); avisa(r, `¡${elJefe(1)} te ${COME[race.map].v}!`, 'red', 2);
  if (r.view) { toma3(r, 'atrapa', views.length > 1 || race.id ? 2.2 : 2.9); destello(r.view, 'rojo'); rugir(1.3); vibra([120, 60, 120]); } emitir(r, ['j']);
}
// r.pre = { t, d, e }: la captura que se está viendo. finPresa la cierra
function finPresa(r) { r.pre = null; if (r.st === 'run' && (r.view || cerca(r))) decir(r, una(Math.random, ATRAPADOS), 2); }
const presaDe = v => { const r = v.r; if (v.jt) return v.jt.k === 'atrapa' && r.pre ? r : null; if (r.st !== 'run' || r.dim) return null; let p = null; for (const q of race.racers) if (q.pre && q !== r && q.st === 'run' && Math.abs(q.dist - r.dist) < 150 && (!p || q.pre.t < p.pre.t)) p = q; return p; };
const RUIDOS = { muerde: () => { tone(150, .2, 'sawtooth', .16, 45); ruido(.16, .3, 1400); }, masca: () => { tone(95, .1, 'square', .08, 60); ruido(.1, .22, 2200); }, tritura: () => { tone(70, .3, 'sawtooth', .13, 95); ruido(.3, .2, 0, 0, busS, 1500); }, agarra: () => { tone(260, .16, 'triangle', .16, 80); ruido(.12, .14, 800); }, golpe: () => { tone(72, .4, 'sine', .45, 26); ruido(.3, .38, 420); }, congela: () => { for (const [i, f] of [1400, 1900, 2500].entries()) tone(f, .22, 'triangle', .06, f * 1.3, ac.currentTime + i * .05); }, rompe: () => { tone(2100, .15, 'triangle', .09, 500); ruido(.28, .25, 0, 0, busS, 2600); }, pica: () => { tone(900, .16, 'sawtooth', .1, 120); }, flota: () => { tone(220, .5, 'sine', .14, 520); }, hunde: () => { tone(160, .7, 'sine', .28, 34); ruido(.6, .16, 300); }, escupe: () => { tone(170, .22, 'triangle', .18, 620); ruido(.2, .18, 1800); }, cae: () => { tone(130, .16, 'sine', .22, 50); ruido(.1, .12, 700); } };
function comer(v, q) { // dibuja la captura de q para esta vista
  const J = race.jefe3, P = q.pre, u = clamp(q === v.r && v.jt ? v.jt.t / v.jt.d : P.t / P.d, 0, 1), m = q.m, R = m.root, x = q.x + q.off, z = pz(q), e = P.e ?? 0; q.gl = null; if (!P.g) P.g = { s: R.scale.clone(), sh: m.sh.visible, ve: R.visible };
  const o = capturar(J, u, race.t * 1.25 + u * 2, x, z), [a, b, c] = o.p; R.position.set(x + a + (o.tiembla && !calm ? Math.sin(u * 190) * .07 : 0), b, z + c); R.rotation.set(...(o.r || [0, 0, 0])); if (o.s) R.scale.set(P.g.s.x * o.s[0], P.g.s.y * o.s[1], P.g.s.z * o.s[2]); m.sh.visible = b < .2 && b > -.2; m.mat.opacity = 1; R.visible = o.ve === undefined ? true : !!o.ve;
  if (u > e) { for (const [k, n] of COME[race.map].ev) if (k > e && k <= u) { if (ac && cfg.sound) RUIDOS[n](); const col = n === 'congela' || n === 'rompe' ? ['#dff6ff', '#9fdcff', '#ffffff'] : n === 'tritura' ? ['#ffd23f', '#ff8a2a', q.c] : n === 'cae' ? [scene.P.dash] : [...jefeN().c, q.c]; spray(n === 'golpe' || n === 'rompe' ? 24 : 12, x + a, Math.max(.4, b + .8), z + c, col, n === 'golpe' ? 11 : 7); if (q === v.r && n === 'golpe') { vibra(70); } } P.e = u; }
}
function soltarPresas() { for (const q of race?.racers || []) if (q.pre?.g) { const g = q.pre.g, R = q.m.root; R.scale.copy(g.s); R.rotation.set(0, 0, 0); R.position.set(q.x + q.off, 0, pz(q)); q.m.sh.visible = g.sh; R.visible = g.ve; q.pre.g = null; } }
function huirJefe(r, ok) { // al cruzar una puerta con el jefe detrás
  if (r.jd === null || r.jv || !race.jefeOn) return; r.jd = clamp(r.jd + (ok ? 14 : -14), 0, JDMAX);
  if (ok && r.qi >= FASES) { r.jv = true; r.jat = null; r.boost += 1.5; r.inv = Math.max(r.inv, 2.2); ganarXp(r, 10); if (r.view) { toma3(r, 'vence', 2); r.view.sayQ = null; say(r, `¡Venciste ${alJefe()}!`, 'sun', 2.2); rugir(.6); SFX.meta(); vibra([40, 40, 40, 40, 160]); if (views.length < 2) ponMusica('carrera'); jugada(r, `¡Venciste ${alJefe()}!`, 6); if (race.mejor?.n.startsWith('¡Venciste')) race.mejor.jf = 1; } }
  else if (r.view && r.jd > 0) r.view.sayQ = [ok ? `¡${elJefe(1)} se aleja!` : `¡${elJefe(1)} se acerca!`, ok ? 'sun' : 'red', 1];
}
// Lo que se ve: el jefe solo aparece en la cámara de frente y en el espejo de atrás
const Z_ESPEJO = 5.5;
function ponerJefe(v, dt) { // coloca al jefe para esta vista; devuelve si está activo
  const r = v.r, c = v.cap = presaDe(v); if (!race.jefeOn || !c && (r.jd === null || (r.jv && v.jt?.k !== 'vence') || r.st !== 'run' && v.jt?.k !== 'vence')) return false; race.jefe3 ||= (() => { const J = hacerJefe(race.map); J.g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); actors.add(J.g); return J; })();
  const J = race.jefe3, T = v.jt; if (c) { if (r.jd !== null) v.jdv = r.jd + 14; comer(v, c); return true; } if (J.ex) J.ex.visible = false; v.jdv = v.jdv === undefined ? r.jd + 30 : v.jdv + (r.jd - v.jdv) * Math.min(1, dt * 3.2); let d = 1.5 + v.jdv * .62, q = Math.max(0, 1 - (race.t - (v.jq ?? -9)) / .7), rx = 0, y = 0, e = 1;
  if (T) { const u = Math.min(1, T.t / T.d); if (T.k === 'intro') { d = 30 - 20 * (1 - (1 - u) ** 2); q = clamp((u - .42) * 6, 0, 1) * (1 - clamp((u - .9) * 6, 0, 1) * .5); if (u > .42 && !T.gr) { T.gr = 1; rugir(1.15); } } else { d = 13 + u * 14; rx = Math.min(1, u * 1.7) * 1.35; y = Math.sin(Math.min(1, u * 1.7) * Math.PI) * 2.5; q = 1; } }
  J.f(race.t * 1.25, clamp(q, 0, 1)); J.g.position.set(clamp(r.x * .4, -1.2, 1.2), y, pz(r) + 2.6 + d); J.cuerpo.rotation.x = rx; J.g.scale.setScalar(e); return true;
}
function camJefe(v) { // de frente: tú corriendo y el jefe detrás
  const r = v.r, T = v.jt, u = Math.min(1, T.t / T.d), asp = v.w / v.h, n = asp < .95 ? 1.35 : 1, x = r.x + r.off, l = (T.k === 'atrapa' ? 12 : 7.8) * n, s = !calm && T.k === 'intro' && u > .42 && u < .7 ? Math.sin(T.t * 71) * .05 : 0; cam.clearViewOffset(); cam.aspect = asp; cam.fov = 52; cam.position.set(x * .6 + (T.k === 'vence' ? 3.4 : -4) * .85 + s, (T.k === 'vence' ? 1.7 : T.k === 'atrapa' ? 2.4 : .95) + s, pz(r) - l); cam.lookAt(x * .5 + (T.k === 'vence' ? -.6 : .8), T.k === 'vence' ? 3.9 : T.k === 'atrapa' ? 4.7 : 5.1, pz(r) + 6); cam.updateProjectionMatrix();
}
function verProyectil(v) {
  const r = v.r, a = r.jat; if (!v.pr && a) { v.pr = proyectil(race.map); actors.add(v.pr.g); } for (const w of views) if (w.pr) w.pr.g.visible = w === v && !!a && race.jefeOn && r.st === 'run'; if (!a || !v.pr) return; const P = v.pr, u = clamp((r.dist - a.z0) / Math.max(1, a.z - a.z0 - 7), 0, 1), k = 1 - u;
  P.g.position.set(laneX(a.k), 0, -a.z); const b = calm ? 1 : .86 + Math.abs(Math.sin(race.t * 11)) * .22; P.a.scale.set(b, b * 1.5, 1); P.d.scale.set(u, u * 1.5, 1); P.m.position.set(0, .7 + k * 4 + Math.sin(k * Math.PI) * 9, k * 34); P.m.rotation.set(race.t * 7, 0, race.t * 5); P.m.scale.setScalar(1 + k * .4);
}
// Espejo: una segunda cámara mira hacia atrás en un recuadro
function espejoJefe(v) {
  const r = v.r, E = v.ret, R = v.retR; if (!R) return; const x = v.x + R[0], y = H - v.y - R[1] - R[3]; for (const c of chunks) { const a = c.userData.i * CH; c.visible = a + CH > (v.cap || r).dist - 85 && a < (v.cap || r).dist + 24; } for (const L of [obst, hatObj, zonaObj]) for (const m of L) m.visible = false; for (const g of gates) g.visible = false; for (const q of race.racers) { q.m.mat.opacity = 1; if (q.glM) q.glM.m.visible = q.glM.p.visible = false; if (q.ins) q.ins.visible = false; } if (v.pr) v.pr.g.visible = false; rayas.visible = false;
  R3.setViewport(x, y, R[2], R[3]); R3.setScissor(x, y, R[2], R[3]); cam.clearViewOffset(); cam.aspect = R[2] / R[3]; cam.fov = 50; const q = v.cap, ve = r.m.root.visible; if (q) { const x = q.x + q.off, k = q.dist - r.dist; if (k < 2 && k > -15) r.m.root.visible = false; cam.position.set(x - 2.6, 2.7, pz(q) - 9.6); cam.lookAt(x + .3, 3.7, pz(q) + 4); } else { cam.position.set(r.x * .6, 3, pz(r) - Z_ESPEJO); cam.lookAt(r.x * .5, 3.6, pz(r) + 14); } cam.updateProjectionMatrix(); enPenumbra(q ? .3 : .85, () => paint(-1), true); r.m.root.visible = ve;
}
function hudJefe(v, dt) {
  const r = v.r, on = !!race.jefeOn && r.jd !== null && !r.jv && r.st === 'run' && !r.dim, T = v.jt; if (T && (T.t += dt) >= T.d) { v.jt = null; if (T.k === 'intro') suelta(r, MIEDOS, 2.2); if (T.k === 'atrapa' && r.pre) finPresa(r); if (T.k === 'vence' && race.jefe3) race.jefe3.g.visible = false; } v.d.classList.toggle('tomaJ', !!v.jt); v.d.classList.toggle('acecho', on);
  const cap = v.jt ? null : presaDe(v), ver = (on || !!cap) && !v.jt; set(v, '_jr', x => { v.ret.hidden = !x; if (v.sayT > 0) acomodar(v); }, ver); set(v, '_jc', () => { v.retN.textContent = cap ? `¡${race.map === 'desierto' ? 'Se tragó' : COME[race.map].v[0].toUpperCase() + COME[race.map].v.slice(1)} a ${cap.name}!` : jefeN().n; v.ret.classList.toggle('presa', !!cap); }, cap ? cap.i : -1); const pel = ver && on ? clamp((14 - r.jd) / 12, 0, 1) : 0; v.pel.style.opacity = pel * (calm ? .7 : .6 + Math.sin(race.t * 7) * .3);
  if (!ver) { v.retR = null; return; } set(v, '_jm', m => { v.retM.textContent = `a ${m} m`; v.ret.classList.toggle('cerca', m < 12); }, Math.max(1, Math.round(r.jd ?? 40))); if (ver && on && !cap && dt && race.t - (v.pisJ ?? -9) > .62) { v.pisJ = race.t; const c = clamp(1 - r.jd / 34, .1, 1); latir(c); if (!calm && r.jd < 13) r.shake = Math.max(r.shake || 0, .1); }
  const b = v.ret.firstElementChild, q = v.quiz.classList.contains('on') ? v.quiz.offsetTop + v.quiz.offsetHeight + 10 : v.h < 420 ? 58 : 70; v.retY = Math.max(q, (v.retY ?? q) + (q - (v.retY ?? q)) * Math.min(1, dt * 9)); v.ret.style.transform = `translateY(${v.retY.toFixed(1)}px)`; v.retR = b.offsetWidth ? [v.ret.offsetLeft + b.offsetLeft, v.retY + b.offsetTop, b.offsetWidth, b.offsetHeight] : null;
}
// Tras la meta cada quien se forma según su lugar: de frente a la cámara, el primero queda a la izquierda
const hueco = n => n < 2 ? 0 : Math.min(LANE, 7.5 / (n - 1));
const filaMeta = r => muchos() ? (ranking().indexOf(r) / 4 | 0) * 4.4 : 0;
function puesto(r) { const n = race.racers.filter(q => q.st !== 'out').length, k = ranking().indexOf(r); if (muchos()) { const f = k / 4 | 0, m = Math.min(4, n - f * 4); return ((m - 1) / 2 - k % 4) * 2.7 + (f % 2 && m > 3 ? .7 : 0); } return ((n - 1) / 2 - k) * hueco(n); }
/* ayuda para rezagados: solo la ve y la recibe quien va muy atrás, una vez por fase */
function ayuda(r) {
  const h = r.help, g = race.gates[r.qi];
  if (h?.mej) { if (r.dist < h.z) return; const M = h.mej[clamp(Math.round(r.x / LANE) + 1, 0, 2)]; r.help = null; r.mej.push(M); MEJORAS[M].f(r); r.imp = Math.max(r.imp, 1.2); suena(r, SFX.magia); romperPuerta(r, h.z, ['#ffb300', '#ffffff']); avisa(r, MEJORAS[M].n, 'sun', 1.3); return; }
  if (h) { if (r.dist < h.z) return; const lane = clamp(Math.round(r.x / LANE) + 1, 0, 2), good = h.or[lane] === 0; r.help = null; r.last = { Q: h.Q, or: h.or, key: h.key, lane, good, help: true, t: race.t }; marca(r, good); if (r.kind === 'human') { anotar(r, ['De ayuda', ...h.Q.slice(1)], h.or[lane], 1); vibra(good ? 25 : 50); }
    if (good) { crecer(r); voz(r, 'turbo'); r.boost = T_AYUDA + (r.a === 'rino' ? .5 : 0); r.dobT = race.t + r.boost; r.slow = 0; romperPuerta(r, h.z, ['#ffb300', '#ffffff']); }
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
  h.off = true; r.nH++; voz(r, 'objeto'); r.hat = h.h; r.sup = 0; r.hatT = 0; spray(12, r.x + r.off, 1.8, pz(r) - 1, SOMBREROS[h.h].c, 6, -r.v); const hu = r.kind === 'human', S = SOMBREROS[h.h]; if (hu) SFX.sombrero();
  if (h.h === RESORTE) r.sup = r.hatT = T_RESORTE; else if (h.h === HELICE) { r.gT = -9; voz(r, 'turbo'); r.imp = r.hatT = T_HELICE; r.slow = 0; } else if (h.h === BANANA) { r.hatT = 2; const T = rivales(r); if (T.length) emitir(r, ['m', T[0].i, T[1 % T.length].i, T[2 % T.length].i]); }
  else if (h.h === CASCO) r.hatT = T_CASCO; else if (h.h === BIRRETE) r.bir = r.qi;
  r.uso2 = false; if (r.a === 'pulpo' && h.h !== BANANA) { r.hatT *= 1.5; if (r.sup) r.sup = r.hatT; if (r.imp && h.h === HELICE) r.imp = r.hatT; }
  if (hu) say(r, S.d, 'sun', 1.1);
}
// El casco se rompe en lugar de recibir el golpe. blanco: a quién le puede pegar un sombrero lanzado (en línea, cada quien resuelve lo suyo)
function aguanta(r) { if (r.hat !== CASCO) return false; r.hat = -1; r.hatT = 0; r.inv = Math.max(r.inv, 1); spray(14, r.x + r.off, 2, pz(r), [SOMBREROS[CASCO].c, '#ffffff'], 8, -r.v * .7); suena(r, SFX.pison); avisa(r, '¡El casco te salvó!', 'sun', .9); return true; }
const blanco = q => q.kind !== 'net' && vivo(q) && !q.boost && !q.inv && !aguanta(q);
const enojo = r => { if (r.a !== 'chihuahua') return; r.slow *= .4; r.imp = Math.max(r.imp, 2.2); avisa(r, '¡Coraje!', 'red', .8); };
// Rivales en orden de prioridad: primero los de adelante (el más cercano antes) y luego los de atrás.
const rivales = r => race.racers.filter(q => q !== r && !amigo(r, q) && q.st === 'run' && !q.dim).sort((a, b) => { const x = a.dist - r.dist, y = b.dist - r.dist; return (x < 0) - (y < 0) || Math.abs(x) - Math.abs(y); });
// Sin sombrero, el mismo botón infla al animal un instante y suelta su ruido o un emoji.
function presumir(r) { if (race.t - (r.preT ?? -9) < .9) return; r.preT = race.t; emitir(r, ['g', Math.random() < .5 ? -1 : Math.random() * GESTOS.length | 0]); }
const INFLA = .5; function inflar(r) { const u = (race.t - (r.infT ?? -9)) / INFLA; if (u >= 0 && u < 1) r.m.body.scale.multiplyScalar(1 + Math.sin(u * Math.PI) * .6); }
// Poderes que se usan con un toque. Si traes un sombrero que se lanza, el toque lanza el sombrero; el botón del poder siempre usa el poder.
const verDesde = r => clamp(r.v * 6.5, L_QUIZ, Math.max(330, L_QUIZ)), sirve = r => { const P = r.P; return r.st !== 'run' || r.dim || race.t <= 0 ? false : P.cada ? !(r.fan > 0) && r.fanC <= 0 : P.lazo ? r.lazC <= 0 : P.espT ? !(r.esp > 0) && (P.sapos ? r.nP > 2 : r.glo >= P.meta) : P.apuesta ? r.qi < FASES && r.vioQ !== r.qi && r.pase !== r.qi : false; };
function activar(r) {
  if (!sirve(r)) return false; const P = r.P;
  if (P.cada) { r.fan = P.dura; r.gap = {}; spray(12, r.x + r.off, 1.2, pz(r), ['#ffffff', PODERES.fantasma.col], 6, -r.v * .8); if (r.view) { tone(700, .4, 'sine', .08, 1200); say(r, '¡Fantasma!', 'mag', .7); } if (P.susto) sacudir(r, 11, .5, '¡Buu!'); }
  else if (P.lazo) lanzarLazo(r); else if (P.espT) lucirse(r);
  else { r.apuQ = r.apuQ === r.qi ? -1 : r.qi; const si = r.apuQ >= 0; if (r.view) { tone(si ? 520 : 420, .12, 'triangle', .1, si ? 880 : 260); say(r, si ? '¡Apuestas por doble turbo!' : 'Apuesta cancelada', si ? 'sun' : '', .9); } if (si) r.infT = race.t; }
  return true;
}
const lazables = r => rivales(r).filter(q => vivo(q) && !q.boost && !q.inv && q.y < 1 && q.dist > r.dist + 3 && q.dist < r.dist + r.P.lejosL), enMira = (r, L = lazables(r)) => L.find(q => Math.abs(q.x - r.x) < 1.5);
function lanzarLazo(r) {
  const P = r.P, L = lazables(r), q1 = enMira(r, L); suena(r, SFX.lazo);
  if (!q1) { r.lazC = P.lazo + 3; lazo(r, { x: r.x, off: r.off, dist: r.dist + Math.min(26, P.lejosL * .6) }); avisa(r, '¡Fallaste el lazo!', 'red', .8); return; }
  r.lazC = P.lazo; r.imp = Math.max(r.imp, P.impL); for (const q of [q1, ...L.filter(q => q !== q1)].slice(0, P.nL)) { q.kb += 10 * (1 - defensa(q)); q.imp = 0; if (P.hatL && q.hat >= 0 && r.hat < 0 && !r.pide) quitarSombrero(r, q); if (P.enreda) aturdir(q, P.enreda); herir(q); lazo(r, q); suena(q, SFX.lazo); avisa(q, '¡Te lazaron!', 'red', .8); } avisa(r, '¡Lazo!', 'sun', .7);
}
/* Divo, Señor de los Sapos y Dios Emperador: juntan algo y con un toque lo gastan. esp: segundos que les quedan */
function sumar(r, n) { const P = r.P, a = r.glo; if (r.esp > 0) return; r.glo = Math.min(P.meta, a + n); if (a < P.meta && r.glo >= P.meta && r.view) { SFX.pieza(); say(r, P.moda ? '¡Estás divino!' : P.embiste ? '¡Impulso lleno!' : '¡Fe llena!', 'sun', .9); } }
function reclutar(r) { const P = r.P; if (r.esp > 0 || r.nP >= P.sapos) return; r.nP++; if (r.view) { SFX.pop(); say(r, r.nP === 3 ? '¡Ya puedes gritar!' : `Sapo ${r.nP} de ${P.sapos}`, 'sun', .7); } }
function lucirse(r) {
  const P = r.P, col = P.moda ? '#ffb3ea' : P.sapos ? '#a6d64a' : P.embiste ? '#7fdcff' : '#ffe27a'; r.esp = P.espT; r.slow = 0; r.infT = race.t; if (!P.sapos) r.glo = 0; onda(r.x + r.off, pz(r), 2, col); spray(22, r.x + r.off, 1.4, pz(r), [col, '#ffffff'], 9, -r.v * .7); voz(r, 'turbo'); suena(r, P.luz ? SFX.magia : P.moda ? SFX.foto || SFX.magia : SFX.pison);
  avisa(r, P.moda ? '¡Alfombra roja!' : P.sapos ? '¡¡CROOOAC!!' : P.embiste ? '¡Embestida!' : '¡Ante el trono!', 'sun', 1); decir(r, una(Math.random, P.moda ? ['¿Quién necesita verse así de bien? 💅', 'No me toques el outfit 😌', 'La cámara me ama 📸', 'Mi mirada: azul turquesa 😗', 'Soy ridículamente guapo 🕶️'] : P.sapos ? ['¡¡CROOOAC!! 🐸', '¡Los rojos corren más! 🔴🐸', '¡Al ataque, charquitos! 🐸⚔️', '¡Más croac, menos bla bla! 🐸'] : P.embiste ? ['¡Sin frenos! 🚂', 'Compermisito 🏃💨', '¡Quítense que ahí voy! 🚨', 'Los frenos son para débiles 😎', 'Fuaaa, el tren del mame 🚂💨'] : ['Arrodíllense 👑', 'El Emperador los ve 👁️', 'Yo no corro, asciendo ✨', 'Herejía detectada ⚠️']), 1.8);
  if (P.admira || P.cruz) { const R = P.admira || P.cruz, L = rivales(r).filter(q => blanco(q) || (q.kind === 'net' && vivo(q))).filter(q => P.admira ? Math.abs(q.dist - r.dist) < R : q.dist > r.dist && q.dist < r.dist + R); for (const q of L) { q.len = Math.max(q.len, 1.8 * (1 - defensa(q))); q.imp = 0; if (P.regalo && q.hat >= 0 && r.hat < 0 && !r.pide) quitarSombrero(r, q); if (P.cruzT) aturdir(q, P.cruzT); herir(q); decir(q, P.moda ? '😍' : '🧎', 1.6); avisa(q, P.moda ? '¡Qué divo! No puedes dejar de verlo' : '¡Te arrodillaste!', 'mag', .9); } }
  if (P.grito) sacudir(r, 16, .7, '¡CROAC!'); if (P.onda) sacudir(r, 18, .9, '¡Onda de choque!'); if (P.embiste) r.gap = {};
}
function conEspecial(r, dt, was) {
  const P = r.P; if (P.embiste && r.esp > 0) for (const q of rivales(r)) if (vivo(q) && !q.inv && !(r.gap[q.i] > race.t) && Math.abs(q.dist - r.dist) < 3.5 && Math.abs(q.x - r.x) < 1.9) { // avienta a quien alcanza
    r.gap[q.i] = race.t + 1.5; const k = 1 - defensa(q); q.kb += 6 * k; q.slow = Math.max(q.slow, .8 * k); q.boost = q.imp = 0; herir(q); spray(14, q.x + q.off, 1, pz(q), ['#ffffff', '#7fdcff', q.c], 9, -r.v * .5); suena(q, SFX.tacle); suena(r, SFX.tacle); if (r.view) r.shake = .15; avisa(q, '¡Te embistieron!', 'red', .9); }
  if (P.embiste && !r.dim && !(r.esp > 0) && !r.slow) sumar(r, P.llena * dt);
  if (r.esp > 0) { r.esp = Math.max(0, r.esp - dt); if (!r.esp) { r.inv = Math.max(r.inv, .8); if (P.sapos) r.nP = Math.max(0, r.nP - 3); else r.glo = P.meta * (P.sobra || 0); if (r.view) tone(520, .2, 'sine', .07, 260); } return; }
  if (P.luz && !r.dim) { const s = luzEn(r); r.enLuz = !!s && Math.abs(r.x - laneX(s.k)) < 1.3; if (r.enLuz) sumar(r, r.v * dt); }
}
// Franjas de luz entre un obstáculo y el siguiente, siempre por un carril libre. Nunca sobre las preguntas.
function ponerLuz(r) {
  r.luces = []; r.luI = 0; const W = race.rows; let ant = 1; for (let i = 0; i < W.length; i++) { const w = W[i], z0 = i ? W[i - 1].z + 2.5 : 12, z1 = w.z + 2.5, c = r.a === 'raton' ? w.c.map(x => x === 2 ? 0 : x) : w.c, L = [0, 1, 2].filter(k => !c[k]); if (!L.length || race.gates.some(g => g > z0 && g < z1)) continue; const k = L.sort((a, b) => Math.abs(a - ant) - Math.abs(b - ant) || ((w.z | 0) % 2 ? a - b : b - a))[0]; ant = k; const s = { z0, z1, k }; r.luces.push(s);
    if (!simular.on && r.kind === 'human') { s.m = new THREE.Mesh(GEO_LUZN, MAT_LUZN); s.m.scale.set(1.9, 1, z1 - z0 - .6); s.m.position.set(laneX(k), .06, -(z0 + z1) / 2); s.m.renderOrder = 1; world.add(s.m); } }
}
function luzEn(r) { const L = r.luces; while (L[r.luI] && L[r.luI].z1 < r.dist) r.luI++; const s = L[r.luI]; return s && s.z0 <= r.dist + 1 ? s : null; }
// Cuándo usan su poder los rivales
function botPoder(r) {
  if (!sirve(r)) return; const P = r.P;
  if (P.apuesta) { if (r.apD === r.qi) return; r.apD = r.qi; if (r.R() < clamp((r.acc - .5) * .9, 0, .4) && r.bir !== r.qi) activar(r); return; }
  if (P.lazo) { if (r.R() < .05 && enMira(r)) activar(r); return; }
  if (P.espT) { const g = race.gates[r.qi]; if (r.R() < .02 && !r.boost && !r.slow && (g === undefined || g - r.dist > 130 || g - r.dist < 20) && !(P.sapos && r.nP < P.sapos && r.R() < .75)) activar(r); return; }
  const w = race.rows[r.ri]; if (w && w.z > r.dist && w.z - r.dist < r.v * 1.05 && pasa(r, w)[r.lane] && r.R() < .12) activar(r); else if ((P.bromas || P.susto) && r.R() < .03 && race.racers.some(q => q !== r && !amigo(r, q) && vivo(q) && q.dist > r.dist - (P.susto ? 9 : 0) && q.dist < r.dist + 9)) activar(r);
}
function usar(r, solo) {
  if (!SOMBREROS[r.hat]?.use && !solo && activar(r)) return;
  if (r.hat < 0) { presumir(r); return; }
  if (r.hat === GUANTE) { const T = rivales(r); if (!T.length) return; emitir(r, ['p', (T.find(q => q.dist > r.dist && !q.boost) || T[0]).i]); }
  else if (r.hat === MAGO) { emitir(r, ['t', Math.round(r.dist * 10) / 10, clamp(Math.round(r.x / LANE) + 1, 0, 2)]); if (r.kind === 'human') say(r, 'Trampa puesta', '', .9); }
  else if (r.hat === HIELO || r.hat === CHEF) { const T = rivales(r).filter(q => !(q.ko > 0)); if (!T.length) return; emitir(r, [r.hat === HIELO ? 'c' : 'k', (T.find(q => q.dist > r.dist && !q.boost) || T[0]).i]); }
  else if (r.hat === POLICIA) { if (!rivales(r).some(q => q.dist > r.dist)) { avisa(r, 'No hay nadie adelante', '', .8); return; } emitir(r, ['o']); }
  else return; if (r.a === 'pulpo' && !r.uso2) { r.uso2 = true; avisa(r, 'Te queda uno más', 'sun', .8); } else r.hat = -1; if (r.kind === 'human') SFX.usar();
}
// Cada ataque es un evento numerado; en línea se reenvía a los demás dentro de la presencia.
function emitir(r, e) { const v = [++r.fxn, ...e]; v.t = race.t; r.fx = [...r.fx, v].slice(-14); aplicar(r, v); }
let quien = null; // corredor que se está moviendo ahora
function aplicar(r, [n, tipo, ...a]) {
  const T = i => race.racers[i];
  if (tipo === 'm') a.slice(0, 3).forEach((i, k) => { if (T(i) && T(i) !== r) disparo(r, T(i), false, k); });
  else if (tipo === 'p') { if (T(a[0]) && T(a[0]) !== r) disparo(r, T(a[0]), true, 0); }
  else if (tipo === 't') { const m = new THREE.Mesh(GEO_TRAMPA, MAT_TRAMPA), z = num(a[0], 0, race.total), k = num(a[1], 0, 2) | 0; m.rotation.x = -Math.PI / 2; m.position.set(laneX(k), .07, -z); m.frustumCulled = false; actors.add(m); race.traps.push({ id: r.i * 1000 + n, src: r, z, k, m }); }
  else if (tipo === 'c') { const q = T(a[0]); if (!q || q === r) return; volar(r, q, GEO_ESTRELLA, '#8fe0ff'); if (q.kind === 'net') { if (!q.boost) q.hieT = race.t + T_HIELO; } else if (blanco(q)) { herir(q); aturdir(q, T_HIELO); q.hieT = race.t + q.ko; suena(q, SFX.magia); spray(16, q.x + q.off, 1.2, pz(q), ['#9fe4ff', '#ffffff'], 7); avisa(q, '¡Te congelaron!', 'red', 1); } if (r.kind === 'human') say(r, '¡Congelado!', 'sun', .8); }
  else if (tipo === 'k') { const q = T(a[0]); if (!q || q === r) return; volar(r, q, GEO_PASTEL); if (blanco(q)) { q.cie = T_PASTEL * (1 - defensa(q)); q.v = Math.min(q.v, 17); herir(q); suena(q, SFX.pop); avisa(q, '¡Pastelazo!', 'red', 1); } decir(q, '🎂', 1.2); }
  else if (tipo === 'o') { onda(r.x + r.off, pz(r), 2, '#2f56b8'); for (const q of race.racers) if (q !== r && !amigo(r, q) && q.st === 'run' && !q.dim && q.dist > r.dist && blanco(q)) { q.v = Math.min(q.v, 14); q.imp = 0; q.slow = Math.max(q.slow, 1.4 * (1 - defensa(q))); decir(q, '🚓', 1.4); suena(q, SFX.aviso); avisa(q, '¡Multa por correr tanto!', 'red', 1.1); } if (r.kind === 'human') say(r, '¡Multa para todos!', 'sun', .9); }
  else if (tipo === 'i') { const t = PIQUES[a[0]]; if (t) { decir(r, t, 2.3); if (cerca(r)) gritar(r.a, 'objeto', .35); } }
  else if (tipo === 'l') { onda(r.x + r.off, pz(r), 2, r.c); for (const q of race.racers) if (q !== r && !amigo(r, q) && q.kind !== 'net' && vivo(q) && !q.boost && !q.inv && Math.abs(q.dist - r.dist) < 14) { q.v = Math.min(q.v, 15 + 8 * defensa(q)); q.slow = Math.max(q.slow, .5 * (1 - defensa(q))); avisa(q, '¡Qué rugido!', 'red', .7); } }
  else if (tipo === 'g') { r.infT = race.t; if (GESTOS[a[0]]) { decir(r, GESTOS[a[0]], 1.5); if (cerca(r)) SFX.pop(); } else { r.gT = -9; voz(r, 'objeto'); } mover(r.m, r.fest); }
  else if (tipo === 'f') { const t = FUEGO[a[0]]; if (t) { decir(r, t, 2.4); if (cerca(r)) gritar(r.a, 'turbo', .5); } }
  else if (tipo === 'j') { if (race.jefeOn) r.pre = { t: 0, d: 2.7 }; }
  else if (tipo === 'e') eustaquio(r, a[0]);
  else if (tipo === 'h') { const h = race.hats[a[0]]; if (h) pedir(r, h, num(a[1], -5, 9999)); }
  else if (tipo === 'E') { const z = num(a[0], 0, race.total), k = num(a[1], 0, 2) | 0, t = { id: r.i * 1000 + n, src: r, z, k, eco: simular.on ? {} : hacerAnimal(r.a, r.c), fin: race.t + 9, m: null }; race.traps.push(t); if (simular.on) return; t.m = t.eco.root; t.m.position.set(laneX(k), 0, -z); t.eco.mat.transparent = true; t.eco.mat.opacity = .5; t.eco.mat.emissive.set(PODERES.relojero.col).multiplyScalar(.75); actors.add(t.m); }
  else if (tipo === 'P') { const L = r.per && Object.hasOwn(PERSONAS[r.per].L, a[0]) && PERSONAS[r.per].L[a[0]], t = L && L[a[1]]; if (t) { decir(r, t, a[0] === 'truco' && r.per === 'dormilon' ? 2.6 : 2); if (cerca(r)) gritar(r.a, 'objeto', .3); if (a[2]) mover(r.m, r.fest); } }
  else if (tipo === 'C') fusionar(r);
  else if (tipo === 'x') { const t = race.traps.find(t => t.id === a[0]); if (t) t.off = true; }
  else if (tipo === 'q') { const q = T(a[0]), i = num(a[1], 0, FASES - 1) | 0; if (q && q !== r && q.kind !== 'net') { dificil(q, i, 'examen sorpresa, súper difícil'); avisa(q, '¡Examen sorpresa!', 'mag', 1); decir(q, '😰', 1.4); } }
  else if (tipo === 'd') recibirGolpe(r, T(a[0]), a);
}
// Golpe de un poder contra alguien de otro aparato: quien ataca avisa y el dueño del animal lo aplica
const R2 = n => Math.round(n * 100) / 100, MIRA = ['ko', 'slow', 'kb', 'len', 'cie', 'enc', 'hat', 'lane'], espejo = q => { q.mir = {}; for (const k of MIRA) q.mir[k] = q[k]; };
function verter(r) {
  for (const q of race.racers) { if (q.kind !== 'net' || !q.mir) continue; const m = q.mir; if (MIRA.some(k => q[k] !== m[k]) && r) { const sube = k => q[k] > m[k] ? R2(q[k]) : 0; emitir(r, ['d', q.i, q.ko !== m.ko ? R2(q.ko) : 0, q.plano ? 1 : 0, sube('slow'), sube('kb'), sube('len'), sube('cie'), sube('enc'), clamp(q.lane - m.lane, -1, 1), q.hat < 0 && m.hat >= 0 ? 1 : 0, q.avP?.[0] || '', q.avP?.[1] || '', q.vis || '']); } q.slow = q.kb = 0; espejo(q); q.avP = q.vis = null; }
}
function recibirGolpe(r, q, a) {
  if (!q || q === r) return; const vis = str(a[12], 1); if (r.kind === 'net') { if (vis === 'L') lazo(r, q); else if (vis === 'R') rayo(q); else if (vis === 'K' || vis === 'M') volar(r, q, vis === 'M' ? GEO_MISIL : GEO_ESTRELLA); else if (vis === 'S') onda(r.x + r.off, pz(r), 2.4); q.vis = null; }
  if (q.kind === 'net' || !vivo(q) || q.boost || q.inv) return; const [, ko, pl, sl, kb, len, cie, enc, dl, hat, t, cls] = a, n = (v, x) => num(v, 0, x);
  if (n(ko, 5)) { q.ko = q.koMax = n(ko, 5); q.plano = !!pl; q.boost = 0; } q.slow = Math.max(q.slow, n(sl, 3)); q.kb += n(kb, 30); q.len = Math.max(q.len, n(len, 6)); q.cie = Math.max(q.cie, n(cie, 5)); q.enc = Math.max(q.enc, n(enc, 5)); if (dl === 1 || dl === -1) q.lane = clamp(q.lane + dl, 0, 2); if (hat === 1) { q.hat = -1; q.hatT = q.sup = 0; } if (sl || ko || kb || dl) { q.v = Math.min(q.v, 14); q.imp = 0; if (!ko) q.inv = .6; }
  if (len < 1 && !sl && !ko && !kb) return; herir(q); if (q.kind === 'human') { SFX.golpe(); q.shake = .3; } avisa(q, str(t, 40), ['red', 'mag', 'sun'].includes(cls) ? cls : 'red', .9);
}
function disparo(src, T, glove, k) { const m = new THREE.Mesh(glove ? SOMBREROS[GUANTE].g : GEO_BANANA, SOMBREROS[glove ? GUANTE : BANANA].m); m.scale.setScalar(glove ? 1.5 : 1.7); m.frustumCulled = false; actors.add(m); race.shots.push({ src, T, glove, m, d: src.dist, x: src.x + (k - 1) * (glove ? 0 : 1.2), wait: k * .28, life: 9, dir: Math.sign(T.dist - src.dist) || 1 }); }
function stepShots(dt) {
  for (const s of race.shots) {
    const T = s.T; if ((s.wait -= dt) > 0) { s.m.visible = false; s.d = s.src.dist; s.dir = Math.sign(T.dist - s.d) || 1; continue; }
    s.d += s.dir > 0 ? Math.max(s.glove ? 95 : 62, T.v + 30) * dt : -(s.glove ? 60 : 28) * dt; s.x += (T.x - s.x) * Math.min(1, dt * (s.glove ? 20 : 3.2)); s.life -= dt; const gap = (T.dist - s.d) * s.dir;
    if (!s.glove && !s.warn && gap < 42 && T.kind === 'human' && T.st === 'run') { s.warn = true; say(T, '¡Banana! Salta', 'red', .8); SFX.aviso(); }
    if (T.st !== 'run' || T.dim || s.life < 0) s.off = true;
    else if (gap <= 0) { s.off = true; const da = s.glove || (Math.abs(s.x - T.x) < 1.4 && T.y < 1.3); spray(14, s.x, 1.2, -s.d, SOMBREROS[s.glove ? GUANTE : BANANA].c, 8, -T.v * .6); if (da && T.kind !== 'net') { if (Math.abs(s.src.dist - T.dist) < 26 && !T.boost && !T.inv) jugada(s.src, `Le diste a ${T.name}`, 2.6, T); if (s.glove && !T.boost && !(T.mec > 0) && !T.inv && T.hat !== CASCO) T.kb = EMPUJON * (1 - defensa(T)); golpear(T, s.glove ? '¡Te empujaron!' : '¡Te dieron!', s.glove ? 0 : .8); } }
    s.m.position.set(s.x, s.glove ? .4 : 1.2, -s.d); s.m.rotation.set(s.glove ? -Math.PI / 2 : s.life * 13, s.dir < 0 ? Math.PI : 0, 0); s.m.visible = true;
  }
  for (const t of race.traps) if (t.eco) { if (race.t > t.fin) t.off = true; else if (!simular.on) animar(t.eco, { v: 9, y: 0, vy: 0, duck: 0, st: 'run', inv: 0 }, dt); }
  for (const k of ['shots', 'traps']) race[k] = race[k].filter(o => { if (o.off) actors.remove(o.m); return !o.off; });
}
// El turbo protege de todo; justo después de un golpe tampoco te pueden volver a dar.
function golpear(r, t, lento) { const h = r.kind === 'human'; if (r.boost) { h && say(r, '¡El turbo te protege!', 'sun', .8); return; } if (r.inv || r.fan > 0 || r.mec > 0 || r.esp > 0 || race.t < r.paz || aguanta(r)) return; r.rue = 0; if (r.jd !== null) r.jd -= 5; herir(r); r.v = 5; r.inv = 1.4; r.imp = 0; r.slow = Math.max(r.slow, lento * (1 - defensa(r))); if (h) { vibra(60); SFX.golpe(); r.shake = .4; if (r.view) destello(r.view, 'rojo'); say(r, t, 'red', 1.1); } enojo(r); }
// Sorpresas del mapa: cada quien siente las suyas. El turbo, el fantasma y el mecha las atraviesan.
function pisar(r, was) {
  const Z = race.zonas; while (Z[r.zi] && Z[r.zi].z + Z[r.zi].L < was) { if (r.view) race.vioZ = (race.vioZ || 0) + 1; r.zi++; } const q = Z[r.zi]; r.zp = null;
  if (r.view && !race.avisoZ && (q ? q.z - r.dist < 60 : race.map === 'espacio') && race.t > 1.5 && !(r.view.sayT > 0) && load('sorp-' + race.map, 0) < 3) { race.avisoZ = true; save('sorp-' + race.map, load('sorp-' + race.map, 0) + 1); say(r, SORPRESAS[race.map].a, '', 1.5); }
  if (!q || r.dist < q.z) return; const S = SORPRESAS[race.map], en = q.ks.some(k => Math.abs(r.x - laneX(k)) < 1.4); if (!en || r.vuel > 0) return;
  if (q.t === 'hielo') { r.zp = q; if (r.y < .05 && Math.random() < .25) spray(1, r.x + r.off, .1, pz(r) + .6, '#ffffff', 3, 1); return; } if (r.zu === q) return;
  const alto = { ola: .75, lava: .35, remolino: 2.6, hongo: 1.3 }[q.t] ?? .3; if (r.y > alto) return;
  if (S.bueno) { r.zu = q; if (q.t === 'hongo') { r.vy = 18; r.y = Math.max(r.y, .1); r.duck = 0; r.dj = false; mover(r.m, 'voltereta'); spray(12, r.x + r.off, .8, pz(r), ['#e8432f', '#ffffff'], 7, -r.v * .5); if (r.view) tone(240, .3, 'sine', .16, 780); } else { r.imp = Math.max(r.imp, q.t === 'expres' ? 1.1 : .9); if (q.t === 'pintura') { r.tinte = new THREE.Color(q.c); spray(16, r.x + r.off, .4, pz(r), [q.c, q.c, '#ffffff'], 7, -r.v * .5); } if (r.view) { q.t === 'pintura' ? (tone(300, .12, 'sine', .14, 120), tone(520, .16, 'triangle', .08, 900)) : tone(330, .3, 'sawtooth', .05, 990); vibra(15); } } return; }
  if (r.boost || r.inv || r.fan > 0 || r.som > 0 || r.mec > 0 || trono(r)) { r.zu = q; return; } r.zu = q; if (aguanta(r)) return;
  if (q.t === 'remolino') { r.lane = clamp(r.lane + (r.lane === 0 ? 1 : r.lane === 2 ? -1 : q.d), 0, 2); r.v = Math.min(r.v, 17); mover(r.m, 'trompo'); avisa(r, '¡Te llevó el remolino!', 'red', .8); if (r.view) SFX.viento(); }
  else { r.v = Math.min(r.v, 13); r.slow = Math.max(r.slow, .45 * (1 - defensa(r))); r.vy = 7; r.y = Math.max(r.y, .05); avisa(r, q.t === 'ola' ? '¡Te mojaste!' : '¡Quema, quema!', 'red', .8); if (r.view) { q.t === 'ola' ? ac && cfg.sound && ruido(.4, .22, 1300) : tone(700, .25, 'sawtooth', .07, 180); } }
  r.inv = Math.max(r.inv, .5); r.rue = 0; voz(r, 'dano'); spray(16, r.x + r.off, .5, pz(r) - 1, { ola: ['#8fdcf0', '#ffffff'], lava: ['#ff6a1f', '#ffd23a'], remolino: ['#d98a47', '#f6cf95'] }[q.t], 8, -r.v * .5); if (r.view) { r.shake = .22; vibra(40); }
}
function zonaBot(r, w) { // los NPC ven la sorpresa y deciden; a veces se equivocan
  const q = race.zonas[r.zi]; if (!q || q.z < r.dist || q.t === 'hielo' || (w && w.z > r.dist && w.z < q.z)) return false; const d = q.z - r.dist, S = SORPRESAS[race.map]; if (d > r.v * .95) return false;
  if (r.zd !== q) { r.zd = q; const mal = r.R() < IA[race.ia].f * 1.4; r.zq = S.bueno ? r.R() < .45 + race.ia * .1 : !mal; } if (!r.zq) return false; const en = q.ks.includes(r.lane), quieto = Math.abs(r.x - laneX(r.lane)) < .4;
  if (S.bueno) { if (!en && quieto) act(r, q.ks[0] > r.lane ? 1 : 0); return !en; } if (!en) return false;
  if (S.salta && q.ks.length > 1) { if (d < r.v * .2 && r.y < .01) act(r, 2); return true; } const l = [0, 1, 2].filter(k => !q.ks.includes(k)).sort((a, b) => Math.abs(a - r.lane) - Math.abs(b - r.lane))[0]; if (l !== undefined && quieto) act(r, l > r.lane ? 1 : 0); return true;
}
const vibra = p => { if (cfg.vib) try { navigator.vibrate?.(p); } catch {} };
function dust(r, n) { spray(n, r.x + r.off, .1, pz(r) + .7, scene.P.dash, 3, 2); }
function crash(r, w, k, c) {
  r.hits.add(w); if (r.fan > 0 || r.som > 0) { r.hk = -2; return; } r.hk = k; spray(16, r.x + r.off, 1, pz(r) - 1, [scene.P.rock, scene.P.log, c === 2 ? scene.P.bar : scene.P.cactus][c === 3 ? 2 : c - 1 ? 2 : 0], 9, -r.v * .5);
  if (r.boost) { if (r.kind === 'human') tone(220, .12, 'square', .06, 90); return; } // con turbo atraviesas todo
  if (r.inv || aguanta(r)) return;
  if (r.a === 'trex' && r.mord !== r.qi) { r.mord = r.qi; r.inv = .4; r.infT = race.t; avisa(r, '¡Ñam!', 'sun', .7); decir(r, '😋', 1); suena(r, SFX.pison); return; }
  if (r.P.regresa) { if (r.relQ !== r.qi) { r.relQ = r.qi; r.relN = 0; } if (r.relN < r.P.regresa) { r.relN++; r.inv = 1; if (r.P.eco) emitir(r, ['E', R2(w.z - .8), k]); onda(r.x + r.off, pz(r), 1.6, PODERES.relojero.col); suena(r, SFX.magia); avisa(r, race.evo ? '¡Ni lo sentiste!' : '¡El tiempo regresa!', 'sun', .8); return; } }
  if (r.Q && toqueChoque(r)) return;
  if (r.P.escudo && r.nP > 0) { r.nP--; r.inv = .6; suena(r, SFX.pop); spray(12, r.x + r.off, 1, pz(r), ['#d0392b', '#f0a08a'], 7, -r.v * .4); avisa(r, '¡Un sapo se sacrificó!', 'sun', .8); return; }
  if (r.P.pie && r.nP > 0) { r.nP--; avisa(r, 'Perdiste una pieza', 'red', .8); } if (r.P.sapos && r.nP > 0) { r.nP--; avisa(r, 'Se fue un sapo', 'red', .8); } if (r.P.moda && r.glo) { r.glo = Math.max(0, r.glo - 2); avisa(r, '¡Te despeinaste!', 'red', .8); } if (r.P.luz) r.glo *= .7;
  r.rue = 0; if (r.a === 'tortuga') { r.v = Math.min(r.v, 20); if (r.P.embiste) r.glo *= Math.max(.8, r.P.guarda); r.inv = .6; avisa(r, '¡Caparazón!', 'sun', .8); suena(r, SFX.pison); return; } r.car = 0; if (r.P.embiste) r.glo *= r.P.guarda; r.rob = 0; if (r.jd !== null) r.jd -= 6; voz(r, 'dano'); tirarChispas(r); mover(r.m, c === 2 ? 'rebote' : 'tropiezo'); r.v = r.a === 'camello' ? 15 : 6; r.inv = 1.1; r.choq++; if (r.kind === 'human') { vibra(60); SFX.golpe(); r.shake = .4; if (r.view) { destello(r.view, 'rojo'); if (views.length < 2 && !race.id && !calm) race.alto = .07; } } enojo(r);
}
function answer(r) {
  if (r.pase === r.qi) { r.qi++; r.cq0 = r.choq; return; } // recién teletransportado: esta puerta no cuenta
  const q0 = r.qi, q = r.qi++, or = ordenQ(r, q), lane = clamp(Math.round(r.x / LANE) + 1, 0, 2), good = or[lane] === 0; r.last = { Q: pregunta(r, q), hard: !!r.hq[q], or, key: q, lane, good, t: race.t }; r.res[q] = good; r.help = null; marca(r, good); const h = r.kind === 'human'; if (h) { anotar(r, r.last.Q, or[lane], r.hq[q] ? 3 : NIVEL_Q[race.q[r.i][q]]); vibra(good ? 25 : [50, 40, 50]); } if (r.hat === BIRRETE) r.hat = -1;
  if (good) { crecer(r); voz(r, 'turbo'); r.ok++; if (r.Q) toqueAcierto(r); if (r.P.moda) sumar(r, 2); if (r.P.luz || r.P.embiste) sumar(r, r.P.meta * .2); if (r.P.sapos) reclutar(r); r.streak++; r.maxS = Math.max(r.maxS, r.streak); ganarXp(r, XP_BIEN); mover(r.m, r.streak > 1 ? r.fest : 'feliz'); const apu = r.apuQ === q0, limpia = r.choq === (r.cq0 || 0) && !race.tuto; r.boost = Math.max(r.boost, T_BOOST * (apu ? 2 : 1) + (r.a === 'rino' ? .5 : 0) + (r.P.extra || 0) + (r.Q === 'sabio' ? .6 : 0) + Math.min(2, (r.P.racha || 0) * (r.streak - 1)) + (race.sinV ? 0 : premioRacha(r)) + (limpia ? .7 : 0)); r.slow = 0; if (r.a === 'leon') emitir(r, ['l']); if (r.P.prof) examen(r); if (r.P.lenta) for (const q of rivales(r).filter(q => vivo(q) && !q.boost).slice(0, r.P.lenta)) { q.len = r.P.lentaT * (1 - defensa(q)); q.imp = 0; decir(q, '🐌', 1.6); onda(q.x + q.off, pz(q), 1.4, PODERES.relojero.col); avisa(q, '¡Cámara lenta!', 'mag', .9); } romperPuerta(r, race.gates[q0], [PUERTAS[lane], PUERTAS[lane], '#ffffff']); if (r.view) SFX.viento(); let t = apu ? '¡Apuesta ganada! Doble turbo' : r.streak > 1 ? `¡Turbo ${limpia ? 'limpio ' : ''}x${r.streak}!` : limpia ? '¡Turbo limpio!' : '¡Turbo!'; if (apu) { r.dobT = race.t + r.boost; if (r.view) r.view.sayQ = null; } if (race.sinV && r.streak % (r.P.vida || 3) === 0) { r.boost += T_RACHA; t = '¡Turbo más largo!'; } else if (r.streak % (r.P.vida || 3) === 0 && r.lives < r.vm) { r.lives++; t = '¡Turbo y vida extra!'; } h && (SFX.bien(), say(r, t, 'sun', 1.3)); }
  else if (r.segU < perdona(r)) { r.segU++; if (r.a !== 'capibara') r.streak = 0; onda(r.x + r.off, pz(r), 1.8, PODERES.relojero.col); suena(r, SFX.magia); avisa(r, '¡Segunda oportunidad!', 'sun', 1.2); }
  else if (r.P.protege && r.glo >= r.P.meta / 2) { r.glo = 0; if (r.a !== 'capibara') r.streak = 0; onda(r.x + r.off, pz(r), 2, '#ffe27a'); suena(r, SFX.magia); avisa(r, '¡Tu fe te protege!', 'sun', 1.2); }
  else if (r.Q && toqueFallo(r)) {}
  else { romperPuerta(r, race.gates[q0], ['#8a949c', '#c9d0d4']); if (r.view) destello(r.view, 'rojo'); r.rue = 0; voz(r, r.lives < 2 && !race.sinV ? 'fuera' : 'dano'); if (r.a !== 'capibara') r.streak = 0; if (r.P.embiste) r.glo *= r.P.guarda; r.rob = 0; if (race.sinV) r.salvo = false; else if (r.P.aguanta && !r.aguante) { r.aguante = 1; r.salvo = true; } else { r.lives--; r.salvo = false; } mover(r.m, 'no'); tirarChispas(r, XP_MAL); r.boost = r.imp = 0; r.slow = T_LENTO * (r.a === 'camello' ? .5 : 1); r.inv = .9; r.v = V_LENTO; h && (SFX.mal(), r.shake = .3); if (r.lives <= 0) { r.st = 'out'; h && say(r, 'Sin vidas', 'red', 99); } else h && say(r, r.salvo ? '¡Aguantaste!' : race.sinV ? '¡Fallaste!' : 'Pierdes una vida', r.salvo ? 'sun' : 'red', 1.3); }
  r.cq0 = r.choq; // desde aquí se cuenta si la siguiente fase sale limpia
  if (r.a === 'vaca' && r.st === 'run' && r.qi === Math.ceil(FASES / 2) && race.sinV) { r.boost = Math.max(r.boost, 0) + 2.5; r.slow = 0; if (r.view) r.view.sayQ = ['¡Leche fresca! Turbo extra', 'sun', 1.3]; decir(r, '🥛', 1.6); }
  else if (r.a === 'vaca' && r.st === 'run' && r.qi === Math.ceil(FASES / 2) && r.lives < r.vm) { r.lives++; if (r.view) r.view.sayQ = ['¡Leche fresca! Recuperas una vida', 'sun', 1.3]; decir(r, '🥛', 1.6); }
  huirJefe(r, good); abrirGrieta(r);
}

/* ---------- poderes del modo por etapas ---------- */
/* ---------- equipos: 2 contra 2 en la misma pantalla ---------- */
const EQUIPOS = [{ n: 'Naranja', c: '#ff8a1f' }, { n: 'Azul', c: '#2f8fe8' }], enEquipos = () => cfg.mode === 'local' && !!cfg.eq, amigo = (r, q) => race.eq && r.eq === q.eq;
// Reparte: con 2 jugadores se elige juntos o en contra; con 3, el tercero va con un NPC; con 4, los dos primeros contra los otros dos
const equipoDe = (i, n) => n === 2 && cfg.eqJ ? i % 2 : i < 2 ? 0 : 1;
function ponerEquipos(P, n) { if (enEquipos()) P.forEach((p, i) => { p.eq = equipoDe(i, n); }); return enEquipos() ? { eq: true } : {}; }
// Un punto por acierto y uno más para el equipo de quien llega primero
function puntosEq() { if (race.eqFin) return race.eqFin; const a = [0, 1].map(e => race.racers.filter(r => r.eq === e).reduce((s, r) => s + r.ok, 0)), g = ranking()[0]; if (g?.st === 'done') a[g.eq]++; return a; }
function ganaEq() { const [a, b] = puntosEq(); return a === b ? ranking()[0].eq : a > b ? 0 : 1; }
const GEO_EQ = new THREE.RingGeometry(1.05, 1.42, 26);
function aroEq(r) { const m = new THREE.Mesh(GEO_EQ, new THREE.MeshBasicMaterial({ color: EQUIPOS[r.eq].c, side: THREE.DoubleSide, transparent: true, opacity: .95, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .08; m.frustumCulled = false; r.m.root.add(m); }
const DESCANSO = 3.5, herir = q => { voz(q, 'dano'); q.paz = Math.max(q.paz, race.t + (q.ko || 0) + DESCANSO); };
const vivo = q => q.st === 'run' && !q.dim && !(q.ko > 0) && !(q.fan > 0) && !(q.mec > 0) && !(q.esp > 0) && !(race.t < q.paz); // paz: después de un golpe, unos segundos en que ningún rival te puede dar otro
function dificil(q, i, t) { if (q.hq[i]) return; if (q.kind === 'net') { q.hq[i] = [t, '', '', '', '']; if (quien) emitir(quien, ['q', q.i, i]); return; } let Q; do Q = DIFICILES[Math.random() * DIFICILES.length | 0]; while (Object.values(q.hq).some(h => h[1] === Q[0])); q.hq[i] = [t, ...Q]; }
// Profesor: la siguiente pregunta de los rivales más cercanos se vuelve súper difícil (si ya la están leyendo, la que sigue)
function examen(r) { for (const q of rivales(r).slice(0, r.P.prof)) { const i = q.qi + (race.gates[q.qi] - q.dist < L_QUIZ + 5 ? 1 : 0); if (i < FASES && !q.hq[i]) { dificil(q, i, 'examen sorpresa, súper difícil'); avisa(q, '¡Examen sorpresa!', 'mag', 1); decir(q, '😰', 1.4); } } }
// Lo que corre solo en cada cuadro: habilidades de animal y poderes con reloj
function pasivas(r, dt) {
  const P = r.P; if (r.a === 'avestruz' && !r.sal && race.t >= 0) { r.sal = true; if (!race.tuto) { r.boost = 2; avisa(r, '¡Salida veloz!', 'sun', 1); } }
  r.acecha = r.a === 'cocodrilo' && race.racers.some(q => q !== r && q.st === 'run' && q.dist > r.dist + 1 && q.dist < r.dist + 35);
  if (r.Q) toqueCuadro(r, dt);
  if (P.apuesta && race.gates[r.qi] - r.dist < verDesde(r)) r.vioQ = r.qi;
  if (P.cada) { if (r.fan > 0) { r.fan = Math.max(0, r.fan - dt); bromas(r); if (!r.fan) { r.fanC = P.cada; r.gap = {}; } } else if (r.fanC > 0) { r.fanC = Math.max(0, r.fanC - dt); if (!r.fanC && r.view) tone(620, .16, 'sine', .07, 990); } }
  for (const k of ['enc', 'len', 'cie', 'som', 'ninC']) if (r[k] > 0) r[k] = Math.max(0, r[k] - dt);
  if (r.a === 'hamster') r.rue = Math.min(1, r.rue + dt / 14); if (r.mec > 0) conMecha(r, dt); if (P.espT) conEspecial(r, dt);
  if (P.atrae && r.est >= 1) for (const q of rivales(r).filter(q => vivo(q) && !q.boost && q.dist > r.dist && q.dist < r.dist + 60).slice(0, P.atrae)) q.len = Math.max(q.len, q.kind === 'net' ? .6 : .15);
  if (P.repele && (r.repC -= dt) <= 0) { const T = race.racers.filter(q => q !== r && !amigo(r, q) && vivo(q) && !q.boost && !q.inv && q.dist <= r.dist && q.dist > r.dist - P.repele); if (T.length) { r.repC = 6; onda(r.x + r.off, pz(r), 2.4, PODERES.iman.col); suena(r, SFX.lazo); avisa(r, '¡Repelidos!', 'sun', .7); for (const q of T) { q.kb += 9 * (1 - defensa(q)); q.imp = 0; if (P.repT) aturdir(q, P.repT); herir(q); avisa(q, '¡Te repelió!', 'red', .8); } } }
  if (P.vuela) { if (r.vuel > 0) { r.vuel = Math.max(0, r.vuel - dt); r.vy = 0; r.y += (Math.max(3.8, r.y) - r.y) * Math.min(1, dt * 7); bromas(r); if (!r.vuel) r.vuelC = P.esperaV; } else r.vuelC = Math.max(0, r.vuelC - dt); }
  if (P.lazo && r.lazC > 0) { r.lazC = Math.max(0, r.lazC - dt); if (!r.lazC && r.view) tone(420, .16, 'triangle', .07, 640); }
  if (r.kind === 'bot') botPoder(r);
  if (P.carga && r.car >= P.carga) { const T = rivales(r).filter(q => vivo(q) && !q.boost && Math.abs(q.dist - r.dist) < 120).slice(0, P.alc); if (T.length) { r.car = 0; r.imp = Math.max(r.imp, 1.6); for (const q of T) { const k = 1 - defensa(q); q.v = Math.min(q.v, 9 + 12 * (1 - k)); q.slow = Math.max(q.slow, .9 * k); q.imp = 0; if (P.rayoT) aturdir(q, P.rayoT); herir(q); rayo(q); suena(q, SFX.rayo); avisa(q, '¡Te cayó un rayo!', 'red', .9); } suena(r, SFX.rayo); avisa(r, '¡Rayo!', 'sun', .8); } }
}
// Ninja: el impulso al cambiar de carril
function correrse(r) {
  if (r.ninC > 0) return; const P = r.P; r.ninC = P.dash; r.imp = Math.max(r.imp, .7); r.som = P.sombra; spray(5, r.x + r.off, 1, pz(r) + .5, ['#2b3040', PODERES.ninja.col], 4, -r.v * .5); if (r.view) tone(620, .09, 'triangle', .07, 1300);
  if (P.roza) for (const q of race.racers) if (q !== r && !amigo(r, q) && vivo(q) && !q.boost && !q.inv && Math.abs(q.dist - r.dist) < 6) { q.slow = Math.max(q.slow, .7 * (1 - defensa(q))); q.inv = Math.max(q.inv, .5); herir(q); avisa(r, '¡Golpe sombra!', 'sun', .7); avisa(q, '¡Un ninja!', 'red', .8); }
  if (P.kunai && ++r.nk >= P.kunai) { const q = rivales(r).find(q => vivo(q) && !q.boost && !q.inv && q.dist > r.dist && q.dist < r.dist + 90); if (!q) { r.nk = P.kunai - 1; return; } r.nk = 0; volar(r, q, GEO_ESTRELLA); q.v = Math.min(q.v, 12); q.imp = 0; q.slow = Math.max(q.slow, .8 * (1 - defensa(q))); if (P.kunT) aturdir(q, P.kunT); herir(q); suena(q, SFX.tacle); avisa(r, '¡Shuriken!', 'sun', .7); avisa(q, '¡Te dio una estrella!', 'red', .8); }
}
function volar(r, q, g, c) { q.vis = g === GEO_MISIL ? 'M' : 'K'; if (simular.on) return; const m = new THREE.Mesh(g, c ? new THREE.MeshBasicMaterial({ color: c }) : MAT); m.scale.setScalar(1.4); m.frustumCulled = false; actors.add(m); race.ondas.push({ m, t: 0, lz: r, q, vj: true }); } // algo que vuela de uno a otro, solo para verse
const quitarSombrero = (r, q) => { r.uso2 = false; r.hat = q.hat; r.hatT = q.hatT; r.sup = q.sup; q.hat = -1; q.hatT = q.sup = 0; };
function bromas(r) { // rebasar a alguien siendo fantasma, o volando sobre él
  const P = r.P; if (!P.bromas) return;
  for (const q of race.racers) { if (q === r || amigo(r, q)) continue; const g = q.dist - r.dist, a = r.gap[q.i] ?? g; r.gap[q.i] = g; if (!(a > 0 && g <= 0) || !vivo(q) || q.boost || q.inv) continue;
    r.imp = Math.max(r.imp, 1.2); q.slow = Math.max(q.slow, .7 * (1 - defensa(q))); if (P.hatF && q.hat >= 0 && r.hat < 0 && !r.pide) quitarSombrero(r, q); if (P.asusta) aturdir(q, .8); herir(q); if (P.ave) { decir(q, '💩', 1.5); suena(q, SFX.pop); } avisa(r, P.ave ? '¡Sorpresa!' : '¡Buu!', 'mag', .7); avisa(q, P.ave ? '¡Te cayó algo!' : '¡Te asustaron!', 'mag', .8); }
}
const GEO_SOGA = new THREE.BoxGeometry(.12, .12, 1), MAT_SOGA = new THREE.MeshBasicMaterial({ color: '#f3dfae' });
function lazo(r, q) { q.vis = 'L'; if (simular.on) return; const m = new THREE.Mesh(GEO_SOGA, MAT_SOGA), a = new THREE.Mesh(new THREE.TorusGeometry(1, .08, 5, 16), MAT_SOGA); m.frustumCulled = a.frustumCulled = false; actors.add(m, a); race.ondas.push({ m, a, t: 0, lz: r, q }); }
// Sombrerero: sombreros dorados propios, a medio camino entre dos obstáculos
function ponerOro(r) {
  race.gates.forEach((g, f) => { const F = race.rows.filter(w => w.z < g && w.z > (race.gates[f - 1] || 0)), H = azar(F.slice(1, -1).map((w, i) => (w.z + F[i + 2].z) / 2)); let n = 0; for (const z of H) { if (n >= (r.P.oro || r.P.pf)) break; const k = azar([0, 1, 2]).find(k => !race.hats.some(h => Math.abs(h.z - z) < 4 && h.k === k)); if (k === undefined) continue; n++; const h = { z, k }; r.oro.push(h); if (!simular.on && r.kind === 'human') { h.m = enPista(r.P.pie ? piezaPista(n % 5) : GEO_ORO, true); if (r.P.pie) h.m.userData.h.scale.setScalar(.95); h.m.position.set(laneX(k), 0, -z); world.add(h.m); } } });
}
const piezaPista = i => { const g = geosMecha('#ffffff')[i].clone(); g.center(); return g; };
// Mecha: qué piezas ya se ven, según cuántas pide el nivel
const GRUPOS = { 5: [[0], [1], [2], [3], [4]], 4: [[0, 1], [2], [3], [4]], 3: [[0, 1], [2, 3], [4]] }, tienePiezas = r => GRUPOS[r.P.pie].slice(0, r.nP).flat();
function tomarPieza(r, h) {
  h.off = true; if (r.mec > 0) { r.mec = Math.min(r.P.mecT, r.mec + 1); suena(r, SFX.pieza); return; } r.nP++; suena(r, SFX.pieza); if (r.view) spray(10, r.x + r.off, 1.6, pz(r) - 1, ['#ffd23a', '#ffffff'], 6, -r.v);
  if (r.nP < r.P.pie) { avisa(r, `Pieza ${r.nP} de ${r.P.pie}`, 'sun', .7); return; }
  r.mec = r.P.mecT; r.misC = 1; r.gap = {}; r.slow = 0; r.inv = 0; r.ko = 0; suena(r, SFX.mecha); voz(r, 'turbo'); avisa(r, '¡Mecha armado!', 'sun', 1.2); onda(r.x + r.off, pz(r), 2, '#7df3ff'); spray(26, r.x + r.off, 1.5, pz(r), ['#7df3ff', '#ffffff', '#ffc93c'], 10, -r.v); if (r.P.pisada) sacudir(r, 16, .8, '¡Pisotón!');
}
function conMecha(r, dt) {
  r.mec = Math.max(0, r.mec - dt); const P = r.P;
  if (P.pisa) for (const q of race.racers) { if (q === r || amigo(r, q)) continue; const g = q.dist - r.dist, a = r.gap[q.i] ?? g; r.gap[q.i] = g; if (!(a > 0 && g <= 0) || !vivo(q) || q.boost || q.inv) continue; jugada(r, `Tu mecha pisó a ${q.name}`, 4, q); aturdir(q, .7, true); herir(q); suena(q, SFX.pison); onda(q.x + q.off, pz(q)); avisa(r, '¡Aplastado!', 'sun', .6); avisa(q, '¡Te pisó un mecha!', 'red', .9); }
  if (P.misil && (r.misC -= dt) <= 0) { const q = rivales(r).find(q => vivo(q) && !q.boost && !q.inv && q.dist > r.dist && q.dist < r.dist + 100); if (q) { r.misC = 2; volar(r, q, GEO_MISIL); q.v = Math.min(q.v, 12); q.imp = 0; q.slow = Math.max(q.slow, .8 * (1 - defensa(q))); q.inv = Math.max(q.inv, .8); herir(q); suena(r, SFX.rayo); suena(q, SFX.rayo); spray(14, q.x + q.off, 1.2, pz(q), ['#ff8a1c', '#ffd23a'], 8, -q.v); avisa(r, '¡Misil!', 'sun', .6); avisa(q, '¡Te dio un misil!', 'red', .8); } }
  if (!r.mec) { r.nP = 0; r.gap = {}; r.inv = 1; suena(r, SFX.desarma); spray(26, r.x + r.off, 1.8, pz(r), [ACERO, OSC, '#ffc93c'], 10, -r.v * .7); }
}
const GEO_MISIL = (() => { const L = list(); limb(L, [0, -.5, 0], [0, .3, 0], .16, .16, '#f4553f', 6); limb(L, [0, .3, 0], [0, .65, 0], .16, .01, '#fffdf8', 6); for (let i = 0; i < 4; i++) box(L, .08, .3, .3, Math.cos(i * 1.571) * .18, -.42, Math.sin(i * 1.571) * .18, '#12343b', { ry: -i * 1.571 }); return geo(L); })();
function tomarOro(r, h) {
  if (r.P.pie) { tomarPieza(r, h); return; }
  h.off = true; r.boost = Math.max(r.boost, r.P.oroT); r.slow = 0; voz(r, 'turbo'); spray(24, r.x + r.off, 1.8, pz(r) - 1, ['#ffd23a', '#ffffff'], 8, -r.v); if (r.view) { SFX.magia(); say(r, '¡Sombrero dorado!', 'sun', 1); }
  for (const q of rivales(r).filter(q => vivo(q) && !q.boost).slice(0, r.P.encoge)) { q.enc = 3 * (1 - defensa(q)); herir(q); spray(12, q.x + q.off, 1.5, pz(q), ['#ffd23a', '#b18cff'], 6, -q.v * .7); avisa(q, '¡Te encogieron!', 'mag', .9); }
}
// Al pasar un obstáculo sin chocar
function libre(r, w) { ganarXp(r, .5); if (r.Q) toqueLibre(r); if (r.P.moda && !(r.esp > 0)) sumar(r, 1); if (r.P.sapos && ++r.sapN >= r.P.cadaS) { r.sapN = 0; reclutar(r); }
  if (r.P.carga && r.fx) { if (r.car < r.P.carga) r.car++; if (r.P.bat) r.rob = Math.min(4, Math.round((r.rob + r.P.bat) * 10) / 10); }
  if (r.a === 'zorro' && (r.kind === 'bot' ? w.c[1] && r.R() < .2 : race.t - (r.cl ?? -9) < .5 && w.c[r.cl0])) { r.imp = Math.max(r.imp, 1); avisa(r, '¡Por un pelo!', 'sun', .7); }
}
const GEO_RAYO = (() => { const L = list(); let a = [1.2, 14, 0]; for (const b of [[-.7, 9.5, 0], [.6, 8.8, 0], [-.5, 4.6, 0], [.5, 4.1, 0], [0, .1, 0]]) { limb(L, a, b, .32, .2, '#ffe14d', 4); a = b; } return geo(L); })();
function rayo(q) { q.vis = 'R'; if (simular.on) return; const m = new THREE.Mesh(GEO_RAYO, MAT_LUZ); m.frustumCulled = false; actors.add(m); race.ondas.push({ m, t: 0, q }); onda(q.x + q.off, pz(q), 1, '#ffe14d'); spray(14, q.x + q.off, 1, pz(q), ['#ffe14d', '#ffffff'], 9, -q.v * .5); }
const suena = (r, f) => { if (cerca(r)) f(); }, avisa = (r, t, c, s) => { if (r.kind === 'net') r.avP = [t, c]; else if (r.view) say(r, t, c, s); };
function taclear(r, dir) { // al moverte de lado contra alguien que va junto a ti; saltar o llevar turbo lo evita
  const P = r.P, lado = q => (q.x + q.off - r.x - r.off) * dir, T = race.racers.filter(q => q !== r && !amigo(r, q) && vivo(q) && !q.boost && q.y < 1 && Math.abs(q.dist - r.dist) < P.lejos && lado(q) > -.9 && lado(q) < 4.2 && race.t - (r.tacT[q.i] ?? -9) >= TAC_ESPERA).sort((a, b) => Math.abs(lado(a)) - Math.abs(lado(b)))[0]; if (!T) return;
  r.tacT[T.i] = race.t; r.imp = Math.max(r.imp, P.imp); r.rob = Math.min(AJUSTE.topeRobo * (P.robo > AJUSTE.robo ? 1.5 : 1), r.rob + P.robo); if (P.hat && T.hat >= 0 && r.hat < 0 && !r.pide) { r.hat = T.hat; r.hatT = T.hatT; r.sup = T.sup; T.hat = -1; T.hatT = T.sup = 0; }
  if (r.tac >= P.ko) { jugada(r, `K.O. a ${T.name}`, 4.6, T); r.tac = 0; aturdir(T, P.koT); suena(T, SFX.ko); if (!race.id && (r.view || T.view)) { race.toma = { a: r, b: T, t: 0, dir, tipo: Math.random() * 3 | 0 }; for (const v of views) if (v.r === r || v.r === T) destello(v, 'golpe'); } else decir(T, '💫', P.koT); avisa(r, '¡K.O.!', 'red', 1); avisa(T, '¡Te noquearon!', 'red', 1.4); return; }
  r.tac++; const df = defensa(T), firme = T.P.crece && T.gig >= 10; if (!firme) T.lane = clamp(T.lane + dir, 0, 2); T.v = Math.min(T.v, 10 + 14 * df); T.slow = Math.max(T.slow, .7 * (1 - df)); T.imp = 0; T.inv = Math.max(T.inv, .75); voz(T, 'dano'); suena(T, SFX.tacle); spray(12, (r.x + T.x) / 2, 1.2, pz(T), ['#ffffff', T.c], 7, -r.v * .8); r.shake = .15;
  avisa(r, r.tac >= P.ko ? '¡K.O. listo!' : `Tacleada ${r.tac}`, r.tac >= P.ko ? 'red' : 'sun', .7); avisa(T, '¡Te taclearon!', 'red', .7);
}
// Cada toque o tecla acorta el aturdimiento; mientras más rápido, antes te levantas
const PULSO = .17;
function forcejear(r) { const t = performance.now(); if (race.toma || t - (r.pulT || 0) < 45) return; r.pulT = t; r.ko = Math.max(.02, r.ko - PULSO); r.infT = race.t; spray(3, r.x + r.off, 1, pz(r), ['#ffffff', r.c], 6); tone(260 + 420 * (1 - r.ko / r.koMax), .06, 'square', .05); }
const defensa = r => 1 - (r.P.crece ? .8 - .4 * r.gig / GIG_MAX : 1) * (r.a === 'elefante' ? .65 : 1) * (r.Q === 'gigante' ? 1 - r.qN * .1 : 1); // Gigante aguanta más mientras más crece
function aturdir(q, t, plano) { q.ko = q.koMax = t * (1 - defensa(q)); q.plano = !!plano; q.gT = race.t; q.boost = q.imp = 0; q.paz = Math.max(q.paz, race.t + q.ko + DESCANSO); }
function crecer(r) { if (!r.P.crece || r.gig >= GIG_MAX) return; const a = r.gig / GIG_PASO | 0; r.gig = Math.min(GIG_MAX, r.gig + r.P.crece); const b = r.gig / GIG_PASO | 0; r.infT = race.t; if (b > a && r.view) r.view.sayQ = [a ? '¡Pisas más fuerte!' : '¡Ya puedes aplastar!', 'sun', 1.2]; }
const GEO_ONDA = new THREE.RingGeometry(.8, 1, 18);
function onda(x, z, k = 1, c = '#ffffff') { const m = new THREE.Mesh(GEO_ONDA, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, .12, z); m.frustumCulled = false; actors.add(m); race.ondas.push({ m, t: 0, k }); }
function aplastar(r) { // se dispara al alcanzar a alguien que iba adelante
  for (const q of race.racers) { if (q === r || amigo(r, q)) continue; const g = q.dist - r.dist, antes = r.gap[q.i] ?? g; r.gap[q.i] = g; if (r.gig < GIG_PASO || !vivo(q) || q.boost || q.inv || !(antes > 1.2 && g <= 1.2)) continue;
    jugada(r, `Aplastaste a ${q.name}`, 3.6, q); aturdir(q, Math.floor(r.gig / GIG_PASO) * .5, true); herir(q); suena(q, SFX.pison); r.shake = .25; spray(16, q.x + q.off, .3, pz(q), [scene.P.dash, q.c], 8, -r.v * .5); avisa(r, '¡Aplastado!', 'sun', .7); avisa(q, '¡Te aplastaron!', 'red', .8); onda(q.x + q.off, pz(q)); }
}
function sacudir(r, radio, t, texto) { // onda que aturde a quien esté cerca y en el suelo
  let n = 0; for (const q of race.racers) if (q !== r && !amigo(r, q) && vivo(q) && !q.boost && !q.inv && q.y < .6 && Math.abs(q.dist - r.dist) < radio) { aturdir(q, t, true); q.vis = 'S'; herir(q); avisa(q, texto, 'red', .8); n++; }
  onda(r.x + r.off, pz(r), radio / 6, PODERES[r.pod.t].col); suena(r, SFX.pison); r.shake = .25; spray(14, r.x + r.off, .2, pz(r), scene.P.dash, 8, -r.v * .8); if (n) avisa(r, texto, 'sun', .8);
}
function romper(r, w, k, c) { // Cometa casi al tope y Coloso pasan a través
  if (!(r.mec > 0) && !trono(r) && !rompeFu(r) && (!r.P.rompe || c > r.P.rompe)) return false; r.hits.add(w); r.hk = k; spray(18, r.x + r.off, 1, pz(r) - 1, [scene.P.rock, scene.P.log, r.pod ? PODERES[r.pod.t].col : r.c], 10, -r.v * .6); suena(r, SFX.pison); r.shake = .12; return true;
}
// Mecha y modo Evolución: lo que cambia el cuerpo del animal
// Lo que hace cada animal por su cuenta: mira al rival de al lado, se barre levantando polvo y festeja (o se agüita) en la meta
function actuar(r, dt) {
  let k = 0, d0 = 5; if (r.st === 'run' && race.t > 0) for (const q of race.racers) { if (q === r || q.st !== 'run' || q.dim) continue; const dz = q.dist - r.dist, dx = q.x + q.off - r.x - r.off, d = Math.abs(dz) + Math.abs(dx) * .4; if (Math.abs(dz) < 3 && Math.abs(dx) > .7 && d < d0) { d0 = d; k = dx > 0 ? -1 : 1; } } r.m.miraA = k * .75;
  if (r.st === 'run' && r.duck > 0 && r.y < .05 && dt && Math.random() < dt * 26 && cerca(r)) dust(r, 1);
  if (r.st !== 'done' || r.m.gs || race.t < r.time + .9 || race.foto?.win === r && calm) return; const i = r.pues ?? 0, n = race.racers.length; if (r.v > 5 && i) return; mover(r.m, race.t % 3 < 1 && i < n - 1 ? 'quieto' : i === 0 ? r.fest : i === n - 1 && n > 2 ? 'triste' : i < 3 ? 'feliz' : 'no');
}
function vestir(r) {
  if (race.evo) { const m = r.m; moverLeyenda(m, race.t, r.y, r.hat >= 0); if (m.leg && race.t % .12 < .02 && cerca(r)) spray(1, r.x + r.off, .8 + r.y + Math.random(), pz(r) + .9, LEGENDARIOS[r.a].luz, 3, 2);
    const u = (race.t - r.evT) / 1.1; if (u < 1.3) m.mat.emissive.setScalar(Math.max(0, .9 - u * 1.1)); if (u < 1) { m.body.rotation.y += (1 - (1 - u) ** 3) * Math.PI * 4; m.body.scale.multiplyScalar(1 + Math.sin(u * Math.PI) * .35); } }
  if (r.P.pie) { r.mK = clamp(r.mK + (r.mec > 0 ? .034 : -.12), 0, 1); if ((r.nP || r.mK) && !r.mecM) { r.mecM = mecha(r.c); r.m.root.add(r.mecM); } if (r.mecM) { r.mecM.visible = r.mK > 0 || r.nP > 0; r.mecM.traverse(o => { if (o.isMesh) o.renderOrder = 0; }); poseMecha(r.mecM, r.m, r.mK, tienePiezas(r), r.y, race.t); if (r.mK > .9 && race.t % .1 < .02) spray(1, r.x + r.off, 1.2 + r.y, pz(r) + 1.4, ['#5fe3ff', '#ffffff'], 3, 3); } }
}
// Lo que se ponen los tres poderes de gala; se llama con la pose del cuadro ya puesta
function vestirNoble(r) {
  const P = r.P, m = r.m, on = r.esp > 0 && r.st !== 'out'; r.eK = clamp((r.eK || 0) + (on ? .08 : -.1), 0, 1); const u = r.eK, t = race.t;
  if (P.moda) { const lleno = on || r.pod.n >= NIVEL_MAX; if (lleno && !r.nob) { r.nob = hacerDivo(); m.root.add(r.nob.g); r.nob.len = lentesDivo(); m.head.add(r.nob.len); const c = ROSTRO[r.a] || [0, .1, -.62]; r.nob.len.position.set(0, c[1], c[2]); r.nob.len.scale.setScalar(c[3] || 1); }
    if (r.nob) { const N = r.nob; N.boa.visible = N.len.visible = lleno && r.st !== 'out'; N.boa.position.y = m.body.position.y + 1.25 + r.y; N.boa.rotation.y = Math.sin(t * 6) * .1; N.al.visible = u > .02; N.al.scale.z = u; if (on && t % .12 < .02 && cerca(r)) spray(1, r.x + r.off + (Math.random() - .5) * 5, 1 + Math.random() * 1.6, pz(r) - 2 + Math.random() * 4, ['#ffffff'], 2, -r.v * .3); } return; }
  if (P.sapos) { if (!r.nob) { r.nob = { g: new THREE.Group(), L: [] }; actors.add(r.nob.g); r.nob.man = mandibula(); m.head.add(r.nob.man); const c = ROSTRO[r.a] || [0, .1, -.62]; r.nob.man.position.set(0, c[1] - .32 * (c[3] || 1), c[2] + .16); r.nob.man.scale.setScalar(c[3] || 1); } const N = r.nob; N.man.visible = r.nP > 2 || on;
    while (N.L.length < P.sapos) { const q = new THREE.Mesh(geoSapo(P.rojo), MAT); q.frustumCulled = false; N.g.add(q); q.position.set(r.x + r.off, 0, pz(r) + 3); N.L.push(q); }
    N.L.forEach((q, i) => { q.visible = i < r.nP && r.st !== 'out' && r.m.root.visible; const f = i / 2 | 0, l = i % 2 ? 1 : -1, hop = Math.abs(Math.sin(t * (on ? 13 : 8) + i * 1.3)), o = q.userData, x = l * (on ? 1.25 + f * .3 : .75 + f * .16), z = on ? -3.2 + f * 1.1 : 1.2 + f * .8; o.x = (o.x ?? x) + (x - (o.x ?? x)) * .12; o.z = (o.z ?? z + 3) + (z - (o.z ?? z + 3)) * .12; o.X = (o.X ?? r.x + r.off) + (r.x + r.off - (o.X ?? r.x + r.off)) * .22; q.position.x = o.X + o.x; q.position.z = pz(r) + o.z; q.position.y = hop * (on ? .85 : .45); q.rotation.x = (hop - .5) * .3; q.scale.setScalar(on ? 1.15 : .85); }); return; }
  if (P.embiste) { if (!r.nob) { r.nob = hacerImparable(); m.root.add(r.nob.g); } const N = r.nob, k = Math.max(u, clamp(r.glo / 100, 0, 1) * .55), va = r.st === 'run' && k > .12; N.cuna.visible = va && u > .02; N.rayas.visible = va; N.g.position.y = r.y; N.rayas.scale.set(1, 1, k * (1 + Math.sin(t * 23) * .15)); N.cuna.scale.setScalar(Math.max(.01, u * (1 + Math.sin(t * 19) * .05))); if (on && t % .06 < .02 && cerca(r)) spray(2, r.x + r.off, .4 + Math.random() * 1.6, pz(r) + 1.2, ['#bfefff', '#ffffff', '#ffc93c'], 4, 4); return; }
  if (P.luz) { const lleno = on || r.pod.n >= NIVEL_MAX; if ((lleno || r.glo >= P.meta / 2) && !r.nob) { r.nob = hacerEmperador(); m.root.add(r.nob.g); } if (!r.nob) return; const N = r.nob, sube = u * .95 + Math.sin(t * 3) * .1 * u, va = r.st !== 'out'; N.trono.visible = u > .02 && va; N.arm.visible = lleno && va; N.capa.visible = lleno && va && u < .5; N.halo.visible = va && (lleno || r.glo >= P.meta / 2);
    m.body.position.y += sube; N.g.position.y = r.y + sube; N.trono.position.y = -.3; N.trono.scale.setScalar(Math.max(.01, u)); const cy = m.head.position.y; N.halo.position.y = Math.max(1.7, cy + .15); N.halo.rotation.z = t * .5; N.halo.scale.setScalar(.6 + .4 * Math.min(1, r.glo / P.meta + u)); N.capa.rotation.x = -.5 - Math.sin(t * 8) * .12; if (!(r.fuego > 0) && (on || N.oro)) { m.mat.emissive.set('#ffb300').multiplyScalar(on ? .35 : 0); N.oro = on; } if (on && t % .08 < .02 && cerca(r)) spray(1, r.x + r.off, .8 + Math.random() * 2, pz(r) + 1.3, ['#ffe27a', '#ffffff'], 3, 3); }
}
function formaMaxima(r) { // nivel 5: cada poder transforma a su animal
  if (!(r.pod?.n >= NIVEL_MAX) || !MAXIMO[r.pod.t]) return; const col = PODERES[r.pod.t].col, m = r.m; if (!r.mxM) { r.mxM = MAXIMO[r.pod.t](); m.root.add(r.mxM.g); r.mxY = r.mxM.g.position.y; }
  const X = r.mxM, t = race.t + r.i; X.f(t); const y = X.g.position.y; X.y = r.y; X.g.position.y = (r.pod.t === 'mecha' ? y : r.mxY) + r.y; X.on = r.st !== 'out' && (!X.solo || X.solo(r)) && !(r.ko > 0); X.g.visible = X.on; if (!(r.fuego > 0)) m.mat.emissive.set(col).multiplyScalar(.2 + Math.sin(t * 5) * .08);
  if (race.t > 0 && r.st === 'run' && race.t % .14 < .02 && cerca(r)) spray(1, r.x + r.off, .5 + r.y + Math.random(), pz(r) + .9, [col, '#ffffff'], 3, 2);
}
function posePoder(r) { // tamaño, aplastado y noqueado; se aplica después de la pose normal
  r.esc = (r.esc ?? 1) + ((1 + r.gig * GIG_ESC + (r.Q === 'gigante' ? r.qN * .06 : 0) + (r.fu === 'titan' && enFu(r) ? .5 : 0)) * (race.evo ? ESCALA_EVO[r.eta] : 1) * (r.enc > 0 ? .5 : 1) - (r.esc ?? 1)) * (r.enc > 0 ? .2 : .06); r.m.root.scale.setScalar(r.esc); vestir(r); if (r.fu) vestirFusion(r); else if (r.Q) vestirToque(r); if (r.P.espT) vestirNoble(r); formaMaxima(r); if (r.vuel > 0 && !r.alM) { r.alM = alas(); r.m.root.add(r.alM); } if (r.alM) { r.alM.visible = r.vuel > 0; r.alM.position.y = r.y; for (const a of r.alM.children) a.rotation.z = a.userData.k * Math.sin(race.t * 16) * .5; } const hie = race.t > 0 && race.t < r.hieT && (r.kind === 'net' || r.ko > 0) && r.st === 'run'; if (hie && !r.hieM) { r.hieM = new THREE.Mesh(new THREE.BoxGeometry(2, 2.7, 2.6), MAT_HIELO); r.hieM.position.y = 1.35; r.hieM.frustumCulled = false; r.m.root.add(r.hieM); } if (r.hieM) { if (r.hieM.visible && !hie) spray(18, r.x + r.off, 1.4, pz(r), ['#9fe4ff', '#ffffff'], 8); r.hieM.visible = hie; } if (hie || !(r.ko > 0)) return; const b = r.m.body, k = Math.min(1, r.ko * 6);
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
const cerca = r => local().some(h => !h.dim && Math.abs(h.dist - r.dist) < 40) || !!race.mira && Math.abs(views[0].r.dist - r.dist) < 40;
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
/* ---------- personalidad de los rivales (rivales.js) ---------- */
const habla = (r, k, gesto) => { if (!simular.on) emitir(r, ['P', k, Math.random() * PERSONAS[r.per].L[k].length | 0, gesto ? 1 : 0]); };
// A quién le hace caso: primero a una persona y, si no hay cerca, a cualquier otro
const presa = (r, f) => { const L = race.racers.filter(q => q !== r && !amigo(r, q) && q.st === 'run' && !q.dim && f(q)).sort((a, b) => Math.abs(a.dist - r.dist) - Math.abs(b.dist - r.dist)); return L.find(persona) || L[0]; };
function copiarle(r) { const q = r.R() < .35 && presa(r, q => Math.abs(q.dist - r.dist) < 60); if (!q) return; r.goal = esVF(pregunta(r, r.qi)) && q.lane === 1 ? 0 : q.lane; habla(r, 'truco'); }
// Devuelve true si en este instante no debe hacer nada más
function conducta(r) {
  const t = race.t, g = race.gates[r.qi], w = race.rows[r.ri], dw = w && w.z > r.dist - 1 ? w.z - r.dist : 999, libreP = !r.dim && !r.help && !r.gri && (g === undefined || g - r.dist > 60), enQ = g !== undefined && g - r.dist < L_QUIZ; r.pV = 0;
  if (r.res.length !== r.pR) { r.pR = r.res.length; if (r.per === 'sabelotodo' && r.res[r.pR - 1] && r.R() < .6) habla(r, 'truco'); }
  if (r.per === 'tramposo') { // atajos: o le salen, o lo cachan y se frena él solo
    if (r.ata) { if (t < r.ata) { r.pV = 6; return false; } r.ata = 0; if (r.R() < .45) { r.cach = t + 1.3; mover(r.m, 'no'); habla(r, 'falla'); } }
    if (t < (r.cach || 0)) r.pV = -9; else if (t > r.pT && libreP && !enQ && !r.boost && dw > r.v * 1.3) { r.pT = t + 9 + r.R() * 5; r.ata = t + 1.8; habla(r, 'truco'); }
  } else if (r.per === 'miedoso') {
    if (r.jd !== null && !r.jv && r.jd < 17 && t > r.pJ) { r.pJ = t + 9; r.imp = Math.max(r.imp, 1.5); habla(r, 'jefe'); }
    if (r.inv > .3 && !r.boost && t > r.pJ) { r.pJ = t + 6; r.imp = Math.max(r.imp, 1.3); habla(r, 'truco'); }
    if (t > r.pT && libreP && !enQ && dw > r.v * 1.2) { const q = presa(r, q => Math.abs(q.dist - r.dist) < 4.5 && Math.abs(q.lane - r.lane) < 2); if (q) { r.pT = t + 4.5; const l = [r.lane - 1, r.lane + 1].filter(k => k >= 0 && k < 3).sort((a, b) => Math.abs(b - q.lane) - Math.abs(a - q.lane))[0]; if (Math.abs(l - q.lane) > Math.abs(r.lane - q.lane)) act(r, l > r.lane ? 1 : 0); else r.imp = Math.max(r.imp, .8); if (r.R() < .6) habla(r, 'truco'); } }
  } else if (r.per === 'picado') { // si lo rebasan se enoja: acelera para regresar el rebase, pero se distrae
    const pos = race.racers.filter(q => q !== r && q.dist > r.dist).length, antes = r.pos ?? pos; r.pos = pos;
    if (pos > antes && t > r.pT && !r.dim && r.v > 15) { const q = presa(r, q => q.dist > r.dist && q.dist < r.dist + 8); if (q) { r.pT = t + 7; r.eno = t + 3.2; habla(r, 'truco'); } }
    if (t < (r.eno || 0)) r.pV = 3.5; else if (r.eno) { r.eno = 0; if (pos < (r.posE ?? 99)) habla(r, 'sale'); } if (t < (r.eno || 0)) r.posE = r.posE ?? pos; else r.posE = undefined;
  }
  else if (r.per === 'presumido') {
    if (t < (r.luc || 0)) r.pV = -7; else if (t > r.pT && libreP && !r.boost && dw > r.v * 1.2 && !race.racers.some(q => q !== r && q.st === 'run' && q.dist > r.dist - 7) && presa(r, q => r.dist - q.dist < 90)) { r.luc = t + 1.8; r.pT = t + 11; habla(r, 'truco', true); }
  } else if (r.per === 'dormilon') {
    if (t < 1.1) { if (!r.pI) { r.pI = 1; habla(r, 'sale'); } r.pV = -15; return true; }
    if (r.nap) { if (t < r.nap && !r.boost && !presa(r, q => persona(q) && Math.abs(q.dist - r.dist) < 2.5)) { r.pV = -20; return true; } r.nap = 0; r.imp = Math.max(r.imp, 3.4); habla(r, 'despierta', true); }
    else if (r.pN < (race.total > 1800 ? 2 : 1) && r.dist > race.total * (.3 + r.pN * .33) && libreP && !enQ && !r.boost && dw > 26 && !(r.jd !== null && r.jd < 25) && r.R() < .03) { r.pN++; r.nap = t + 2.4; habla(r, 'truco'); return true; }
  } else if (r.per === 'atrabancado') {
    if (r.hits.size !== r.pN) { r.pN = r.hits.size; if (r.R() < .7) habla(r, 'choca'); } else if (t > r.pT && r.v > 22 && cerca(r)) { r.pT = t + 16 + r.R() * 6; habla(r, 'truco'); }
  } else if (r.per === 'copion') {
    if (!r.pI && r.dist > race.total * .87) { r.pI = 1; if (presa(r, q => Math.abs(q.dist - r.dist) < 45)) { r.imp = Math.max(r.imp, 2.6); habla(r, 'final'); } }
    if (libreP && !enQ && r.R() < .02 && dw > r.v * 1.15) { const q = presa(r, q => q.dist > r.dist + 6 && q.dist < r.dist + 70); if (q && q.lane !== r.lane) act(r, q.lane > r.lane ? 1 : 0); }
  }
  return false;
}
const dichos = []; // no se repite ninguno de los últimos 30
function picar(r) { if (r.per && Math.random() < .5) { habla(r, 'pica'); return; } let i; do i = Math.random() * PIQUES.length | 0; while (dichos.includes(i)); dichos.push(i); if (dichos.length > 30) dichos.shift(); emitir(r, ['i', i]); }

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
  if (k === 2) for (const q of race.racers) { if (q === r || q.kind === 'net' || q.st !== 'run') continue; const g = race.gates[q.qi], d = q.qi + (g - q.dist < L_QUIZ + 5 ? 1 : 0); for (let i = d; i < Math.min(FASES, d + MALDITAS); i++) dificil(q, i, 'maldición de Eustaquio, súper difícil'); }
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
  if (f.fase === 0 && D.length) { f.fase = 1; f.t0 = race.t; for (const v of views) if (f.g.includes(v.r)) v.fl.className = 'fl espera'; SFX.foto(); const g = f.g.find(r => r.kind === 'human' && r.st === 'done'); if (g) jugada(g, 'Final de fotografía', 5.2, f.g.find(q => q !== g)); }
  if (f.fase === 1 && (f.g.every(r => r.st !== 'run') || race.t > f.t0 + T_EMPATE + .1)) { f.fase = 2; f.t = 0; veredicto(f); f.win.gT = -9; voz(f.win, 'fin'); f.win.gl.s = 1.8; for (const v of views) if (f.g.includes(v.r)) { v.d.classList.add('gano'); destello(v, 'flash'); } }
  if (f.fase === 2 && f.t > 4.2) { for (const v of views) v.d.classList.remove('cine', 'gano'); race.foto = null; race.fotoYa = true; return 1; }
  return race.id || f.fase ? 1 : .3;
}
const datosE = r => [r.ok, r.lives, nEsq(r)];
function porque() { const [a, b] = ranking().filter(r => empatados().includes(r)); if (!b) return -2; const A = datosE(a), B = datosE(b); return A.findIndex((x, i) => x !== B[i]); } // -2: no hubo empate; -1: iguales en todo
function notaEmpate() {
  const [a, b] = ranking().filter(r => empatados().includes(r)); if (!b) return ''; const A = datosE(a), B = datosE(b), por = porque(), yo = a.name === 'Tú', d = Math.abs(a.time - b.time).toFixed(2);
  return `${a.name} y ${b.name === 'Tú' ? 'tú' : b.name} empataron en la meta, con ${d} s de diferencia. ${yo ? 'Ganas' : `Gana ${a.name}`} por ${por < 0 ? 'una nariz: iguales en todo lo demás' : `${['aciertos', 'vidas', 'obstáculos esquivados'][por]}: ${A[por]} contra ${B[por]}`}.`;
}
function veredicto(f) {
  const E = ranking().filter(r => empatados().includes(r)), [a, b] = E, V = datosE, N = ['aciertos', 'vidas', 'esquivados']; let por = -1;
  if (b) por = V(a).findIndex((x, i) => x !== V(b)[i]); const G = b ? E : ranking().filter(r => f.g.includes(r)); G.length = Math.min(4, G.length);
  f.win = G[0]; race.nota = b ? notaEmpate() : `${G[0].name} ${G[0].name === 'Tú' ? 'cruzaste' : 'cruzó'} antes por muy poco.`;
  for (const v of views) if (f.g.includes(v.r)) { const th = el('div', { className: 'fr' }, el('span'), ...N.map((n, i) => el('span', { textContent: n, className: i === por ? 'cl' : '' }))); v.foto.replaceChildren(el('b', { textContent: f.win === v.r ? '¡Ganaste!' : `¡Gana ${f.win.name}!` }), el('p', { textContent: race.nota }), th, ...G.map((r, i) => { const d = el('span', { className: 'dot' }); d.style.background = r.c; return el('div', { className: 'fr' + (i ? '' : ' gana') }, el('span', {}, d, r.name), ...V(r).map((x, i) => el('span', { textContent: x, className: i === por ? 'cl' : '' }))); })); }
}
// En la foto de la meta no se dibuja lo que quede entre la cámara y la pista (faroles, árboles)
const CORTE = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e6), new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6)]; R3.localClippingEnabled = true; for (const m of [MAT, MAT_LUZ]) { m.clippingPlanes = CORTE; m.clipIntersection = true; }
const despejar = si => { CORTE[0].constant = si ? 5.6 : 1e6; CORTE[1].constant = si ? .12 : 1e6; };
function camFoto(v) {
  const f = race.foto, asp = v.w / v.h; if (f.win) { // retrato del ganador, de frente
    const q = f.win.m, p = q.root.position, h = q.head.position.y * q.root.scale.y, a = (asp < .95 ? .2 : .3) + (calm ? 0 : f.t * .03), l = 2.9 * (h + 1.6) * (asp < .95 ? 1.25 : 1); v.h < 420 ? cam.setViewOffset(v.w, v.h, v.w * .24, 0, v.w, v.h) : cam.setViewOffset(v.w, v.h, 0, v.h * .06, v.w, v.h); cam.aspect = asp; cam.fov = 44; cam.position.set(p.x + Math.sin(a) * l, h * .6 + .9, pz(f.win) - Math.cos(a) * l); cam.lookAt(p.x, (h + 1.5) / 2 - l * (v.h < 420 ? -.04 : .06), pz(f.win)); cam.updateProjectionMatrix(); return;
  }
  const k = calm ? 1 : Math.min(1, f.t / 2.6), n = asp < .95 ? 1.45 : 1, A = f.g.filter(r => r.dist < race.total + 9), d = A.length ? Math.max(A.reduce((s, r) => s + r.dist, 0) / A.length, Math.max(...A.map(r => r.dist)) - 3) : race.total, e = Math.max(1, ...A.map(r => r.m.root.scale.y * r.m.head.position.y / 3.2)), z = -Math.min(d, race.total + 3); if (f.fase === 0) f.k = k; const u = f.fase ? 1 : f.k;
  cam.clearViewOffset(); cam.aspect = asp; cam.fov = (52 - 17 * u) * n; cam.position.set((12 - 2.5 * u) * e, 2.6 - .7 * u, z + 1.5 - 3 * u); cam.lookAt(0, (f.fase > 1 ? .4 : 1.4) * e, z); cam.updateProjectionMatrix();
}
function destello(v, c) { if (!v) return; v.fl.className = 'fl'; void v.fl.offsetWidth; v.fl.className = 'fl on ' + c; }

/* ---------- vistas y HUD ---------- */
const TOUCH = matchMedia('(pointer:coarse)').matches;
const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12V6l4-3 5 4 5-4 4 3v6z"/></svg>';
const BANDERA = `<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M3 2v31" stroke="#12343b" stroke-width="4" stroke-linecap="round"/><path d="M4 3h24v17H4z" fill="#fffdf8" stroke="#12343b" stroke-width="2.5"/>${[0, 1, 2, 3].map(x => [0, 1, 2].map(y => (x + y) % 2 ? '' : `<path d="M${5 + x * 5.6} ${4 + y * 5.2}h5.6v5.2h-5.6z" fill="#12343b"/>`).join('')).join('')}</svg>`;
const CREMA = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + [[24, 58, 17], [68, 50, 15], [48, 76, 19], [84, 78, 12], [10, 82, 11], [44, 46, 10]].map(([x, y, q], i) => `<path fill="${i % 2 ? '#fff8ec' : '#ffe9cf'}" d="${Array.from({ length: 14 }, (_, k) => { const a = k * .4488 + i, w = q * (k % 2 ? .86 : 1); return (k ? 'L' : 'M') + (x + Math.cos(a) * w).toFixed(1) + ' ' + (y + Math.sin(a) * w).toFixed(1); }).join('')}Z"/>`).join('') + '</svg>';
// Imagen de una pregunta: bandera o silueta
const ponImg = (n, Q) => { const g = Q?.img; n.className = 'imq' + (g?.sil ? ' sil' : ''); n.hidden = !g; n.innerHTML = g?.flag || ''; if (g?.sil) n.append(el('img', { src: thumbs[g.sil], alt: '' })); return n; };
const letraB = i => el('b', { className: 'le', textContent: 'ABC'[i] });
function makeViews() {
  $('hud').replaceChildren(); const J = local(), L = J.length || !race.id ? J : [race.racers[0]]; race.mira = !!race.id && !J.length; document.body.classList.toggle('solo', L.length === 1);
  views = L.map(r => { const d = el('div', { className: 'view' }); d.classList.toggle('sinv', !!race.sinV); d.innerHTML = `<div class="top"><div class="prog"><u><s></s></u></div><div class="lives"></div></div><div class="eqs" hidden><b></b><b></b></div><div class="pos"><b></b><small></small></div><div class="quiz"><div class="ask"><small></small><i class="imq" hidden></i><span></span><em></em></div><div class="opts"><button></button><button></button><button></button></div></div><div class="vi"></div><div class="crema">${CREMA}</div><div class="pel"></div><div class="ret" hidden><i></i><b></b><small></small></div><div class="fl"></div><div class="foto"></div><div class="big"></div><div class="est"><i><b></b></i></div><div class="pw"><i><b></b></i><span></span></div><button class="hat" tabindex="-1" hidden><img alt=""><span><b></b><small></small></span></button><button class="podB" tabindex="-1" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span><b></b><small></small></span></button><div class="libre"><b></b><i><u></u></i></div><div class="hint"></div>`;
    const f = s => d.querySelector(s), v = { r, d, pos: f('.pos'), posN: f('.pos b'), posD: f('.pos small'), via: f('.prog s'), prog: f('.prog'), lives: f('.lives'), quiz: f('.quiz'), cat: f('.ask small'), ask: f('.ask span'), img: f('.ask .imq'), eqs: f('.eqs'), bar: f('.ask em'), opts: [...d.querySelectorAll('.opts button')], big: f('.big'), hint: f('.hint'), fl: f('.fl'), crema: f('.crema'), pel: f('.pel'), ret: f('.ret'), retN: f('.ret b'), retM: f('.ret small'), foto: f('.foto'), lib: f('.libre'), libT: f('.libre b'), libB: f('.libre u'), est: f('.est'), estB: f('.est b'), pw: f('.pw'), pwB: f('.pw b'), pwT: f('.pw span'), hat: f('.hat'), hatI: f('.hat img'), hatN: f('.hat b'), hatD: f('.hat small'), pod: f('.podB'), podN: f('.podB b'), podD: f('.podB small'), hg: puertaAyuda(), gg: grieta() }; world.add(v.hg, v.gg); v.hat.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); act(r, r.ko > 0 ? 4 : 5); }; v.pod.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); act(r, r.ko > 0 ? 4 : 6); }; if (r.pod) { v.pod.querySelector('path').setAttribute('d', PODERES[r.pod.t].i); v.pod.style.setProperty('--c', PODERES[r.pod.t].col); }
    v.marcas = race.gates.map(g => { const i = el('i', {}, el('span')); i.style.left = g / race.total * 100 + '%'; return i; }); const meta = el('em'); meta.innerHTML = BANDERA; v.prog.append(...v.marcas, meta); if (muchos()) v.prog.classList.add('llena');
    v.dots = race.racers.map(q => { const b = el('b'), g = q === r || !muchos(); b.style.background = q.c; if (g && race.racers.length) b.append(el('img', { src: CABEZAS[q.a + q.c] || '', alt: '' })); if (g) b.classList.add('cara'); if (race.eq) b.style.boxShadow = `0 0 0 3px ${EQUIPOS[q.eq].c},0 0 0 5px var(--ink)`; if (q === r) { b.classList.add('me'); b.style.zIndex = 3; } v.prog.append(b); return b; });
    if (race.racers.length < 2) v.pos.hidden = true;
    v.opts.forEach((b, k) => { b.tabIndex = -1; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (r.dim) { if (!race.paused && k < 2) contestar(r, k); } else if (r.ko > 0) act(r, 4); else if (r.st === 'run' && !race.paused) r.lane = k; }; });
    v.hint.textContent = L.length === 1 ? (TOUCH ? 'Desliza para moverte, saltar o agacharte. Toca para usar tu sombrero o tu poder' : 'Flechas o WASD: muévete, salta (arriba) y agáchate (abajo). Sombrero o poder: E o Enter') : `${r.name}: ${r.keys.n}. Sombrero o poder: ${r.keys.un}`;
    $('hud').append(d); if (race.mira) mirar(v); else r.view = v; return v; }); placeViews();
}
function mirar(v) { v.d.classList.add('mira'); v.d.append(v.mir = el('div', { className: 'mirando' })); }
function seguirLider() { const v = views[0], O = race.racers.filter(q => q.st === 'run').sort((a, b) => b.dist - a.dist), r = O[0] || ranking()[0]; if (v.r !== r && (v.r.st !== 'run' || race.t - (v.cambio ?? -9) > 3)) { v.r = r; v.cambio = race.t; } v.mir.textContent = `Viendo a ${v.r.name}`; }
function placeViews() {
  const n = views.length, wide = W >= H, [cx, cy] = n === 1 ? [1, 1] : n === 4 ? [2, 2] : wide ? [n, 1] : [1, n];
  views.forEach((v, i) => { v.w = W / cx; v.h = H / cy; v.x = i % cx * v.w; v.y = (i / cx | 0) * v.h; Object.assign(v.d.style, { left: v.x + 'px', top: v.y + 'px', width: v.w + 'px', height: v.h + 'px' }); });
}
// Los avisos van en el cielo: debajo de la pregunta, junto al recuadro del jefe y sin tapar a tu animal
function acomodar(v) { const q = v.quiz.classList.contains('on') ? v.quiz.offsetTop + v.quiz.offsetHeight + 14 : 0, j = !v.ret.hidden && !v.jt; v.big.style.setProperty('--by', Math.max(q, v.h * .17) + 'px'); v.big.style.setProperty('--bd', j ? v.ret.offsetWidth + 16 + 'px' : '0px'); }
function say(r, t, cls, s) { const v = r.view; if (!v) return; v.big.textContent = t; v.d.classList.toggle('grita', race.t < .06 || !!r.dim); acomodar(v); v.big.className = 'big'; void v.big.offsetWidth; v.big.className = 'big on ' + (cls || ''); v.sayT = s; }
const set = (o, k, e, v) => { if (o[k] !== v) { o[k] = v; e(v); } };
function hud(v, dt) {
  const r = v.r, rk = ranking().indexOf(r) + 1; set(v, '_p', x => { v.posN.textContent = x + 'º'; v.pos.classList.toggle('oro', x === 1); if (v.posA && race.t > .5) { v.pos.classList.remove('sube', 'baja'); void v.pos.offsetWidth; v.pos.classList.add(x < v.posA ? 'sube' : 'baja'); if (r.st === 'run' && race.t > 2 && race.t - (v.rebT || 0) > .6) { v.rebT = race.t; x < v.posA ? SFX.rebase() : SFX.rebasado(); } } v.posA = x; }, rk); set(v, '_n', n => v.posD.textContent = `de ${n}`, race.racers.length); set(v, '_l', x => v.lives.innerHTML = Array.from({ length: r.vm }, (_, i) => i < x ? heart : heart.replace('<svg', '<svg class="no"')).join(''), r.lives);
  if (race.eq) { const p = puntosEq(); set(v, '_eq', () => { v.eqs.hidden = false; [...v.eqs.children].forEach((b, i) => { b.textContent = p[i]; b.style.background = EQUIPOS[i].c; b.classList.toggle('mio', i === r.eq); b.setAttribute('aria-label', `Equipo ${EQUIPOS[i].n}: ${p[i]}`); }); }, p.join()); }
  v.via.style.transform = `scaleX(${clamp(r.dist / race.total, 0, 1)})`; set(v, '_m', () => v.marcas.forEach((m, i) => { m.className = i < r.qi ? r.res[i] === false ? 'mal' : r.res[i] ? 'bien' : 'paso' : i === r.qi ? 'sig' : ''; }), r.qi + '-' + r.res.length);
  race.racers.forEach((q, i) => { v.dots[i].style.left = clamp(q.dist / race.total, 0, 1) * 100 + '%'; v.dots[i].style.opacity = q.st === 'out' ? .3 : 1; });
  if (v.sayT > 0 && (v.sayT -= dt) <= 0) v.big.className = 'big'; v.hint.hidden = race.t > 4 || v.quiz.classList.contains('on') || !!race.tuto || race.etapa > 1 || race.grupo?.vez > 1;
  const kk = r.ko > 0 && r.koMax >= .8 && !race.toma; v.lib.classList.toggle('on', kk); if (kk) { v.libT.textContent = TOUCH ? '¡Toca rápido para zafarte!' : '¡Teclea rápido para zafarte!'; v.libB.style.transform = `scaleX(${1 - r.ko / r.koMax})`; }
  v.crema.style.opacity = r.st === 'run' ? Math.min(1, r.cie * 1.4) : 0;
  if (r.pod) {
    const k = cargaPoder(r), E = estadoPoder(r), listo = E && race.t > 0 && race.t % 5 > 2.6; v.pw.classList.toggle('on', r.st === 'run' && !r.dim); v.pw.classList.toggle('listo', !!E); v.pwB.style.clipPath = `inset(0 ${((1 - (E && !r.P.pie ? 1 : k)) * 100).toFixed(1)}% 0 0)`;
    set(v, '_pw', t => { v.pwT.textContent = t; if (!E && r.Q && !r.fu) v.pwT.append(iconoP(r.Q)); v.pwB.style.backgroundColor = E ? '' : PODERES[r.pod.t].col; }, listo ? E : `${nombreF(r.pod)} ${r.pod.n}`); set(v, '_pe', e => v.pwB.style.backgroundColor = e ? '' : PODERES[r.pod.t].col, !!E);
  }
  if (race.evo) { const tope = r.niv >= NIVEL_EVO; v.pw.classList.toggle('on', r.st === 'run' && !r.dim && race.t > 0); v.pw.classList.toggle('listo', tope); v.pwB.style.clipPath = `inset(0 ${tope ? 0 : ((1 - r.xp / costoEvo(r.niv)) * 100).toFixed(1)}% 0 0)`; set(v, '_pw', t => { v.pwT.textContent = t; v.pwB.style.backgroundColor = tope ? '' : '#3fd8ef'; }, tope ? 'Legendario' : r.niv === NIVEL_EVO - 1 && r.xp >= costoEvo(r.niv) ? `Te ${metaLeg(r) - r.ok === 1 ? 'falta 1 acierto' : `faltan ${metaLeg(r) - r.ok} aciertos`}` : `${ETAPAS_EVO[r.eta]}, nivel ${r.niv}`); }
  const g = race.gates[r.qi], fin = !r.dim && r.last && race.t - r.last.t < 1.9, h = r.help, run = r.st === 'run';
  if (v.sayQ && !(v.sayT > .3)) { say(r, ...v.sayQ); v.sayQ = null; }
  if (r.st === 'done' && !r.anun && !(race.foto && race.foto.fase < 3) && race.t > r.time + T_EMPATE + .15) { r.anun = true; say(r, `¡${rk}º lugar!`, 'sun', 1.9); }
  const lq = verDesde(r), D = r.dim, c = D ? { Q: D.Q, or: D.or, key: D.key, dim: true, left: 1 - D.t / T_MAGIA } : fin ? r.last : run && h ? { Q: h.Q, or: h.or, key: h.key, help: true, left: (h.z - r.dist) / L_AYUDA } : run && g - r.dist < lq ? { Q: pregunta(r, r.qi), hard: !!r.hq[r.qi], or: ordenQ(r, r.qi), key: r.qi, left: (g - r.dist) / lq } : null;
  if (views.length === 1) apagarMusica(race.paused ? 2 : c && !fin && !c.help ? !c.dim && r.qi === FASES - 1 ? 3 : 1 : 0); v.quiz.classList.toggle('on', !!c); v.quiz.classList.toggle('fin', !!fin);
  if (c) {
    set(v, '_q', k => { v.quiz.classList.toggle('help', !!c.help); v.quiz.classList.toggle('magia', !!(c.dim || c.hard)); v.quiz.classList.toggle('dos', !!c.dim); v.cat.textContent = c.help || c.dim ? c.Q[0] : `${r.apuQ === r.qi && !fin ? 'Apuesta por doble turbo' : `Fase ${k + 1} de ${FASES}`}: ${c.Q[0]}`; v.ask.textContent = c.Q[1]; v.cat.dataset.n = c.help || c.dim ? '' : c.hard ? '●●●' : ['', '●○○', '●●○', '●●●'][NIVEL_Q[race.q[r.i][k]]] || ''; const vf = esVF(c.Q); v.quiz.classList.toggle('vf', vf); v.quiz.classList.toggle('conI', !!c.Q.img); ponImg(v.img, c.Q); v.opts.forEach((b, i) => { b.hidden = c.dim ? i > 1 : vf && i === 1; b.replaceChildren(...(c.dim || vf ? [] : [letraB(i)]), el('span', { textContent: c.Q[2 + c.or[i]] ?? '' })); }); SFX.puerta(); if (v.sayT > 0) acomodar(v); }, c.key);
    v.bar.style.transform = `scaleX(${fin ? 0 : clamp(c.left, 0, 1)})`;
    v.opts.forEach((b, k) => { b.className = D ? (k === D.pick ? 'sel' : D.pick >= 0 ? 'no' : '') : fin ? (c.or[k] === 0 ? 'ok' : k === c.lane ? 'bad' : '') : (k === r.lane ? 'sel' : '') + (!c.help && !c.dim && c.or[k] && (ambas(r, c.key) || c.or[k] === tachada(r, c.key)) ? ' x' : ''); });
  }
  v.d.classList.toggle('endim', !!D); if (race.jefeOn) hudJefe(v, dt);
  if (D) { if (D.pick >= 0 && !D.dijo) { D.dijo = true; say(r, D.bien ? '¡Le agradó! Ganas su corona' : 'No le agradó. Ganas su pergamino maldito', 'mag', T_REGALO); } else if (!D.hi) { D.hi = true; say(r, '', '', .1); } }
  if (r.boost > 0 && !(v.bA > 0)) v.bM = r.boost; v.bM = Math.max(v.bM || 1, r.boost); v.bA = r.boost; const mod = r.fuego > 0 ? 'fuego' : r.boost ? 'turbo' : 'estela', kE = r.boost ? r.boost / v.bM : r.est;
  v.est.classList.toggle('on', run && !D && race.t > 0 && (kE > .03 || r.fuego > 0)); v.est.classList.toggle('max', kE >= .98); set(v, '_f', m => v.est.dataset.m = m, mod); v.estB.style.clipPath = `inset(${((1 - kE) * 100).toFixed(1)}% 0 0 0)`;
  if (r.pod) { const P = r.P, si = run && !D && sirve(r), t = si && P.lazo ? enMira(r) : null, ap = P.apuesta && r.apuQ === r.qi, T = views.length > 1 ? r.keys.un : TOUCH ? '' : 'E o Enter', ve = si && (!P.lazo || !!t); set(v, '_po', x => { v.pod.hidden = !x; }, ve); if (ve) set(v, '_pt', x => { [v.podN.textContent, v.podD.textContent] = x.split('|'); v.pod.classList.toggle('ya', !!t || !!ap || !!P.cada || !!P.espT); }, P.espT ? `${P.moda ? 'Alfombra roja' : P.sapos ? '¡Croac!' : P.embiste ? 'Embestida' : 'Trono'}${views.length > 1 ? ` (${T})` : ''}|${T || 'Toca para usarlo'}` : P.cada ? `Fantasma${views.length > 1 ? ` (${T})` : ''}|${T || 'Toca para usarlo'}` : P.lazo ? `${t ? `Laza a ${t.name}` : 'Lazo listo'}${views.length > 1 ? ` (${T})` : ''}|${t ? T || 'Toca ahora' : 'Busca a alguien en tu carril'}` : ap ? `Doble turbo|Sin ayuda. ${T ? T + ' para' : 'Toca para'} quitar` : `Apostar${T ? ` (${T[0] === 'E' ? 'E' : T})` : ''}|Sin ayuda, doble turbo`); v.d.classList.toggle('dosB', ve && r.hat >= 0); }
  const S = SOMBREROS[r.hat]; set(v, '_h', i => { v.hat.hidden = i < 0; if (S) { v.hatI.src = S.img; v.hatN.textContent = S.n; v.hat.classList.toggle('use', !!S.use); } }, run && !D ? r.hat : -1);
  if (S) set(v, '_d', t => v.hatD.textContent = t, S.use ? (views.length > 1 ? `Úsalo: ${r.keys.un}` : TOUCH ? 'Toca para usarlo' : 'Úsalo: E o Enter') : r.hat === BANANA || r.hat === BIRRETE ? S.d : `${S.d}: ${Math.ceil(r.hatT)} s`);
}
// Lo que se lee bajo la barra del poder cuando el poder está listo o en uso
function estadoPoder(r) { const P = r.P, L = []; if (P.moda) L.push([r.esp > 0 ? '¡Alfombra roja!' : `Estilo ${r.glo} de ${P.meta}`, r.esp > 0 || r.glo >= P.meta]); if (P.sapos) L.push([r.esp > 0 ? '¡CROAC!' : `Sapos ${r.nP} de ${P.sapos}`, r.nP > 2]); if (P.luz) L.push([r.esp > 0 ? '¡En tu trono!' : `Fe ${Math.floor(r.glo / P.meta * 100)} %`, r.esp > 0 || r.glo >= P.meta]); if (P.embiste) L.push([r.esp > 0 ? '¡Embestida!' : r.glo >= 100 ? '¡Impulso lleno!' : `Impulso ${Math.floor(r.glo)} %`, r.esp > 0 || r.glo >= 100]); if (P.pie) L.push([r.mec > 0 ? '¡Mecha activo!' : `Piezas ${r.nP} de ${P.pie}`, r.mec > 0]); if (P.ko) L.push([r.tac >= P.ko ? '¡K.O. listo!' : `Tacleadas ${r.tac} de ${P.ko}`, r.tac >= P.ko]); if (P.robo) L.push([`Velocidad +${r.rob}`, r.rob > 0]); if (P.zan) L.push([`Tamaño +${Math.round(r.gig * GIG_ESC * 100)} %`, r.gig >= GIG_PASO]); if (P.cada) L.push([r.fan > 0 ? '¡Eres fantasma!' : r.fanC > 0 ? `Fantasma en ${Math.ceil(r.fanC)} s` : '¡Fantasma listo!', r.fan > 0 || r.fanC <= 0]); if (P.carga) L.push([r.car >= P.carga ? '¡Rayo listo!' : `Cargas ${r.car} de ${P.carga}`, r.car >= P.carga]); if (P.bat) L.push([`Velocidad +${r.rob}`, r.rob > 0]); if (P.vuela) L.push([r.vuel > 0 ? '¡Estás volando!' : r.vuelC > 0 ? `Alas en ${Math.ceil(r.vuelC)} s` : 'Salta para volar', r.vuel > 0 || r.vuelC <= 0]); if (P.lazo) L.push([r.lazC > 0 ? `Lazo en ${Math.ceil(r.lazC)} s` : '¡Lazo listo!', r.lazC <= 0]); if (P.oro) { const x = r.oro.filter(h => !h.off && h.z > r.dist).length; L.push([`Dorados: quedan ${x}`, 0]); } if (P.regresa) { const x = P.regresa - (r.relQ === r.qi ? r.relN : 0); L.push([x ? `Regresos: ${x}` : 'Regresa en la próxima fase', x > 0]); } if (P.segunda) L.push([`Perdones: ${P.segunda - r.segU}`, r.segU < P.segunda]); if (P.dash) L.push([r.ninC > 0 ? `Impulso en ${Math.ceil(r.ninC)} s` : '¡Impulso listo!', r.ninC <= 0]); if (P.kunai) L.push([`Estrella ${r.nk} de ${P.kunai}`, r.nk >= P.kunai - 1]); if (P.iman && !P.repele) L.push([r.est >= 1 ? '¡Imán al máximo!' : 'Sigue una estela', r.est >= 1]); if (P.repele) L.push([r.repC > 0 ? `Empujón en ${Math.ceil(r.repC)} s` : '¡Empujón listo!', r.repC <= 0]); if (P.apuesta && r.apuQ === r.qi) L.push(['Apuesta: doble turbo', true]); if (P.racha) L.push([`Racha ${r.streak}`, r.streak > 1]); return L.find(x => x[1])?.[0] || ''; }
function drawView(v, dt) {
  if (v.r.dim) { drawDim(v, dt); return; }
  const TM = race.toma && (race.toma.a === v.r || race.toma.b === v.r);
  const FT = race.foto && race.foto.g.includes(v.r) && race.foto;
  const r = v.r, x = v.x, y = H - v.y - v.h, asp = v.w / v.h, d = r.dist, z = -d; R3.setViewport(x, y, v.w, v.h); R3.setScissor(x, y, v.w, v.h);
  for (const c of chunks) { const a = c.userData.i * CH; c.visible = a + CH > d - (FT?.win ? 170 : 25) && a < d + 220; }
  for (const m of obst) { const o = m.userData; m.visible = o.r.z > d - 4 && o.r.z < d + 200 && !r.clr.has(o.r) && !(r.hits.has(o.r) && (o.k < 0 || o.k === clamp(Math.round(r.x / LANE) + 1, 0, 2) || r.hk === o.k)); if (o.mov && m.visible) moverMovil(m, o.r.z - d, race.t, calm); }
  for (const g of hatObj) { const h = g.userData.it; g.visible = h.z > d - 1.5 && h.z < d + 200 && !h.off; { const q = !h.off && !h.c && race.racers.find(q => (q.P.iman || q.Q === 'iman') && q.hat < 0 && q.st === 'run' && h.z > q.dist && h.z - q.dist < 18 && Math.abs(q.x - laneX(h.k)) < 4.2); g.position.x += ((q ? q.x : laneX(h.k)) - g.position.x) * (q ? .13 : .3); } g.userData.h.position.y = 1 + Math.sin(race.t * 3 + h.z) * .15; g.userData.h.rotation.y = race.t * 1.8; }
  for (const g of tramoObj) { const q = g.userData.q; g.visible = q.z + q.L > d - (FT?.win ? 170 : 20) && q.z < d + 220; }
  for (const g of zonaObj) { const q = g.userData.q; g.visible = q.z + q.L > d - 6 && q.z < d + 200; if (g.visible) animarZona(g, race.t, calm); }
  for (const w of views) for (const h of w.r.oro) if (h.m) { h.m.visible = w === v && !h.off && h.z > d - 1.5 && h.z < d + 200; h.m.userData.h.position.y = 1.1 + Math.sin(race.t * 3 + h.z) * .15; h.m.userData.h.rotation.y = race.t * 1.8; }
  for (const w of views) w.hg.visible = w === v && !!r.help; if (r.help) v.hg.position.z = -r.help.z;
  v.gg.visible = !!r.gri; for (const w of views) if (w !== v) w.gg.visible = false; if (r.gri) { v.gg.position.set(laneX(r.gri.k), 0, -r.gri.z); v.gg.userData.giro.forEach((q, i) => q.rotation.z = race.t * (i % 2 ? -3 : 2) * (i + 1)); }
  for (const w of views) if (w.r.luces) for (const s of w.r.luces) if (s.m) s.m.visible = w === v && !(w.r.esp > 0) && s.z1 > d && s.z0 < d + 120; if (r.P.luz) MAT_LUZN.opacity = r.enLuz ? .62 + Math.sin(race.t * 9) * .1 : .42;
  if (r.P.lazo) { if (!v.mira3) { const g = new THREE.TorusGeometry(1.35, .09, 5, 18); g.rotateX(Math.PI / 2); v.mira3 = new THREE.Mesh(g, MAT_SOGA); v.mira3.frustumCulled = false; actors.add(v.mira3); } const q = sirve(r) && !v.jt ? enMira(r) : null; v.mira3.visible = !!q; if (q) { v.mira3.position.set(q.x + q.off, 1.3 + Math.sin(race.t * 7) * .25, pz(q)); v.mira3.rotation.set(Math.sin(race.t * 6) * .15, race.t * 5, 0); } } for (const w of views) if (w !== v && w.mira3) w.mira3.visible = false;
  for (const t of race.traps) t.m.visible = !!t.eco || t.src === r; // la trampa solo la ve quien la puso
  for (const g of gates) g.visible = -g.position.z > d - (g === gates[gates.length - 1] || FT ? 12 : r.st === 'run' ? -.4 : 12) && -g.position.z < d + 215;
  { const g = gates[r.qi]; if (g?.userData.l && r.st === 'run') moverPuerta(g, race.t, race.gates[r.qi] - d < 120 ? r.lane : -1, esVF(pregunta(r, r.qi)), calm); if (r.help) moverPuerta(v.hg, race.t, r.lane, false, calm); if (gates[r.qi + 1]?.userData.l && r.qi + 1 < FASES) moverPuerta(gates[r.qi + 1], race.t, -1, esVF(pregunta(r, r.qi + 1)), calm); }
  for (const q of race.racers) { const b = d - q.dist; q.m.mat.opacity = !FT && r.st === 'run' && q !== r && b > .8 && b < 12 ? .22 : (q.fan > 0 || q.som > 0) && !FT?.win ? .4 : 1; q.m.root.visible = Math.abs(b) < 215 && !q.dim && !(FT?.win && FT.win !== q); if (q.trM) q.trM.visible = !FT?.win; if (q.m.hat) q.m.hat.visible = q.m.mat.opacity === 1; { const ve = q.m.mat.opacity !== .22; if (q.m.ado) q.m.ado.visible = ve && !(q.m.hatI >= 0); if (q.m.extra) q.m.extra.visible = ve && !q.m.ado && !(q.m.hatI >= 0); } if (q.mxM) q.mxM.g.visible = q.mxM.on && q.m.mat.opacity !== .22; if (q.ins) q.ins.visible = q !== r && !FT && !TM && !(q.mkT > 0) && !(b > .8) && b > (muchos() ? -32 : -60) && !race.duelo && !(q.gl && race.t - q.gl.d < q.gl.s); if (q.mkM) q.mkM.visible = !FT?.win && q !== r && q.mkT > 0 && !(b > .8); }
  if (race.jefe3) race.jefe3.g.visible = false; const jv = race.jefeOn && !TM && !FT && ponerJefe(v, dt); if (race.jefeOn) verProyectil(v);
  const narrow = asp < .95 ? Math.min(1.9, (.95 / asp) ** .55) : v.h < 420 ? 1.22 : 1; v.cx = (v.cx ?? r.x) + (r.x + r.off - (v.cx ?? r.x)) * Math.min(1, dt * 8); v.fov = (v.fov || 58) + (((r.boost || r.imp) && !calm ? (r.boost ? 62 : 60) : 58) - (v.fov || 58)) * Math.min(1, dt * 2);
  r.shake = Math.max(0, (r.shake || 0) - dt); const s = calm ? 0 : r.shake * Math.sin(race.t * 70) * .15;
  cam.clearViewOffset(); cam.fov = v.fov; cam.aspect = asp; const sal = race.t < 0 && race.racers.length > 3 && asp < .95 ? Math.min(1, -race.t) : 0, lj = narrow * (1 + (race.evo ? .32 : .2) * ((r.esc ?? 1) - 1) + .3 * sal + .42 * (r.mK || 0)); // se aleja si creciste y, en la salida, para que quepan todos
  v.d.classList.toggle('ko', !!TM); if (TM) { for (const m of [...obst, ...hatObj, ...zonaObj]) m.visible = false; for (const q of race.racers) { const e = q === race.toma.a || q === race.toma.b; q.m.root.visible = e; q.m.mat.opacity = 1; if (q.trM) q.trM.visible = false; } camToma(v); ponerGlobos(v, true); paint(-1); return; }
  if (race.duelo) { camDuelo(v); return; }
  if (FT) { camFoto(v); despejar(!FT.win); ponerGlobos(v, FT); const k = sun.intensity; if (FT.win) sun.intensity = k + .25; paint(FT.win ? -1 : 1); despejar(false); sun.intensity = k; return; }
  if (v.jt && jv) { race.jefe3.g.visible = true; for (const c of chunks) { const a = c.userData.i * CH; c.visible = a + CH > d - 90 && a < d + 30; } for (const m of [...obst, ...hatObj]) if (m.position.z < z) m.visible = false; for (const g of gates) g.visible = false; if (v.pr) v.pr.g.visible = false; camJefe(v); ponerGlobos(v, true); enPenumbra(v.jt.k === 'vence' ? .25 : 1, () => paint(-1), true); sky.rotation.y = 0; return; }
  if (r.st === 'done') { v.orb = Math.min(2.6, (v.orb || 2.3) + dt * .12); const u = clamp(v.orb / 2.6, 0, 1), cx = v.fx = (v.fx ?? r.x) * (1 - Math.min(1, dt * 3.5)), l = (7 + (race.racers.length > 1 ? (narrow > 1 ? 2.5 : 0) + 4.5 * u : 0) + (muchos() ? 3 * u : 0)) * narrow, h = -race.total - 26, zz = z + (Math.min(z, h) - z) * u; cam.position.set(cx + Math.sin(v.orb * 1.15) * l, 3.4 + (muchos() ? 3.6 * u : 0), zz + Math.cos(v.orb * 1.15) * l); cam.lookAt(cx, 1.5, zz); }
  else { cam.position.set(v.cx * .86 * (1 - sal) + s, 4.7 * lj + r.y * .12, z + 7.6 * lj); cam.lookAt(v.cx * .86 * (1 - sal), 1.5, z - 9); }
  if (v.h < 420) cam.setViewOffset(v.w, v.h, 0, -v.h * .06, v.w, v.h); // deja ver las puertas bajo la pregunta
  const tn = tramoObj.some(g => g.userData.q.t === 'tunel' && cam.position.z < g.position.z + 3 && cam.position.z > g.position.z - g.userData.q.L - 3); v.tun = (v.tun || 0) + ((tn ? 1 : 0) - (v.tun || 0)) * Math.min(1, dt * 5); if (cam.position.y > 9) cam.position.y += (9 - cam.position.y) * v.tun; cam.updateProjectionMatrix(); pintarRayas(v, dt); ponerGlobos(v); if (jv && v.cap && v.cap.dist > d + 14) race.jefe3.g.visible = true; ponerBarra(v); const bs = [sun.intensity, hemi.intensity]; sun.intensity *= 1 - v.tun * .3; hemi.intensity *= 1 + v.tun * .15; v.pen = (v.pen || 0) + ((jv ? clamp(1.15 - (r.jd ?? 40) / 60, .5, 1) : 0) - (v.pen || 0)) * Math.min(1, dt * 2); if (v.pen > .02) enPenumbra(v.pen * .6, () => paint(1)); else paint(1); [sun.intensity, hemi.intensity] = bs; rayas.visible = false;  if (jv && v.retR) { race.jefe3.g.visible = true; espejoJefe(v); race.jefe3.g.visible = false; }
}
// La barra de carga va pegada al costado del animal y lo sigue por la pista
function ponerBarra(v) {
  const r = v.r, e = r.esc ?? 1, x = r.x + r.off + .95 * e; cam.updateMatrixWorld(); const a = _p.set(x, .55 + r.y, pz(r)).project(cam), ax = (a.x + 1) / 2 * v.w, ay = (1 - a.y) / 2 * v.h, b = _p.set(x, .55 + r.y + 1.25 * e, pz(r)).project(cam), h = clamp(ay - (1 - b.y) / 2 * v.h, 34, 96);
  v.est.style.transform = `translate(${clamp(ax, 8, v.w - 16).toFixed(1)}px,${(ay - h).toFixed(1)}px)`; v.est.style.setProperty('--h', h.toFixed(0) + 'px');
  if (r.pod || race.evo) { const c = _p.set(r.x + r.off, 0, pz(r) + .85 * e).project(cam), px = (c.x + 1) / 2 * v.w, py = (1 - c.y) / 2 * v.h, d = _p.set(r.x + r.off + .8 * e, 0, pz(r) + .85 * e).project(cam), w = clamp(((d.x + 1) / 2 * v.w - px) * 2, 56, 120); v.pw.style.width = w.toFixed(0) + 'px'; v.pw.style.transform = `translate(${clamp(px - w / 2, 8, v.w - w - 8).toFixed(1)}px,${Math.min(py, v.h - 34).toFixed(1)}px)`; }
}
// Pone cada globo sobre la cabeza de quien habla, de frente a la cámara de esta vista y sin salirse de la pantalla.
function ponerGlobos(v, FT) {
  cam.updateMatrixWorld(); const tan = Math.tan(cam.fov * Math.PI / 360), ya = [];
  // Primero el tuyo y luego los que ya estaban; de los demás se ven 2 a la vez, nunca encimados ni antes de arrancar
  const L = FT ? race.racers : [...race.racers].sort((a, b) => (b === v.r) - (a === v.r) || (a.gl?.d ?? 0) - (b.gl?.d ?? 0)); let otros = 0;
  for (const q of L) {
    const on = q.gl && race.t - q.gl.d < q.gl.s && q.m.root.visible && !(q === v.r && v.sayT > 0 && (views.length > 1 || v.h < 560 || race.t < 1) && !v.jt && !FT && q.st === 'run') && (FT || race.tuto || race.t > 2 || (q === v.r && race.t > 0)) && (FT || q === v.r || v.r.st !== 'run' || q.dist > v.r.dist - .8); if (on && !q.glM) { q.glM = hacerGlobo(); actors.add(q.glM.m, q.glM.p); } if (!q.glM) continue; const { m, p } = q.glM; m.visible = p.visible = false; if (!on) continue;
    const mat = globo(q.gl.t), { w: W0, h: H0 } = mat.userData, own = q === v.r && !FT && q.st === 'run', hy = (q.m.head.position.y + q.m.body.position.y + .55) * q.m.root.scale.y, x = q.x + q.off, z = pz(q) + q.m.head.position.z, T = new THREE.Vector3(x, hy, z).applyMatrix4(cam.matrixWorldInverse), D = -T.z; if (D < 1.5 || (!own && Math.abs(T.x) > D * tan * cam.aspect)) continue;
    const by = new THREE.Vector3(x, hy + (own ? .65 : .4), z).applyMatrix4(cam.matrixWorldInverse).y, hw = D * tan * cam.aspect, e = Math.min(1, (race.t - q.gl.d) * 8 + .3) * (own ? .8 : 1), s = Math.min(e, hw * (FT ? .9 : 1.24) / W0, FT ? 9 : D * tan * .17 / H0), w = W0 * s, h = H0 * s, cx = clamp(T.x, w / 2 - hw * .96, hw * .96 - w / 2); let cy = Math.min(by + h / 2, D * tan * (FT ? FT.win ? .6 : .8 : .97) - h / 2);
    if (!FT && !own) { if (otros > 1 || ya.some(o => Math.abs(o.cx / o.D - cx / D) < (o.w / o.D + w / D) / 2 && Math.abs(o.cy / o.D - cy / D) < (o.h / o.D + h / D) / 2)) { if (views.length < 2) q.gl = null; continue; } otros++; }
    for (const o of ya) if (Math.abs(o.D - D) < 6 && Math.abs(o.cx - cx) < (o.w + w) / 2 && Math.abs(o.cy - cy) < (o.h + h) / 2) cy = o.cy + (o.h + h) / 2 + .05; ya.push({ cx, cy, w, h, D });
    m.material = mat; m.visible = true; m.position.set(cx, cy, T.z).applyMatrix4(cam.matrixWorld); m.quaternion.copy(cam.quaternion); m.scale.set(w, h, 1);
    const b = cy - h / 2 + .05 * s, bx = clamp(T.x, cx - w / 2 + .4 * s, cx + w / 2 - .4 * s), P = p.geometry.attributes.position; if (T.y > b - .05) { if (FT?.win) m.visible = false; continue; } const k = .1 * s, y2 = T.y + (b - T.y) * .22, x2 = T.x + (bx - T.x) * .22;
    P.array.set([bx - .2 * s, b, T.z, bx + .2 * s, b, T.z, T.x, T.y, T.z, bx - .13 * s, b + k * .6, T.z, bx + .13 * s, b + k * .6, T.z, x2, y2, T.z]); P.needsUpdate = true; p.matrix.copy(cam.matrixWorld); p.matrixWorldNeedsUpdate = true; p.visible = true;
  }
}
function paint(back) { pintarAire(); if (sky.userData.nubes) sky.userData.nubes.rotation.y = relojA * .006; sky.position.copy(cam.position); sky.position.y -= 1; sun.position.copy(cam.position).add(luzBaja ? _p.set(-4, .6, -9) : _p.set(back * 5, 9, back * 6)); sun.target.position.copy(cam.position); sun.target.updateMatrixWorld(); R3.render(scene, cam); }

/* ---------- después de la meta: pelea final (Evolución) y podio; viven en pelea.js ---------- */
const teatro = crearTeatro({ R3, bits, spray, bitsStep, tone, ruido, SFX, gritar, calm, el, $, COLORES, ETAPAS: ETAPAS_EVO, TOUCH, ponImg, musica: m => { ponMusica(m); apagarMusica(0); }, ahora: () => ac?.currentTime || 0, devolver: () => { scene.add(bits); $('hud').hidden = false; }, repaso: (r, q, i) => anotar(r, PREGUNTAS[q], i, NIVEL_Q[q]), teclas: r => { const n = { KeyA: 'A, W, D', ArrowLeft: 'flechas', KeyJ: 'J, I, L', Numpad4: 'F, T, H' }; return n[r.keys.t[0]]; },
  opcion: (r, c, solo) => { for (const T of solo ? [TECLAS[0].t, TECLAS[1].t] : [r.keys.t, r.keys.t2 || []]) { const i = T.indexOf(c); if (i >= 0) return [0, 2, 1, 1][i]; } return -1; } });
function otraPregunta() { // una de los temas elegidos, que no haya salido hace poco ni en esta carrera
  const T = misTemas(), ya = new Set(race.q.flat()), seen = load('vistas', []), v = new Set(Array.isArray(seen) ? seen : []), L = PREGUNTAS.map((_, i) => i).filter(i => T.includes(PREGUNTAS[i][0]) && (race.vis || !PREGUNTAS[i].tipo) && !ya.has(i) && !race.usadas?.has(i)), F = L.filter(i => !v.has(i)), P = F.length ? F : L.length ? L : [0], quiero = metaNivel(Math.min(race.usadas?.size || 0, 5), 6, race.dif), N = P.filter(i => NIVEL_Q[i] === quiero), q = (N.length ? N : P)[Math.random() * (N.length || P.length) | 0]; (race.usadas ||= new Set()).add(q); save('vistas', [q, ...(Array.isArray(seen) ? seen : []).filter(i => i !== q)].slice(0, 1600)); return q;
}
function abrirTeatro() { $('hud').hidden = true; for (const v of views) v.big.className = 'big'; apagarMusica(0); }
function pelear(red = null, F0 = null) {
  if (race.peleo) return; race.peleo = true; const R = ranking(); race.t0P = race.t; abrirTeatro(); teatro.pelea({ racers: R, P: scene.P, ia: race.ia, solo: views.length === 1, orden: (n, Q) => esVF(Q) ? ordenVF(Q) : orden(race.seed, n, 50), otra: otraPregunta, red, F0, alFin: O => { race.ordP = O.map(i => race.racers[i]); race.nota = null; finish(); } });
}
// Una vez que termina la carrera: primero la pelea o el podio, y al final los resultados
function trasMeta() {
  if (race.evo && race.racers.length > 1) { if (!race.peleo) { if (race.id) pelearRed(); else pelear(); } return; }
  if (!race.vioR && !calm && !race.av && (!race.etapa || race.final) && hayRepe()) { race.vioR = true; $('pauseB').hidden = true; repetir(trasMeta); return; }
  const O = ranking(), D = O.filter(r => r.st === 'done'); if (!calm && !race.podio && (!race.etapa || (race.final && (race.id || O[0] === local()[0]))) && race.racers.length > 1 && D.length > 1) { race.podio = true; abrirTeatro(); $('pauseB').hidden = true; teatro.podio({ L: O.filter(r => r.st === 'done').slice(0, 3).map(r => ({ r, eta: race.evo ? r.eta : -1, hum: r.kind === 'human' && views.length === 1 })), P: scene.P, fin: finish }); return; }
  finish();
}

/* ---------- bucle ---------- */
let last = performance.now(), md = 300, menuActors = [], sendT = 0, resT = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = Math.max(0, (now - last) / 1000), dtR = Math.min(.05, real); let dt = dtR; last = now; R3.setScissorTest(false); R3.clear(); R3.setScissorTest(true);
  brillar(now / 1000 % 1000); relojA += dtR; medir(real); if (torneo && net) latido(real); if (peli) { peliFrame(dt); return; } if (!race) { menuFrame(dt); return; }
  if (race.repe) { cuadroRepe(dtR); return; }
  if (teatro.on) { if (race.id) fondo(real); if (!race.paused) teatro.cuadro(dtR); return; }
  if (!race.paused) {
    const jtS = views.length < 2 && !race.id && views[0]?.jt, esc = (race.t > 0 ? foto(dtR) : 1) * (jtS ? jtS.k === 'intro' ? .22 : jtS.k === 'atrapa' ? .24 : .45 : 1); if (race.duelo) stepDuelo(dtR); dt *= esc * (race.tuto ? guiar(dtR) : 1); if (race.toma) { dt = 0; if ((race.toma.t += dtR) > T_TOMA) { decir(race.toma.b, '💫', race.toma.b.ko); race.toma = null; } } if (race.alto > 0) { race.alto -= dtR; dt = 0; } race.t += race.duelo ? 0 : race.id ? real : dt; const c = Math.ceil(-race.t);
    if (race.t < 0) { if (c < race.cd && c > 0) { race.cd = c; SFX.cuenta(); for (const r of race.racers) { mover(r.m, 'alista'); dust(r, 2); } views.forEach(v => say(v.r, String(c), '', 1.1)); } } else {
      if (race.cd > 0) { race.cd = 0; SFX.ya(); for (const r of race.racers) { mover(r.m, 'arranca'); dust(r, 7); } views.forEach(v => say(v.r, '¡Corre!', 'sun', .8)); }
      for (const v of views) { const r = v.r, k = Math.floor(r.m.ph / Math.PI * (r.mK > .5 ? .75 : 1)); if (k !== v.paso && r.st === 'run' && r.y < .05 && !r.dim && r.v > 6 && dt) SFX.paso(r); v.paso = k; }
      for (const r of race.racers) { const n = Math.ceil(dt / .017); quien = r.kind === 'net' ? null : r; for (let i = 0; i < n; i++) stepRacer(r, dt / n); if (race.id && quien) verter(r); if (r.kind !== 'net' && r.st === 'run') encender(r, dt); dejarEstela(r); pintarEstela(r); verFuego(r, dt); if ((r.boost || r.imp) && Math.random() < .7) dust(r, 1); else if (!r.dim && r.y < .05 && r.v > 15 && Math.random() < .12) dust(r, 1); }
    }
    if (race.t > 0) { for (const r of race.racers) if (r.pre) { if (r.st !== 'run') r.pre = null; else if (r.view?.jt?.k !== 'atrapa' && (r.pre.t += dt) >= r.pre.d) finPresa(r); } cazar(); repartir(); stepShots(dt); piques(dt); }
    for (const r of race.racers) { ponerSombrero(r.m, r.a, r.st === 'out' ? -1 : r.hat); if (r.gala) ponerAdorno(r.m, r.hat >= 0 || r.eta > 0 ? '' : r.gala.s); if (r.m.hat && r.hat === HELICE) r.m.hat.rotation.y += dt * 25; if (r.mkT > 0) { r.mkT -= dt; if (!r.mkM) { r.mkM = new THREE.Mesh(GEO_MARCA, MARCAS[0]); r.mkM.frustumCulled = false; r.mkM.renderOrder = 9; r.m.root.add(r.mkM); } r.mkM.material = MARCAS[r.mk]; r.mkM.position.y = 3.7 + r.y; }
      actuar(r, dt); animar(r.m, r, dt); inflar(r); posePoder(r); if (race.foto?.win === r) { r.m.body.position.y += Math.abs(Math.sin(race.foto.t * 6)) * .7; if (Math.random() < dt * 14) spray(3, r.x + r.off, 4, pz(r), COLORES, 5); } r.m.root.position.set(r.x + r.off, 0, pz(r)); }
    abrirse(dt); if (dt && race.t > 0) grabar(dt); if (race.duelo) poseDuelo(); if (race.toma) poseToma(); race.ondas = race.ondas.filter(o => { o.t += dt * 2.4; if (o.vj) { const k = Math.min(1, o.t * 1.4); o.m.position.set(o.lz.x + o.lz.off, 1.4, pz(o.lz)).lerp(_p.set(o.q.x + o.q.off, 1.3, pz(o.q)), k); o.m.position.y += Math.sin(k * Math.PI) * 1.6; o.m.rotation.set(o.t * 4, 0, o.t * 22); if (o.t >= .75) actors.remove(o.m); return o.t < .75; } if (o.lz) { const A = _p.set(o.lz.x + o.lz.off, 1.5 + o.lz.y, pz(o.lz)).clone(), B = new THREE.Vector3(o.q.x + o.q.off, 1, pz(o.q)), k = Math.min(1, o.t * 3), E = A.clone().lerp(B, k); o.m.position.copy(A).lerp(E, .5); o.m.lookAt(E); o.m.scale.z = Math.max(.1, A.distanceTo(E)); o.a.position.copy(E); o.a.rotation.x = Math.PI / 2; o.t -= dt * .6; if (o.t >= 1) actors.remove(o.m, o.a); return o.t < 1; } if (o.q) { o.t -= dt * 1.2; o.m.position.set(o.q.x + o.q.off, 0, pz(o.q)); o.m.visible = calm || o.t * 9 % 2 < 1.4; if (o.t >= 1) actors.remove(o.m); return o.t < 1; } const k = (1 + o.t * 5) * o.k; o.m.scale.set(k, k, 1); o.m.material.opacity = Math.max(0, .8 - o.t * .8); if (o.t >= 1) actors.remove(o.m); return o.t < 1; }); bitsStep(dt);
    if (race.racers.length > 1 && !race.tuto && !race.foto) { const O = ranking(); O.forEach((q, i) => { if (q.st === 'done' && race.t > q.time + .9 && q.pues !== i) { q.pues = i; decir(q, `${i + 1}º`, 1e6); } }); }
    if (race.id && (sendT += real) > .06) { sendT = 0; netSend(); }
    if (race.id) { if (race.mira) seguirLider(); else if (local()[0].st === 'out' && race.t - (race.cayo ??= race.t) > 3 && !race.over && race.racers.some(q => q.st === 'run')) { race.mira = true; local()[0].view = null; mirar(views[0]); } redFin(dtR); }
    else if (!race.over && local().every(r => r.st !== 'run')) { race.wait = (race.wait || 0) + dtR; if (race.tuto) { if (race.wait > 1.2) { finTuto(); return; } } else if (race.wait > (race.racers.length > 1 && !calm ? 4.4 : 2.6) && !race.foto && !(race.eq && race.wait < 14 && race.racers.some(q => q.st === 'run')) && !(race.elim && race.wait < 10 && local()[0].st === 'done' && race.racers.filter(q => q.st === 'run').length > 1)) trasMeta(); }
    if (race.over && !race.elige && (resT -= dt) < 0) { resT = .3; results(); }
  }
  if (race.chi) pintarChispas(Math.min(...views.map(v => v.r.dist)));
  for (const v of views) { hud(v, race.paused ? 0 : v.jt ? dtR : dt); drawView(v, race.paused ? 0 : dt); soltarPresas(); }
}
addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && !b.closest('#animals') && !b.closest('#hud')) SFX.boton(); });
let relojF = 2.5;
// En el menú, arrastrar gira al personaje y tocarlo lo aprieta como peluche
let mano = null, giroYa = !!load('giro', 0);
function agarrar(e) {
  if (peli || paso === 'poder' || paso === 'reglas' || !menuActors.length) return; let m = null, d = 1e9; for (const q of menuActors) { _p.copy(q.root.position); _p.y += 1.2; _p.project(cam); const x = Math.hypot((_p.x + 1) / 2 * W - e.clientX, ((1 - _p.y) / 2 * H - e.clientY) * .6); if (x < d) { d = x; m = q; } } if (!m) return;
  try { cv.setPointerCapture(e.pointerId); } catch {} mano = { m, x: e.clientX, y: e.clientY, x0: e.clientX, t: performance.now(), sobre: d < 170 }; m.gs = null; if (mano.sobre) { sound(); tone(330, .12, 'sine', .1, 190); }
}
function girar(e) { const dx = e.clientX - mano.x, now = performance.now(), m = mano.m; mano.x = e.clientX; if (Math.abs(e.clientX - mano.x0) > 8 && !mano.gira) { mano.gira = true; save('giro', 1); } if (mano.gira) { m.gi = (m.gi || 0) + dx * .013; m.gv = dx * .013 / Math.max(.008, (now - (mano.tm || now - 16)) / 1000); m.gt = 3; } mano.tm = now; }
function soltar() { const { m, sobre, gira } = mano; if (performance.now() - (mano.tm || 0) > 90) m.gv = 0; mano = null; if (sobre && !gira) { m.res = 1; save('giro', 1); tone(240, .22, 'triangle', .12, 720); gritar(m.id, 'objeto', .8); } }
function posar(m, dt) { // después de la pose normal: vuelta, apretón y rebote de resorte
  const ap = mano?.m === m && mano.sobre && !mano.gira ? 1 : 0; m.ap = (m.ap || 0) + (ap - (m.ap || 0)) * Math.min(1, dt * 16); if (m.res > 0) m.res = Math.max(0, m.res - dt * 1.5); const w = m.ap * .42 - (m.res > 0 ? Math.sin((1 - m.res) * 21) * .3 * m.res : 0); m.body.scale.y *= 1 - w; m.body.scale.x *= 1 + w * .6; m.body.scale.z *= 1 + w * .5;
  if (mano?.m !== m) { m.gi = (m.gi || 0) + (m.gv || 0) * dt; m.gv = (m.gv || 0) * Math.exp(-dt * 2.6); if ((m.gt = (m.gt || 0) - dt) < 0) { const c = Math.round((m.gi || 0) / 6.2832) * 6.2832; m.gi += (c - m.gi) * Math.min(1, dt * 4); } } m.root.rotation.y = m.gi || 0;
}
function menuFrame(dt) {
  apagarMusica(0);
  if (otroT > 0 && paso !== 'inicio' && (otroT -= dt) <= 0) { const f = menuActors.map(m => m.ph); menuCast(); menuActors.forEach((m, i) => m.ph = f[i]); }
  const n = menuActors.length; if (!n || !sky) return; md += dt * 15; if (md > 1000) md = 300; const mob = W <= 760 || W <= H, z = -md, ini = paso === 'inicio', px = i => (i + (n < 3 ? 1 : 0) - 1.5) * LANE, i0 = nj() > 1 ? tab : 0;
  if (!calm && (relojF -= dt) <= 0) { relojF = ini ? 1.7 : 5.5; const m = menuActors[Math.random() * n | 0]; if (m && !m.gs) mover(m, m.fest || FESTEJO[m.id]); }
  menuActors.forEach((m, i) => { m.root.position.set(px(i), 0, z); animar(m, { v: 15, y: 0, vy: 0, duck: 0, st: 'run', inv: 0 }, dt); posar(m, dt); if (Math.random() < .08) spray(1, m.root.position.x, .1, m.root.position.z + 1, scene.P.dash, 3, 2); }); bitsStep(dt);
  for (const c of chunks) { const a = c.userData.i * CH; c.visible = a + CH > md - 215 && a < md + 40; }
  const rad = ini ? (mob ? 13.5 * Math.max(1, (.72 / (W / H)) ** .85) : 15.5) : 6.6 + n * 1.2, a = ini ? .4 : .55, f = ini ? 0 : px(i0) * (n > 1 ? .5 : 1); cam.fov = 45; cam.aspect = W / H; cam.position.set(f - Math.sin(a) * rad, 2.5, z - Math.cos(a) * rad); cam.lookAt(f, ini ? 1.35 : 1.7, z);
  const p = $(ini ? 'botones' : 'menu').getBoundingClientRect(); mob ? cam.setViewOffset(W, H, 0, p.height / 2, W, H) : cam.setViewOffset(W, H, -(ini ? p.right * .95 : p.width) / 2, 0, W, H); if (mob) { cam.fov = 62; }
  const G = $('gira'), ver = paso === 'animal' && !giroYa; if (G.hidden === ver) { G.hidden = !ver; G.textContent = 'Arrástralo para girarlo o tócalo'; } if (ver) { const y = mob ? p.top - 46 : H - 60; G.style.top = y + 'px'; G.style.left = (mob ? W / 2 : (p.right + W) / 2) + 'px'; if (load('giro', 0)) giroYa = true; }
  cam.updateProjectionMatrix(); R3.setViewport(0, 0, W, H); R3.setScissor(0, 0, W, H); paint(-1);
}

/* ---------- final ---------- */
const mmss = t => `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const OTRA0 = $('otra').textContent, claveMejor = () => 'mejor' + (FASES === 7 ? '' : FASES) + (race.grupo ? 'p' : '') + (race.evo ? 'e' : '') + (race.leer ? 'l' + race.leer : ''); // un récord por cada largo de carrera, y aparte los de carreras con poderes
function finish() {
  registrar();
  if (race.red?.pods) { race.nota = notaEmpate() || race.nota; finRed(); return; }
  race.nota = notaEmpate() || race.nota; if (race.elim) { finElim(); return; } if (race.etapa) { finEtapa(); return; }
  race.over = true; ponMusica('menu'); const L = local(), r = L[0], rk = ranking(); let note = '';
  if (race.av) ; else if (L.length === 1) { $('endT').textContent = r.st === 'out' ? 'Te quedaste sin vidas' : rk.indexOf(r) === 0 && race.racers.length > 1 ? '¡Ganaste la carrera!' : '¡Llegaste a la meta!';
    if (r.st === 'done') { const b = load(claveMejor(), 0); if (!b || r.time < b) { save(claveMejor(), r.time); note = b ? `Nuevo mejor tiempo. El anterior era ${mmss(b)}.` : 'Es tu primer tiempo guardado.'; } else note = `Tu mejor tiempo sigue siendo ${mmss(b)}.`; } else note = `Recorriste el ${Math.round(r.dist / race.total * 100)} % de la carrera. Tres aciertos seguidos te devuelven una vida.`; }
  else if (race.eq) { const g = ganaEq(), [a, b] = race.eqFin = puntosEq(); race.eqG = g; $('endT').textContent = `¡Gana el equipo ${EQUIPOS[g].n}!`; note = `${EQUIPOS[0].n}: ${a} ${a === 1 ? 'punto' : 'puntos'}. ${EQUIPOS[1].n}: ${b} ${b === 1 ? 'punto' : 'puntos'}. ${a === b ? `Empataron, y gana el equipo de quien llegó primero: ${rk[0].name}.` : `Incluye un punto por el primer lugar de ${rk[0].name}.`}`; if (rk[0].st !== 'done') note = `${EQUIPOS[0].n}: ${a}. ${EQUIPOS[1].n}: ${b}. Nadie llegó a la meta.`; }
  else { const w = rk[0]; $('endT').textContent = w.st === 'done' ? `Gana ${w.name}` : race.racers.length > L.length ? 'Se quedaron sin vidas' : 'Nadie llegó a la meta'; }
  sigue = race.reto ? correrReto : race.ya ? jugarYa : null; $('otra').hidden = true; $('otra').textContent = OTRA0; caras(race.racers); $('resNote').textContent = note; $('resNote').hidden = !note; manual = false; $('res').scrollTop = 0; $('again').textContent = race.id ? 'Volver a la sala' : race.reto ? 'Repetir el reto' : 'Correr otra vez'; $('toMenu').hidden = false; $('pauseB').hidden = true; $('end').hidden = $('pause').hidden = false; $('pause').hidden = true; $('temasFin').hidden = !!race.id || !!race.reto; $('poderes').hidden = true; $('end').classList.remove('etapas'); $('toMenu').textContent = 'Volver al menú'; $('again').disabled = false; temas('temas2', misTemas()); resT = 0; results(); if (race.grupo) finGrupo(note); if (race.evo) finEvo(note); if (race.av) finAventura(); pintarLogros(); $('again').focus({ preventScroll: true }); $('end').scrollTop = 0;
}
// Modo Evolución: el álbum muestra las etapas de tu animal y hasta dónde llegaste
function finEvo(note) {
  if (race.ordP) { const w = race.ordP[0]; $('endT').textContent = w.kind === 'human' && views.length === 1 ? '¡Ganaste la pelea!' : `¡${w.name} ganó la pelea!`; } if (views.length > 1) { finEvoV(); return; }
  const r = local()[0], A = load('crianza', {}), antes = A[r.a] ?? -1; if (r.eta > antes) { A[r.a] = r.eta; save('crianza', A); } const tot = Object.values(A).filter(v => v === 3).length, Q = Object.keys(ANIMALES).length;
  const im = retratosEvo(r), D = el('div', { className: 'album' }, ...ETAPAS_EVO.map((t, i) => el('div', { className: i <= r.eta ? 'si' : i <= antes ? 'antes' : 'no' }, el('img', { src: im[i], alt: '' }), el('b', { textContent: i > Math.max(r.eta, antes) ? '?' : i > 2 ? LEGENDARIOS[r.a].n : t })))); $('poderes').hidden = false; $('poderes').className = 'n1'; $('poderes').replaceChildren(D);
  const M = r.mej.map(i => MEJORAS[i].n.toLowerCase()); $('resNote').hidden = false; $('resNote').textContent = [`Tu ${ANIMALES[r.a].n.toLowerCase()} llegó a ${ETAPAS_EVO[r.eta]}, nivel ${r.niv}, con ${r.chN || 0} chispas.`, r.eta > 2 ? '' : `Para ver su forma legendaria necesitas llegar al nivel ${NIVEL_EVO} y acertar ${metaLeg()} de ${FASES}.`, M.length ? `Mejoras: ${M.join(', ')}.` : '', r.eta > antes && antes >= 0 ? '¡Es su mejor marca!' : '', `Animales legendarios: ${tot} de ${Q}.`].filter(Boolean).join(' ');
}
function finEvoV() { // varios en la misma pantalla: la forma final de cada quien
  const A = load('crianza', {}), L = local(); for (const r of L) A[r.a] = Math.max(A[r.a] ?? -1, r.eta); save('crianza', A); const D = el('div', { className: 'album' }, ...L.map(r => el('div', { className: 'si' }, el('img', { src: retratosEvo(r)[r.eta], alt: '' }), el('b', { textContent: r.eta > 2 ? LEGENDARIOS[r.a].n : `${r.name}: ${ETAPAS_EVO[r.eta]}` })))); D.style.gridTemplateColumns = `repeat(${L.length},minmax(0,1fr))`; $('poderes').hidden = false; $('poderes').className = 'n1'; $('poderes').replaceChildren(D); $('resNote').textContent = 'Así terminó cada quien antes de la pelea.'; $('resNote').hidden = false;
}
function retratosEvo(r) {
  const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .75), c = new THREE.PerspectiveCamera(30, 1, .1, 60); s.add(l, new THREE.HemisphereLight('#fff', '#f3d2b4', .5)); l.position.set(-3, 6, -6); R3.setPixelRatio(1); R3.setSize(220, 220, false); R3.setScissorTest(false); R3.setViewport(0, 0, 220, 220);
  const L = [0, 1, 2, 3].map(i => { const m = hacerAnimal(r.a, r.c); m.sh.visible = false; vestirEtapa(m, r.a, i); moverLeyenda(m, 1, 0, false); m.root.scale.setScalar(ESCALA_EVO[i]); s.add(m.root); m.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m.root), o = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()).length() / ESCALA_EVO[i]; c.position.copy(o).add(new THREE.Vector3(-.62, .32, -.85).normalize().multiplyScalar(t * [1.55, 1.7, 1.85, 1.5][i])); c.lookAt(o); R3.clear(); R3.render(s, c); const u = $('cv').toDataURL(); s.remove(m.root); return u; });
  R3.setScissorTest(true); resize(); return L;
}
// Retrato de un corredor con su propio color
const CARAS = {}; const cara = r => CARAS[r.a + r.c] || thumbs[r.a];
function caras(L) {
  const F = L.filter(r => !CARAS[r.a + r.c]); if (!F.length) return; const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .75), c = new THREE.PerspectiveCamera(30, 1.25, .1, 50); s.add(l, new THREE.HemisphereLight('#fff', '#f3d2b4', .5)); l.position.set(-3, 6, -6); R3.setPixelRatio(1); R3.setSize(200, 160, false); R3.setScissorTest(false); R3.setViewport(0, 0, 200, 160);
  for (const r of F) { const m = hacerAnimal(r.a, r.c); m.sh.visible = false; s.add(m.root); const b = new THREE.Box3().setFromObject(m.root), o = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()).length(); c.position.copy(o).add(new THREE.Vector3(-.62, .32, -.85).normalize().multiplyScalar(t * 1.85)); c.lookAt(o); c.updateMatrixWorld(); let q = 0; for (let k = 0; k < 8; k++) { const w = new THREE.Vector3(k & 1 ? b.min.x : b.max.x, k & 2 ? b.min.y : b.max.y, k & 4 ? b.min.z : b.max.z).project(c); q = Math.max(q, Math.abs(w.x), Math.abs(w.y)); } c.position.sub(o).multiplyScalar(q * .87).add(o); R3.clear(); R3.render(s, c); CARAS[r.a + r.c] = $('cv').toDataURL(); s.remove(m.root); }
  R3.setScissorTest(true); resize();
}
// Solo la cabeza, de frente: es la ficha de cada corredor en el mapa de la carrera
const CABEZAS = {};
function bustos(L) {
  const F = L.filter(r => !CABEZAS[r.a + r.c]); if (!F.length) return; const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .7), c = new THREE.PerspectiveCamera(20, 1, .1, 60); s.add(l, new THREE.HemisphereLight('#fff', '#f3d2b4', .62)); l.position.set(-2, 5, -7); R3.setPixelRatio(1); R3.setSize(112, 112, false); R3.setScissorTest(false); R3.setViewport(0, 0, 112, 112);
  for (const r of F) { const m = hacerAnimal(r.a, r.c); m.sh.visible = false; s.add(m.root); m.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m.head), t = b.getSize(new THREE.Vector3()), o = b.getCenter(new THREE.Vector3()), q = Math.min(t.y, Math.max(t.x, t.z * .8) * 1.15, 1.9); o.y = b.max.y - q / 2; o.z = Math.min(o.z, b.min.z + q * .6); c.position.copy(o).add(new THREE.Vector3(-.5, .16, -1).normalize().multiplyScalar(q * 3.5)); c.lookAt(o); R3.clear(); R3.render(s, c); CABEZAS[r.a + r.c] = $('cv').toDataURL(); s.remove(m.root); }
  R3.setScissorTest(true); resize();
}
let resSig = '';
function results() {
  const O = ranking(), E = empatados(), emp = E.length > 1, por = porque(), D = O.filter(r => r.st === 'done'), t0 = Math.min(...D.map(r => r.time)), sig = race.seed + JSON.stringify(O.map(r => [r.i, r.que, r.st, r.ok, r.lives, nEsq(r), r.st === 'done' && r.time])); if (sig === resSig && $('res').firstChild) return; resSig = sig;
  pintarLogros(); $('porque').hidden = !race.nota; $('porque').textContent = race.nota || '';
  const P = $('podio'); P.hidden = O.length < 2; P.classList.toggle('ya', !!P.firstChild && P.dataset.id === String(race.seed)); P.dataset.id = race.seed; P.replaceChildren(...[1, 0, 2, 3].filter(i => O[i] && (i < 3 || O.length < 5)).map(i => { const r = O[i], b = el('div', { className: `p${i + 1}` + (r.kind === 'human' ? ' yo' : '') }, el('img', { src: cara(r), alt: '' }), el('b', { textContent: r.name }), el('div', { className: 'bloque' }, el('span', { textContent: i + 1 + 'º' }))); if (r.st !== 'done') b.classList.add('sin'); return b; }));
  const dato = (n, k, r, ...x) => el('div', { className: 'dato' + (por === k && E.includes(r) ? ' cl' : '') }, el('div', { className: 'val' }, ...x), el('small', { textContent: n }));
  $('res').replaceChildren(...O.map((r, i) => {
    const vidas = el('span', { className: 'cor' }), im = el('img', { src: cara(r), alt: '' }); vidas.innerHTML = Array.from({ length: r.vm }, (_, k) => k < r.lives ? heart : heart.replace('<svg', '<svg class="no"')).join(''); vidas.setAttribute('role', 'img'); vidas.setAttribute('aria-label', `${r.lives} de ${r.vm}`);
    const pts = el('span', { className: 'pts' }, ...Array.from({ length: FASES }, (_, k) => el('i', { className: k < r.ok ? 'si' : '' })));
    return el('li', { className: (r.kind === 'human' ? 'me' : '') + (i ? '' : ' uno') + ([race.fuera].flat().includes(r) ? ' fuera' : '') }, el('b', { className: 'lug', textContent: i + 1 + 'º' }), im, el('div', { className: 'n' }, r.name, race.eq ? el('small', { className: 'eqt e' + r.eq, textContent: `Equipo ${EQUIPOS[r.eq].n}` }) : '', [race.fuera].flat().includes(r) ? el('em', { textContent: 'Eliminado' }) : r.nuevo ? el('span', { className: 'que' }, r.que ? el('u', { textContent: r.que }) : '', poderDe(r.nuevo)) : r.pod ? poderDe(r.pod) : race.evo ? el('small', { className: 'pod', textContent: `${ETAPAS_EVO[r.eta]} ${r.niv}` }) : r.per ? el('small', { className: 'pod', textContent: PERSONAS[r.per].n }) : ''),
      el('div', { className: 'dato tie' }, el('div', { className: 'val' + (r.st === 'done' ? '' : ' txt'), textContent: r.st === 'done' ? mmss(r.time) : r.st === 'out' ? 'Sin vidas' : (race.elim || race.id) && race.over ? 'No llegó' : 'Corriendo…' }), el('small', { textContent: r.st === 'out' || ((race.elim || race.id) && race.over && r.st === 'run') ? `al ${Math.min(99, Math.floor(r.dist / race.total * 100))} %` : r.st !== 'done' ? 'Tiempo' : emp && E.includes(r) ? 'Empate' : r.time - t0 < .05 ? 'Tiempo' : `+${(r.time - t0).toFixed(1)} s`, className: emp && E.includes(r) ? 'emp' : '' })),
      dato(`${r.ok} de ${FASES} aciertos`, 0, r, pts), dato(r.lives === 1 ? '1 vida' : `${r.lives} vidas`, 1, r, vidas), dato('esquivados', 2, r, String(nEsq(r))));
  }));
  const R = $('res'), k = O.findIndex(r => r.kind === 'human'); R.classList.toggle('sinv', !!race.sinV); R.style.setProperty('--n', Math.min(O.length, k > 3 ? 5 : 4)); R.classList.toggle('caja', O.length > 5 || (O.length === 5 && k < 4)); R.tabIndex = R.classList.contains('caja') ? 0 : -1; desfilar();
}
const iconoP = t => { const s = el('span', { className: 'mas' }); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PODERES[t].i}"/></svg>`; return s; };
const poderDe = pod => { const s = el('small', { className: 'pod' }); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PODERES[pod.t].i}"/></svg>`; if (pod.s) s.append(iconoP(pod.s)); s.append(`${nombreF(pod)} ${pod.n}`); return s; };
// La tabla muestra 4 lugares y el resto sube solo dentro de su caja; al tocarla, la mueves tú
let desf = 0, manual = false;
function desfilar() {
  const R = $('res'), id = ++desf; if (calm || manual || !R.classList.contains('caja')) return; let y = R.scrollTop, esp = 1800, dir = 1, ult = performance.now();
  const paso = t => { if (id !== desf || manual || $('end').hidden) return; const dt = Math.min(50, t - ult), max = R.scrollHeight - R.clientHeight; ult = t; if (esp > 0) esp -= dt; else { y = clamp(y + dir * dt * (dir > 0 ? .04 : .4), 0, max); R.scrollTop = y; if (dir > 0 ? y >= max - .5 : y <= 0) { dir = -dir; esp = 2600; } } requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}
for (const e of ['pointerdown', 'wheel', 'touchstart', 'keydown']) $('res').addEventListener(e, () => { manual = true; }, { passive: true });
function toMenu(p = 'inicio') { if (race?.repe) { finRepe = null; cortarRepe(); } if (teatro.on) teatro.cerrar(); if (race?.duelo) finDuelo(); for (const q of race?.racers || []) if (q.dim?.m) PAN.s.remove(q.dim.m.root); race = null; tour = null; $('verRepe').hidden = $('repasar').hidden = true; ponMusica('menu'); views = []; $('hud').replaceChildren(); $('guia').hidden = $('salta').hidden = $('end').hidden = $('pause').hidden = $('pauseB').hidden = true; paso = p; menuWorld(); draw(); }

/* ---------- carrera por etapas ---------- */
// Se elige un poder al empezar y evoluciona con cada victoria. Los rivales llevan los suyos, siempre del mismo nivel.
let tour = null;
// Colores de los rivales: nunca parecidos al tuyo ni entre ellos
const _dc = (a, b) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return Math.hypot(...A.map((x, i) => x - B[i])); };
function rivalesDe(yo, n) { const H = [yo].flat(), usados = H.map(h => okC(h.c)); const A = azar(Object.keys(ANIMALES).filter(a => !H.some(h => h.a === a))), vis = {}, orden = A.map((a, i) => [a, (vis[CARACTER[a]] = (vis[CARACTER[a]] ?? -1) + 1) * 100 + i]).sort((p, q) => p[1] - q[1]).map(p => p[0]); return orden.slice(0, n).map(a => { // primero uno de cada carácter
   let c = ANIMALES[a].c; if (usados.some(u => _dc(u, c) < 95)) c = azar(COLORES).sort((p, q) => Math.min(150, ...usados.map(u => _dc(u, q))) - Math.min(150, ...usados.map(u => _dc(u, p))))[0]; usados.push(c); return { kind: 'bot', name: ANIMALES[a].n, a, c }; }); }
function etapa() {
  if (tour.viven || (tour.n === 1 && rivE() > 3)) { ronda11(); return; }
  const n = tour.n, mapas = Object.keys(MAPAS).filter(m => m !== tour.map), map = tour.map = n === 1 && cfg.map !== AZAR ? cfg.map : mapas[Math.random() * mapas.length | 0], ia = Math.min(3, n >> 1), k = 1 + Math.min(.2, Math.max(0, n - 5) * .02), me = fija(cfg.p[0]);
  const V = tour.prox || rivalesPod(me, 3, n - 1, [tour.pod.t]), players = [{ kind: 'human', name: 'Tú', a: okA(me.a), c: okC(me.c), pod: { ...tour.pod }, tac: tour.tac, gig: tour.gig }, ...V.map(q => ({ ...correRival(q), k }))];
  startRace({ seed: Math.random() * 1e9 | 0, q: elegirPreguntas(4, 1), ...opciones(cfg), map, ia, players, sinV: true }); race.etapa = n; tour.prox = null; if (n > 1) { say(race.racers[0], `Etapa ${n}`, 'sun', 1.2); race.t = -4.4; }
}
/* ---------- etapas con eliminación: muchos corredores, el último queda fuera y al final hay duelo ---------- */
const RIV_E = [3, 5, 7, 10], rivE = () => RIV_E.includes(cfg.rivE) ? cfg.rivE : 10;
function ronda11() {
  const n = tour.n, me = fija(cfg.p[0]); if (!tour.viven) { tour.ini = rivE(); tour.viven = (tour.prox || rivalesPod(me, tour.ini, 0, [tour.pod.t])).map(q => ({ ...q, k: .985 + Math.random() * .03 })); tour.prox = null; }
  const V = tour.viven, final = V.length === 1, mapas = Object.keys(MAPAS).filter(m => m !== tour.map), map = tour.map = final ? 'desierto' : n === 1 && cfg.map !== AZAR ? cfg.map : azar(mapas)[0], ia = Math.min(3, Math.round((n - 1) / (tour.ini - 1) * 3)), o = tour.orden, g = x => o ? o.indexOf(x) : undefined;
  const players = [{ kind: 'human', name: 'Tú', a: okA(me.a), c: okC(me.c), pod: { ...tour.pod }, tac: tour.tac, gig: tour.gig, g: g('yo') }, ...V.map(q => ({ ...correRival(q), g: g(q.a) }))];
  let seed = Math.random() * 1e9 | 0; if (final) while (momentoDe(seed) !== 'tarde') seed++; // el duelo siempre es al atardecer
  startRace({ seed, q: elegirPreguntas(players.length, 1), ...opciones(cfg), map, ia, players, sinV: true, sinJ: final }); race.etapa = n; race.elim = true; race.final = final; race.t = -4.4; if (final) duelo(); else say(race.racers[0], n === 1 ? `¡${players.length} corredores!` : `Quedan ${players.length}`, 'sun', 1.2);
}
function ponPoder(q, c) { q.pod = aplicarCarta(q.pod, c); }
function finElim() {
  const me = local()[0], R = ranking(), ult = race.fuera = R[R.length - 1], n = race.etapa, B = $('again'), fuera = ult === me, fin = race.final, gana = fin && !fuera, sigueV = !fin && !fuera, quedan = R.length - 1;
  race.over = true; ponMusica('menu'); tour.tac = me.tac; tour.gig = me.gig; caras(race.racers); if (sigueV) { tour.viven = tour.viven.filter(q => q.a !== ult.a); for (const q of tour.viven) { pasoRival(q); const r = race.racers.find(r => r.a === q.a); r.nuevo = q.pod; r.que = q.que; } } if (gana) { SFX.meta(); save('campeon', load('campeon', 0) + 1); }
  const vez = load('campeon', 0); $('endT').textContent = gana ? '¡Ganaste el duelo!' : fin ? 'Perdiste el duelo' : fuera ? 'Quedaste fuera' : '¡Sigues adentro!';
  $('resNote').textContent = (gana ? [`Venciste a ${tour.ini} ${tour.ini === 1 ? 'rival' : 'rivales'}. ${vez > 1 ? `Es tu campeonato número ${vez}.` : 'Es tu primer campeonato.'}`] : fin ? [`${R[0].name} se lleva el campeonato. Quedaste en 2º lugar de ${tour.ini + 1}.`] : fuera ? [`Llegaste en último lugar. Terminas en el lugar ${R.length} de ${tour.ini + 1}.`] : [`${ult.name} queda fuera.`, quedan === 2 ? `Sigue el duelo final contra ${R.find(r => r !== me && r !== ult).name}.` : `Quedan ${quedan} corredores.`, avance(tour.pod)]).filter(Boolean).join(' ');
  const va = quedan === 2 ? 'Ir al duelo final' : 'Siguiente carrera'; B.disabled = false; B.textContent = !sigueV ? 'Empezar de nuevo' : hayCarta(tour.pod) ? 'Elegir mi carta' : va; $('toMenu').textContent = 'Volver al menú'; hojaPoder([]);
  $('otra').hidden = true; sigue = () => { if (!sigueV) { elegirPoder(); return; } mejorar(fija(cfg.p[0]), tour.pod, { boton: va }, c => { ponPoder(tour, c); tour.orden = R.filter(r => r !== ult).map(r => r === me ? 'yo' : r.a); tour.n = n + 1; etapa(); }); };
  $('pauseB').hidden = $('pause').hidden = true; resT = 0; manual = false; $('res').scrollTop = 0; results(); race.elige = true; B.focus({ preventScroll: true });
}

/* ---------- duelo final: dos rivales se miran al atardecer antes de la cuenta regresiva ---------- */
const DUELO = [3, 4.7, 6.4, 7.15, 7.9, 9.8]; let busD = null; // segundo en que termina cada toma
const RODADORA = (() => { const L = list(); for (let i = 0; i < 22; i++) { const p = () => { const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1); return [Math.sin(b) * Math.cos(a) * .62, Math.cos(b) * .62, Math.sin(b) * Math.sin(a) * .62]; }; limb(L, p(), p(), .035, .035, i % 2 ? '#a8743a' : '#c79550', 3); } return geo(L); })();
function silbar(m, t, d) { const o = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), k = ac.createGain(), f = hz(m); o.type = 'sine'; o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); v.frequency.value = 5.6; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(d > .5 ? f * .014 : 0, t + Math.min(d, .5)); v.connect(k).connect(o.frequency); g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(.13, t + .05); g.gain.setValueAtTime(.13, t + d * .7); g.gain.linearRampToValueAtTime(.0005, t + d); o.connect(g).connect(busD); for (const q of [o, v]) { q.start(t); q.stop(t + d + .02); } ruido(d, .012, 0, t, busD, 3500); }
function duelo() {
  race.duelo = { t: 0, k: -1 }; ponMusica(null); for (const v of views) v.d.classList.add('cine', 'duelo'); $('pauseB').hidden = true; $('salta').hidden = !!race.id; $('saltaT').textContent = 'Mantén para saltar'; salir = race.id ? null : finDuelo;
  const b = race.duelo.bola = new THREE.Mesh(RODADORA, MAT); b.frustumCulled = false; actors.add(b); for (const r of race.racers) { const s = new THREE.Box3().setFromObject(r.m.head).getSize(new THREE.Vector3()); r.cab = clamp(Math.max(s.y * .8, s.x), .9, 2); }
  if (!ac || !cfg.sound) return; busD = ac.createGain(); const eco = ac.createDelay(1), k = ac.createGain(); eco.delayTime.value = .33; k.gain.value = .34; busD.connect(busS); busD.connect(eco); eco.connect(k).connect(eco); k.connect(busS);
  let t = ac.currentTime + .35; for (const [m, d] of [[74, .2], [77, .2], [81, .75], [79, .2], [77, .2], [76, .95], [0, .25], [74, .2], [76, .2], [77, .7], [72, .3], [69, 1.5]]) { if (m) silbar(m, t, d); t += d + .02; }
  const T = ac.currentTime; ruido(9, .03, 420, T, busD); for (const [s, f] of [[0, 55], [3, 62], [4.7, 58], [6.4, 65], [7.15, 65]]) { tone(f, 1.1, 'sine', .3, 34, T + s, busD); ruido(.12, .2, 500, T + s, busD); } tone(587, 2.4, 'sine', .11, null, T + 8, busD); tone(1480, 1.4, 'sine', .035, null, T + 8, busD); tone(880, 1.9, 'sine', .04, null, T + 8, busD);
}
function finDuelo() {
  if (!race?.duelo) return; actors.remove(race.duelo.bola); for (const o of race.duelo.quita || []) o.visible = true; race.duelo = null; salir = null; $('salta').hidden = true; $('pauseB').hidden = false; if (busD) { busD.gain.setTargetAtTime(0, ac.currentTime, .15); busD = null; }
  for (const r of race.racers) { r.m.root.rotation.y = 0; r.m.head.rotation.x = 0; r.gl = null; } for (const v of views) { v.d.classList.remove('cine', 'duelo'); destello(v, 'flash'); } race.t = -3.9; race.cd = 4; ponMusica('carrera');
}
function stepDuelo(dt) {
  const D = race.duelo; D.t += dt; const k = DUELO.findIndex(x => D.t < x); if (k < 0) { finDuelo(); return; } if (k === D.k) return; D.k = k; D.t0 = D.t;
  if (k === 5) for (const v of views) { v.foto.replaceChildren(el('strong', { textContent: 'Duelo final' }), el('span', { textContent: `${race.racers[0].name} contra ${race.racers[1].name}` })); } else for (const v of views) v.foto.replaceChildren();
}
// En la escena del duelo solo salen los animales: su tamaño normal y sin los adornos de su poder, que tapaban la cámara
function sinPoder(r) {
  const m = r.m, S = race.duelo.quita ||= new Set(), L = [...m.root.children.filter(o => o !== m.body && o !== m.sh), r.qM, r.fuM?.ce, r.nob?.len, r.nob?.man, r.nob?.L && r.nob.g].flat();
  for (const o of L) if (o?.visible) { S.add(o); o.visible = false; } if (r.mxM) r.mxM.on = false; m.root.scale.setScalar(1); m.mat.emissive.setScalar(0);
}
function poseDuelo() {
  const D = race.duelo, u = D.t; race.racers.forEach((r, i) => { const l = i ? 1 : -1, m = r.m; m.root.position.set(l * 2.7, 0, 0); m.root.rotation.y = l * Math.PI / 2; m.body.scale.y *= 1 + Math.sin(u * 2.2 + i * 2) * .018; m.head.rotation.x = .1; sinPoder(r); });
  D.bola.position.set(-9 + u * 3.2 - (D.k === 5 ? 27 : 0), .62 + Math.abs(Math.sin(u * 3.4)) * .5, -2.6); D.bola.rotation.set(0, 0, -u * 5); D.bola.visible = D.k === 0 || D.k === 5; if (Math.random() < .12) spray(1, -5, .3, -1 + Math.random() * 3, scene.P.dash, 1.5, 0);
}
function camDuelo(v) {
  const D = race.duelo, k = D.k, t = calm ? .6 : D.t - (D.t0 || 0), asp = v.w / v.h; cam.clearViewOffset(); cam.aspect = asp; for (const m of obst) m.visible = false; for (const g of hatObj) g.visible = false; for (const g of gates) g.visible = false; for (const q of race.racers) { q.m.root.visible = true; q.m.mat.opacity = 1; if (q.trM) q.trM.visible = false; if (q.ins) q.ins.visible = false; }
  if (k === 0 || k === 5) { cam.fov = 34; const l = Math.max(10, 5 / (Math.tan(.297) * asp)) * (k ? .93 : 1.12) - t * .45; cam.position.set(k ? 0 : -1.2 + t * .5, k ? .7 : 1.5, l); cam.lookAt(0, 1.7, 0); }
  else { const i = k === 1 || k === 3 ? 0 : 1, q = race.racers[i], l = i ? 1 : -1, cerc = k > 2, h = q.m.head.position.y + q.cab * (cerc ? .12 : -.02), hx = l * 2.7 - l * -q.m.head.position.z, d = q.cab * (cerc ? 2.1 : 3.5) * (asp < .95 ? 1.35 : 1) - t * .16; cam.fov = 34; cam.position.set(hx - l * d * .86, h + (cerc ? .05 : -.12), d * .58); cam.lookAt(hx - l * q.cab * .1, h, 0); }
  cam.updateProjectionMatrix(); const s = sun.intensity; sun.intensity = s + .15; paint(1); sun.intensity = s;
}
const gigRival = n => Math.min(GIG_MAX, Math.round((n - 1) * Math.min(7, cfg.fases) * .75 * (n > 2 ? 1.6 : 1)));
/* tarjetas de poder, con retrato de tu propio animal */
let fotos = {}; const albumes = new Map(); // un juego de retratos por animal y color; se guardan los últimos 4
function retratos(me = fija(cfg.p[0])) {
  const id = me.a + me.c; if (albumes.has(id)) { fotos = albumes.get(id); return; } if (albumes.size > 3) albumes.delete(albumes.keys().next().value); albumes.set(id, fotos = {}); const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .75), c = new THREE.PerspectiveCamera(30, 1.2, .1, 60); s.add(l, new THREE.HemisphereLight('#fff', '#cfd8e6', .55)); l.position.set(-3, 6, -6); R3.setPixelRatio(1); R3.setSize(480, 400, false); R3.setScissorTest(false); R3.setViewport(0, 0, 480, 400);
  const otro = me.a === 'conejo' ? 'gato' : 'conejo', toma = (k, arma, cx = 0, cy = 1.5, lejos = 9.5) => { const g = new THREE.Group(), A = hacerAnimal(okA(me.a), okC(me.c)), caja = (x, y, z, a, b, d, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, d), new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); g.add(m); return m; }, pose = (m, e = {}) => animar(m, { v: 22, y: 0, vy: 0, duck: 0, st: 'run', inv: 0, ...e }, .13); g.add(A.root); arma({ g, A, caja, pose, rival: () => { const B = hacerAnimal(otro, ANIMALES[otro].c); g.add(B.root); pose(B); B.sh.visible = false; return B; } }); s.add(g); lejos *= .7; c.position.set(cx - lejos * .62, cy + lejos * .3, -lejos * .78); c.lookAt(cx, cy, 0); R3.clear(); R3.render(s, c); fotos[k] = $('cv').toDataURL(); s.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); };
  const rayas = f => [[-1.3, 2.3, 3, 3.4], [1.2, 1.5, 3.4, 3], [-.9, .7, 3.6, 4], [1.3, 2.9, 2.8, 2.4]].forEach(([x, y, z, L]) => f.caja(x, y, z, .16, .16, L, '#ffffff')), rocas = f => [[-1.9, .5, -1, .7], [1.8, 1.1, -1.4, .55], [-1.4, 1.9, -1.6, .4], [1.2, 2.3, -.6, .35]].forEach(([x, y, z, t]) => { f.caja(x, y, z, t, t, t, '#8c5a3c').rotation.set(x, y, z); }), aro = (f, k, y = .08) => { const m = new THREE.Mesh(GEO_ONDA, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.scale.set(k, k, 1); f.g.add(m); };
  toma('imparable', f => { f.pose(f.A); rayas(f); }, 0, 1.4, 11); toma('imparable-a', f => { f.pose(f.A); rayas(f); f.A.root.add(llamas()); f.A.mat.emissive.set('#ff3a00').multiplyScalar(.35); }, 0, 1.4, 11); toma('imparable-b', f => { f.pose(f.A); rayas(f); const e = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5, 1), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .32, depthWrite: false, flatShading: true })); e.position.y = 1.4; f.g.add(e); }, 0, 1.5, 13.5);
  toma('tacleador', f => { f.pose(f.A); f.A.root.rotation.y = -1.2; f.A.root.position.x = -.9; const B = f.rival(); B.root.position.set(1.9, .9, 0); B.body.rotation.z = -.9; }, .35, 1.7, 12.5); toma('tacleador-a', f => { f.pose(f.A, { v: 0 }); const B = f.rival(); B.root.position.set(0, 5.6, 0); B.body.rotation.z = Math.PI; }, 0, 3, 17); toma('tacleador-b', f => { f.pose(f.A); ponerSombrero(f.A, okA(me.a), HELICE); [GUANTE, MAGO, RESORTE].forEach((h, i) => { const m = mallaSombrero(h); m.position.set([-2, 2, 1.7][i], [2.2, 2.7, .7][i], .4); m.scale.setScalar(1.1); f.g.add(m); }); }, 0, 1.8, 12);
  toma('gigante', f => { f.pose(f.A); f.A.root.scale.setScalar(1.5); const B = f.rival(); B.root.position.set(-2.1, 0, -1.7); B.body.scale.set(1.3, .22, 1.2); }, 0, 1.9, 13.5); toma('gigante-a', f => { f.pose(f.A, { y: 1.1, vy: -5 }); f.A.root.scale.setScalar(1.35); f.A.sh.visible = false; aro(f, 2.2); aro(f, 3.4, .05); rocas(f); }, 0, 1.9, 15.5); toma('gigante-b', f => { f.pose(f.A); f.A.root.scale.setScalar(1.4); rocas(f); f.caja(-1.7, .5, -2.4, 2.3, .55, .55, '#7c3f2a').rotation.z = .5; f.caja(1.6, .7, -2.3, 2.1, .55, .55, '#7c3f2a').rotation.z = -.6; }, 0, 1.8, 13.5);
  const fant = f => { f.pose(f.A); f.A.mat.opacity = .5; f.A.mat.emissive.set('#6f5bd0').multiplyScalar(.45); }, ray = (f, x, z, k = .42) => { const m = new THREE.Mesh(GEO_RAYO, MAT_LUZ); m.position.set(x, 0, z); m.scale.setScalar(k); f.g.add(m); };
  toma('fantasma', f => { fant(f); f.caja(0, .55, .1, 3.4, .5, .5, '#7c3f2a'); }, 0, 1.4, 11); toma('fantasma-a', f => { fant(f); rayas(f); aro(f, 2); }, 0, 1.4, 11.5); toma('fantasma-b', f => { fant(f); f.A.root.position.x = -.8; const B = f.rival(); B.root.position.set(1.5, 0, .8); B.root.rotation.y = .7; const h = mallaSombrero(HELICE); h.position.set(.1, 3.1, 0); f.g.add(h); }, .3, 1.6, 12.5);
  toma('relampago', f => { f.pose(f.A); f.A.root.position.x = -1; f.rival().root.position.set(1.6, 0, .6); ray(f, 1.6, .3); }, .3, 2, 14); toma('relampago-a', f => { f.pose(f.A); f.A.root.position.z = -1; for (const x of [-2, 2]) { f.rival().root.position.set(x, 0, 1.8); ray(f, x, 1.5); } }, 0, 2, 15.5); toma('relampago-b', f => { f.pose(f.A); f.A.mat.emissive.set('#ffd21f').multiplyScalar(.4); ray(f, -1.6, .3, .22); ray(f, 1.6, .1, .24); aro(f, 1.8); }, 0, 1.5, 12);
  const pila = (f, n, x, z, y = 0) => { const m = torreLibros(n, 2); m.position.set(x, y, z); f.g.add(m); }; toma('sabio', f => { f.pose(f.A, { v: 0 }); const l = libroAbierto('#2f7fd1'); l.position.set(0, .55, -1.9); l.rotation.set(-.75, 0, 0); l.scale.setScalar(.8); f.g.add(l); pila(f, 5, 1.7, .5); }, .2, 1.4, 11.5); toma('sabio-a', f => { f.pose(f.A, { v: 0 }); f.A.root.position.y = 1.6; f.A.sh.visible = false; pila(f, 5, 0, 0); pila(f, 7, 1.8, .9); pila(f, 3, -1.7, .3); }, 0, 2.1, 15); toma('sabio-b', f => { f.pose(f.A, { v: 0 }); f.A.root.position.x = -1.3; const B = f.rival(); B.root.position.set(1.5, 0, .2); B.body.scale.y = .75; pila(f, 6, 1.5, -.1, 1.9); }, .1, 2, 14.5);
  const soga = (f, x, z, y = 1.2) => { const m = new THREE.Mesh(GEO_SOGA, MAT_SOGA), a = new THREE.Vector3(f.A.root.position.x, 1.6, f.A.root.position.z - .5), b = new THREE.Vector3(x, y, z); m.position.copy(a).lerp(b, .5); m.lookAt(b); m.scale.set(1.3, 1.3, a.distanceTo(b)); const t = new THREE.Mesh(new THREE.TorusGeometry(.95, .1, 5, 16), MAT_SOGA); t.position.copy(b); t.rotation.x = Math.PI / 2; f.g.add(m, t); };
  toma('vaquero', f => { f.pose(f.A); f.A.root.position.set(1.1, 0, 1.3); const B = f.rival(); B.root.position.set(-1.5, 0, -1.2); soga(f, -1.5, -1.2); }, 0, 1.5, 13.5); toma('vaquero-a', f => { f.pose(f.A); f.A.root.position.set(0, 0, 1.8); for (const x of [-1.9, 1.7]) { f.rival().root.position.set(x, 0, -.9); soga(f, x, -.9); } }, 0, 1.5, 15); toma('vaquero-b', f => { f.pose(f.A); f.A.root.position.set(.7, 0, 0); rayas(f); const h = mallaSombrero(GUANTE); h.position.set(-1.7, 1.2, -1.2); h.scale.setScalar(1.2); f.g.add(h); soga(f, -1.7, -1.2, 1.5); }, 0, 1.5, 12.5);
  const oro = (f, x, y, z, k = 1) => { const m = new THREE.Mesh(GEO_ORO, new THREE.MeshLambertMaterial({ vertexColors: true, color: '#ffcb2e', emissive: '#5a3c00' })); m.position.set(x, y, z); m.scale.setScalar(k); f.g.add(m); };
  toma('sombrerero', f => { f.pose(f.A); f.A.root.position.x = .8; oro(f, -1.4, 1.1, -1, 1.5); }, 0, 1.4, 11.5); toma('sombrerero-a', f => { f.pose(f.A); oro(f, -2, 1, -.6, 1.05); oro(f, 1.9, 1.5, -.4, 1.05); oro(f, -1.3, 2.7, .6, 1.05); }, 0, 1.6, 12.5); toma('sombrerero-b', f => { f.pose(f.A); f.A.root.position.x = .9; oro(f, 1.1, 3, -.6, .8); const B = f.rival(); B.root.position.set(-1.5, 0, -.6); B.root.scale.setScalar(.45); }, .1, 1.6, 12.5);
  const vuela = (f, y) => { f.pose(f.A, { y: .1 }); f.A.root.position.y = y; f.A.sh.visible = false; f.A.root.add(alas()); }; toma('aviador', f => { vuela(f, 1.5); f.caja(0, .5, 0, 3.6, .5, .5, '#7c3f2a'); }, 0, 2.2, 13.5); toma('aviador-a', f => { vuela(f, .9); rayas(f); }, 0, 2, 12.5); toma('aviador-b', f => { vuela(f, 2.1); f.A.root.position.x = .4; const B = f.rival(); B.root.position.set(-.7, 0, .2); f.caja(-.6, 2.2, -.2, .3, .38, .3, '#ffffff'); }, 0, 2.5, 15.5);
  const reloj = (f, x, y, z, k = 1) => { const L = list(); put(L, new THREE.CylinderGeometry(1.1, 1.1, .25, 16), '#f0c14b', mat4(0, 0, 0, { rx: Math.PI / 2 })); put(L, new THREE.CylinderGeometry(.92, .92, .3, 16), '#fffdf4', mat4(0, 0, 0, { rx: Math.PI / 2 })); box(L, .12, .7, .06, 0, .3, -.18, '#12343b'); box(L, .52, .12, .06, -.22, 0, -.18, '#e23b34'); const m = new THREE.Mesh(geo(L), MAT); m.position.set(x, y, z); m.rotation.y = .5; m.scale.setScalar(k); f.g.add(m); }, vuelaA = (f, g, x, y, z, k = 1.3) => { const m = new THREE.Mesh(g, MAT); m.position.set(x, y, z); m.rotation.set(.3, .6, .4); m.scale.setScalar(k); f.g.add(m); };
  toma('relojero', f => { f.pose(f.A); f.A.root.position.x = .9; reloj(f, -1.5, 1.6, -.3); }, 0, 1.5, 12); toma('relojero-a', f => { f.pose(f.A); f.A.root.position.set(1.1, 0, -.6); const B = f.rival(); B.root.position.set(-1.3, 0, .8); B.mat.emissive.set('#3c9d8f').multiplyScalar(.5); reloj(f, -1.4, 3.3, .7, .7); }, 0, 1.8, 13.5); toma('relojero-b', f => { f.pose(f.A); aro(f, 1.9); for (const [x, y, z] of [[-1.7, 1.2, 0], [1.6, 2.4, .2], [-1, 3.1, .6]]) reloj(f, x, y, z, .55); }, 0, 1.7, 12.5);
  toma('ninja', f => { f.pose(f.A); f.A.root.position.x = .9; for (const [x, o] of [[-.4, .4], [-1.6, .2]]) { const B = hacerAnimal(okA(me.a), okC(me.c)); f.pose(B); B.sh.visible = false; B.mat.opacity = o; B.root.position.x = x; f.g.add(B.root); } }, -.1, 1.5, 12.5); toma('ninja-a', f => { f.pose(f.A); f.A.root.position.x = .7; vuelaA(f, GEO_ESTRELLA, -1.4, 1.2, -1.2); vuelaA(f, GEO_ESTRELLA, -1.2, 2.8, 0, .9); vuelaA(f, GEO_ESTRELLA, 1.9, 2.7, .4, .8); }, 0, 1.6, 12); toma('ninja-b', f => { f.pose(f.A); f.A.mat.color.multiplyScalar(.35); f.A.mat.emissive.set('#5b6fd0').multiplyScalar(.35); f.caja(0, .55, .1, 3.4, .5, .5, '#7c3f2a'); rayas(f); }, 0, 1.4, 11.5);
  const herradura = (f, x, y, z, k, rz) => { const L = list(); let a = [-.6, 1, 0]; for (let i = 0; i <= 7; i++) { const q = Math.PI + i / 7 * Math.PI, b = [Math.cos(q) * .6, Math.sin(q) * .6, 0]; limb(L, a, b, .24, .24, '#e23b34', 6); a = b; } limb(L, a, [.6, 1, 0], .24, .24, '#e23b34', 6); for (const e of [-.6, .6]) limb(L, [e, .75, 0], [e, 1.2, 0], .27, .27, '#eef2f7', 6); const m = new THREE.Mesh(geo(L), MAT); m.position.set(x, y, z); m.scale.setScalar(k); m.rotation.set(0, .5, rz); f.g.add(m); };
  const robot = (f, k = 1) => { f.pose(f.A); const g = mecha(okC(me.c)); f.A.root.add(g); poseMecha(g, f.A, k, [0, 1, 2, 3, 4], 0, 1); return g; };
  toma('mecha', f => { robot(f, 0); }, 0, 1.5, 12); toma('mecha-a', f => { robot(f); aro(f, 2.4); aro(f, 3.4, .05); rocas(f); }, 0, 2.1, 17); toma('mecha-b', f => { robot(f); rayas(f); for (const x of [-1.9, 2]) { const m = new THREE.Mesh(GEO_MISIL, MAT); m.position.set(x, 3.4, -1.6); m.rotation.x = -1.4; m.scale.setScalar(1.4); f.g.add(m); } }, 0, 2.1, 17);
  const noble = (f, t, ...x) => { const c = ROSTRO[okA(me.a)], H = f.A.head, B = f.A; if (t === 'moda') { const N = hacerDivo(), l = lentesDivo(); N.al.visible = !!x[0]; N.boa.position.y = B.body.position.y + 1.25; B.root.add(N.g); l.position.set(0, c[1], c[2]); l.scale.setScalar(c[3]); H.add(l); } else { const N = hacerEmperador(); N.trono.visible = !!x[0]; N.trono.position.y = -.3; N.capa.visible = !x[0]; N.halo.position.y = Math.max(1.7, H.position.y + .15); N.capa.rotation.x = -.5; B.root.add(N.g); B.mat.emissive.set('#ffb300').multiplyScalar(.25); } }, sapo = (f, x, z, k = 1.2, rojo, y = 0) => { const m = new THREE.Mesh(geoSapo(rojo), MAT); m.position.set(x, y, z); m.scale.setScalar(k); f.g.add(m); return m; }, fl = (f, x, y, z) => { const L = list(); for (let i = 0; i < 4; i++) limb(L, [0, 0, 0], [Math.cos(i * 1.571) * .5, Math.sin(i * 1.571) * .5, 0], .12, .01, '#ffffff', 4); const m = new THREE.Mesh(geo(L), MAT_LUZ); m.position.set(x, y, z); m.rotation.y = .6; f.g.add(m); }, jefeS = f => { const c = ROSTRO[okA(me.a)], m = mandibula(); m.position.set(0, c[1] - .32 * c[3], c[2] + .16); m.scale.setScalar(c[3]); f.A.head.add(m); };
  toma('moda', f => { f.pose(f.A); noble(f, 'moda', 1); fl(f, -1.7, 2.2, 0); fl(f, 1.7, 1.4, -.6); }, 0, 1.4, 12); toma('moda-a', f => { f.pose(f.A); noble(f, 'moda', 1); rayas(f); fl(f, -1.8, 2.6, .4); fl(f, 1.9, 2.4, .4); }, 0, 1.5, 12.5); toma('moda-b', f => { f.pose(f.A); f.A.root.position.x = -.9; noble(f, 'moda', 0); const B = f.rival(); B.root.position.set(1.5, 0, .3); B.root.rotation.y = 1.3; B.body.scale.y = .8; fl(f, .3, 2.9, 0); }, .2, 1.5, 12.5);
  toma('sapos', f => { f.pose(f.A); f.A.root.position.z = .8; jefeS(f); for (const [x, z] of [[-1.7, -.6], [1.6, -.4], [-1.8, 1.4], [1.8, 1.5]]) sapo(f, x, z); }, 0, 1.3, 13); toma('sapos-a', f => { f.pose(f.A); jefeS(f); const b = banderaSapo(); b.position.set(1, .6, .8); f.g.add(b); for (const [x, z, y] of [[-1.5, -1.4, .3], [1.5, -1.5, 0], [-2.1, .2, 0], [2.1, .1, .4], [-1.8, 1.7, 0], [0, -2.2, .2]]) sapo(f, x, z, 1.15, 0, y); }, 0, 1.5, 15); toma('sapos-b', f => { f.pose(f.A); f.A.root.position.z = .9; jefeS(f); rayas(f); for (const [x, z] of [[-1.6, -.8], [1.6, -.6], [0, -1.9]]) sapo(f, x, z, 1.45, 1); }, 0, 1.3, 13);
  toma('emperador', f => { f.pose(f.A); f.A.root.position.y = .9; noble(f, 'emp', 1); f.A.sh.visible = false; }, 0, 2.1, 14.5); toma('emperador-a', f => { f.pose(f.A); f.A.root.position.y = 1.5; noble(f, 'emp', 1); f.A.sh.visible = false; rayas(f); aro(f, 2.4); }, 0, 2.6, 16); toma('emperador-b', f => { f.pose(f.A); f.A.root.position.set(.8, 0, .8); noble(f, 'emp', 0); const B = f.rival(); B.root.position.set(-1.5, 0, -1); B.body.rotation.x = -.4; B.body.scale.y = .75; B.head.rotation.x = -.6; }, 0, 1.7, 14);
  toma('iman', f => { f.pose(f.A); f.A.root.position.x = .8; herradura(f, -1.5, 1.6, -.5, 1.05, .3); }, 0, 1.5, 11.5); toma('iman-a', f => { f.pose(f.A); f.A.root.position.set(-1, 0, 1); f.rival().root.position.set(1.4, 0, -1.4); herradura(f, -.2, 2.3, .2, .75, -1.2); for (let i = 0; i < 4; i++) f.caja(.1 + i * .3, 1.2, -.1 - i * .3, .18, .18, .18, '#ffffff'); }, 0, 1.5, 13.5); toma('iman-b', f => { f.pose(f.A); f.A.root.position.set(.9, 0, -.9); const B = f.rival(); B.root.position.set(-1.1, .5, 1.6); B.body.rotation.x = .5; aro(f, 1.8); aro(f, 2.8, .05); herradura(f, .1, 2.6, .3, .7, 1.2); }, 0, 1.6, 14);
  for (const k in COMBOS) toma('f-' + k, f => { f.pose(f.A); const M = LOOK_COMBO[k](), h = M.f(1.1, .8), c = ROSTRO[okA(me.a)]; f.A.root.add(M.g); if (M.suelo) M.suelo.position.y = .12; if (M.monta) { f.A.body.position.y += M.monta + h; f.A.body.scale.multiplyScalar(.8); f.A.sh.visible = false; } if (M.cara) { const l = M.cara(); l.position.set(0, c[1], c[2]); l.scale.setScalar(c[3]); f.A.head.add(l); for (const s of [-1, 1]) { const B = hacerAnimal(okA(me.a), okC(me.c)); f.pose(B); B.sh.visible = false; B.mat.transparent = true; B.mat.opacity = .45; B.root.position.set(s * 1.9, 0, .7); f.g.add(B.root); } } }, 0, k === 'mechasapo' ? 1.7 : 2, k === 'titan' ? 11.5 : 16);
  R3.setScissorTest(true); resize();
}
function carta(id, { foto, col, sup, n, d, cls = '' }, alElegir) {
  const b = el(alElegir ? 'button' : 'div', { id, className: 'carta ' + cls }), im = el('div', { className: 'im' }); im.style.background = col; im.append(el('img', { src: fotos[foto], alt: '' })); if (sup) im.append(el('em', { textContent: sup })); b.append(im, el('div', {}, el('b', { textContent: n }), el('p', { textContent: sinVida(d) })));
  if (alElegir) { b.setAttribute('aria-pressed', false); b.onclick = () => { for (const x of $('poderes').children) x.setAttribute('aria-pressed', x === b); $('again').disabled = false; SFX.sombrero(); alElegir(); }; } return b;
}
function hojaPoder(cartas) { const D = $('poderes'); $('end').classList.add('etapas'); $('temasFin').hidden = true; D.hidden = !cartas.length; $('tira').hidden = true; D.className = 'n' + cartas.length + (cartas.length === 1 && cartas[0].classList.contains('nuevo') ? ' fila' : ''); D.replaceChildren(...cartas); $('resNote').hidden = false; $('toMenu').hidden = false; $('end').hidden = false; $('end').scrollTop = 0; }
// Al empezar salen 3 poderes y te quedas con uno. Las 3 se pueden cambiar una sola vez
let previa = null, otraFn = null; // lo que ya salió se conserva hasta correr, para que salir y volver no sirva de segundo tiro
function elegirPoder(forzar, G = null) { // G: ronda de una carrera normal; sin ella, es el modo Etapas
  if (race) toMenu('poder'); else { paso = 'poder'; draw(); } giro++; const i = G ? G.pods.length : 0, quien = G ? G.H[i] : fija(cfg.p[0]), varios = G?.H.length > 1, ultimo = !G || i === G.H.length - 1, B = $('again'), O = $('otra');
  const nR = G ? G.red ? 0 : nBots() : rivE(), clave = G?.red ? G.red.id : [G ? 'g' : 'e', nR, ...(G ? G.H : [quien]).map(q => q.a + q.c)].join(); if (previa?.clave !== clave) previa = { clave, riv: nR ? rivalesPod(G ? G.H : quien, nR) : [], of: [] }; if (G && !G.red) G.riv = previa.riv; const V = previa;
  let o = V.of[i]; if (!o) { const K = azar(Object.keys(PODERES).filter(k => !G?.pods.some(p => p.t === k) && !V.riv.some(q => q.pod.t === k))); o = V.of[i] = { k: G?.red ? G.red.t : Object.hasOwn(PODERES, forzar) ? [forzar, ...K.filter(k => k !== forzar)] : K, v: 0, sel: null }; }
  const ver = () => { o.sel = null; ponCartas(o.k.slice(o.v * 3, o.v * 3 + 3).map(k => carta('poder-' + k, { foto: k, col: PODERES[k].col, n: PODERES[k].n, d: PODERES[k].d }, () => { o.sel = k; B.textContent = G?.red ? 'Listo' : ultimo ? varios ? 'Correr' : `Correr con ${PODERES[k].n}` : `Sigue ${G.H[i + 1].name}`; }))); B.disabled = true; B.textContent = 'Elige una carta'; O.hidden = !!o.v || o.k.length < 6; O.textContent = 'Cambiar las 3 cartas'; };
  retratos(quien); hojaCartas(varios ? `${quien.name}, elige tu poder` : 'Elige tu poder', G && !G.red && !EVO() ? 'Corres con el mismo poder todas las carreras.' : G && !G.red && EVO() === 1 ? 'Es tu poder para todas las carreras. Mejora cuando ganas y puedes combinarlo una sola vez.' : 'Es tu poder para todas las carreras. Después lo mejoras y puedes combinarlo una sola vez.'); $('toMenu').textContent = 'Atrás'; ver(); pintarTira(V.riv, V.riv.length === 1 ? 'Tu rival trae' : 'Tus rivales traen');
  otraFn = () => { if (o.v) return; o.v = 1; ver(); $('poderes').firstChild.focus({ preventScroll: true }); };
  sigue = () => { const t = o.sel; if (!t) return; O.hidden = true; $('tira').hidden = true; if (G?.red) { G.red.listo(t); return; } const pod = { t, n: 1, c: null, s: null }; if (!G) { tour = { n: 1, pod, tac: 0, gig: 0, prox: V.riv }; previa = null; etapa(); return; }
    G.pods.push(pod); if (!ultimo) { elegirPoder(null, G); return; } ronda = previa = null; correrGrupo({ H: G.H, pods: G.pods, riv: G.riv, tac: G.H.map(() => 0), gig: G.H.map(() => 0), vez: 0, pasos: 0 }); };
  $('poderes').firstChild.focus({ preventScroll: true });
}
// Ruleta dorada: sale a veces entre las cartas. Las tarjetas giran y te quedas con la que cae bajo la flecha.
let giro = 0;
function ruletaDorada(K, listo) {
  const N = K.length, D = $('poderes'), id = ++giro, B = $('again'); let tocado = null; B.disabled = false; B.textContent = 'Girar la ruleta';
  const C = K.map(k => carta('poder-' + k, { foto: k, col: PODERES[k].col, n: TOQUES[k].c, d: TOQUES[k].d })), rayas = el('div', { className: 'rayas' }, ...Array.from({ length: 6 }, () => el('i'))), flecha = el('div', { className: 'flecha' }); hojaPoder(C); D.className = 'ruleta dorada'; D.append(rayas, flecha);
  let p = Math.random() * N, vel = .35, desde = 0, dist = 0, t0 = 0, ult = -1, last = performance.now(), fin = false, finT = 0, lado = 1, fuerzaG = .8; const T = calm ? 700 : 3600;
  const pon = () => { const w = D.clientWidth, cw = C[0].offsetWidth, R = Math.min(w * .5 - 14, cw * 1.55); C.forEach((c, i) => { let o = ((i - p) % N + N) % N; if (o > N / 2) o -= N; const a = o * .66, k = Math.cos(a), ve = Math.abs(a) < 1.5; c.style.visibility = ve ? '' : 'hidden'; if (ve) { c.style.transform = `translateX(${(Math.sin(a) * R).toFixed(1)}px) scale(${(k * (.62 + .38 * k)).toFixed(3)},${(.72 + .28 * k).toFixed(3)})`; c.style.zIndex = Math.round(k * 50); c.style.filter = `brightness(${(.6 + .4 * k).toFixed(2)})`; } }); };
  const cae = () => { fin = true; p = K.indexOf(tocado); pon(); const c = C[p]; D.classList.add('fin'); c.classList.add('toco'); rayas.style.opacity = 0; $('endT').textContent = `¡Te tocó ${TOQUES[tocado].c}!`; $('resNote').textContent = 'Se combina con tu poder, que además sube un nivel.'; B.disabled = false; B.textContent = 'Continuar'; };
  const cuadro = now => {
    if (id !== giro || $('end').hidden || fin) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!t0) { if (!asa && !calm) { vel += (.35 - vel) * Math.min(1, dt); p += dt * vel; } } else { const u = Math.min(1, (now - t0) / T), e = 1 - (1 - u) ** 3.4, a = p; p = desde + dist * e; vel = (p - a) / Math.max(.001, dt); rayas.style.opacity = clamp((Math.abs(vel) - 3) / 9, 0, .9); const n = Math.round(p); if (n !== ult) { ult = n; SFX.tic(1 - u); flecha.classList.toggle('m'); }
      if (u >= 1) { cae(); finT = now; SFX.toco(); const c = C[K.indexOf(tocado)]; for (let i = 0; i < 18; i++) { const g = el('i', { className: 'chispa' }), a = i / 18 * 6.283; g.style.cssText = `--a:${a}rad;--x:${Math.cos(a) * c.offsetWidth * .62}px;--y:${Math.sin(a) * c.offsetHeight * .58}px;top:${c.offsetTop + c.offsetHeight / 2}px`; D.append(g); } B.focus({ preventScroll: true }); return; } }
    pon(); requestAnimationFrame(cuadro);
  };
  const adelanta = () => { const n = performance.now(); if (n - t0 > 250) t0 = Math.min(t0, n - T * .9); }; // segundo toque: cae casi de inmediato
  // También se gira con el dedo o el mouse: la fuerza del jalón decide las vueltas, pero el poder sigue saliendo al azar
  let asa = null, jalo = 0; D.onclick = () => { if (id === giro && !fin && !jalo) sigue(); jalo = 0; };
  D.onpointerdown = e => { jalo = 0; if (id !== giro || fin || t0) return; asa = { x: e.clientX, x0: e.clientX, t: performance.now(), v: 0 }; try { D.setPointerCapture(e.pointerId); } catch {} };
  D.onpointermove = e => { if (!asa) return; const n = performance.now(), dx = e.clientX - asa.x, dp = -dx / (C[0].offsetWidth * .78); if (Math.abs(e.clientX - asa.x0) > 7) jalo = 1; if (!dx) return; asa.v = asa.v * .5 + dp / Math.max(.008, (n - asa.t) / 1000) * .5; asa.x = e.clientX; asa.t = n; p += dp; const k = Math.round(p); if (k !== ult) { ult = k; SFX.tic(.4); flecha.classList.toggle('m'); } };
  D.onpointerup = D.onpointercancel = () => { if (!asa) return; const { v, t } = asa; asa = null; if (!jalo || performance.now() - t > 120 || Math.abs(v) < 1.5) { vel = 0; return; } fuerzaG = clamp(Math.abs(v) / 14, .35, 1); lado = v < 0 ? -1 : 1; sigue(); };
  sigue = () => { if (fin && performance.now() - finT < 450) return; if (t0 && !fin) { adelanta(); return; } if (fin) { giro++; listo(tocado); return; }
    if (t0) return; tocado = K[Math.random() * N | 0]; desde = p; dist = lado * ((calm ? 0 : N * Math.round(1 + fuerzaG * 3)) + ((lado * (K.indexOf(tocado) - p)) % N + N) % N); t0 = last = performance.now(); B.textContent = 'Adelantar'; };
  pon(); requestAnimationFrame(cuadro); B.focus({ preventScroll: true });
}
const cartasCamino = (pod, fn) => ['a', 'b'].map(c => { const P = PODERES[pod.t], C = P.cam[c]; return carta('camino-' + c, { foto: pod.t + '-' + c, col: P.col, n: C.n, d: `${C.d[0]} Después: ${C.d[1][0].toLowerCase()}${C.d[1].slice(1)}` }, () => fn(c)); });
/* ---------- poderes en carreras normales (un jugador o misma pantalla) ---------- */
// grupo: lo que se conserva entre una carrera y la siguiente. evo: 0 no evolucionan, 1 solo al ganar, 2 en cada carrera.
let ronda = null; const EVO = () => entero(cfg.evo, 0, 2, 2), conPoderes = () => !!cfg.poderes && (cfg.mode === 'solo' || cfg.mode === 'local');
const humanos = () => cfg.p.slice(0, nj()).map(fija).map((p, i) => ({ kind: 'human', name: nj() > 1 ? 'Jugador ' + (i + 1) : 'Tú', a: okA(p.a), c: okC(p.c), keys: nj() > 1 ? TECLAS[i] : undefined }));
const nBots = () => enEquipos() ? 4 - nj() : nj() > 1 ? entero(cfg.npcs, 0, 4 - nj(), 4 - nj()) : cfg.bots;
function sortear(forzar) { const H = humanos(); if (ronda?.H.length !== H.length) ronda = { pods: [] }; ronda.H = H; elegirPoder(forzar, ronda); } // cada jugador gira su ruleta, sin repetir poder
function correrGrupo(G) {
  const H = G.H, n = nBots(), ev = EVO();
  if (G.riv?.length !== n) G.riv = rivalesPod(H, n, G.pasos || 0, G.pods.map(p => p.t));
  const players = [...H.map((h, i) => ({ ...h, pod: { ...G.pods[i] }, tac: ev ? G.tac[i] : 0, gig: ev ? G.gig[i] : 0 })), ...G.riv.map(correRival)];
  startRace({ seed: Math.random() * 1e9 | 0, q: elegirPreguntas(players.length, H.length), ...opciones(cfg), players, ...ponerEquipos(players, H.length) }); G.vez++; race.grupo = G;
}
function finGrupo(note) {
  const G = race.grupo, L = local(), ev = EVO(), B = $('again'), uno = L.length === 1, g = ranking()[0], D = [];
  L.forEach((r, i) => { G.tac[i] = r.tac; G.gig[i] = r.gig; if (ev === 2 || (ev === 1 && r === g && r.st === 'done')) D.push(i); });
  if (D.length) { G.pasos = (G.pasos || 0) + 1; for (const q of G.riv) { pasoRival(q); const r = race.racers.find(r => r.kind === 'bot' && r.a === q.a); if (r) { r.nuevo = q.pod; r.que = q.que; } } resSig = ''; results(); }
  hojaPoder([]); $('temasFin').hidden = false; $('otra').hidden = false; $('otra').textContent = 'Empezar con otro poder';
  $('resNote').textContent = [ev === 1 && !D.length ? 'Solo quien gana mejora su poder.' : '', ...D.map(i => { const s = avance(G.pods[i]); return s && !uno ? `${G.H[i].name}: ${s}` : s; }), note].filter(Boolean).join(' ');
  const E = D.filter(i => hayCarta(G.pods[i])); B.textContent = E.length ? uno ? 'Elegir mi carta' : E.length > 1 ? 'Elegir cartas' : `${G.H[E[0]].name} elige carta` : 'Correr otra vez'; sigue = () => siguiente(G, D);
}
function siguiente(G, D) { // cada quien elige su carta antes de volver a correr
  if (!D.length) { G.H = humanos(); correrGrupo(G); return; } const [i, ...mas] = D, q = { pod: G.pods[i] };
  mejorar(G.H[i], q.pod, { titulo: G.H.length > 1 ? `${G.H[i].name}, elige` : '', boton: mas.some(k => hayCarta(G.pods[k])) ? 'Siguiente jugador' : 'Correr' }, c => { ponPoder(q, c); G.pods[i] = q.pod; siguiente(G, mas); });
}
function finEtapa() {
  const me = local()[0], gana = me.st === 'done' && ranking()[0] === me, n = race.etapa, mejor = load('etapaMax', 0), B = $('again'); race.over = true; ponMusica('menu'); tour.tac = me.tac; tour.gig = me.gig; if (gana && n > mejor) save('etapaMax', n); caras(race.racers); if (gana) tour.prox = rivalesPod(fija(cfg.p[0]), 3, n, [tour.pod.t]);
  $('endT').textContent = gana ? `¡Etapa ${n} superada!` : me.st === 'out' ? 'Te quedaste sin vidas' : 'No ganaste esta etapa';
  $('resNote').textContent = [gana ? `${avance(tour.pod) || 'Elige una carta y prepárate.'} Vienen rivales nuevos.` : `Llegaste a la etapa ${n}. ${n - 1 > mejor || !mejor ? '' : `Tu mejor marca: ${mejor} ${mejor === 1 ? 'etapa superada' : 'etapas superadas'}. `}Hay que llegar en primer lugar para avanzar.`].filter(Boolean).join(' ');
  B.disabled = false; B.textContent = !gana ? 'Empezar de nuevo' : hayCarta(tour.pod) ? 'Elegir mi carta' : `Correr la etapa ${n + 1}`; $('toMenu').textContent = 'Volver al menú'; hojaPoder([]);
  $('otra').hidden = true; sigue = () => { if (!gana) { elegirPoder(); return; } mejorar(fija(cfg.p[0]), tour.pod, { boton: `Correr la etapa ${n + 1}` }, c => { ponPoder(tour, c); tour.n = n + 1; etapa(); }); if (race.over) pintarTira(tour.prox, 'Tus próximos rivales'); };
  $('pauseB').hidden = $('pause').hidden = true; resT = 0; manual = false; $('res').scrollTop = 0; results(); race.elige = true; B.focus({ preventScroll: true });
}
let sigue = null;

/* ---------- tutorial guiado ---------- */
// Una pista corta donde el tiempo se detiene hasta que haces cada movimiento.
const Q_TUTO = Math.max(0, PREGUNTAS.findIndex(q => q[1] === '¿Qué animal es el mejor amigo del hombre?'));
let alTerminar = null;
function tutorial(fin) {
  alTerminar = fin; let seed = 1; while (momentoDe(seed) !== 'dia') seed++;
  const pista = { seed, zonas: [], rows: [{ z: 80, c: [0, 3, 0] }, { z: 150, c: [1, 1, 1] }, { z: 220, c: [2, 2, 2] }], hats: [0, 1, 2].map(k => ({ z: 275, k, h: GUANTE })), gates: [540], total: 1010 };
  startRace({ seed, q: [[Q_TUTO], [Q_TUTO]], ...opciones(cfg), map: 'desierto', ayuda: 0, rift: 0, ia: 0, leer: 0, forma: 0, per: 0, sorp: 0, jefe: 0, pista, tuto: { p: 0, t: 0 }, players: [{ kind: 'human', name: 'Tú', a: 'zorro', c: ANIMALES.zorro.c }, { kind: 'bot', name: 'Conejo', a: 'conejo', c: ANIMALES.conejo.c }] });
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
  sound(); buildWorld('desierto', null); actors.clear(); $('reglas').hidden = $('inicio').hidden = $('menu').hidden = true; $('cinta').hidden = $('salta').hidden = false; $('saltaT').textContent = 'Mantén para saltar la animación'; ponMusica('menu');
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
function togglePause(on) { if (!race || race.over || race.repe || teatro.on?.tipo === 'podio') return; if (race.tuto && $('pause').hidden && on !== true) return; on ??= $('pause').hidden; $('pause').hidden = !on; race.paused = on && !race.id; $('pt').textContent = race.id ? 'La carrera sigue' : 'Pausa'; sonidos(); if (on) { const L = race.racers.filter(q => q.per), Q = $('quien'); Q.hidden = !L.length; Q.replaceChildren(...L.map(q => el('div', {}, el('img', { src: cara(q), alt: '' }), el('b', { textContent: `${q.name}: ${minus(PERSONAS[q.per].n)}` }), el('small', { textContent: PERSONAS[q.per].d })))); Q.scrollTop = 0; } if (on) $('resume').focus(); else document.activeElement?.blur(); }

/* ---------- menú ---------- */
let tab = 0, paso = 'inicio'; const cur = () => cfg.p[nj() > 1 ? tab : 0];
function menuWorld() { buildWorld(paso === 'aventura' ? MUNDOS[avI >> 2] : cfg.map === AZAR ? azar(Object.keys(MAPAS))[0] : cfg.map, null, 4); menuCast(); }
const _co = azar(COLORES), ELENCO = azar(Object.keys(ANIMALES)).slice(0, 4).map((a, i) => ({ a, c: _co[i] })); // distinto cada vez que se abre el juego
let visto = '', otroT = 0; // con personaje al azar, el del menú va cambiando
function menuCast() { vaciar(); menuActors = (paso === 'inicio' ? ELENCO : paso === 'aventura' ? [{ a: avYo(), c: ANIMALES[avYo()].c }] : cfg.p.slice(0, nj())).map((p, i) => { if (p.a === AZAR) { const a = unAnimal([visto]); visto = a; p = { a, c: p.c || ANIMALES[a].c }; otroT = 1.1; } const m = hacerAnimal(okA(p.a), okC(p.c)); if (paso !== 'inicio' && i === 0) { const x = misPremios(); ponerAdorno(m, x?.s); m.fest = x?.f; } actors.add(m.root); return m; }); }
const seg = (id, items, val, fn) => $(id).replaceChildren(...items.map(([v, t]) => { const b = el('button', { textContent: t, id: `${id}-${v}` }); b.setAttribute('aria-pressed', v === val); b.onclick = () => { fn(v); save('cfg', cfg); draw(); $(`${id}-${v}`)?.focus(); }; return b; }));
function draw() {
  const ini = paso === 'inicio', M = cfg.mode, loc = nj() > 1, ult = !loc || tab === nj() - 1; $('inicio').hidden = !ini || !!race || !!peli; $('menu').hidden = ini || paso === 'poder' || paso === 'reglas' || !!race || !!peli; $('reglas').hidden = paso !== 'reglas' || !!race || !!peli; sonidos(); if (paso === 'reglas') { if (!race && !peli) cartel(); return; } if (ini) { $('inicio').querySelectorAll('button').forEach(b => b.disabled = false); portada(); return; }
  $('sAv').hidden = true; if (paso === 'aventura') { pintarAventura(); return; }
  $('titulo').textContent = paso === 'animal' ? 'Tu personaje' : M === 'online' ? 'Tu sala' : 'La carrera'; $('paso').textContent = `Paso ${paso === 'animal' ? 1 : 2} de ${M === 'etapas' ? 3 : 2}`; $('sAnimal').hidden = paso !== 'animal'; $('sCarrera').hidden = paso !== 'carrera';
  const o = $('opt'); o.replaceChildren(); $('optR').replaceChildren(); $('online').hidden = M !== 'online'; $('tabs').hidden = !loc; $('mapBox').hidden = $('iaBox').hidden = M === 'etapas'; $('notaE').hidden = M !== 'etapas';
  if (M === 'etapas') $('notaE').textContent = rivE() > 3 ? `Eliminación: corren ${rivE() + 1} y el último lugar de cada carrera queda fuera, hasta que solo quedan 2 para el duelo final. Aquí no hay vidas: si fallas una pregunta, solo pierdes velocidad. Eliges un poder entre 3 cartas y, cada vez que avanzas, lo mejoras; una sola vez puedes combinarlo con otro.` : `Eliges un poder entre 3 cartas y, con cada victoria, lo mejoras; una sola vez puedes combinarlo con otro. Tus rivales también traen poderes y mejoran en cada etapa. Hay que ganar para avanzar. Aquí no hay vidas: si fallas, solo pierdes velocidad.${load('etapaMax', 0) ? ` Tu mejor marca: etapa ${load('etapaMax', 0)} superada.` : ''}`;
  if (M === 'solo' || (M === 'evo' && !loc)) { $('optR').append(el('div', { className: 'lab', textContent: 'Rivales' }), el('div', { className: 'seg', id: 'bots' })); seg('bots', [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [5, '5'], [7, '7'], [10, '10']], cfg.bots, v => cfg.bots = v); }
  if (M === 'etapas') { $('optR').append(el('div', { className: 'lab', textContent: 'Rivales' }), el('div', { className: 'seg', id: 'rivE' })); seg('rivE', RIV_E.map(n => [n, String(n)]), rivE(), v => cfg.rivE = v); }
  if (M === 'local') { $('optR').append(el('div', { className: 'lab', textContent: 'Cómo juegan' }), el('div', { className: 'seg', id: 'eq' })); seg('eq', [[0, 'Todos contra todos'], [1, 'Equipos, 2 contra 2']], cfg.eq ? 1 : 0, v => cfg.eq = v); if (cfg.eq && nj() === 2) { $('optR').append(el('div', { className: 'lab', textContent: 'Ustedes dos van' }), el('div', { className: 'seg', id: 'eqJ' })); seg('eqJ', [[0, 'Juntos'], [1, 'En contra']], cfg.eqJ ? 1 : 0, v => cfg.eqJ = v); } if (cfg.eq) $('optR').append(el('p', { className: 'nota', textContent: (nj() === 4 ? 'Jugadores 1 y 2 contra 3 y 4. ' : nj() === 3 ? 'Jugadores 1 y 2 contra el 3 y un NPC. ' : cfg.eqJ ? 'A cada quien le toca un NPC de compañero. ' : 'Corren contra dos NPC. ') + 'Cada acierto es un punto y llegar primero, uno más. Entre compañeros no se hacen daño.' })); }
  if (loc && nj() < 4 && !enEquipos()) { $('optR').append(el('div', { className: 'lab', textContent: 'Agregar NPC' }), el('div', { className: 'seg', id: 'npcs' })); seg('npcs', [0, 1, 2].slice(0, 5 - nj()).map(n => [n, n ? String(n) : 'Ninguno']), nBots(), v => cfg.npcs = v); }
  if (loc || M === 'evo') { o.append(el('div', { className: 'lab', textContent: 'Jugadores en esta pantalla' }), el('div', { className: 'seg', id: 'count' })); seg('count', [1, 2, 3, 4].slice(M === 'evo' ? 0 : 1).map(n => [n, String(n)]), nj(), v => { cfg[M === 'evo' ? 'evoN' : 'count'] = v; tab = Math.min(tab, v - 1); menuCast(); }); } if (loc) { seg('tabs', cfg.p.slice(0, nj()).map((_, i) => [i, 'Jugador ' + (i + 1)]), tab, v => tab = v); }
  const ALB = M === 'evo' ? load('crianza', {}) : {}, p = cur(); $('animals').replaceChildren(...[[AZAR, { n: 'Al azar', c: null }], ...Object.entries(ANIMALES)].map(([id, a]) => { const b = el('button', { id: 'an-' + id }, id === AZAR ? el('i', { className: 'duda', textContent: '?' }) : el('img', { src: thumbs[id], alt: '' }), a.n); if (M === 'evo' && ALB[id] >= 0) b.append(el('u', { className: 'eta', title: 'Tu mejor etapa: ' + ETAPAS_EVO[ALB[id]] }, ...[0, 1, 2, 3].map(i => el('i', { className: i <= ALB[id] ? 'si' : '' })))); b.setAttribute('aria-pressed', id === p.a); b.onclick = () => { p.a = id; p.c = a.c; sound(); gritar(id, 'objeto'); changed(); { const m = menuActors[loc ? tab : 0]; mover(m, m?.fest || FESTEJO[m?.id] || 'feliz'); }; relojF = 6; $('an-' + id).focus({ preventScroll: true }); }; return b; }));
  const cs = p.a === AZAR ? [null, ...COLORES.slice(0, 11)] : COLORES.includes(p.c) ? COLORES : [p.c, ...COLORES.slice(0, 11)]; $('colors').replaceChildren(...cs.map((c, i) => { const b = el('button', { id: 'co-' + i }); b.style.background = c || 'conic-gradient(#f4553f,#f5b91f,#3fae5a,#2f7fd1,#7a5cc9,#e0569b,#f4553f)'; b.setAttribute('aria-label', c ? 'Color ' + (i + 1) : 'El color de cada animal'); b.setAttribute('aria-pressed', c === (p.c || null)); b.onclick = () => { p.c = c; changed(); $('co-' + i)?.focus(); }; return b; }));
  const Z = RASGOS[okA(p.a)]; if (p.a === AZAR) $('ficha').replaceChildren(el('div', { className: 'don' }, el('b', { textContent: 'Personaje sorpresa' }), el('span', { textContent: 'Cada partida te toca un animal distinto, con su propia habilidad.' }))); else $('ficha').replaceChildren(el('div', { className: 'don' }, el('b', { textContent: Z.n }), el('span', { textContent: sinVida(Z.d) })), el('div', { className: 'barras' }, ...[['Velocidad', nivelV(Z.v)], ['Aceleración', Z.a], ['Salto', Z.s]].map(([t, n]) => { const b = el('div', {}, el('span', { textContent: t }), el('i', {}, ...[1, 2, 3, 4, 5].map(i => el('u', { className: i <= n ? 'si' : '' })))); b.setAttribute('aria-label', `${t}: ${n} de 5`); b.setAttribute('role', 'img'); return b; })));
  $('fichaL').hidden = M !== 'evo' || p.a === AZAR; if (!$('fichaL').hidden) { const D = LEGENDARIOS[p.a], ya = ALB[p.a] > 2; $('fichaL').replaceChildren(el('div', { className: 'don leg' }, el('small', { textContent: ya ? 'Forma legendaria' : 'Forma legendaria por descubrir' }), el('b', { textContent: ya ? D.n : '? ? ?' }), el('span', { textContent: DONES[D.don].t }))); }
  $('nombreBox').hidden = M !== 'online' || paso !== 'animal'; if (!$('nombreBox').hidden) $('nombreBox').append(campoNombre); if (M === 'online' && paso === 'animal' && invitado) $('paso').textContent = `Te invitaron a la sala ${invitado}`;
  $('help').hidden = !loc || paso !== 'animal'; $('help').textContent = cfg.p.slice(0, nj()).map((_, i) => `Jugador ${i + 1}: ${TECLAS[i].n}, poder con ${TECLAS[i].un}`).join('. ') + '. En pantalla táctil, cada quien desliza en su parte.';
  $('play').disabled = false; $('play').textContent = paso === 'carrera' && M !== 'etapas' ? 'Correr' : ult || paso === 'carrera' ? 'Siguiente' : `Siguiente: Jugador ${tab + 2}`; if (paso === 'carrera' && M === 'online') drawRoom(true); else drawCarrera();
}
const ir = p => { paso = p; menuCast(); draw(); $('body').scrollTop = 0; };
function avanzar() { if (paso === 'aventura') { sound(); correrNivel(avI); return; } if (paso === 'carrera') { play(); return; } if (tab < nj() - 1) { tab++; draw(); $('body').scrollTop = 0; } else { ir('carrera'); if (invitado && cfg.mode === 'online') { const c = invitado; invitado = ''; enter(c); } } }
function atras() { if (paso === 'aventura') { paso = 'reglas'; menuWorld(); draw(); return; } if (paso === 'reglas' && donde) { donde = false; draw(); } else if (paso === 'animal' && !tab && base) { cfg.mode = base; donde = true; ir('reglas'); } else if (paso === 'carrera') { leaveRoom(); netMsg = ''; ir('animal'); } else if (nj() > 1 && tab > 0) { tab--; draw(); } else ir(paso === 'animal' ? 'reglas' : 'inicio'); }
// Después de las reglas se elige dónde jugar. base: el modo del menú; cfg.mode puede quedar en 'local' o 'online'
let base = '', donde = false;
// La página web y la app no tienen las salas de Claude: ahí no se ofrece jugar en línea
const SIN_SALA = !!window.SIN_SALA; if (SIN_SALA) { $('mode-online').hidden = true; if (cfg.mode === 'online') cfg.mode = 'solo'; }
const AQUI = ['partes', 'En este aparato'], RED = ['enlace', 'En línea', 'Hasta 4 personas, cada una en su aparato.'];
const DONDE = { solo: [['solo', 'meta', 'Un jugador', 'Tú contra los NPC que elijas.'], ['local', 'partes', 'Misma pantalla', 'De 2 a 4 personas en este aparato.'], ['online', ...RED]], etapas: [['etapas', ...AQUI, 'Tú contra los NPC, en el torneo completo.'], ['online', ...RED]], evo: [['evo', ...AQUI, 'De 1 a 4 personas en la misma pantalla.'], ['online', ...RED]] };
function irDonde(m) { if (m === 'online') cfg.omo = base === 'evo' ? 1 : base === 'etapas' ? 2 : 0; cfg.mode = m; save('cfg', cfg); tab = 0; empezar(); }
if (SIN_SALA) for (const k in DONDE) DONDE[k] = DONDE[k].filter(([m]) => m !== 'online');
function elegirModo(m) { if (m !== 'online') invitado = ''; cfg.mode = m; save('cfg', cfg); tab = 0; base = DONDE[m]?.length > 1 ? m : ''; donde = false; ir('reglas'); }
/* ---------- cartel con las reglas de cada modo: sale antes de elegir personaje ---------- */
const ICO = { meta: 'M4 2h2v20H4zM7 3h5v4H7zM12 7h5v4h-5zM17 3h4v4h-4zM7 11h5v3H7zM17 11h4v3h-4z', mueve: 'M12 1l5 6h-3v4h4V8l5 5-5 5v-3H6v3l-5-5 5-5v3h4V7H7z', puerta: 'M2 4h6v17H2zM9.5 4h5v17h-5zM16 4h6v17h-6z', vida: 'M12 21C5 16 2 12.500 2 8.500A5 5 0 0 1 12 6.500a5 5 0 0 1 10 2C22 12.500 19 16 12 21z', gorro: 'M2 16h20v4H2zM6 15V8c0-4 12-4 12 0v7z', estela: 'M2 5h12v3H2zM5 10.500h14v3H5zM2 16h12v3H2zM18 7l5 5-5 5z', rueda: 'M12 1a11 11 0 1 0 .01 0zM11 4v6L6.500 6A8 8 0 0 1 11 4zm2 0a8 8 0 0 1 4.500 2L13 10zM4 11a8 8 0 0 1 1-3.500L10 12l-5 4.500A8 8 0 0 1 4 11zm15-3.500a8 8 0 0 1 0 9L14 12zM12 14l4 4.500a8 8 0 0 1-8 0z', fuera: 'M12 1a11 11 0 1 0 .01 0zM7 5l5 5 5-5 2 2-5 5 5 5-2 2-5-5-5 5-2-2 5-5-5-5z', sube: 'M12 1l9 9h-5v5H8v-5H3zM8 17h8v2H8zM8 21h8v2H8z', duelo: 'M3 2l8 8-2 2-8-8zM21 2l2 2-14 14 2 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 2zM15 14l2-2 2 2 2-2 2 2-3 3 3 3-2 2-3-3-3 3-2-2 2-2-2-2z', chispa: 'M12 1l7 11-7 11L5 12z', corona: 'M2 6l5 5 5-9 5 9 5-5-2 12H4zM4 20h16v2H4z', partes: 'M2 3h9v8H2zM13 3h9v8h-9zM2 13h9v8H2zM13 13h9v8h-9z', enlace: 'M9 7H7a5 5 0 0 0 0 10h3v-3H7a2 2 0 0 1 0-4h2zM15 7h-1v3h3a2 2 0 0 1 0 4h-3v3h3a5 5 0 0 0 0-10zM8 10.500h8v3H8z', robot: 'M11 1h2v3h6v10H5V4h6zM8 7h3v3H8zm5 0h3v3h-3zM7 16h10v6H7z', ajuste: 'M2 4h9v3H2zM17 4h5v3h-5zM12 2h4v7h-4zM2 16h4v3H2zM12 16h10v3H12zM7 14h4v7H7z' };
const usaS = () => TOUCH ? 'toca la pantalla' : 'presiona E o Enter';
const REGLAS = {
  aventura: () => ['Aventura', '8 mundos, 32 niveles y un jefe al final de cada mundo.', [['meta', 'Llega a la meta', 'Al terminar un nivel se abre el siguiente.'], ['chispa', 'Junta 3 estrellas', 'Una por llegar, otra por contestar bien casi todo y otra por ganar la carrera.'], ['duelo', 'Vence al jefe', 'En el cuarto nivel te persigue un gigante. Acertar lo aleja, y si aciertas la última pregunta lo vences.'], ['corona', 'Desbloquea animales', 'Empiezas con 4 y consigues los otros 17 en el camino.'], ['sube', 'Cada mundo cuesta más', 'Los rivales mejoran y las preguntas se ponen más difíciles.']], 'Puedes repetir un nivel cuantas veces quieras; tus estrellas no se pierden.'],
  solo: () => ['Carrera rápida', 'Gana quien llegue primero a la meta.', [['mueve', 'Esquiva', 'Cambia de carril, salta o agáchate. Si pasas una fase sin chocar y aciertas, tu turbo dura más.'], ['puerta', 'Contesta', 'Métete en la puerta con la respuesta correcta y ganas turbo. Si fallas, pierdes velocidad y una vida.'], ['vida', 'Cuida tus vidas', 'Con 3 aciertos seguidos recuperas una. Si te quedas sin vidas, sales de la carrera.'], ['gorro', 'Usa sombreros', `Pasa sobre uno para ponértelo y ${usaS()} para usarlo.`], ['duelo', 'Huye del jefe', 'A veces te persigue un gigante. Acertar lo aleja y fallar lo acerca. Si te atrapa, te frena.']], 'Si llegan juntos, gana quien tenga más aciertos; luego, más vidas, y luego, más obstáculos esquivados.'],
  etapas: () => ['Carrera por etapas', 'Sobrevive carrera tras carrera hasta el duelo final.', [['rueda', 'Elige tu poder', 'Te salen 3 cartas y te quedas con una. Tus rivales también traen el suyo.'], ['fuera', 'No llegues al último', 'Con 5 o más rivales, el último de cada carrera queda fuera. Con 3 rivales, tienes que ganar para avanzar.'], ['sube', 'Arma tu combinación', 'Tu poder mejora después de cada carrera. Puedes combinarlo con otro una sola vez, y hay 6 combos secretos.'], ['puerta', 'Aquí no hay vidas', 'Acertar te da turbo. Fallar solo te quita velocidad.'], ['duelo', 'Gana el duelo', 'En la eliminación, cuando quedan 2 corredores, se define al campeón.']], 'Si llegan juntos, gana quien tenga más aciertos, y luego, más obstáculos esquivados.'],
  evo: () => ['Evolución', 'De cría a leyenda, y al final, pelea.', [['chispa', 'Junta chispas', `Te suben de nivel. Si chocas, se te caen ${TIRA}.`], ['puerta', 'Contesta', `Cada acierto da turbo y vale ${XP_BIEN} chispas. Fallar te frena y te quita ${XP_MAL}, pero no hay vidas.`], ['sube', 'Evoluciona', 'En los niveles 4 y 7 creces y eliges una mejora.'], ['corona', 'Hazte leyenda', `Llega al nivel ${NIVEL_EVO} y acierta 8 de cada 10. Sin fallos, llega una pregunta antes.`], ['meta', 'Pelea al final', 'Todos contestan la misma pregunta. Quien acierta rápido pega más fuerte, y quien falla recibe los golpes.']], 'Mientras más evolucionas, más vida y más fuerza tienes. Los últimos dos se juegan todo en una pregunta.'],
  local: () => ['Misma pantalla', 'De 2 a 4 jugadores en el mismo aparato.', [['partes', 'Cada quien su parte', TOUCH ? 'La pantalla se divide. Desliza y toca solo en tu parte.' : 'La pantalla se divide y cada quien tiene sus teclas. Salen al empezar.'], ['puerta', 'No se vale copiar', 'A cada jugador le salen preguntas distintas. Acertar da turbo; fallar quita velocidad y una vida.'], ['vida', 'Cuida tus vidas', 'Con 3 aciertos seguidos recuperas una. Sin vidas, sales de la carrera.'], ['robot', 'Agrega rivales', 'Si son 2 o 3 jugadores, pueden sumar NPC hasta ser 4.'], ['ajuste', 'Todos contra todos o equipos', 'En equipos de 2 contra 2 se suman los aciertos, y llegar primero da un punto más.']], 'Si llegan juntos, gana quien tenga más aciertos; luego, más vidas, y luego, más obstáculos esquivados.'],
  online: () => ['En línea', 'Hasta 4 jugadores, cada quien en su aparato.', [['enlace', 'Invita', 'Crea una sala y manda el enlace o el código a tus amigos.'], ['ajuste', 'Elige el modo', 'Carrera rápida, Evolución con pelea final o Por etapas. Lo decide quien crea la sala.'], ['robot', 'Agrega NPC', 'Pueden correr hasta 6 junto con ustedes.'], ['puerta', 'No se vale copiar', 'En la carrera, a cada jugador le salen preguntas distintas.'], ['meta', 'No te vayas', 'Quien crea la sala mueve a los NPC: si sale o cambia de app, la partida se detiene.']], 'Por etapas, el último de cada carrera queda fuera y puede quedarse a ver.'] };
const FONDO = { aventura: ['#ffd45e', '#ffb62e'], solo: ['#ff8a5c', '#ff7347'], etapas: ['#ffd45e', '#ffc62e'], evo: ['#63dcea', '#3fd0e2'], local: ['#8fd694', '#74c97b'], online: ['#a9a2f2', '#938be9'] };
function cartel() {
  $('listo').textContent = cfg.mode === 'aventura' ? 'Ver el mapa' : base ? 'Siguiente' : 'Elegir personaje'; $('listo').hidden = donde; $('cartelR').classList.toggle('donde', donde);
  const M = cfg.mode, [t, lema, L, emp] = REGLAS[M](), R = $('reglas'); R.style.setProperty('--a', FONDO[M][0]); R.style.setProperty('--b', FONDO[M][1]); $('cartelI').src = escena(M); $('cartelT').textContent = t; $('cartelL').textContent = invitado && M === 'online' ? `Te invitaron a la sala ${invitado}.` : lema;
  $('cartelR').replaceChildren(...L.map(([i, b, s]) => el('li', {}, el('i', { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICO[i]}"/></svg>` }), el('div', {}, el('b', { textContent: b }), el('span', { textContent: s }))))); $('cartelE').textContent = emp; $('cartelE').hidden = donde; $('cartelB').scrollTop = 0;
  if (donde) { $('cartelT').textContent = '¿Dónde juegan?'; $('cartelL').textContent = `${t}: elige cómo quieres la partida.`; $('cartelR').replaceChildren(...DONDE[base].map(([m, i, b, s]) => { const x = el('button', { id: 'donde-' + m, innerHTML: `<i><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICO[i]}"/></svg></i><div><b>${b}</b><span>${s}</span></div><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 3l7 7-7 7"/></svg>`, onclick: () => irDonde(m) }); return el('li', {}, x); })); }
}
// La ilustración del cartel es una escena con los mismos modelos del juego
const escenas = {};
function escena(M) {
  if (escenas[M]) return escenas[M]; const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .8), c = new THREE.PerspectiveCamera(18.5, 2, .1, 90); s.add(l, new THREE.HemisphereLight('#fff', '#f3d2b4', .5)); l.position.set(-4, 7, -6);
  const A = (id, x, z, o = {}) => { const m = hacerAnimal(id, o.c || ANIMALES[id].c); if (o.eta !== undefined) { vestirEtapa(m, id, o.eta); moverLeyenda(m, 1, 0, false); m.root.scale.setScalar(ESCALA_EVO[o.eta]); } m.ph = o.ph ?? 1; m.squash = 1; if (o.g) m.gs = { k: o.g, t: DURA[o.g] * (o.u ?? .5), d: DURA[o.g] }; const y = o.y || 0; animar(m, { v: 24, y, vy: y ? 3 : 0, duck: 0, st: 'run', inv: 0, lean: o.lean || 0 }, .0001); m.root.position.set(x, 0, z); m.root.rotation.y = o.ry || 0; if (o.hat !== undefined) { ponerSombrero(m, id, o.hat); m.hat.position.y = m.hatY; } s.add(m.root); return m; }, pon = (f, x, y, z, mat = MAT) => { const L = list(); f(L); const q = new THREE.Mesh(geo(L), mat); q.position.set(x, y, z); s.add(q); return q; };
  if (M === 'solo') { pon(L => { limb(L, [-1.3, .35, 0], [1.3, .35, 0], .35, .33, '#8a5630', 7); disco(L, .3, .3, .04, 1.32, .35, 0, '#d9a066', 8, { rz: 1.57 }); }, -.2, 0, -1.6); A('zorro', -.2, -1.3, { y: 1.35 }); A('conejo', 2.5, 1, { lean: 1 }); A('vaca', -2.8, 1.6, { hat: 1 }); A('pinguino', 4.7, 2.6); A('trex', -5, 3.4); }
  else if (M === 'aventura') { const J = hacerJefe('nieve'); J.f(.7, .75); J.g.position.set(-.4, -.2, 9); J.g.scale.setScalar(.42); s.add(J.g); A('zorro', 1.9, -1.4, { y: 1, lean: -.6 }); A('conejo', -2.7, -.4, { lean: .8 }); A('tortuga', 5, 1.6); A('gato', -5.4, 1.4); }
  else if (M === 'etapas') { [['leon', 0], ['gato', 1], ['rino', 2], ['avestruz', 3]].forEach(([a, i]) => { A(a, [0, 2.6, -2.7, 4.9][i], [-1.6, .2, .6, 1.8][i], i ? {} : { g: 'pecho' }); }); const m = A('tortuga', -5.2, 2, { g: 'triste', c: '#9aa7a2' }); pon(L => { for (const r of [.785, -.785]) box(L, 2.1, .36, .2, 0, 0, 0, '#e5352b', { rz: r }); }, -5.2, 2.6, 1.6, LUZ_LEG); pon(L => { disco(L, .7, .5, .18, 0, 0, 0, '#ffd23a', 7); }, 0, .02, -1.6).scale.set(1.9, .4, 1.9); }
  else if (M === 'evo') { [0, 1, 2, 3].forEach(i => A('leon', [4.7, 2.5, -.2, -3.7][i], [0, .1, .2, .3][i], { eta: i, ph: i })); for (let i = 0; i < 8; i++) { const q = new THREE.Mesh(GEO_CHISPA, new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true })); q.position.set(-5.4 + i * 1.45, 3.15 + Math.sin(i * 1.3) * .3, 1.5); s.add(q); } }
  else if (M === 'local') { [['capibara', '#a9713f'], ['pulpo', '#c65bd0'], ['pez', '#ff8a3c'], ['chihuahua', '#e8c14a']].forEach(([a, c], i) => A(a, -4 + i * 2.7, i % 2 * .5, { c, g: FESTEJO[a], u: .3 })); }
  else { [['elefante', -3.1, .5], ['conejo', 3.1, -.5]].forEach(([a, x, r]) => { pon(L => { box(L, 3.3, 3.9, .22, 0, 1.95, 0, '#12343b'); box(L, 2.95, 3.4, .1, 0, 1.95, -.1, '#fffdf8'); }, x, 0, 1.2).rotation.y = r * .5; A(a, x, -.3, { ry: r }); }); for (let i = 0; i < 5; i++) pon(L => ball(L, .15, 0, 0, 0, '#ffffff', { d: 0 }), -.96 + i * .48, 3.1 + Math.sin(i / 4 * Math.PI) * .55, .6, LUZ_LEG); }
  c.position.set(-1.6, 2.7, -19); c.lookAt(0, M === 'online' ? 2 : M === 'aventura' ? 2.4 : 1.6, 0); s.updateMatrixWorld(true); R3.setPixelRatio(1); R3.setSize(1040, 520, false); R3.setScissorTest(false); R3.setViewport(0, 0, 1040, 520); R3.clear(); R3.render(s, c); escenas[M] = $('cv').toDataURL(); R3.setScissorTest(true); resize(); return escenas[M];
}
function listo() { if (base && !donde) { donde = true; draw(); return; } empezar(); }
function empezar() { const s = () => cfg.mode === 'aventura' ? abrirMapaAv() : ir('animal'); if (load('tuto', 0) || invitado) s(); else presentar(s); }
const presentar = fin => animacion(() => tutorial(fin));
/* sección Carrera: temas, mapa y sombreros. En línea manda el anfitrión y los demás solo lo ven. */
function temas(id, val, off) {
  const all = val.length === TEMAS.length, go = f => { f(); save('cfg', cfg); netMe(); drawCarrera(); if (!$('end').hidden) temas('temas2', misTemas()); };
  $(id).replaceChildren(...[null, ...TEMAS].map((t, i) => { const b = el('button', { id: `${id}-${i}`, textContent: t || 'Todos', disabled: off }); b.setAttribute('aria-pressed', t ? !all && val.includes(t) : all); b.onclick = () => { go(() => { cfg.cats = t ? (all ? [t] : val.includes(t) ? val.filter(x => x !== t) : [...val, t]) : []; }); $(`${id}-${i}`)?.focus(); }; return b; }));
}
// Interruptor para lo que solo se prende o se apaga
const inte = (id, val, fn) => { const b = $(id); b.setAttribute('aria-checked', !!val); b.onclick = () => { fn(val ? 0 : 1); save('cfg', cfg); draw(); }; };
function drawCarrera() {
  const h = net && folks()[0], guest = !!h && h.peer !== myPeer(), P = guest ? h.presence : null, k = P && Array.isArray(P.k) ? P.k.map(i => TEMAS[i]).filter(Boolean) : [];
  const val = P ? (k.length ? k : TEMAS) : misTemas(), O = opciones(P ? P.o : cfg), pon = k => v => { cfg[k] = v; netMe(); };
  temas('temas', val, guest); seg('map', [[AZAR, 'Al azar'], ...Object.entries(MAPAS).map(([k, m]) => [k, m.n])], O.map, v => { cfg.map = v; menuWorld(); netMe(); }); for (const b of $('map').children) { const f = FOTOMAPA[b.id.slice(4)]; b.prepend(f ? el('img', { src: f, alt: '' }) : el('i', { className: 'duda', textContent: '?' })); }
  seg('fases', [3, 5, 7, 10].map(n => [n, String(n)]), O.fases, pon('fases')); inte('ayuda', O.ayuda, pon('ayuda')); seg('dif', [[0, 'Familiar'], [1, 'Normal'], [2, 'Experta']], O.dif, pon('dif')); inte('sorp', O.sorp, pon('sorp')); $('sorpN').textContent = O.map === AZAR ? 'Cada mapa tiene la suya: olas, hielo, lava, remolinos y más.' : `${MAPAS[O.map].n}: ${minus(SORPRESAS[O.map].d)}.`; seg('rift', [[0, 'Nunca'], [1, 'Rara'], [2, 'Frecuente']], O.rift, pon('rift')); inte('vis', O.vis, pon('vis')); inte('per', O.per, pon('per')); inte('forma', O.forma, pon('forma')); seg('jefes', [[0, 'Nunca'], [1, 'A veces'], [2, 'Siempre']], O.jefe, pon('jefe'));
  seg('hats', [[0, 'Ninguno'], [1, 'Pocos'], [2, 'Normal'], [3, 'Muchos']], O.hats, pon('hats')); seg('ia', IA.map((x, i) => [i, x.n]), O.ia, pon('ia')); $('iaBox').hidden = !['solo', 'local', 'evo', 'online'].includes(cfg.mode) || !(cfg.mode === 'online' ? opSala(P ? P.o : null).b && opSala(P ? P.o : null).m < 2 : nBots()); const S = opSala(P ? P.o : null), enl = cfg.mode === 'online', nor = cfg.mode === 'solo' || cfg.mode === 'local' || (enl && !S.m), pd = enl ? S.p : cfg.poderes ? 1 : 0, ev = enl ? S.e : EVO(); $('podBox').hidden = !nor; inte('poderes2', pd, pon(enl ? 'opod' : 'poderes')); $('evoBox').hidden = !pd; $('per').hidden = $('iaBox').hidden; $('cuales').hidden = !O.hats; seg('evo', [[0, 'No'], [1, 'Solo al ganar'], [2, 'Cada carrera']], ev, pon('evo')); if (cfg.mode === 'etapas') $('mapBox').hidden = true;
  $('tipos').replaceChildren(...SOMBREROS.map((h, i) => { const b = el('button', { id: 'tipos-' + i, title: h.d, disabled: guest || !O.hats }, el('img', { src: h.img, alt: '' }), h.n); b.setAttribute('aria-pressed', !!O.tipos[i]); b.onclick = () => { cfg.tipos = O.tipos.map((x, j) => j === i ? 1 - x : x); save('cfg', cfg); netMe(); drawCarrera(); $('tipos-' + i).focus(); }; return b; }));
  for (const b of document.querySelectorAll('#map button,#hats button,#rift button,#fases button,#ayuda,#dif button,#sorp,#vis,#forma,#jefes button,#ia button,#per,#poderes2,#evo button')) b.disabled = guest; $('jefe').hidden = !guest; $('confR').textContent = [`${O.fases} preguntas`, ['dificultad familiar', 'dificultad normal', 'dificultad experta'][O.dif], ...(nor ? [pd ? 'con poderes' : 'sin poderes'] : []), ...(O.hats ? [] : ['sin sombreros'])].join(', ');
}
function sonidos() { for (const i of ['volM', 'volS']) { $(i).value = cfg[i]; $(i + 'T').textContent = cfg[i] + ' %'; } for (const [id, k, t] of [['musB', 'music', 'Música'], ['musP', 'music', 'Música'], ['mute', 'sound', 'Efectos'], ['musI', 'music', 'Música'], ['muteI', 'sound', 'Efectos']]) { $(id).textContent = `${t}: ${cfg[k] ? 'sí' : 'no'}`; $(id).setAttribute('aria-pressed', !!cfg[k]); $(id).onclick = () => { if (sonaba || !cfg[k]) cfg[k] = !cfg[k]; sonaba = true; save('cfg', cfg); sound(); sonidos(); }; } }
const changed = () => { const y = $('body').scrollTop; save('cfg', cfg); menuCast(); draw(); $('body').scrollTop = y; netMe(); };
function play() {
  sound(); suerte = []; if (cfg.mode === 'online') { hostGo(); return; } if (cfg.mode === 'etapas') { elegirPoder(); return; }
  if (conPoderes()) { sortear(); return; } const evo = cfg.mode === 'evo';
  const H = humanos(), players = [...H, ...rivalesDe(H, nBots())];
  startRace({ seed: Math.random() * 1e9 | 0, q: elegirPreguntas(players.length, H.length), ...opciones(cfg), players, evo, sinV: evo, ...ponerEquipos(players, H.length) });
}

/* ---------- en línea: todo viaja como "presencia" dentro de una sala con código ---------- */
let roomSig = '', api, net = null, code = '', born = 0, lastGo = '', netMsg = '', unsub, busy = false;
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : a;
const folks = () => net ? net.peers().filter(p => p.kind === 'viewer' && p.presence.t).sort((a, b) => a.presence.t - b.presence.t || (a.peer < b.peer ? -1 : 1)) : [];
const myPeer = () => net?.peers().find(p => p.sameTab)?.peer;
const pname = p => str(p.presence.n, 14).trim() || (p.presence.a === AZAR ? 'Sorpresa' : ANIMALES[okA(p.presence.a)].n);
const netMe = () => net?.presence({ n: str(cfg.name, 14), a: cfg.p[0].a, c: cfg.p[0].c || '', t: born, k: misTemas().length === TEMAS.length ? [] : misTemas().map(t => TEMAS.indexOf(t)), x: paqPremios(), o: { ...opciones(cfg), ...opSala() } }).catch(() => {});
// Opciones propias de la sala: m modo (0 rápida, 1 evolución, 2 etapas), b NPC, p poderes, e cómo evolucionan
const MODOS = ['Carrera rápida', 'Evolución', 'Por etapas'], opSala = o => o ? { m: entero(o.m, 0, 2, 0), b: entero(o.b, 0, 6, 0), p: o.p ? 1 : 0, e: entero(o.e, 0, 2, 2) } : { m: entero(cfg.omo, 0, 2, 0), b: entero(cfg.onpc, 0, 6, 2), p: cfg.opod ? 1 : 0, e: EVO() };
async function enter(c) {
  c = c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (c.length < 3) { netMsg = 'Escribe el código de la sala.'; drawRoom(); return; } if (busy) return;
  busy = true; netMsg = 'Conectando…'; drawRoom();
  try {
    api ||= await window.claude?.use?.('room'); if (!api) throw 0;
    net = await api.join('estampida-' + c.toLowerCase()); code = c; born = Date.now(); lastGo = ''; netMsg = ''; netMe(); unsub = net.onPeers(onPeers, () => { net = null; netMsg = 'Se perdió la conexión con la sala.'; if (!race) draw(); });
  } catch { net = null; netMsg = 'No se pudo conectar. Para jugar en línea, abre el juego publicado en claude.ai con tu sesión iniciada.'; }
  busy = false; if (cfg.mode !== 'online') leaveRoom(); else if (!race) drawRoom();
}
function leaveRoom() { torneo = null; unsub?.(); net?.leave().catch(() => {}); net = null; code = ''; }
// Invitación: el enlace lleva el código después de #sala-, así quien lo abre entra directo.
const ENLACE = 'https://claude.ai/artifact/KZba6SXf5uoMUo49QjksY5', enlaceSala = c => `${ENLACE}#sala-${c.toLowerCase()}`, invitacion = c => `¡Corre conmigo en Estampida! Entra a mi sala aquí: ${enlaceSala(c)}\nSi te pide el código: ${c}`;
let invitado = '', copiado = 0; const leerInvitacion = () => (/^#sala-([a-z0-9]{3,6})$/i.exec(location.hash) || [])[1]?.toUpperCase() || '';
async function copiar(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const a = el('textarea', { value: t, readOnly: true }); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.append(a); a.focus(); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok;
}
const campoNombre = el('input', { type: 'text', id: 'name', maxLength: 14, placeholder: 'Tu nombre', autocomplete: 'off', value: str(cfg.name, 14) }); campoNombre.setAttribute('aria-label', 'Tu nombre'); campoNombre.oninput = () => { cfg.name = campoNombre.value; save('cfg', cfg); netMe(); };
function drawRoom(force) {
  const sig = JSON.stringify([busy, netMsg, code, !!net, copiado, folks().map(p => [p.peer, p.presence.n, p.presence.a, p.presence.c, p.presence.k, p.presence.o])]); if (!force && sig === roomSig) return; roomSig = sig; drawCarrera();
  const o = $('online'), b = $('play'), foco = document.activeElement?.id; if (cfg.mode !== 'online' || race || paso !== 'carrera') return;
  if (!net) {
    const cd = el('input', { type: 'text', id: 'code', maxLength: 6, value: $('code')?.value || '', placeholder: 'Código', autocomplete: 'off' }); cd.setAttribute('aria-label', 'Código de la sala'); cd.onkeydown = e => { if (e.key === 'Enter') enter(cd.value); };
    const j = el('button', { className: 'alt', textContent: 'Entrar', id: 'join', disabled: busy, onclick: () => enter(cd.value) }), n = el('button', { className: 'alt', id: 'new', textContent: 'Crear sala nueva', disabled: busy, onclick: () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; enter(Array.from({ length: 4 }, () => A[Math.random() * A.length | 0]).join('')); } }); n.style.width = '100%'; n.style.marginTop = '8px';
    const row = el('div', { className: 'row' }, cd, j); row.style.marginTop = '8px'; o.replaceChildren(el('div', { className: 'lab', textContent: 'Sala' }), campoNombre, row, n, el('p', { id: 'msg', role: 'status', textContent: netMsg })); if (foco) $(foco)?.focus(); b.disabled = true; b.textContent = 'Crea o entra a una sala'; return;
  }
  const f = folks(), me = myPeer(), host = f[0]?.peer === me, n = Math.min(4, f.length), J = f.slice(0, 4).map(p => ({ a: okA(p.presence.a), c: okC(p.presence.c), p, z: p.presence.a === AZAR })); caras(J.filter(q => !q.z));
  const S = opSala(host ? null : f[0]?.presence.o || {}), out = el('button', { className: 'alt', id: 'leave', textContent: 'Salir de la sala', onclick: () => { leaveRoom(); netMsg = ''; draw(); } });
  const cp = el('button', { className: 'go sol', id: 'copiar', textContent: copiado ? (copiado > 0 ? '¡Enlace copiado!' : 'No se pudo copiar') : 'Copiar enlace', onclick: async () => { const ok = await copiar(invitacion(code)); copiado = ok ? 1 : -1; if (!ok) $('msg').textContent = `Copia este enlace: ${enlaceSala(code)}`; drawRoom(); setTimeout(() => { copiado = 0; drawRoom(); }, ok ? 2200 : 15000); } });
  const wa = el('a', { className: 'alt', id: 'whats', textContent: 'Enviar por WhatsApp', href: 'https://wa.me/?text=' + encodeURIComponent(invitacion(code)), target: '_blank', rel: 'noopener' });
  const lugar = i => { const q = J[i]; if (!q) return el('li', { className: 'vacio' }, el('div'), el('span', { textContent: 'Libre' })); const im = el('div', {}, q.z ? el('i', { className: 'duda', textContent: '?' }) : el('img', { src: cara(q), alt: '' })); return el('li', {}, im, el('span', { textContent: pname(q.p) }), el('small', { textContent: [q.p.peer === me ? 'Tú' : '', i ? '' : 'Anfitrión'].filter(Boolean).join(', ') || 'Listo' })); };
  o.replaceChildren(el('div', { className: 'sala' }, el('div', {}, el('small', { textContent: 'Código de la sala' }), el('div', { id: 'code2', textContent: code })), el('div', { className: 'inv' }, cp, wa)),
    el('div', { id: 'cuenta', role: 'status' }, el('b', { textContent: `${n} de 4` }), n === 1 ? ' jugador en la sala' : ' jugadores en la sala'), el('ul', { id: 'peers' }, ...[0, 1, 2, 3].map(lugar)),
    el('p', { id: 'msg', role: 'status', textContent: copiado < 0 ? `Copia este enlace: ${enlaceSala(code)}` : f.findIndex(p => p.peer === me) > 3 ? 'La sala está llena: caben 4 jugadores.' : f.length < 2 ? 'Quien reciba el enlace necesita tener acceso al juego: dáselo con el botón de compartir de Claude.' : '' }),     el('div', { className: 'lab', textContent: 'Modo de juego' }), el('div', { className: 'seg', id: 'omo' }), el('p', { className: 'nota', textContent: ['Gana quien cruce primero la meta.', 'Evolucionan en la carrera y al final pelean con preguntas.', 'Cada quien tiene un poder, y el último de cada carrera queda fuera.'][S.m] }), el('div', { className: 'lab', textContent: 'NPC' }), el('div', { className: 'seg', id: 'onpc' }), el('div', { className: 'lab', textContent: 'Tu nombre' }), el('div', { className: 'row' }, campoNombre, out));
  seg('omo', MODOS.map((t, i) => [i, t]), S.m, v => { cfg.omo = v; netMe(); }); seg('onpc', [0, 2, 4, 6].map(x => [x, x ? String(x) : 'Ninguno']), S.b, v => { cfg.onpc = v; netMe(); }); if (!host) for (const q of document.querySelectorAll('#omo button,#onpc button')) q.disabled = true; if (foco) $(foco)?.focus({ preventScroll: true });
  b.disabled = !host; b.textContent = host ? (f.length > 1 ? `Correr con ${n} jugadores` : 'Correr') : 'Espera al anfitrión';
}
/* Cada aparato mueve a su propio animal; el anfitrión mueve además a los NPC y decide el orden final.
   torneo (solo en el anfitrión): lo que pasa de una carrera a la siguiente. fase: 'pre' giran su ruleta, 'corre', 'sig' esperan la que sigue. */
let torneo = null, idPre = '', nQ = 0; const nuevoId = () => Math.random().toString(36).slice(2, 10), manda = o => net?.presence(o).catch(() => {});
const presentes = () => new Set(folks().map(p => p.peer));
function hostGo() {
  const f = folks().slice(0, 4); if (!net || f[0]?.peer !== myPeer()) return; const S = opSala(), pods = S.m === 2 || (!S.m && !!S.p), us = f.map(p => p.presence.a), H = f.map(p => { let a = p.presence.a, c = p.presence.c; if (a === AZAR) { a = unAnimal(us); us.push(a); c ||= ANIMALES[a].c; } return { p: p.peer, a: okA(a), c: okC(c) }; });
  const nb = S.m === 2 ? Math.max(S.b, 4 - f.length) : S.b, PW = azar(Object.keys(PODERES)), J = [...H, ...rivalesDe(H, nb).map(q => ({ p: 0, a: q.a, c: q.c, cam: 'ab'[Math.random() * 2 | 0], k: S.m === 2 ? .985 + Math.random() * .03 : 1 }))].map((q, i) => ({ k: 1, gig: 0, tac: 0, ...q, pod: pods ? { t: PW[i], n: 1, c: null } : null }));
  torneo = { m: S.m, ev: S.m === 2 ? 2 : S.e, pods, J, n: 1, ini: J.length, w: 0, fase: 'corre', map: null }; if (pods) { torneo.fase = 'pre'; torneo.id = nuevoId(); const go = { id: torneo.id, pre: 1, m: S.m, e: torneo.ev, ps: H.map(h => h.p), t: H.map((_, i) => { const K = PW.slice(J.length); return Array.from({ length: Math.min(6, K.length) }, (_, k) => K[(i * 3 + k) % K.length]); }) }; manda({ go, fin: null, pf: null }); tryGo(go, myPeer()); } else lanzar();
}
function lanzar() {
  const T = torneo, H = T.J.filter(q => q.p), dos = T.m === 2, final = dos && T.J.length === 2, M = Object.keys(MAPAS).filter(m => m !== T.map), op = opciones(cfg); T.fase = 'corre'; T.w = 0;
  T.map = final ? 'desierto' : dos && T.n > 1 ? azar(M)[0] : op.map === AZAR ? azar(M)[0] : op.map; let seed = Math.random() * 1e9 | 0; if (final) while (momentoDe(seed) !== 'tarde') seed++; const ia = dos ? Math.min(3, Math.round((T.n - 1) / Math.max(1, T.ini - 2) * 3)) : op.ia;
  const go = { id: nuevoId(), seed, q: elegirPreguntas(H.length), ...op, map: T.map, ia, m: T.m, e: T.ev, n: T.n, fi: final ? 1 : 0, J: T.J.map(q => [q.p, q.a, q.c, q.pod?.t || 0, q.pod?.n || 0, q.pod?.c || 0, q.gig, q.tac, R2(q.k * 10) / 10, q.g ?? -1, q.pod?.s || 0]) }; manda({ go, fin: null, pf: null, pa: null, bs: null }); tryGo(go, myPeer());
}
function tryGo(g, de) {
  const me = myPeer(); if (!g || typeof g !== 'object' || !str(g.id, 20) || g.id === lastGo) return; const f = folks(), quienEs = id => f.find(x => x.peer === id), m = entero(g.m, 0, 2, 0);
  if (g.pre) { if (!Array.isArray(g.ps) || !Array.isArray(g.t)) return; const i = g.ps.indexOf(me); if (i < 0 || !Array.isArray(g.t[i]) || g.t[i].length < 3 || !g.t[i].every(t => typeof t === 'string' && Object.hasOwn(PODERES, t))) return; lastGo = idPre = g.id; const p = quienEs(me).presence, yo = { name: 'Tú', a: okA(p.a === AZAR ? 'zorro' : p.a), c: okC(p.c) };
    elegirPoder(null, { H: [yo], pods: [], red: { id: g.id, t: g.t[i], listo: t => { manda({ ya: [g.id, t, 0] }); for (const b of $('poderes').querySelectorAll('button')) b.disabled = true; const B = $('again'); B.disabled = true; B.textContent = 'Esperando a los demás…'; } } }); return; }
  const op = opciones(g); if (!Array.isArray(g.J) || g.J.length > 10 || !g.J.every(q => Array.isArray(q)) || !Array.isArray(g.q)) return; const H = g.J.filter(q => q[0]).length, esta = g.J.some(q => q[0] === me) || (race?.id && race.red?.m === 2) || idPre && m === 2 && paso === 'poder'; if (!esta || !H && !race?.id || g.q.length < H || !g.q.every(l => Array.isArray(l) && l.length === op.fases && l.every(i => Number.isInteger(i) && PREGUNTAS[i]))) return;
  lastGo = g.id; let nb = 0; const host = de === me, q0 = g.q[0] || [], pods = m === 2 || g.J.every(q => q[3]), players = g.J.map((q, i) => { const id = str(q[0], 40), p = id && quienEs(id), a = okA(q[1]), t = Object.hasOwn(PODERES, q[3]) ? q[3] : null, n = entero(q[4], 1, NIVEL_MAX, 1), s = entero(q[9], -1, 9, -1);
    return { kind: id === me ? 'human' : !id && host ? 'bot' : 'net', x0: p?.presence?.x, peer: id || de, deBot: id ? -1 : nb++, name: id ? id === me && !str(cfg.name, 14).trim() ? 'Tú' : p ? pname(p) === 'Sorpresa' ? ANIMALES[a].n : pname(p) : 'Jugador' : ANIMALES[a].n, a, c: okC(q[2]), pod: pods && t ? { t, n, c: n >= NIVEL_CAMINO ? q[5] === 'b' ? 'b' : 'a' : null, s: esToque(q[10], t) } : null, gig: num(q[6], 0, GIG_MAX), tac: num(q[7], 0, 99) | 0, k: num(q[8], .9, 1.1), g: s < 0 ? undefined : s }; });
  if (race) { if (teatro.on) teatro.cerrar(); if (race.duelo) finDuelo(); } sigue = null; giro++; startRace({ id: g.id, seed: num(g.seed, 0, 1e9) | 0, q: g.J.map((_, i) => g.q[i] || q0), ...op, players, evo: m === 1, sinV: m > 0 });
  race.red = { m, ev: entero(g.e, 0, 2, 2), pods, host, de, n: entero(g.n, 1, 20, 1) }; for (const r of race.racers) if (r.kind === 'net') espejo(r); if (!host) manda({ fin: null, pf: null, pa: null, bs: null });
  if (m === 2) { race.etapa = race.red.n; race.elim = true; race.final = !!g.fi; race.t = -4.4; if (race.final && players.length === 2) duelo(); else for (const v of views) if (v.r.view) say(v.r, race.etapa === 1 ? `¡${players.length} corredores!` : `Quedan ${players.length}`, 'sun', 1.2); }
}
// Al anfitrión le toca avanzar cuando todos están listos (o si alguien tarda demasiado)
function latido(dt) {
  const T = torneo; if (folks()[0]?.peer !== myPeer()) { torneo = null; return; } if (T.fase === 'corre') return; T.w += dt; const P = presentes(), id = T.fase === 'pre' ? T.id : race?.id, H = T.J.filter((q, i) => q.p && P.has(q.p) && !(T.fase === 'sig' && race?.fuera?.includes(race.racers[i]))), falta = H.filter(q => folks().find(p => p.peer === q.p)?.presence.ya?.[0] !== id);
  if (T.fase === 'sig' && !race) { torneo = null; manda({ go: null, fin: null }); return; } if (falta.length && T.w < (T.fase === 'pre' ? 35 : 50)) return; if (T.fase === 'pre') { T.J = T.J.filter(q => !q.p || P.has(q.p)); for (const q of T.J) { const ya = q.p && folks().find(p => p.peer === q.p)?.presence.ya; if (Array.isArray(ya) && ya[0] === T.id && typeof ya[1] === 'string' && Object.hasOwn(PODERES, ya[1])) q.pod = { ...q.pod, t: ya[1] }; } } else avanzarTorneo(); lanzar();
}
function avanzarTorneo() {
  const T = torneo, P = presentes(), O = race.ordP, x = race.fuera, R = race.racers; T.J = T.J.map((q, i) => ({ ...q, r: R[i] })).filter(q => !x.includes(q.r) && (!q.p || P.has(q.p))); T.n++; const O2 = O.filter(r => T.J.some(q => q.r === r));
  for (const q of T.J) { const r = q.r, ya = q.p && folks().find(p => p.peer === q.p)?.presence.ya, mio = Array.isArray(ya) && ya[0] === race.id ? ya : []; if (q.pod) { if (sube(r)) q.pod = aplicarCarta(q.pod, q.p ? typeof mio[1] === 'string' && mio[1].length < 30 ? mio[1] : '' : decideRival(q.pod)); } q.gig = T.ev || T.m === 2 ? r.gig : 0; q.tac = r.kind === 'net' ? num(mio[2], 0, 99) | 0 : r.tac; if (T.m === 2) q.g = O2.indexOf(r); delete q.r; }
}
const sube = r => !!r.pod && (race.red.m === 2 ? !race.fuera.includes(r) : race.red.ev === 2 || (race.red.ev === 1 && ranking()[0] === r && r.st === 'done'));
// Cierre de la carrera: el anfitrión espera a los que faltan (con límite) y manda el orden final
function redFin(dt) {
  if (race.over || race.fin || race.t < 1 || teatro.on || race.peleo) return; const R = race.racers, X = race.red, hechos = R.some(r => r.st === 'done'), corre = R.filter(r => r.st === 'run'), H = corre.filter(r => !esBot(r)); race.esp = hechos ? (race.esp || 0) + dt : 0; const mio = local()[0]; if (mio && mio.st === 'done' && corre.length && !race.mira && views[0].sayT <= 0 && race.t - mio.time > 4) { say(mio, 'Esperando a los demás…', 'espera', 1.5); }
  if (!X.host && !race.huerfana) return; const basta = X.m === 2 ? corre.length <= (hechos ? 1 : 0) : !H.length; if (!basta && race.esp < 25) { race.wait = 0; return; } race.wait = (race.wait || 0) + dt; if (race.wait < (calm ? 1.5 : 3.2) || race.foto) return;
  if (X.m === 1 && R.length > 1) { trasMeta(); return; } const O = ranking(), P = presentes(); let x = []; if (X.m === 2) { x = O.filter(r => !esBot(r) && !P.has(r.peer) && r.kind === 'net'); if (!x.length || race.final) x = [O[O.length - 1]]; } const vivos = O.filter(r => !x.includes(r)), z = race.huerfana || (X.m === 2 && (race.final || vivos.length < 2 || !vivos.some(r => !esBot(r)))) ? 1 : 0;
  const fin = { id: race.id, o: O.map(r => r.i), x: x.map(r => r.i), z }; if (X.host) manda({ fin }); if (torneo) { if (X.pods && !z) { torneo.fase = 'sig'; torneo.w = 0; } else torneo = null; } tomarFin(fin);
}
function ordenRed(o) { const n = race.racers.length; return Array.isArray(o) && o.length === n && new Set(o).size === n && o.every(i => race.racers[i]) ? o.map(i => race.racers[i]) : ranking(); }
function tomarFin(f) { if (race.fin) return; race.fin = f; race.ordP = ordenRed(f.o); race.fuera = Array.isArray(f.x) ? f.x.map(i => race.racers[i]).filter(Boolean) : []; race.acabo = !!f.z; trasMeta(); }
function finRed() {
  const yo = local()[0], O = ranking(), X = race.red, F = race.fuera, ult = F[0], B = $('again'), dos = X.m === 2, fuera = F.includes(yo), fin = race.acabo, ar = !!yo && !fin && !fuera && sube(yo);
  race.over = true; ponMusica('menu'); caras(race.racers); if (O[0] === yo) SFX.meta(); const quedan = O.length - F.length;
  $('endT').textContent = dos ? race.final ? O[0] === yo ? '¡Ganaste el duelo!' : yo ? 'Perdiste el duelo' : `¡${O[0].name} gana el torneo!` : fuera ? 'Quedaste fuera' : yo ? '¡Sigues adentro!' : `${ult.name} queda fuera` : O[0] === yo ? '¡Ganaste la carrera!' : `Gana ${O[0].name}`;
  $('resNote').textContent = [dos && !race.final ? fuera ? 'Llegaste en último lugar.' : `${F.map(r => r.name).join(' y ')} ${F.length > 1 ? 'quedan' : 'queda'} fuera.` : '', dos && !fin ? quedan === 2 ? 'Sigue el duelo final.' : `Quedan ${quedan} corredores.` : dos && !race.final ? 'Ya no quedan jugadores en el torneo.' : '', ar ? avance(yo.pod) : ''].filter(Boolean).join(' ');
  hojaPoder([]); $('temasFin').hidden = true; $('otra').hidden = true; $('toMenu').textContent = 'Salir de la sala'; const mira = !fin && (!yo || fuera);
  B.disabled = mira; B.textContent = fin ? 'Volver a la sala' : mira ? 'Esperando la siguiente carrera…' : ar && hayCarta(yo.pod) ? 'Elegir mi carta' : 'Listo para la siguiente'; const listo = c => { manda({ ya: [race.id, c, yo.tac] }); B.disabled = true; B.textContent = 'Esperando a los demás…'; for (const b of $('poderes').querySelectorAll('button')) b.disabled = true; }; sigue = fin ? null : ar ? () => mejorar(yo, { ...yo.pod }, { boton: 'Listo' }, listo) : () => listo('');
  $('pauseB').hidden = $('pause').hidden = true; resT = 0; manual = false; $('res').scrollTop = 0; results(); race.elige = true; $('end').hidden = false;
}
function sinAnfitrion() { // quien organizaba se fue: se cierra lo que esté abierto sin dejar a nadie atorado
  race.huerfana = true; if (race.red.host) return; if (teatro.on?.tipo === 'pelea') { for (const f of teatro.on.F) if (f.r.peer === race.red.de && f.r.deBot < 0) f.hp = -1; teatro.acabar(); return; } if (race.over && race.red.pods && !race.acabo) { race.acabo = true; sigue = null; $('resNote').textContent = 'El anfitrión salió y el torneo terminó.'; $('again').disabled = false; $('again').textContent = 'Volver a la sala'; }
}
/* pelea en línea: el anfitrión manda las preguntas y los golpes; cada quien manda su respuesta y su tiempo */
function pelearRed(p = null) {
  const X = race.red, base = p ? null : ranking().map(r => r.i); if (p) race.ordP = ordenRed(p.O); pelear({ host: !p, enviar: x => manda({ pf: { id: race.id, O: base, s: ++nQ, ...x } }), contestar: r => manda({ pa: { id: race.id, ...r } }) }, p && Array.isArray(p.F) ? p.F.filter(q => Array.isArray(q)).map(([i, a, b, c]) => [i, entero(a, 1, NIVEL_EVO, 1), entero(b, 0, 3, 0), num(c, 1, 999)]) : null); race.ordP = null;
}
function llegaPelea(p) {
  if (!p || p.id !== race.id || !Number.isInteger(p.n) || !['q', 'r'].includes(p.f) || !PREGUNTAS[p.q] || race.over) return; if (!race.peleo) pelearRed(p); const n = race.racers.length, I = i => Number.isInteger(i) && i >= 0 && i < n;
  if (p.f === 'r') { const r = p.r || {}, L = (v, k) => Array.isArray(v) ? v.filter(q => k ? Array.isArray(q) && q.slice(0, k).every(I) && q.every(Number.isFinite) : I(q)).slice(0, 12) : []; p = { ...p, r: { a: L(r.a, 1), g: L(r.g, 2), c: L(r.c), w: I(r.w) ? r.w : -1, tip: entero(r.tip, 0, teatro.TIPOS.length - 1, 0) } }; if (teatro.on?.tipo === 'pelea' && !teatro.on.sig && teatro.on.nq !== p.n && !teatro.on.pend) teatro.recibir({ f: 'q', n: p.n, q: p.q, fin: p.fin }); } teatro.recibir(p);
}
let fonT = 0; function fondo(dt) { if ((fonT += dt) > .15) { fonT = 0; netSend(); } }
function onPeers(ch) {
  const h = folks()[0]; if (race?.id) { const y = local()[0]; if (y) verter(y); } if (h) tryGo(h.presence.go, h.peer);
  if (race?.id && race.red) {
    const X = race.red, an = ch.peers.find(x => x.peer === X.de); if (!an && ch.left.some(x => x.peer === X.de) && !race.huerfana) sinAnfitrion(); else if (an && !X.host) { const F = an.presence.fin; if (F && F.id === race.id && !race.fin) tomarFin(F); llegaPelea(an.presence.pf); if (race.over && X.pods && !race.acabo && an.presence.go === undefined) sinAnfitrion(); }
    for (const r of race.racers) if (r.kind === 'net') { const p = ch.peers.find(x => x.peer === r.peer); if (!p) { if (ch.left.some(x => x.peer === r.peer)) { r.gone = true; if (r.st === 'run') r.st = 'out'; teatro.seFue(r.i); } continue; } const P = p.presence, B = P.bs, s = r.deBot < 0 ? P.r : B && B.id === race.id && Array.isArray(B.L) ? B.L[r.deBot] : null;
      if (Array.isArray(s) && (r.deBot >= 0 || s[0] === race.id) && s !== r.raw) leer(r, s); const a = r.deBot < 0 && P.pa; if (a && a.id === race.id && teatro.on?.tipo === 'pelea' && Number.isInteger(a.o)) teatro.contestaRed(r.i, { n: a.n, o: clamp(a.o, 0, 2), ms: num(a.ms, 350, 23000) }); }
  }
  if (!race) drawRoom();
}
// Estado de un corredor en una lista corta: la sala admite 4 KB por persona
const EST = ['run', 'done', 'out'], BITS = ['plano', 'fan', 'vuel', 'som', 'cie', 'enc', 'len', 'esp'];
function estado(r, id, seg) { const L = r.fx.filter(e => race.t - e.t < seg).map(e => e.slice()); return [id, R2(r.dist), R2(r.x), R2(r.y), r.duck > 0 ? 1 : 0, R2(r.v), r.lives, EST.indexOf(r.st), R2(r.time), r.ok, r.boost ? 1 : 0, r.hat, L, r.inv > .3 ? 1 : 0, r.dim ? 1 : 0, nEsq(r), r.fuego > 0 ? 1 : 0, R2(r.ko), BITS.reduce((a, k, i) => a | (r[k] > 0 || r[k] === true ? 1 << i : 0), 0), R2(r.mec), R2(r.gig), r.niv, r.eta, r.nP, r.jd === null || r.jv ? -1 : R2(r.jd)]; }
function leer(r, s) {
  r.raw = s; r.jdN = num(s[24] ?? -1, -1, 60); r.net = { d: num(s[1], 0, race.total + 60), x: num(s[2], -4, 4), y: num(s[3], 0, 7), du: s[4] ? 1 : 0, v: num(s[5], 0, 80) }; const lv = num(s[6], 0, r.vm), ok = num(s[9], 0, FASES) | 0, eta = entero(s[22], 0, 3, 0), mal = lv < r.lives; if (ok > r.ok) marca(r, true); else if (mal) marca(r, false); if (ok > r.ok || (s[10] && !r.boost)) voz(r, 'turbo'); else if (mal || (s[13] && !r.hurt && eta === r.eta)) voz(r, 'dano'); else if (s[11] >= 0 && s[11] !== r.hat) voz(r, 'objeto');
  r.hurt = !!s[13]; r.dim = s[14] ? { net: true } : null; r.esq = num(s[15], 0, 999) | 0; r.fuego = s[16] ? 1 : 0; r.lives = lv; const st = EST[s[7]] || 'run'; if (st !== 'run' && r.st === 'run') r.qi = FASES; r.st = st; r.time = num(s[8], 0, 3600); r.ok = ok; r.boost = s[10] ? 1 : 0; r.hat = SOMBREROS[s[11]] ? s[11] : -1;
  if (race.evo && eta > r.eta && !race.over) { evolucionar(r, eta); r.imp = 0; } r.niv = entero(s[21], 1, NIVEL_EVO, 1); r.ko = num(s[17], 0, 5); if (r.ko > (r.koMax || 0)) r.koMax = r.ko; const b = num(s[18], 0, 255) | 0; BITS.forEach((k, i) => { r[k] = b >> i & 1; }); r.mec = num(s[19], 0, 20); r.gig = num(s[20], 0, GIG_MAX); r.nP = r.P.pie ? Math.min(r.P.pie, num(s[23], 0, 5) | 0) : r.P.sapos ? Math.min(r.P.sapos, num(s[23], 0, 8) | 0) : 0; r.inv = s[13] ? .4 : 0; r.lane = clamp(Math.round(r.net.x / LANE) + 1, 0, 2); while (race.gates[r.qi] < r.net.d) r.qi++; r.slow = r.kb = 0; espejo(r); r.avP = r.vis = null;
  if (Array.isArray(s[12])) for (const e of s[12].slice(-14)) if (Array.isArray(e) && Number.isInteger(e[0]) && e[0] > r.fxn) { r.fxn = e[0]; aplicar(r, e); }
}
let turnoB = 0;
function netSend() {
  const y = local()[0], o = {}; if (y) o.r = estado(y, race.id, 1.6); else o.r = null; if (race.red.host && (turnoB ^= 1)) { const B = race.racers.filter(r => r.kind === 'bot'); if (B.length) { o.bs = { id: race.id, L: B.map(r => estado(r, 0, .9)) }; if (JSON.stringify(o.bs).length > 1900) for (const L of o.bs.L) L[12] = L[12].slice(-1); } if (race.over || race.peleo) o.bs = null; } manda(o);
}
function netStep(r, dt) { const n = r.net; if (!n || r.gone) { r.v = 0; return; } r.v = r.st === 'out' ? 0 : n.v; n.d += r.v * dt; if (n.d - r.dist > 40) r.dist = n.d; r.dist += r.v * dt + (n.d - r.v * dt - r.dist) * Math.min(1, dt * 8); r.lean += (clamp(n.x - r.x, -2, 2) - r.lean) * Math.min(1, dt * 12); r.x += ((r.st === 'done' ? puesto(r) - r.off : n.x) - r.x) * Math.min(1, dt * (r.st === 'done' ? 5 : 14)); r.y += (n.y - r.y) * Math.min(1, dt * 20); r.duck = n.du; }

/* ---------- repaso: qué contestaste y cuál era la buena ---------- */
function anotar(r, Q, sel, niv) { const L = race.rep.get(r) || race.rep.set(r, []).get(r); L.push({ Q, sel, niv }); }
const repasos = () => local().map(r => [r, race.rep.get(r) || []]).filter(x => x[1].length), falladas = () => repasos().reduce((a, [, L]) => a + L.filter(x => x.sel !== 0).length, 0);
function abrirRepaso() {
  const T = repasos(), pinta = i => { const [, L] = T[i], mal = L.filter(x => x.sel !== 0), bien = L.filter(x => x.sel === 0), fila = x => el('li', { className: x.sel === 0 ? 'bien' : 'mal' }, el('small', { textContent: `${x.Q[0]}, ${NIVELES[x.niv]}` }), ...(x.Q.img ? [ponImg(el('i'), x.Q)] : []), el('b', { textContent: x.Q[1] }), el('span', { className: 'ok', textContent: x.Q[2] }), ...(x.sel ? [el('span', { className: 'no', textContent: x.sel < 0 ? 'No contestaste' : x.Q[2 + x.sel] || 'Puerta cerrada' })] : []));
    return [...(mal.length ? [el('div', { className: 'lab', textContent: mal.length === 1 ? 'La que fallaste' : `Las ${mal.length} que fallaste` }), el('ul', { className: 'rep' }, ...mal.map(fila))] : [el('p', { textContent: '¡No fallaste ninguna!' })]), ...(bien.length ? [el('div', { className: 'lab', textContent: bien.length === 1 ? 'La que acertaste' : `Las ${bien.length} que acertaste` }), el('ul', { className: 'rep' }, ...bien.map(fila))] : [])]; };
  abrirHoja('Repaso', T.map(([r], i) => [r.name, () => pinta(i)]));
}
/* ---------- hoja: una ventana con pestañas para el álbum, lo de hoy y el repaso ---------- */
let volverA = null;
function abrirHoja(t, P, i = 0) { // P: [[pestaña, () => nodos]]
  volverA ||= document.activeElement; $('hojaT').textContent = t; const ver = k => { $('hojaC').replaceChildren(...P[k][1]()); $('hojaC').scrollTop = 0; [...$('hojaP').children].forEach((b, j) => b.setAttribute('aria-pressed', j === k)); };
  $('hojaP').hidden = P.length < 2; $('hojaP').replaceChildren(...P.map(([n], k) => el('button', { textContent: n, onclick: () => ver(k) }))); $('hoja').hidden = false; ver(i); $('hojaX').focus({ preventScroll: true });
}
function cerrarHoja() { $('hoja').hidden = $('ajustes').hidden = true; volverA?.focus?.({ preventScroll: true }); volverA = null; if (!race) draw(); }
/* ---------- progreso: perfil, trofeos, misiones, reto del día y premios ---------- */
const dia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, hoyK = () => dia(new Date()), ayerK = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dia(d); };
const hashDia = k => [...k].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) % 1e9;
const N0 = v => Number.isFinite(v) && v > 0 ? v : 0, perfil = () => { const p = load('perfil', {}); return { car: N0(p?.car), gan: N0(p?.gan), ok: N0(p?.ok), mal: N0(p?.mal), est: N0(p?.est), per: N0(p?.per), lim: N0(p?.lim), t: p?.t && typeof p.t === 'object' ? p.t : {} }; };
const legs = () => Object.values(load('crianza', {})).filter(v => v === 3).length, retoG = () => { const r = load('reto', {}); return { d: r.d || '', t: N0(r.t), ok: N0(r.ok), racha: N0(r.racha), ult: r.ult || '', tot: N0(r.tot) }; };
const TROFEOS = [
  { n: 'Primera victoria', d: 'Gana una carrera', f: p => [p.gan, 1] }, { n: 'Velocista', d: 'Gana 25 carreras', f: p => [p.gan, 25] }, { n: 'Curioso', d: 'Acierta 100 preguntas', f: p => [p.ok, 100] }, { n: 'Enciclopedia', d: 'Acierta 500 preguntas', f: p => [p.ok, 500] },
  { n: 'Mente perfecta', d: 'Termina una carrera de 5 o más preguntas sin fallar', f: p => [p.per, 1] }, { n: 'Intocable', d: 'Termina una carrera sin chocar', f: p => [p.lim, 1] }, { n: 'Campeón', d: 'Gana el duelo final de Por etapas', f: () => [load('campeon', 0), 1] }, { n: 'Tricampeón', d: 'Gana 3 duelos finales', f: () => [load('campeon', 0), 3] },
  { n: 'Primera leyenda', d: 'Descubre un animal legendario', f: () => [legs(), 1] }, { n: 'Domador', d: 'Descubre 10 legendarios', f: () => [legs(), 10] }, { n: 'Alquimista', d: 'Descubre los 6 combos secretos', f: () => [nCombos(), 6] }, { n: 'Todas las leyendas', d: 'Descubre los 21 legendarios', f: () => [legs(), Object.keys(ANIMALES).length] }, { n: 'Constante', d: 'Termina 7 retos del día', f: () => [retoG().tot, 7] }, { n: 'Cazajefes', d: 'Vence a los 8 jefes', f: () => [Object.keys(load('jefes', {}) || {}).length, 8] }, { n: 'Aventurero', d: 'Termina los 32 niveles de Aventura', f: () => [avEst().e.filter(Boolean).length, 32] } ];
const logros = () => { const p = perfil(); return TROFEOS.filter(t => { const [a, b] = t.f(p); return a >= b; }); }, estrellas = () => perfil().est + logros().length;
// Premios: solo adornan. k: e estela, s sombrero, f festejo. Se abren al juntar estrellas.
const PREMIOS = [ { c: 2, k: 'e', v: 'arcoiris', n: 'Estela arcoíris' }, { c: 4, k: 's', v: 'fiesta', n: 'Gorro de fiesta' }, { c: 7, k: 'f', v: 'baile', n: 'Festejo: baile' }, { c: 10, k: 'e', v: 'estrellas', n: 'Estela de estrellas' }, { c: 14, k: 's', v: 'flores', n: 'Corona de flores' }, { c: 18, k: 'f', v: 'voltereta', n: 'Festejo: voltereta' }, { c: 23, k: 'e', v: 'corazones', n: 'Estela de corazones' }, { c: 28, k: 's', v: 'copa', n: 'Sombrero de copa' }, { c: 34, k: 'f', v: 'trompo', n: 'Festejo: trompo' }, { c: 40, k: 'e', v: 'oro', n: 'Estela de oro' }, { c: 48, k: 's', v: 'antenas', n: 'Antenas' }, { c: 60, k: 's', v: 'corona', n: 'Corona de campeón' } ];
const okPremios = x => { const q = { e: '', s: '', f: '' }; if (Array.isArray(x)) for (const [k, v] of [['e', x[0]], ['s', x[1]], ['f', x[2]]]) if (PREMIOS.some(p => p.k === k && p.v === v)) q[k] = v; return q; };
function misPremios() { const x = cfg.pr || {}, E = estrellas(), q = { e: '', s: '', f: '' }; for (const p of PREMIOS) if (x[p.k] === p.v && E >= p.c) q[p.k] = p.v; return q; }
const paqPremios = () => { const q = misPremios(); return [q.e, q.s, q.f]; };
function ponerse(p, si) { cfg.pr = { ...cfg.pr, [p.k]: si ? p.v : '' }; save('cfg', cfg); netMe(); if (!race) menuCast(); }
/* misiones: 3 por día, iguales para todos */
const una = (R, L) => L[R() * L.length | 0], gano = r => r.st === 'done' && race.racers.length > 1 && ranking()[0] === r, avanza = r => !!race.etapa && (race.elim ? ranking()[race.racers.length - 1] !== r : gano(r)), fin1 = (r, c) => r.st === 'done' && c ? 1 : 0;
const MISIONES = [
  [() => ({ t: 'Acierta 15 preguntas', m: 15, f: r => r.ok }), () => ({ t: 'Esquiva 80 obstáculos', m: 80, f: r => nEsq(r) }), () => ({ t: 'Agarra 5 sombreros', m: 5, f: r => r.nH }), () => ({ t: 'Termina 3 carreras', m: 3, f: r => fin1(r, true) }), R => { const t = una(R, TEMAS); return { t: `Acierta 4 preguntas de ${t}`, m: 4, f: r => (race.rep.get(r) || []).filter(x => x.Q[0] === t && x.sel === 0).length }; }],
  [R => { const a = una(R, Object.keys(ANIMALES)); return { t: `Gana una carrera con: ${ANIMALES[a].n}`, m: 1, f: r => gano(r) && r.a === a ? 1 : 0 }; }, R => { const a = una(R, Object.keys(ANIMALES)); return { t: `Termina una carrera sin chocar con: ${ANIMALES[a].n}`, m: 1, f: r => fin1(r, r.a === a && !r.choq) }; }, R => { const m = una(R, Object.keys(MAPAS)); return { t: `Gana una carrera en el mapa ${MAPAS[m].n}`, m: 1, f: r => gano(r) && race.map === m ? 1 : 0 }; }],
  [() => ({ t: 'Logra 4 aciertos seguidos', m: 1, f: r => r.maxS >= 4 ? 1 : 0 }), () => ({ t: 'Termina sin fallar una carrera de 5 o más preguntas', m: 1, f: r => fin1(r, FASES > 4 && r.ok === FASES) }), () => ({ t: 'Llega a Adulto en Evolución', m: 1, f: r => race.evo && r.eta > 1 ? 1 : 0 }), () => ({ t: 'Avanza 2 veces en Por etapas', m: 2, f: r => avanza(r) ? 1 : 0 }), () => ({ t: 'Gana una carrera con dificultad Experta', m: 1, f: r => gano(r) && race.dif === 2 ? 1 : 0 })] ];
function misionesHoy(k = hoyK()) { const R = rng(hashDia(k) + 17), g = load('misiones', {}), P = g.d === k && Array.isArray(g.p) ? g.p : [0, 0, 0]; R(); return MISIONES.map((G, i) => { const M = una(R, G)(R); return { ...M, v: Math.min(M.m, N0(P[i])) }; }); }
function reto(k = hoyK()) { // el mismo mapa, animal, rivales y preguntas para todo el mundo ese día
  const s = hashDia(k), R = rng(s + 5), mez = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }; R(); const map = una(R, Object.keys(MAPAS)), A = mez(Object.keys(ANIMALES)).slice(0, 4), T = mez(TEMAS), ya = new Set();
  const q = A.map((_, c) => Array.from({ length: 7 }, (_, i) => { const n = metaNivel(i, 7, 1), L = PREGUNTAS.map((_, x) => x).filter(x => PREGUNTAS[x][0] === T[(i + c * 3) % T.length] && NIVEL_Q[x] === n && !ya.has(x)), x = una(R, L); ya.add(x); return x; })); return { d: k, seed: s, map, a: A[0], riv: A.slice(1), q };
}
const primera = f => { if (load('tuto', 0)) return true; tutorial(f); return false; };
function correrReto() {
  cerrarHoja(); if (!primera(correrReto)) return; const D = reto(); cfg.mode = 'solo'; ronda = null; startRace({ seed: D.seed, q: D.q, ...opciones({ map: D.map, rift: 0, leer: cfg.leer }), players: [{ kind: 'human', name: 'Tú', a: D.a, c: ANIMALES[D.a].c }, ...D.riv.map((a, i) => ({ kind: 'bot', name: ANIMALES[a].n, a, c: ANIMALES[a].c === ANIMALES[D.a].c ? COLORES[i * 3 % COLORES.length] : ANIMALES[a].c }))] }); race.reto = D.d;
}
function jugarYa() { // una carrera corta, sin pasar por el menú
  if (!primera(jugarYa)) return; cfg.mode = 'solo'; suerte = []; ronda = null; const novato = !perfil().car, op = { ...cfg, map: AZAR, fases: 5, sorp: 1, ...(novato ? { ia: 0, dif: 0, rift: 0 } : {}) }, H = humanos();
  startRace({ seed: Math.random() * 1e9 | 0, q: elegirPreguntas(4, 1, op), ...opciones(op), players: [...H, ...rivalesDe(H, 3)] }); race.ya = true;
}
function registrar() { // se llama una sola vez, al terminar cada carrera
  if (race.reg || race.tuto || simular.on) return; race.reg = true; const p = perfil(), L = local(); race.antes = { e: estrellas(), t: logros().length, m: [] }; p.car++; if (L.some(r => r.jv)) save('jefes', { ...load('jefes', {}), [race.map]: 1 }); if (L.length !== 1) { save('perfil', p); return; } const r = L[0], rep = race.rep.get(r) || [];
  for (const x of rep) if (TEMAS.includes(x.Q[0])) { const t = p.t[x.Q[0]] ||= [0, 0]; t[1]++; if (x.sel === 0) t[0]++; } p.ok += r.ok; p.mal += Math.max(0, r.qi - r.ok); if (gano(r)) p.gan++; if (r.st === 'done') { if (FASES > 4 && r.ok === FASES) p.per++; if (!r.choq) p.lim++; }
  const k = hoyK(), M = misionesHoy(k), v = M.map(m => { const n = Math.min(m.m, m.v + N0(+m.f(r))); if (n >= m.m && m.v < m.m) { p.est++; race.antes.m.push(m.t); } return n; }); save('misiones', { d: k, p: v });
  if (race.reto && r.st === 'done') { const G = retoG(), nuevo = G.ult !== race.reto; if (nuevo) { G.racha = G.ult === ayerK() ? G.racha + 1 : 1; G.tot++; p.est += 2; race.antes.r = G.racha; } if (G.d !== race.reto) { G.t = 0; G.ok = 0; } if (!G.t || r.time < G.t) G.t = r.time; G.ok = Math.max(G.ok, r.ok); G.d = G.ult = race.reto; save('reto', G); } save('perfil', p);
}
const SVG_EST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3.300 7.200 7.700.900-5.700 5.300 1.500 7.700L12 18.300 5.200 22.100l1.500-7.700L1 9.100l7.700-.900z"/></svg>', estr = n => { const s = el('span', { className: 'est1' }); s.innerHTML = SVG_EST; s.append(String(n)); return s; };
function pintarLogros() { $('verRepe').hidden = !race || !hayRepe(); // lo que ganaste en esta carrera, y el botón de repaso
  const n = falladas(), B = $('repasar'); B.hidden = !repasos().length; B.textContent = n ? `Repasar preguntas: ${n === 1 ? '1 fallada' : `${n} falladas`}` : 'Repasar preguntas'; const A = race.antes, D = $('logros'); if (!A) { D.hidden = true; return; } const E = estrellas(), tr = logros(), L = [];
  if (A.r) L.push([A.r > 1 ? `Reto de hoy terminado. Llevas ${A.r} días seguidos` : 'Reto de hoy terminado', 2]); for (const m of A.m) L.push([`Misión cumplida: ${minus(m)}`, 1]); if (tr.length > A.t) { A.tn ||= tr.filter(t => !(load('trof', []) || []).includes(t.n)); for (const t of A.tn.slice(0, tr.length - A.t)) L.push([`Trofeo: ${t.n}`, 1]); } 
  const K = JSON.stringify([L, A.e, E, cfg.pr]); D.hidden = !L.length; if (A.dib === K && D.childElementCount) return; A.dib = K; // sin cambios no se redibuja: así no se pierde un toque
  D.replaceChildren(...L.map(([t, k]) => el('li', {}, el('span', { textContent: t }), estr('+' + k))), ...PREMIOS.filter(p => p.c > A.e && p.c <= E).map(p => { const puesto = cfg.pr?.[p.k] === p.v, b = el('button', { className: 'alt', textContent: puesto ? 'Puesto' : 'Ponérmelo', disabled: puesto, onclick: () => { ponerse(p, true); pintarLogros(); } }); return el('li', { className: 'premio' }, el('span', { textContent: `Premio nuevo: ${p.n}` }), b); })); save('trof', tr.map(t => t.n));
}
/* ---------- aventura: 8 mundos de 4 niveles; el cuarto de cada mundo trae jefe ---------- */
// Estrellas por nivel: llegar a la meta, contestar bien casi todo y ganar la carrera (o vencer al jefe).
const MUNDOS = ['desierto', 'playa', 'selva', 'ciudad', 'nieve', 'volcan', 'espacio', 'blanco'], INICIALES = ['zorro', 'conejo', 'tortuga', 'gato'], REGALO60 = 'rino', META60 = 60;
const REGALOS = [['camello', 'avestruz'], ['pez', 'pulpo'], ['capibara', 'cocodrilo'], ['raton', 'chihuahua'], ['pinguino', 'hamster'], ['trex', 'ptero'], ['vaca', 'elefante'], ['jirafa', 'leon']];
const avEst = () => { const s = load('aventura', {}), e = Array.from({ length: 32 }, (_, i) => clamp(N0(s?.e?.[i]), 0, 7) | 0); return { e, a: s?.a }; }; // cada nivel guarda sus 3 estrellas como bits
const nEst = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), avTot = e => e.reduce((a, b) => a + nEst(b), 0), avAbre = (e, i) => i === 0 || !!e[i - 1], avSig = e => { const i = e.findIndex(b => !b); return i < 0 ? 31 : i; };
const avAnim = e => [...INICIALES, ...MUNDOS.flatMap((_, w) => REGALOS[w].filter((_, k) => e[w * 4 + k * 2 + 1])), ...(avTot(e) >= META60 ? [REGALO60] : [])], avComo = a => { if (a === REGALO60) return `Junta ${META60} estrellas`; const w = REGALOS.findIndex(L => L.includes(a)); return `Termina ${MAPAS[MUNDOS[w]].n} ${REGALOS[w].indexOf(a) * 2 + 2}`; };
const nivelAv = i => { const w = i >> 2, k = i % 4; return { w, k, map: MUNDOS[w], fases: k < 2 ? 3 : 5, jefe: k === 3 ? 2 : 0, ia: [0, 0, 1, 1, 1, 2, 2, 3][w], dif: [0, 0, 0, 1, 1, 1, 2, 2][w], seed: 7100 + i * 37, bien: k < 2 ? 2 : 4, hats: w || k ? 2 : 1, rift: 0, sorp: k ? 1 : 0, ayuda: 1, forma: 1, vis: 1, leer: cfg.leer }; };
let avI = 0; const avYo = () => { const S = avEst(), L = avAnim(S.e); return L.includes(S.a) ? S.a : L[0]; }, avEsp = N => N.jefe ? `Vence ${alJefeDe(N.map)}` : 'Llega en primer lugar', alJefeDe = m => JEFES[m].el === 'el' ? `al ${JEFES[m].n}` : `a la ${JEFES[m].n}`;
const FJ = {}; function fotoJefe(m) {
  if (FJ[m]) return FJ[m]; const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .8), c = new THREE.PerspectiveCamera(30, 1, .1, 90); s.add(l, new THREE.HemisphereLight('#fff', '#f3d2b4', .55)); l.position.set(-4, 7, -8); const J = hacerJefe(m); J.f(.6, .55); s.add(J.g); s.updateMatrixWorld(true); c.position.set(-6, 3.5, -27); c.lookAt(0, 6.2, 0);
  R3.setPixelRatio(1); R3.setSize(200, 200, false); R3.setScissorTest(false); R3.setViewport(0, 0, 200, 200); R3.clear(); R3.render(s, c); FJ[m] = $('cv').toDataURL(); R3.setScissorTest(true); resize(); return FJ[m];
}
const estrN = b => { const s = el('span', { className: 'tres' }); s.innerHTML = [1, 2, 4].map(k => SVG_EST.replace('<svg', `<svg class="${b & k ? 'si' : ''}"`)).join(''); return s; };
function abrirMapaAv(i) { const { e } = avEst(); cfg.mode = 'aventura'; avI = i ?? avSig(e); cfg.map2 = null; paso = 'aventura'; menuWorld(); draw(); $('body').scrollTop = 0; $('mun-' + (avI >> 2))?.scrollIntoView({ block: 'start' }); $('av-' + avI)?.focus({ preventScroll: true }); }
function pintarAventura() {
  const { e } = avEst(), tot = avTot(e), L = avAnim(e), yo = avYo(), N = nivelAv(avI), foco = document.activeElement?.id; $('titulo').textContent = 'Aventura'; $('paso').textContent = `${tot} de 96 estrellas`; $('sAnimal').hidden = $('sCarrera').hidden = true; $('sAv').hidden = false; $('help').hidden = true;
  $('mundos').replaceChildren(...MUNDOS.map((m, w) => { const ab = avAbre(e, w * 4), ya = e[w * 4 + 3] & 4; return el('li', { id: 'mun-' + w, className: ab ? '' : 'cerr' }, el('img', { className: 'fo', src: FOTOMAPA[m] || '', alt: '' }), el('div', { className: 'cabm' }, el('b', { textContent: `${w + 1}. ${MAPAS[m].n}` }), el('small', { textContent: !ab ? `Se abre al terminar ${MAPAS[MUNDOS[w - 1]].n}` : ya ? `Venciste ${alJefeDe(m)}` : `Jefe: ${JEFES[m].n}` })), el('img', { className: 'jf' + (ya ? ' ya' : ''), src: fotoJefe(m), alt: '' }),
    el('div', { className: 'nivs' }, ...[0, 1, 2, 3].map(k => { const i = w * 4 + k, b = el('button', { id: 'av-' + i, disabled: !avAbre(e, i) }, el('b', { textContent: k === 3 ? 'Jefe' : k + 1 }), estrN(e[i])); b.setAttribute('aria-pressed', i === avI); b.setAttribute('aria-label', `${MAPAS[m].n}, ${k === 3 ? 'jefe' : 'nivel ' + (k + 1)}, ${nEst(e[i])} de 3 estrellas`); b.onclick = () => { const cam = i >> 2 !== avI >> 2; avI = i; if (cam) menuWorld(); draw(); $('av-' + i).focus({ preventScroll: true }); }; return b; }))); }));
  $('avMeta').replaceChildren(el('b', { textContent: `${MAPAS[N.map].n}, ${N.k === 3 ? 'jefe' : 'nivel ' + (N.k + 1)}: ${N.fases} preguntas` }), ...[['Llega a la meta', 1], [`Acierta ${N.bien} de ${N.fases}`, 2], [avEsp(N), 4]].map(([t, k]) => { const s = el('span', { className: e[avI] & k ? 'si' : '' }); s.innerHTML = SVG_EST; s.append(t); return s; }));
  $('avAn').replaceChildren(...[...L, ...Object.keys(ANIMALES).filter(a => !L.includes(a))].map(a => { const si = L.includes(a), b = el('button', { id: 'aa-' + a, disabled: !si, className: si ? '' : 'no' }, el('img', { src: thumbs[a], alt: '' }), el('span', { textContent: si ? ANIMALES[a].n : avComo(a) })); b.setAttribute('aria-pressed', a === yo); b.onclick = () => { const s = load('aventura', {}); s.a = a; save('aventura', s); sound(); gritar(a, 'objeto'); menuCast(); draw(); $('aa-' + a).focus({ preventScroll: true }); }; return b; }));
  $('avAnT').textContent = `Tu animal (${L.length} de ${Object.keys(ANIMALES).length})`; $('play').disabled = false; $('play').textContent = N.k === 3 ? `Enfrentar ${alJefeDe(N.map)}` : `Jugar nivel ${N.k + 1}`; if (foco?.startsWith('a')) $(foco)?.focus({ preventScroll: true });
}
function correrNivel(i) {
  avI = i; const N = nivelAv(i), a = avYo(), H = [{ kind: 'human', name: 'Tú', a, c: ANIMALES[a].c }]; cfg.mode = 'aventura'; suerte = []; ronda = null; startRace({ q: elegirPreguntas(4, 1, N), ...opciones(N), seed: N.seed, players: [...H, ...rivalesDe(H, 3)] }); race.av = { i };
}
function finAventura() { // suma las estrellas nuevas y dice qué se abrió
  const i = race.av.i, N = nivelAv(i), r = local()[0], s = load('aventura', {}), A = avEst(), L0 = avAnim(A.e), llego = r.st === 'done', b = llego ? 1 | (r.ok >= N.bien ? 2 : 0) | ((N.jefe ? r.jv : ranking()[0] === r) ? 4 : 0) : 0, antes = A.e[i], e = [...A.e]; e[i] |= b; save('aventura', { ...s, e }); const L = avAnim(e).filter(a => !L0.includes(a)), fin = e.every(Boolean) && !A.e.every(Boolean);
  $('endT').textContent = !llego ? 'No llegaste a la meta' : fin ? '¡Terminaste la aventura!' : b === 7 ? '¡Nivel perfecto!' : '¡Nivel superado!'; const D = el('div', { className: 'avf' }, ...[['Llega a la meta', 1], [`Acierta ${N.bien} de ${N.fases}`, 2], [avEsp(N), 4]].map(([t, k], q) => { const x = el('div', { className: b & k ? 'si' : e[i] & k ? 'antes' : '' }); x.style.setProperty('--d', q * .22 + .25 + 's'); x.innerHTML = SVG_EST; x.append(el('span', { textContent: t })); return x; })), G = L.map(a => el('div', { className: 'avg' }, el('img', { src: thumbs[a], alt: '' }), el('span', {}, el('b', { textContent: `¡${ANIMALES[a].n}!` }), 'Ya puedes usarlo en Aventura.')));
  $('poderes').hidden = false; $('poderes').className = 'av'; $('poderes').replaceChildren(D, ...G); const n = nEst(e[i]) - nEst(antes); $('resNote').hidden = false; $('resNote').textContent = !llego ? 'Tres aciertos seguidos te devuelven una vida. ¡Inténtalo otra vez!' : `${n ? `Ganaste ${n} ${n === 1 ? 'estrella' : 'estrellas'}. ` : ''}Llevas ${avTot(e)} de 96.${i % 4 === 3 && i < 31 && !antes ? ` Se abrió ${MAPAS[MUNDOS[(i >> 2) + 1]].n}.` : ''}`; if (llego) [1, 2, 4].forEach((k, q) => b & k && setTimeout(() => tone(660 * 1.26 ** q, .25, 'triangle', .14), 300 + q * 220));
  const sg = llego && i < 31, B = $('again'), O = $('otra'); B.textContent = sg ? 'Siguiente nivel' : 'Repetir nivel'; sigue = () => correrNivel(sg ? i + 1 : i); O.hidden = !sg; O.textContent = 'Repetir nivel'; $('toMenu').textContent = 'Ver el mapa'; $('temasFin').hidden = true;
}
/* lo de hoy: reto y misiones */
function abrirHoy() {
  const D = reto(), G = retoG(), hecho = G.d === D.d && G.t, M = misionesHoy(), E = estrellas(), sig = PREMIOS.find(p => p.c > E);
  abrirHoja('Hoy', [['Hoy', () => [el('div', { className: 'reto' }, el('img', { src: FOTOMAPA[D.map] || '', alt: '' }), el('img', { className: 'quien', src: thumbs[D.a], alt: '' }), el('div', {}, el('b', { textContent: 'Reto del día' }), el('span', { textContent: `${ANIMALES[D.a].n} en ${MAPAS[D.map].n}, 7 preguntas. Hoy es igual para todos.` }), el('span', { textContent: hecho ? `Tu mejor tiempo de hoy: ${mmss(G.t)}, con ${G.ok} de 7 aciertos.` : G.ult === ayerK() ? `Llevas ${G.racha} ${G.racha === 1 ? 'día' : 'días seguidos'}. No pierdas la racha.` : 'Llega a la meta para ganar 2 estrellas.' }))),
    el('div', { className: 'row' }, el('button', { className: 'go', id: 'retoB', textContent: hecho ? 'Repetir el reto' : 'Correr el reto', onclick: correrReto }), ...(hecho ? [el('button', { className: 'alt', textContent: 'Copiar resultado', onclick: async e => { const b = e.target; b.textContent = await copiar(`Reto de Estampida del ${new Date().toLocaleDateString('es', { day: 'numeric', month: 'long' })}: ${ANIMALES[D.a].n} en ${MAPAS[D.map].n}, ${G.ok} de 7 aciertos en ${mmss(G.t)}. ¿Me ganas?`) ? '¡Copiado!' : 'No se pudo copiar'; } })] : [])),
    el('div', { className: 'lab', textContent: 'Misiones de hoy' }), el('ul', { className: 'mis' }, ...M.map(m => { const u = el('i', {}, el('u')); u.firstChild.style.width = m.v / m.m * 100 + '%'; return el('li', { className: m.v >= m.m ? 'ya' : '' }, el('span', { textContent: m.t }), estr('+1'), u, el('small', { textContent: m.v >= m.m ? 'Lista' : `${m.v} de ${m.m}` })); })),
    el('p', { className: 'nota', textContent: sig ? `Tienes ${E} ${E === 1 ? 'estrella' : 'estrellas'}. Con ${sig.c} ganas: ${minus(sig.n)}.` : `Tienes ${E} estrellas y todos los premios.` })]]]);
}
/* álbum */
const fotoLeg = {};
function retratoLeg(a) {
  if (fotoLeg[a]) return fotoLeg[a]; const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff', .75), c = new THREE.PerspectiveCamera(30, 1, .1, 60); s.add(l, new THREE.HemisphereLight('#fff', '#f3d2b4', .5)); l.position.set(-3, 6, -6); R3.setPixelRatio(1); R3.setSize(180, 180, false); R3.setScissorTest(false); R3.setViewport(0, 0, 180, 180);
  const m = hacerAnimal(a, ANIMALES[a].c); m.sh.visible = false; vestirEtapa(m, a, 3); moverLeyenda(m, 1, 0, false); s.add(m.root); m.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m.root), o = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()).length(); c.position.copy(o).add(new THREE.Vector3(-.62, .32, -.85).normalize().multiplyScalar(t * 1.6)); c.lookAt(o); R3.clear(); R3.render(s, c); fotoLeg[a] = $('cv').toDataURL(); R3.setScissorTest(true); resize(); return fotoLeg[a];
}
function abrirAlbum(i = 0) {
  const A = load('crianza', {}), p = perfil(), dato = (n, v) => el('div', {}, el('b', { textContent: v }), el('small', { textContent: n }));
  abrirHoja('Álbum', [
    ['Leyendas', () => { const L = Object.keys(ANIMALES), C = L.map(a => { const ya = A[a] === 3, im = el('img', { alt: '' }); return { a, im, d: el('div', { className: ya ? 'si' : 'no' }, im, el('b', { textContent: ya ? LEGENDARIOS[a].n : '?' }), el('small', { textContent: A[a] >= 0 && !ya ? `${ANIMALES[a].n}: ${ETAPAS_EVO[A[a]]}` : ANIMALES[a].n })) }; }); let k = 0; const sig = () => { if ($('hoja').hidden || !C[k]?.im.isConnected) return; const q = C[k++]; q.im.src = retratoLeg(q.a); if (k < C.length) requestAnimationFrame(sig); }; requestAnimationFrame(sig); const n = legs(); return [el('p', { textContent: n ? `Descubriste ${n} de ${L.length}. Los demás te esperan en Evolución.` : 'Lleva a un animal a su forma legendaria en Evolución para descubrirlo.' }), el('div', { className: 'album leyendas' }, ...C.map(c => c.d))]; }],
    ['Combos', () => { const n = nCombos(), Y = combosYa(); if (n) retratos(); return [el('p', { textContent: n ? `Descubriste ${n} de 6 combos secretos.` : 'Hay 6 parejas de poderes que se fusionan. Combina los tuyos en Por etapas para encontrarlas.' }), el('div', { className: 'album leyendas combos' }, ...Object.keys(COMBOS).map(k => { const C = COMBOS[k], ya = Y[k], im = ya ? el('img', { alt: '', src: fotos['f-' + k] }) : el('i', { className: 'duda', textContent: '?' }); if (ya) im.style.background = C.col; return el('div', { className: ya ? 'si' : 'no' }, im, el('b', { textContent: ya ? C.n : 'Sin descubrir' }), el('small', { textContent: ya ? C.p.map(t => PODERES[t].n).join(' + ') : `Pista: ${PODERES[C.p[0]].n} + ?` })); }))]; }],
    ['Récords', () => { const tot = p.ok + p.mal, T = Object.entries(p.t).filter(([, v]) => Array.isArray(v) && v[1] > 4).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]), F = []; for (const l of [0, 1, 2]) for (const n of [3, 5, 7, 10]) { const v = ['', 'p', 'e'].map(k => load('mejor' + (n === 7 ? '' : n) + k + (l ? 'l' + l : ''), 0)); if (v.some(Boolean)) F.push([`${n} preguntas${l ? l > 1 ? ', lectura muy larga' : ', lectura larga' : ''}`, ...v.map(x => x ? mmss(x) : 'Sin tiempo')]); }
      return [el('div', { className: 'datos' }, dato('Carreras', p.car), dato('Victorias', p.gan), dato('Aciertos', tot ? Math.round(p.ok / tot * 100) + ' %' : '0 %'), dato('Campeonatos', load('campeon', 0)), dato('Etapa más alta', load('etapaMax', 0)), dato('Retos terminados', retoG().tot), dato('Jefes vencidos', `${Object.keys(load('jefes', {}) || {}).length} de 8`), dato('Estrellas de Aventura', `${avTot(avEst().e)} de 96`)), ...(T.length > 1 ? [el('p', { textContent: `Tu mejor tema es ${T[0][0]} (${Math.round(T[0][1][0] / T[0][1][1] * 100)} %) y el que más te cuesta, ${T[T.length - 1][0]} (${Math.round(T[T.length - 1][1][0] / T[T.length - 1][1][1] * 100)} %).` })] : []), el('div', { className: 'lab', textContent: 'Mejores tiempos' }), F.length ? el('table', {}, el('thead', {}, el('tr', {}, ...['Largo', 'Normal', 'Con poderes', 'Evolución'].map(t => el('th', { textContent: t })))), el('tbody', {}, ...F.map(f => el('tr', {}, ...f.map((t, j) => el(j ? 'td' : 'th', { textContent: t, className: t === 'Sin tiempo' ? 'sin' : '' })))))) : el('p', { textContent: 'Termina una carrera para guardar tu primer tiempo.' })]; }],
    ['Trofeos', () => [el('p', { textContent: `Tienes ${logros().length} de ${TROFEOS.length}. Cada trofeo vale una estrella.` }), el('ul', { className: 'mis' }, ...TROFEOS.map(t => { const [a, b] = t.f(p), u = el('i', {}, el('u')); u.firstChild.style.width = Math.min(1, a / b) * 100 + '%'; return el('li', { className: a >= b ? 'ya' : '' }, el('span', {}, el('b', { textContent: t.n }), t.d), estr('+1'), u, el('small', { textContent: a >= b ? 'Ganado' : `${a} de ${b}` })); }))]],
    ['Premios', () => premiosNodos()] ], i);
}
function premiosNodos() {
  const E = estrellas(), x = misPremios(), txt = { e: 'Se ve detrás de ti al correr', s: 'Lo usas cuando no traes un sombrero de poder', f: 'Tu animal celebra así' };
  return [el('p', {}, 'Tus estrellas: ', estr(E), '. Se ganan con misiones, retos y trofeos. Los premios solo adornan: no dan ventaja.'), el('ul', { className: 'mis pre' }, ...PREMIOS.map(p => { const ya = E >= p.c, on = x[p.k] === p.v, b = ya ? el('button', { className: 'alt', textContent: on ? 'Quitar' : 'Poner', onclick: () => { ponerse(p, !on); $('hojaC').replaceChildren(...premiosNodos()); } }) : estr(p.c); if (ya) b.setAttribute('aria-label', `${on ? 'Quitar' : 'Poner'} ${p.n}`); return el('li', { className: on ? 'ya' : ya ? '' : 'falta' }, el('span', {}, el('b', { textContent: p.n }), txt[p.k]), b); }))];
}
/* ajustes de comodidad */
function abrirAjustes() {
  volverA ||= document.activeElement; const S = (id, L, k, f) => { const pinta = () => $(id).replaceChildren(...L.map(([v, t]) => { const b = el('button', { textContent: t, onclick: () => { cfg[k] = v; save('cfg', cfg); f?.(v); pinta(); } }); b.setAttribute('aria-pressed', cfg[k] === v); return b; })); pinta(); };
  S('repeA', [[1, 'Sí'], [0, 'No']], 'repe'); S('leer', [[0, 'Normal'], [1, 'Más tiempo'], [2, 'Mucho más']], 'leer', () => netMe()); S('vib', [[1, 'Sí'], [0, 'No']], 'vib', v => v && vibra(60)); $('vibN').hidden = !!navigator.vibrate; $('leerN').textContent = race ? 'Cuenta desde la próxima carrera.' : 'Las preguntas salen antes y la pelea final te espera más. En línea manda el ajuste de quien crea la sala.'; $('verTuto').hidden = !!race; sonidos(); $('ajustes').hidden = false; $('ajX').focus({ preventScroll: true });
}
for (const i of ['volM', 'volS']) { $(i).oninput = () => { cfg[i] = +$(i).value; $(i + 'T').textContent = cfg[i] + ' %'; sound(); volumen(); }; $(i).onchange = () => { save('cfg', cfg); if (i === 'volS') SFX.bien(); }; }
$('hojaX').onclick = $('ajX').onclick = cerrarHoja; for (const i of ['hoja', 'ajustes']) $(i).addEventListener('pointerdown', e => { if (e.target === $(i)) cerrarHoja(); }); addEventListener('keydown', e => { if (e.code === 'Escape' && (!$('hoja').hidden || !$('ajustes').hidden)) { e.stopImmediatePropagation(); cerrarHoja(); } }, true);
$('ya').onclick = () => jugarYa(); $('hoyB').onclick = abrirHoy; $('albumB').onclick = () => abrirAlbum(); $('ajB').onclick = $('ajP').onclick = abrirAjustes; $('mas').onclick = () => { masModos = true; portada(); $('mode-solo').focus({ preventScroll: true }); };
// A quien llega por primera vez solo le sale lo necesario; después de su primera carrera ve todo
let masModos = false; function portada() { const nuevo = !load('tuto', 0) && !perfil().car && !masModos; $('botones').classList.toggle('nuevo', nuevo); $('mas').hidden = !nuevo; const n = misionesHoy().filter(m => m.v >= m.m).length + (retoG().d === hoyK() ? 1 : 0); $('hoyN').textContent = `${n} de 4`; if (!nuevo) dibujosModos(); }
function dibujosModos() { const b = [...document.querySelectorAll('.modo')].find(b => !b.firstChild.getAttribute('src')); if (b) setTimeout(() => { if (race || peli || paso !== 'inicio' || b.firstChild.getAttribute('src')) return; b.firstChild.src = escena(b.id.slice(5)); dibujosModos(); }, 30); }

/* ---------- controles ---------- */
addEventListener('keydown', e => {
  if (!race || e.target.tagName === 'INPUT') return; if (race.repe) { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); cortarRepe(); } return; } if (teatro.on && !race.paused && !(teatro.on.tipo === 'pelea' && e.code === 'Escape' && !['remate', 'gana'].includes(teatro.on.fase))) { teatro.tecla(e); return; } const L = local();
  if (e.code === 'Escape' || e.code === 'KeyP') { togglePause(); return; } if (race.paused || race.over || !$('pause').hidden) return;
  L.forEach((r, i) => { let a = (L.length > 1 ? r.keys.t : TECLAS[0].t).indexOf(e.code); if (L.length === 1 && a < 0) { a = TECLAS[1].t.indexOf(e.code); if (e.code === 'Space') a = 2; } if (L.length === 4 && i === 3 && a < 0) a = e.code === 'Numpad2' ? 3 : r.keys.t2.indexOf(e.code); if ((L.length > 1 ? r.keys.u : ['KeyE', 'Enter', 'ShiftLeft', 'ShiftRight']).includes(e.code)) a = 4; if (a >= 0) { e.preventDefault(); if (!e.repeat || (a === 3 && !(r.ko > 0))) act(r, a); } });
});
const touches = new Map(), cv = $('cv');
cv.addEventListener('pointerdown', e => { if (!race) { agarrar(e); return; } if (teatro.on) return; const v = views.find(v => e.clientX >= v.x && e.clientX < v.x + v.w && e.clientY >= v.y && e.clientY < v.y + v.h); if (v) touches.set(e.pointerId, { x: e.clientX, y: e.clientY, r: v.r }); });
cv.addEventListener('pointermove', e => { if (mano) { girar(e); return; } const t = touches.get(e.pointerId); if (!t || !race) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; act(t.r, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 0) : dy < 0 ? 2 : 3); touches.delete(e.pointerId); });
cv.addEventListener('pointerup', e => { if (mano) { soltar(); return; } const t = touches.get(e.pointerId); if (t && race) act(t.r, 4); touches.delete(e.pointerId); }); // toque sin deslizar: usar sombrero
cv.addEventListener('pointercancel', e => { if (mano) soltar(); }); cv.addEventListener('pointercancel', e => touches.delete(e.pointerId));
document.addEventListener('visibilitychange', () => { if (document.hidden && race && !race.tuto && !race.id && !race.paused) togglePause(true); });
$('listo').onclick = listo; $('cartelX').onclick = atras; $('play').onclick = avanzar; $('atras').onclick = atras; for (const m of ['solo', 'aventura', 'etapas', 'evo', 'online']) $('mode-' + m).onclick = () => elegirModo(m); $('verTuto').onclick = () => { cerrarHoja(); presentar(null); }; $('pauseB').onclick = () => togglePause(true); $('resume').onclick = () => togglePause(false); $('quit').onclick = () => { const a = race?.av; if (race?.id) leaveRoom(); toMenu(); if (a) abrirMapaAv(a.i); }; $('toMenu').onclick = () => { if (race?.av) { const i = race.av.i, { e } = avEst(); toMenu(); abrirMapaAv(e[i] && i < 31 && !e[i + 1] ? i + 1 : i); return; } if (race?.reto || race?.ya) { toMenu(); return; } if (!race) { $('end').hidden = true; ir('carrera'); return; } if (race.id) leaveRoom(); toMenu(); }; $('again').onclick = () => race?.id && !sigue ? toMenu('carrera') : !race || sigue ? sigue() : play(); $('repasar').onclick = () => abrirRepaso(); $('repeS').onclick = cortarRepe; $('verRepe').onclick = () => { if (!race || !hayRepe()) { $('verRepe').hidden = true; return; } $('end').hidden = true; repetir(() => { $('end').hidden = false; $('verRepe').focus({ preventScroll: true }); }); }; $('otra').onclick = () => { if (race?.av) { correrNivel(race.av.i); return; } if (paso === 'poder' && !race && otraFn) { otraFn(); return; } suerte = []; ronda = previa = null; sortear(); };
addEventListener('resize', resize);

$('version').textContent = `Versión ${VERSION}`; makeThumbs(); fotosMapas(); resize(); menuWorld(); draw(); requestAnimationFrame(frame);
// Abrir con un enlace de invitación lleva directo a elegir animal y luego a la sala
function invitar() { const c = leerInvitacion(); if (!c || SIN_SALA || race || peli || net) return; invitado = c; cfg.mode = 'online'; tab = 0; base = ''; donde = false; ir('reglas'); }
invitar(); addEventListener('hashchange', invitar);
// Carreras simuladas sin dibujar, para medir si los poderes están parejos: __juego.sim(20, 3, 1)
function simular(veces, nivel, ia, fases = 7) {
  simular.on = true; const G = {}; for (let v = 0; v < veces; v++) { const n = nivel, an = azar(Object.keys(ANIMALES)), F = azar(Object.keys(PODERES)).slice(0, 4); if (simular.pod && !F.includes(simular.pod)) F[0] = simular.pod; if (simular.ani && !an.slice(0, 4).includes(simular.ani)) an[v % 4] = simular.ani;
    startRace({ seed: Math.random() * 1e9 | 0, q: elegirPreguntas(4, 1), ...opciones(cfg), fases, rift: 0, map: simular.map || 'blanco', ia, evo: !!simular.evo, sinV: !!simular.sinV || !!simular.evo, players: F.map((t, i, _, n = nivel + (simular.mas && !i ? 1 : 0)) => ({ kind: 'bot', name: t, a: an[i], c: '#888888', pod: n ? { t, n, c: n > 2 ? 'ab'[Math.random() * 2 | 0] : null, s: simular.mas && !i ? null : simular.fu && !i ? pareja(t) : simular.s && (simular.s === 'todos' || !i) ? simular.s === 'todos' || simular.s === '1' || simular.s === t ? azar(parejasDe(t))[0] : simular.s : null } : null, gig: n && t === 'gigante' ? Math.min(GIG_MAX, Math.round((n - 1) * fases * .75 * (n > 2 ? 1.6 : 1))) : 0 })) });
    simular.fin?.(race); race.paused = false; race.fotoYa = true; race.t = .01; for (const r of race.racers) r.acc = IA[ia].a[1]; let k = 0; while (race.racers.some(r => r.st === 'run') && k++ < 20000) { race.t += .02; for (const r of race.racers) { stepRacer(r, .02); if (r.st === 'run') encender(r, .02); dejarEstela(r); } repartir(); stepShots(.02); }
    simular.ver?.(race); ranking().forEach((r, i) => { for (const g of n ? [r.pod.t, r.pod.t + '-' + (r.pod.c || ''), '@' + r.a, ...(r.fu ? ['$' + r.fu] : []), ...(simular.mas && r === race.racers[0] ? ['^' + nivel] : []), ...(r.pod.s ? ['+' + r.pod.s, '++'] : [])] : [r.a]) { const o = G[g] ||= { c: 0, g: 0, t: 0, td: 0, out: 0 }; o.c++; if (!i) o.g++; if (r.st === 'done') { o.t += r.time; o.td++; } else o.out++; } }); }
  simular.on = false; if (simular.crudo) { race.paused = true; race = null; return G; }
  race.paused = true; race = null; return Object.fromEntries(Object.entries(G).map(([k, o]) => [k, `${Math.round(o.g / o.c * 100)}% (${o.c}) ${(o.t / o.td).toFixed(1)}s fuera ${Math.round(o.out / o.c * 100)}%`]));
}
window.__juego = { AJUSTE, subida, get ac() { return ac; }, get busS() { return busS; }, get busM() { return busM; }, COMBOS, PESO_F, comboDe, fusionar, crash, TOQUES, PESO_T, aplicarCarta, decideRival, ofertaMejora, mejorar, elegirPoder, activar, R3, PERSONAS, emitir, estado, abrirMapaAv, correrNivel, avEst, avAnim, nivelAv, escena, MUNDOS, ponerZonas, get views() { return views; }, stepJefe, huirJefe, misionesHoy, reto, estrellas, PREMIOS, TROFEOS, logros, registrar, jugarYa, correrReto, abrirAlbum, abrirHoy, hoyK, get zonas() { return zonaObj; }, aturdir, fotosMapas, get torneo() { return torneo; }, get net() { return net; }, folks, teatro, trasMeta, get FOTOMAPA() { return FOTOMAPA; }, set ajEvo(v) { [AJ_EVO, XP_BIEN, XP_MAL = XP_MAL] = v; }, elegirModo, get actores() { return menuActors; }, evolucionar, ganarXp, SON, sfx: SFX, get mapaSon() { return mapaSon; }, empieza: startRace, set tour(t) { tour = t; }, etapa, finDuelo, ranking, sortear, ponerOro, fuerza, copiar, invitacion, play, RASGOS, PODERES, dificil, sim: simular, retratos, get fotos() { return fotos; }, pedir, repartir, ir, tutorial, animacion, taclear, tomar, get tour() { return tour; }, get peli() { return peli; }, get paso() { return paso; }, finish, VOCES, cam, scene, globo, opciones, cfg, pregunta, entrar, abrirGrieta, picar, nEsq, gritar, elegirPreguntas, PUESTOS, get audio() { return { state: ac?.state, music, step }; }, get race() { return race; }, act, orden }; // para pruebas desde la consola
}
