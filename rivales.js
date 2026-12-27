// Personalidad de los rivales. Cada animal tiene la suya cuando lo maneja la computadora.
// n: nombre, v: ajuste de velocidad para que todas ganen parecido, a: cuánto cambia su puntería al contestar,
// f: cuántas veces más (o menos) choca, d: cómo es y qué hacer, L: lo que dice en cada momento.
const PERSONAS = {
  tramposo: { n: 'Tramposo', v: 0, a: 0, f: 1, d: 'Toma atajos. A veces le salen y a veces lo cachan y se frena.', L: {
    truco: ['Conozco un atajo 😈', 'Yo por aquí no fui 😇', 'Permisito, VIP 🎟️', 'Eso no estaba prohibido 🤫'], falla: ['¡Me cacharon! 🚨', 'No es lo que parece 😅', '¿Hay multa por eso? 🧾'], pica: ['Es estrategia, no trampa 😏', 'El árbitro es mi primo 🤝', 'Las reglas son sugerencias 📜', 'Nadie vio nada 👀'] } },
  miedoso: { n: 'Miedoso', v: -.15, a: -.03, f: 1.1, d: 'Huye si te le acercas y sale disparado cuando se asusta.', L: {
    truco: ['¡No me toques! 😱', '¡Mamááá! 😭', '¡Aléjate, aléjate! 🙈', '¡Yo ni quería venir! 😰'], jefe: ['¡Ahí viene, ahí viene! 😱', '¡Cómetelo a él! 👉', '¡Yo sé a puro hueso! 🦴'], pica: ['¿Ya casi acaba? 🥺', 'Me tiembla hasta la cola 🫨', '¿Eso fue un ruido? 😨'] } },
  picado: { n: 'Picado', v: -.45, a: -.03, f: 1, d: 'No soporta que lo rebasen: acelera para alcanzarte, pero enojado choca más.', L: {
    truco: ['¡Eso no se queda así! 😤', '¡Regrésame mi lugar! 😠', '¿A mí? ¡A MÍ! 💢', '¡La revancha es ahorita! 🔥'], sale: ['¡Ja! Cada quien en su lugar 😌', 'Así me gusta 😎'], pica: ['Nos vemos en la meta 👊', 'Yo no pierdo, practico 🫠', 'No estoy enojado, así es mi cara 😡'] } },
  presumido: { n: 'Presumido', v: .35, a: .03, f: 1, d: 'Si va ganando se detiene a lucirse. Ahí lo alcanzas.', L: {
    truco: ['Foto, foto, foto 📸', 'Mírenme nomás 💅', 'Voy a saludar a mis fans 👋', 'Es que soy arte 🖼️'], pica: ['Autógrafos al final ✍️', 'Lo guapo no se entrena 😎', 'Hasta corriendo salgo bien 🤳'] } },
  dormilon: { n: 'Dormilón', v: .25, a: 0, f: 1.1, d: 'Se queda dormido a media carrera y despierta corriendo.', L: {
    truco: ['Zzz 😴', 'Cinco minutitos más 💤'], sale: ['¿Ya empezó? 🥱'], despierta: ['¡Se me hizo tarde! ⏰', '¡¿Qué año es?! 😳', '¡Ya voy, ya voy! 🏃'], pica: ['Tengo sueño y voy ganándote 🥱', 'Corro dormido 😪', '¿A qué hora es la siesta? 🛌'] } },
  sabelotodo: { n: 'Sabelotodo', v: 0, a: .12, f: 2.4, d: 'Contesta casi todo bien, pero choca más.', L: {
    truco: ['Obvio 🤓', 'Facilísima ☝️', 'De hecho, lo leí ayer 📚', 'Demasiado básica 🧠'], pica: ['Técnicamente vas perdiendo 🤓', 'Mi tarea corre más que tú 📖', '¿Te explico con dibujitos? ✏️'] } },
  atrabancado: { n: 'Atrabancado', v: .7, a: -.06, f: 5, d: 'Corre más que todos, pero se estrella seguido.', L: {
    truco: ['¡Sin frenos, papá! 🚀', '¡Lo que sea que suene! 🏁', '¡Agárrense! 💨'], choca: ['Estoy bien, estoy bien 🤕', '¿Quién puso eso ahí? 💫', 'Ni me dolió 🥲'], pica: ['Frenar es de cobardes 🚀', 'Yo primero corro y luego pienso 🧨', '¡Voooy! 💨'] } },
  copion: { n: 'Copión', v: -.1, a: .1, f: 1, d: 'Se pega a tu estela y copia tu respuesta, aunque su pregunta es otra.', L: {
    truco: ['¿Qué pusiste? 👀', 'Pásame la dos 📄', 'Yo iba a poner esa ✏️'], final: ['¡Con permisito! 🏃', '¡Gracias por el jalón! 😘'], pica: ['Tú corre, yo te sigo 🐾', 'No copio, me inspiro 😌', 'Lindo carril, me lo quedo 👣'] } },
};
const CARACTER = { zorro: 'tramposo', raton: 'tramposo', cocodrilo: 'tramposo', conejo: 'miedoso', avestruz: 'miedoso', vaca: 'miedoso', leon: 'picado', trex: 'picado', chihuahua: 'picado', gato: 'presumido', ptero: 'presumido', camello: 'dormilon', tortuga: 'dormilon', capibara: 'dormilon', elefante: 'sabelotodo', pulpo: 'sabelotodo', rino: 'atrabancado', hamster: 'atrabancado', pinguino: 'atrabancado', jirafa: 'copion', pez: 'copion' };
// Un accesorio en la cabeza para reconocerlos también de espaldas; se quita cuando traen un sombrero de poder
Object.assign(ADORNOS, {
  tramposo: L => { for (let i = 0; i < 4; i++) limb(L, [0, i * .15, 0], [0, .15 + i * .15, 0], [.5, .47, .4, .27][i], [.47, .4, .27, .06][i], i % 2 ? '#f2f2ee' : '#23262e', 9); },
  miedoso: L => { limb(L, [0, 0, 0], [0, .42, 0], .54, .46, '#9aa6b0', 10); limb(L, [0, .42, 0], [0, .47, 0], .46, .3, '#7d8993', 10); limb(L, [0, .2, .45], [0, .3, 1.15], .07, .08, '#3a2f2a', 5); },
  picado: L => { limb(L, [0, -.02, 0], [0, .16, 0], .5, .48, '#e02f2f', 10); ball(L, .12, 0, .07, .5, '#b81f1f', { d: 0 }); for (const s of [-1, 1]) limb(L, [s * .04, .06, .52], [s * .3, -.22, 1.05], .06, .13, '#e02f2f', 4); },
  presumido: L => { ball(L, .34, 0, .2, -.14, '#2a2333', { d: 0, sy: .9 }); ball(L, .27, 0, .46, -.02, '#3b3148', { d: 0 }); ball(L, .19, 0, .56, .24, '#2a2333', { d: 0 }); limb(L, [-.02, .2, .3], [.02, .5, .44], .05, .05, '#ff5fa8', 4); },
  dormilon: L => { limb(L, [0, 0, 0], [0, .15, 0], .5, .5, '#ffffff', 10); limb(L, [0, .14, 0], [.12, .55, .12], .46, .3, '#5b7fe0', 8); limb(L, [.12, .55, .12], [.42, .62, .5], .3, .12, '#4a6ccc', 7); limb(L, [.42, .62, .5], [.55, .22, .72], .12, .05, '#5b7fe0', 6); ball(L, .15, .56, .12, .74, '#ffffff', { d: 0 }); },
  sabelotodo: L => { box(L, .86, .16, .66, 0, .08, 0, '#d8433b'); box(L, .8, .1, .6, .02, .08, .05, '#fff6df'); box(L, .74, .15, .58, .05, .24, 0, '#2f8fbf'); ball(L, .17, .04, .46, 0, '#e8322e', { d: 1 }); limb(L, [.04, .58, 0], [.1, .72, 0], .03, .02, '#5a3a22', 4); },
  atrabancado: L => { ball(L, .54, 0, .02, 0, '#8a5230', { d: 1, sy: .72 }); limb(L, [0, .1, 0], [0, .2, 0], .55, .52, '#3a2a20', 10); for (const s of [-1, 1]) { limb(L, [s * .2, .2, -.42], [s * .2, .24, -.6], .17, .17, '#e8b23a', 7); limb(L, [s * .2, .24, -.6], [s * .2, .245, -.63], .12, .12, '#8fe0ff', 7); } },
  copion: L => { const C = '#f7f3e6'; limb(L, [0, 0, 0], [0, .24, 0], .46, .58, C, 4); limb(L, [0, .1, 0], [0, .72, 0], .4, .02, '#e9e2cd', 4); for (let i = 0; i < 3; i++) box(L, .34 - i * .06, .035, .02, 0, .2 + i * .11, .33 - i * .055, '#8a93a0'); },
});
