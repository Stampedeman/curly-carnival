// preguntas-visuales.js: preguntas rápidas de ver: verdadero o falso, banderas, siluetas y "¿cuál es mayor?". Van al final para no mover las demás.
// q.tipo: vf | bandera | silueta | mayor. q.img: { flag } o { sil }. Todo sale igual en cada aparato porque en línea se manda el número de pregunta.
'use strict';
(() => {
  const R = (s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(20261), una = L => L[R() * L.length | 0];
  const pon = (tipo, nivel, tema, texto, a, b, c, img) => { const q = [tema, texto, a, b, c]; q.tipo = tipo; q.nivel = nivel; if (img) q.img = img; PREGUNTAS.push(q); };
  /* verdadero o falso: nivel, V o F y la frase */
  const VF = {
    'Geografía': `1VEl río Nilo está en África
1FMadrid es la capital de Portugal
1VAustralia es un país y también un continente
1FEl desierto del Sahara está en Asia
2VRusia es el país más grande del mundo
2FBrasil tiene costa en el océano Pacífico
2VLa capital de Canadá es Ottawa
2FEstambul es la capital de Turquía
2VEl Vaticano es el país más pequeño del mundo
2FGroenlandia pertenece a Noruega
3VBolivia no tiene salida al mar
3FEl lago Titicaca está entre Chile y Argentina
3VAlaska es el estado más grande de Estados Unidos
3FSídney es la capital de Australia`,
    'Historia': `1VCristóbal Colón llegó a América en 1492
1FLos dinosaurios convivieron con los romanos
1VLas pirámides de Giza están en Egipto
1FNapoleón fue un emperador chino
2VEl Muro de Berlín cayó en 1989
2FLa Segunda Guerra Mundial terminó en 1950
2VLos aztecas fundaron Tenochtitlan
2FMachu Picchu fue construida por los mayas
2VNeil Armstrong fue la primera persona en pisar la Luna
2FLa Revolución Francesa empezó en 1810
3VCleopatra vivió más cerca de la llegada a la Luna que de la construcción de la Gran Pirámide
3FJulio César fue el primer emperador romano
3VLa Primera Guerra Mundial empezó en 1914
3FEl Titanic se hundió en 1922`,
    'Ciencia': `1VLa Tierra gira alrededor del Sol
1FEl Sol es un planeta
1VEl agua se congela a 0 grados Celsius al nivel del mar
1FLos humanos respiramos por las orejas
2VEl diamante está hecho de carbono
2FEl sonido viaja más rápido que la luz
2VUn día en Venus dura más que un año en Venus
2FLa Luna tiene luz propia
2VEl corazón humano tiene cuatro cavidades
2FEl oro es un gas a temperatura ambiente
3VSaturno flotaría en el agua si hubiera una tina suficientemente grande
3FEl símbolo químico de la plata es Pl
3VLos rayos calientan el aire a más temperatura que la superficie del Sol
3FLos adultos tienen más huesos que los bebés`,
    'Naturaleza': `1VLos delfines son mamíferos
1FLas arañas tienen seis patas
1VLos pingüinos no pueden volar
1FLos murciélagos son aves
2VLos pulpos tienen tres corazones
2FLos camellos guardan agua en sus jorobas
2VEl colibrí puede volar hacia atrás
2FLos tiburones son mamíferos
2VLa jirafa duerme muy pocas horas al día
2FLos koalas son osos
3VLos flamencos nacen de color gris
3FLos toros se enojan con el color rojo
3VLas mariposas saborean con las patas
3FLos peces dorados solo tienen tres segundos de memoria`,
    'Arte': `1VSi mezclas azul y amarillo obtienes verde
1FLa Mona Lisa es una escultura
1VUn escultor hace esculturas
1FEl rojo es un color frío
2VFrida Kahlo nació en México
2FPicasso pintó La noche estrellada
2VMiguel Ángel pintó la Capilla Sixtina
2FEl David de Miguel Ángel está hecho de bronce
2VEl origami es el arte de doblar papel
2FEl Louvre está en Roma
3VLa Mona Lisa está pintada sobre madera
3FEl Guernica se pintó con muchos colores
3VGaudí diseñó la Sagrada Familia
3FEl grito es una obra de Claude Monet`,
    'Literatura': `1VDon Quijote peleó contra molinos de viento
1FPinocho era de metal
1VUna fábula suele dejar una moraleja
1FA Caperucita Roja la perseguía un oso
2VGabriel García Márquez escribió Cien años de soledad
2FRomeo y Julieta es de Cervantes
2VUn soneto tiene catorce versos
2FEl principito lo escribió Julio Verne
2VSherlock Holmes vivía en Baker Street
2FFrankenstein es el nombre del monstruo en la novela
3VMary Shelley escribió Frankenstein
3FLa Odisea cuenta el viaje de Aquiles
3VDrácula es una novela de Bram Stoker
3FPablo Neruda nació en Argentina`,
    'Deporte': `1VUn equipo de futbol juega con once personas
1FEn el baloncesto se usa un bate
1VLos Juegos Olímpicos de verano son cada cuatro años
1FEn la natación se usa una raqueta
2VUn maratón mide un poco más de 42 kilómetros
2FEn el voleibol juegan nueve personas por equipo en la cancha
2VBrasil ha ganado cinco Mundiales de futbol varonil
2FEl sumo es un deporte de origen chino
2VEn el tenis, 40 iguales se llama deuce
2FUn partido de rugby se juega con un balón redondo
3VUna piscina olímpica mide 50 metros de largo
3FUn hoyo en uno en un par 3 se llama birdie
3VEl primer Mundial de futbol fue en Uruguay
3FUn round de boxeo profesional dura cinco minutos`,
    'Cine y música': `1VUna guitarra clásica tiene seis cuerdas
1FBuzz Lightyear es un vaquero
1VEl piano tiene teclas blancas y negras
1FNemo es un tiburón
2VLos Beatles eran de Liverpool
2FEl violín se toca soplando
2VJames Cameron dirigió Titanic
2FDarth Vader es un personaje de Star Trek
2VBeethoven siguió componiendo cuando ya era sordo
2FMozart nació en Alemania
3VEl saxofón es un instrumento de viento madera
3FTiburón la dirigió George Lucas
3VLa primera película de Toy Story se estrenó en 1995
3FFreddie Mercury cantaba en The Rolling Stones`,
    'Números': `1VUn triángulo tiene tres lados
1FDiez es un número impar
1VUna docena son doce
1FMedia hora son quince minutos
2VEl 2 es el único número primo que es par
2FUn hexágono tiene ocho lados
2VSi multiplicas cualquier número por cero, da cero
2FEl 25 % de 80 es 25
2VUn ángulo recto mide 90 grados
2FEl 9 es un número primo
3VLos ángulos de un triángulo plano suman 180 grados
3FLa raíz cuadrada de 144 es 14
3VEl 1 no se considera número primo
3FUn siglo tiene mil meses`,
    'Cultura general': `1VUn año bisiesto tiene 366 días
1FEl arcoíris tiene doce colores principales
1VEl chocolate se hace con cacao
1FLos semáforos usan azul para avanzar
2VEl café contiene cafeína
2FEl jitomate es, para la botánica, una raíz
2VEl tequila se hace con agave
2FEl sushi es un platillo de origen coreano
2VLa Cruz Roja usa una cruz roja sobre fondo blanco
2FUn lustro son diez años
3VLa miel puede durar muchísimos años sin echarse a perder
3FLa Gran Muralla china se ve a simple vista desde la Luna
3VEl Día de Muertos es patrimonio inmaterial de la humanidad
3FEl croissant tradicional se hace sin mantequilla`,
    'Videojuegos': `1VMario es fontanero
1FPikachu es de tipo agua
1VEn Tetris hay que completar líneas
1FSonic es un gato azul
2VLink es el héroe de The Legend of Zelda
2FMinecraft está hecho de esferas
2VPac-Man come puntos en un laberinto
2FMaster Chief es de la saga God of War
2VLa primera PlayStation la hizo Sony
2FKirby es de color verde
3VMario apareció por primera vez en Donkey Kong
3FZelda es el nombre del héroe que controlas en el primer juego
3VTetris nació en la Unión Soviética
3FEl primer juego de Pokémon salió para la Nintendo 64`,
  };
  for (const t in VF) for (const l of VF[t].split('\n')) l[1] === 'V' ? pon('vf', +l[0], t, l.slice(2), 'Verdadero', 'Falso', '') : pon('vf', +l[0], t, l.slice(2), 'Falso', 'Verdadero', '');

  /* banderas dibujadas en 60 x 40 */
  const r = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h${-w}z"/>`, h = (...L) => L.map((c, i) => r(0, i * 40 / L.length, 60, 40 / L.length + .2, c)).join(''), v = (...L) => L.map((c, i) => r(i * 60 / L.length, 0, 60 / L.length + .2, 40, c)).join(''), o = (x, y, q, c) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${c}"/>`;
  const e = (x, y, q, c, g = 0) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90 + g) * Math.PI / 180, k = i % 2 ? q * .4 : q; return (x + Math.cos(a) * k).toFixed(2) + ' ' + (y + Math.sin(a) * k).toFixed(2); }).join('L')}Z"/>`, p = (d, c) => `<path fill="${c}" d="${d}"/>`, nor = (f, a, b) => r(0, 0, 60, 40, f) + r(16, 0, b ? 10 : 8, 40, a) + r(0, b ? 15 : 16, 60, b ? 10 : 8, a) + (b ? r(18.5, 0, 5, 40, b) + r(0, 17.5, 60, 5, b) : ''), sol = (x, y, q, c) => Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, z = a + .16, w = a - .16; return p(`M${x + Math.cos(z) * q * .6} ${y + Math.sin(z) * q * .6}L${x + Math.cos(a) * q * 1.25} ${y + Math.sin(a) * q * 1.25}L${x + Math.cos(w) * q * .6} ${y + Math.sin(w) * q * .6}z`, c); }).join('') + o(x, y, q * .66, c), luna = (x, y, q, c, f, k = .28) => o(x, y, q, c) + o(x + q * k, y, q * .8, f);
  const F = { // país: [nivel, dibujo]
    'Francia': [1, v('#0055a4', '#fff', '#ef4135')], 'Italia': [1, v('#009246', '#fff', '#ce2b37')], 'Irlanda': [2, v('#169b62', '#fff', '#ff883e')], 'Bélgica': [2, v('#111', '#fae042', '#ed2939')], 'Rumania': [3, v('#002b7f', '#fcd116', '#ce1126')], 'Perú': [1, v('#d91023', '#fff', '#d91023')], 'Nigeria': [2, v('#008751', '#fff', '#008751')], 'Costa de Marfil': [3, v('#f77f00', '#fff', '#009e60')], 'Malí': [3, v('#14b53a', '#fcd116', '#ce1126')],
    'Alemania': [1, h('#111', '#d00', '#ffce00')], 'Rusia': [1, h('#fff', '#0039a6', '#d52b1e')], 'Países Bajos': [2, h('#ae1c28', '#fff', '#21468b')], 'Austria': [2, h('#ed2939', '#fff', '#ed2939')], 'Hungría': [3, h('#cd2a3e', '#fff', '#436f4d')], 'Bulgaria': [3, h('#fff', '#00966e', '#d62612')], 'Estonia': [3, h('#0072ce', '#111', '#fff')], 'Lituania': [3, h('#fdb913', '#006a44', '#c1272d')], 'Colombia': [1, r(0, 0, 60, 20, '#fcd116') + r(0, 20, 60, 10, '#003893') + r(0, 30, 60, 10, '#ce1126')], 'Armenia': [3, h('#d90012', '#0033a0', '#f2a800')], 'Bolivia': [2, h('#d52b1e', '#f9e300', '#007934')], 'Gabón': [3, h('#009e60', '#fcd116', '#3a75c4')],
    'Polonia': [2, h('#fff', '#dc143c')], 'Ucrania': [1, h('#0057b7', '#ffd700')], 'Suecia': [1, nor('#006aa7', '#fecc02')], 'Noruega': [2, nor('#ba0c2f', '#fff', '#00205b')], 'Dinamarca': [2, nor('#c8102e', '#fff')], 'Finlandia': [2, nor('#fff', '#003580')], 'Islandia': [3, nor('#02529c', '#fff', '#dc1e35')],
    'Japón': [1, r(0, 0, 60, 40, '#fff') + o(30, 20, 12, '#bc002d')], 'Bangladés': [3, r(0, 0, 60, 40, '#006a4e') + o(27, 20, 12, '#f42a41')], 'Suiza': [1, r(0, 0, 60, 40, '#d52b1e') + r(25.500, 8, 9, 24, '#fff') + r(18, 15.500, 24, 9, '#fff')], 'Inglaterra': [2, r(0, 0, 60, 40, '#fff') + r(26, 0, 8, 40, '#ce1124') + r(0, 16, 60, 8, '#ce1124')],
    'Reino Unido': [1, r(0, 0, 60, 40, '#012169') + `<path d="M0 0l60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" stroke-width="3"/>` + r(23, 0, 14, 40, '#fff') + r(0, 13, 60, 14, '#fff') + r(26, 0, 8, 40, '#c8102e') + r(0, 16, 60, 8, '#c8102e')], 'Grecia': [2, h('#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf') + r(0, 0, 22.200, 22.200, '#0d5eaf') + r(9, 0, 4.400, 22.200, '#fff') + r(0, 8.900, 22.200, 4.400, '#fff')],
    'Estados Unidos': [1, h(...Array.from({ length: 13 }, (_, i) => i % 2 ? '#fff' : '#b22234')) + r(0, 0, 26, 21.500, '#3c3b6e') + Array.from({ length: 20 }, (_, i) => e(3.500 + i % 5 * 4.800, 3.500 + (i / 5 | 0) * 4.900, 1.700, '#fff')).join('')], 'Chile': [2, h('#fff', '#d52b1e') + r(0, 0, 20, 20, '#0039a6') + e(10, 10.500, 6, '#fff')], 'Cuba': [2, h('#002a8f', '#fff', '#002a8f', '#fff', '#002a8f') + p('M0 0L32 20L0 40z', '#cf142b') + e(11, 20.500, 7, '#fff')], 'Panamá': [3, r(0, 0, 60, 40, '#fff') + r(30, 0, 30, 20, '#da121a') + r(0, 20, 30, 20, '#072357') + e(15, 10.500, 6, '#072357') + e(45, 30.500, 6, '#da121a')],
    'China': [1, r(0, 0, 60, 40, '#de2910') + e(11, 11, 7, '#ffde00') + [[21, 4, 20], [25, 8.500, 45], [25, 14, 0], [21, 18.500, 25]].map(([x, y, g]) => e(x, y, 2.300, '#ffde00', g)).join('')], 'Vietnam': [2, r(0, 0, 60, 40, '#da251d') + e(30, 21, 12, '#ff0')], 'Somalia': [3, r(0, 0, 60, 40, '#4189dd') + e(30, 21, 10, '#fff')], 'Israel': [2, r(0, 0, 60, 40, '#fff') + r(0, 5, 60, 5.500, '#0038b8') + r(0, 29.500, 60, 5.500, '#0038b8') + '<path d="M30 12.500l6.500 11.200h-13zM30 27.500l6.500-11.200h-13z" fill="none" stroke="#0038b8" stroke-width="1.600"/>'],
    'Canadá': [1, r(0, 0, 60, 40, '#fff') + r(0, 0, 15, 40, '#d80621') + r(45, 0, 15, 40, '#d80621') + p('M30 6l3 5.500 3-1.500-1 8 4-4 1 2.500 4.500-.800-2 4.500 2 1.200-7.500 6 .800 2.600-7-1v6h-1.600v-6l-7 1 .800-2.600-7.500-6 2-1.200-2-4.500 4.500.800 1-2.500 4 4-1-8 3 1.500z', '#d80621')], 'Brasil': [1, r(0, 0, 60, 40, '#009b3a') + p('M30 4.500L55 20L30 35.500L5 20z', '#fedf00') + o(30, 20, 8.800, '#002776') + '<path d="M21.700 18.500q9-1.500 16.300 5" fill="none" stroke="#fff" stroke-width="1.800"/>'], 'Argentina': [1, h('#74acdf', '#fff', '#74acdf') + sol(30, 20, 4.600, '#f6b40e')], 'Uruguay': [2, h('#fff', '#0038a8', '#fff', '#0038a8', '#fff', '#0038a8', '#fff', '#0038a8', '#fff') + r(0, 0, 22.200, 22.200, '#fff') + sol(11, 11, 6.500, '#fcd116')],
    'Honduras': [3, h('#00a3d9', '#fff', '#00a3d9') + [[30, 20.500], [22, 17.500], [22, 23.500], [38, 17.500], [38, 23.500]].map(([x, y]) => e(x, y, 2.400, '#00a3d9')).join('')], 'Jamaica': [2, r(0, 0, 60, 40, '#009b3a') + p('M0 0v40L30 20zM60 0v40L30 20z', '#111') + '<path d="M0 0l60 40M60 0L0 40" stroke="#fed100" stroke-width="7"/>'], 'Tailandia': [3, h('#a51931', '#fff', '#2d2a4a', '#2d2a4a', '#fff', '#a51931')], 'Costa Rica': [2, h('#002b7f', '#fff', '#ce1126', '#ce1126', '#fff', '#002b7f')], 'República Checa': [2, h('#fff', '#d7141a') + p('M0 0L30 20L0 40z', '#11457e')],
    'Turquía': [2, r(0, 0, 60, 40, '#e30a17') + luna(21, 20, 10, '#fff', '#e30a17') + e(35, 20, 5, '#fff', -18)], 'India': [2, h('#ff9933', '#fff', '#138808') + '<g fill="none" stroke="#000080"><circle cx="30" cy="20" r="5" stroke-width="1.200"/><path stroke-width=".600" d="M25 20h10M30 15v10M26.500 16.500l7 7M33.500 16.500l-7 7"/></g>'], 'Marruecos': [3, r(0, 0, 60, 40, '#c1272d') + '<path d="M30 10.500l5.900 18.100-15.400-11.200h19l-15.400 11.200z" fill="none" stroke="#006233" stroke-width="1.800"/>'], 'Senegal': [3, v('#00853f', '#fdef42', '#e31b23') + e(30, 20.500, 6, '#00853f')], 'Ghana': [3, h('#ce1126', '#fcd116', '#006b3f') + e(30, 20.500, 7, '#111')], 'Camerún': [3, v('#007a5e', '#ce1126', '#fcd116') + e(30, 20.500, 6, '#fcd116')],
    'México': [1, v('#006847', '#fff', '#ce1126') + p('M25 17q1-5 6-5 3 0 4 3l-2 1q3 2 2 6l-3 4h-5l-3-4q2-1 3-3z', '#8a5a2b') + '<path d="M23.500 24q6.500 7 13 0" fill="none" stroke="#2f8f4e" stroke-width="1.800"/>'], 'Venezuela': [2, h('#ffcc00', '#00247d', '#cf142b') + Array.from({ length: 8 }, (_, i) => { const a = Math.PI * (1.120 + i * .108); return e(30 + Math.cos(a) * 13, 30 + Math.sin(a) * 11, 1.700, '#fff'); }).join('')],
  };
  const TIENE = { 'Italia': ['México', 'Irlanda'], 'México': ['Italia'], 'Irlanda': ['Costa de Marfil', 'Italia'], 'Costa de Marfil': ['Irlanda'], 'Rumania': [], 'Colombia': ['Venezuela'], 'Venezuela': ['Colombia'], 'Rusia': ['Países Bajos'], 'Noruega': ['Islandia', 'Dinamarca'], 'Islandia': ['Noruega'], 'Suecia': ['Finlandia', 'Dinamarca'], 'Finlandia': ['Suecia', 'Noruega'], 'Cuba': ['Chile'], 'Chile': ['Cuba'], 'Alemania': ['Bélgica'], 'Bélgica': ['Alemania'], 'Austria': ['Perú'], 'Perú': ['Austria'], 'Uruguay': ['Argentina', 'Grecia'], 'Argentina': ['Uruguay', 'Honduras'], 'Tailandia': ['Costa Rica'], 'Costa Rica': ['Tailandia'], 'Vietnam': ['China'], 'China': ['Vietnam', 'Turquía'], 'Senegal': ['Camerún', 'Malí'], 'Camerún': ['Senegal', 'Ghana'], 'Bolivia': ['Ghana', 'Lituania'], 'Lituania': ['Bolivia'], 'Inglaterra': ['Dinamarca', 'Suiza'], 'Suiza': ['Dinamarca'], 'Bangladés': ['Japón'], 'Japón': ['China'] };
  for (const [n, [niv, svg]] of Object.entries(F)) { const D = [...(TIENE[n] || [])].slice(0, 2); while (D.length < 2) { const x = una(Object.keys(F)); if (x !== n && !D.includes(x) && Math.abs(F[x][0] - niv) < 2) D.push(x); } pon('bandera', niv, 'Geografía', '¿De qué país es esta bandera?', n, D[0], D[1], { flag: `<svg viewBox="0 0 60 40" aria-hidden="true">${svg}</svg>` }); }

  /* siluetas: los animales del juego, en negro */
  for (const [id, n, a, b, niv] of [['zorro', 'Zorro', 'Gato', 'Lobo', 1], ['conejo', 'Conejo', 'Canguro', 'Ardilla', 1], ['camello', 'Camello', 'Caballo', 'Llama', 1], ['elefante', 'Elefante', 'Rinoceronte', 'Mamut', 1], ['jirafa', 'Jirafa', 'Avestruz', 'Venado', 1], ['leon', 'León', 'Oso', 'Tigre', 2], ['tortuga', 'Tortuga', 'Armadillo', 'Cangrejo', 1], ['cocodrilo', 'Cocodrilo', 'Iguana', 'Serpiente', 1], ['gato', 'Gato', 'Zorro', 'Mapache', 2], ['rino', 'Rinoceronte', 'Hipopótamo', 'Toro', 2], ['avestruz', 'Avestruz', 'Flamenco', 'Pavo', 2], ['pinguino', 'Pingüino', 'Búho', 'Foca', 2], ['pulpo', 'Pulpo', 'Medusa', 'Araña', 1], ['pez', 'Pez', 'Delfín', 'Tiburón', 1], ['trex', 'T. rex', 'Canguro', 'Gallina', 1], ['ptero', 'Pterodáctilo', 'Murciélago', 'Águila', 2], ['vaca', 'Vaca', 'Caballo', 'Cabra', 2], ['hamster', 'Hámster', 'Topo', 'Castor', 3], ['raton', 'Ratón', 'Hámster', 'Koala', 2], ['chihuahua', 'Chihuahua', 'Zorro', 'Conejo', 3], ['capibara', 'Capibara', 'Castor', 'Oso', 3]]) pon('silueta', niv, 'Naturaleza', '¿De quién es esta silueta?', n, a, b, { sil: id });

  /* ¿cuál es mayor?: de cada tabla salen tríos con diferencias claras. m: gana el menor */
  const TRIOS = [
    ['Geografía', '¿Qué país es más grande?', 9, 1.35, 0, { 'Rusia': 17100, 'Canadá': 9980, 'Brasil': 8510, 'Australia': 7690, 'India': 3290, 'Argentina': 2780, 'México': 1960, 'Perú': 1285, 'Colombia': 1140, 'España': 506, 'Francia': 551, 'Japón': 378, 'Italia': 301, 'Cuba': 110, 'Portugal': 92, 'El Salvador': 21 }],
    ['Geografía', '¿Qué país tiene más habitantes?', 9, 1.4, 0, { 'India': 1430, 'Estados Unidos': 335, 'Brasil': 212, 'México': 129, 'Japón': 124, 'Alemania': 84, 'Francia': 68, 'España': 48, 'Argentina': 46, 'Canadá': 40, 'Perú': 34, 'Chile': 19.600, 'Bolivia': 12, 'Portugal': 10.400, 'Uruguay': 3.400, 'Islandia': .39 }],
    ['Geografía', '¿Qué montaña es más alta?', 6, 1.12, 0, { 'Everest': 8849, 'Aconcagua': 6961, 'Kilimanjaro': 5895, 'Pico de Orizaba': 5636, 'Mont Blanc': 4806, 'Monte Fuji': 3776, 'Teide': 3715, 'Etna': 3400, 'Vesubio': 1281 }],
    ['Ciencia', '¿Qué planeta es más grande?', 8, 1.05, 0, { 'Júpiter': 142984, 'Saturno': 120536, 'Urano': 51118, 'Neptuno': 49528, 'Tierra': 12756, 'Venus': 12104, 'Marte': 6792, 'Mercurio': 4879 }],
    ['Ciencia', '¿Qué está más cerca del Sol?', 5, 1.2, 1, { 'Mercurio': 58, 'Venus': 108, 'Tierra': 150, 'Marte': 228, 'Júpiter': 778, 'Saturno': 1430, 'Urano': 2870, 'Neptuno': 4500 }],
    ['Ciencia', '¿Qué está más caliente?', 5, 1.5, 0, { 'Hielo': 1, 'El cuerpo humano': 37, 'Agua hirviendo': 100, 'Horno para pizza': 400, 'Lava': 1100, 'Superficie del Sol': 5500, 'Nieve de limón': 1.500, 'Un día de playa': 32 }],
    ['Naturaleza', '¿Qué animal pesa más?', 11, 1.5, 0, { 'Ballena azul': 140000, 'Elefante africano': 6000, 'Hipopótamo': 1500, 'Jirafa': 1000, 'Oso polar': 450, 'León': 190, 'Avestruz': 115, 'Lobo': 40, 'Capibara': 50, 'Gato': 4.500, 'Gallina': 2.500, 'Hámster': .1 }],
    ['Naturaleza', '¿Qué animal corre más rápido?', 9, 1.25, 0, { 'Guepardo': 105, 'León': 78, 'Avestruz': 70, 'Zorro': 50, 'Jirafa': 55, 'Elefante': 32, 'Gallina': 14, 'Tortuga': .3, 'Conejo': 45, 'Pingüino': 7 }],
    ['Naturaleza', '¿Qué animal vive más años?', 7, 1.6, 0, { 'Tortuga gigante': 150, 'Elefante': 65, 'Caballo': 28, 'Perro': 12, 'Conejo': 8, 'Hámster': 2.500, 'Mosca': .08 }],
    ['Historia', '¿Qué pasó primero?', 14, 40, 2, { 'Las pirámides de Giza': -2560, 'La fundación de Roma': -753, 'La caída del Imperio romano de Occidente': 476, 'La fundación de Tenochtitlan': 1325, 'La llegada de Colón a América': 1492, 'La independencia de Estados Unidos': 1776, 'La Revolución Francesa': 1789, 'La Revolución Mexicana': 1910, 'La llegada a la Luna': 1969, 'La caída del Muro de Berlín': 1989, 'La imprenta de Gutenberg': 1440, 'Los primeros Juegos Olímpicos': -776, 'La pandemia de COVID-19': 2020 }],
    ['Historia', '¿Qué se inventó primero?', 10, 25, 2, { 'La rueda': -3500, 'La imprenta': 1440, 'El telescopio': 1608, 'El teléfono': 1876, 'El avión': 1903, 'La televisión': 1927, 'El foco': 1879, 'El iPhone': 2007, 'La bicicleta': 1817, 'El cohete a la Luna': 1969, 'El papel': 105 }],
    ['Cine y música', '¿Qué película se estrenó primero?', 12, 6, 2, { 'Blancanieves': 1937, 'Tiburón': 1975, 'E.T.': 1982, 'El rey león': 1994, 'Toy Story': 1995, 'Titanic': 1997, 'Shrek': 2001, 'Buscando a Nemo': 2003, 'Avatar': 2009, 'Frozen': 2013, 'Coco': 2017, 'Barbie': 2023, 'El mago de Oz': 1939, 'Star Wars': 1977 }],
    ['Videojuegos', '¿Qué juego salió primero?', 12, 4, 2, { 'Pong': 1972, 'Pac-Man': 1980, 'Super Mario Bros.': 1985, 'Sonic the Hedgehog': 1991, 'Super Mario 64': 1996, 'Los Sims': 2000, 'Minecraft': 2011, 'Candy Crush': 2012, 'Among Us': 2018, 'Fortnite': 2017, 'Elden Ring': 2022, 'Street Fighter II': 1991, 'Guitar Hero': 2005 }],
    ['Videojuegos', '¿Qué consola salió primero?', 7, 3, 2, { 'Atari 2600': 1977, 'NES': 1983, 'Game Boy': 1989, 'PlayStation': 1994, 'PlayStation 2': 2000, 'Wii': 2006, 'Nintendo Switch': 2017, 'PlayStation 5': 2020 }],
    ['Deporte', '¿En qué deporte hay más jugadores por equipo en la cancha?', 5, 1.15, 0, { 'Rugby': 15, 'Futbol': 11, 'Béisbol': 9, 'Voleibol': 6, 'Baloncesto': 5, 'Voleibol de playa': 2 }],
    ['Deporte', '¿Qué pelota es más grande?', 5, 1.12, 0, { 'Baloncesto': 24, 'Futbol': 22, 'Béisbol': 7.400, 'Tenis': 6.600, 'Golf': 4.300, 'Ping-pong': 4, 'Boliche': 21.600 }],
    ['Arte', '¿Qué obra es más antigua?', 7, 60, 2, { 'Las pinturas de Altamira': -20000, 'El busto de Nefertiti': -1345, 'La Mona Lisa': 1503, 'Las meninas': 1656, 'La noche estrellada': 1889, 'El Guernica': 1937, 'La Venus de Milo': -130, 'La joven de la perla': 1665 }],
    ['Literatura', '¿Qué libro es más antiguo?', 8, 40, 2, { 'La Odisea': -750, 'La Divina Comedia': 1320, 'Don Quijote': 1605, 'Frankenstein': 1818, 'Drácula': 1897, 'El principito': 1943, 'Cien años de soledad': 1967, 'Harry Potter y la piedra filosofal': 1997, 'Los juegos del hambre': 2008 }],
    ['Números', '¿Cuál es mayor?', 14, 1.08, 0, { '1/2': .5, '3/4': .75, '2/3': .6667, '1/4': .25, '1/3': .3333, '4/5': .8, '0.9': .9, '0.4': .4, '60 %': .6, '3/2': 1.5, '7/8': .875, '1/10': .1, '5/4': 1.25, '20 %': .2 }],
    ['Números', '¿Qué dura más?', 8, 1.3, 0, { '90 segundos': 90, '2 minutos': 120, 'Media hora': 1800, '100 minutos': 6000, '1 hora': 3600, '3 horas': 10800, '1 día': 86400, '1 semana': 604800, '1000 segundos': 1000 }],
    ['Cultura general', '¿Qué monumento es más alto?', 6, 1.25, 0, { 'Burj Khalifa': 828, 'Torre Eiffel': 330, 'Gran Pirámide de Giza': 139, 'Estatua de la Libertad': 93, 'Torre de Pisa': 57, 'Cristo Redentor': 38, 'Empire State': 443 }],
    ['Cultura general', '¿Qué es más caro, normalmente?', 5, 5, 0, { 'Una casa': 200000, 'Un auto nuevo': 25000, 'Una bicicleta': 300, 'Un helado': 3, 'Un avión comercial': 100000000, 'Un refrigerador': 900, 'Un chicle': .1 }] ];
  for (const [tema, texto, n, gap, modo, T] of TRIOS) { const K = Object.keys(T), ya = new Set(); let vez = 0; for (let i = 0; i < n && vez < 900;) { vez++; const S = []; while (S.length < 3) { const x = una(K); if (!S.includes(x)) S.push(x); } S.sort((a, b) => modo ? T[a] - T[b] : T[b] - T[a]); const [a, b, c] = S, lejos = (p, q) => modo === 2 ? q - p : modo ? q / p : p / q; if (lejos(T[a], T[b]) < gap || lejos(T[b], T[c]) < (modo === 2 ? 1 : 1.02) || ya.has(a + b) || ya.has([...S].sort().join())) continue; ya.add(a + b); ya.add([...S].sort().join()); const f = lejos(T[a], T[b]) / gap; pon('mayor', tema === 'Arte' || tema === 'Literatura' ? 2 : f > 2.6 ? 1 : f > 1.5 ? 2 : 3, tema, texto, a, b, c); i++; } }
})();

// Orden de las respuestas en las tres puertas. En verdadero o falso siempre es igual: Verdadero a la izquierda, Falso a la derecha y la de en medio cerrada.
const esVF = Q => Q?.tipo === 'vf', ordenVF = Q => Q[2] === 'Verdadero' ? [0, 2, 1] : [1, 2, 0];
