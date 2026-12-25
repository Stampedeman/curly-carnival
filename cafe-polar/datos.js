// Todos los números y textos del juego. Para ajustar el balance, cambia solo este archivo.
const DATOS = {
  // precio: lo que paga un cliente por nivel. costo: precio de desbloqueo.
  recetas: [
    { id: 'cafe', nombre: 'Café de nieve', costo: 8, precio: 3 },
    { id: 'cocoa', nombre: 'Cocoa con malvavisco', costo: 90, precio: 14 },
    { id: 'raspado', nombre: 'Raspado de mora', costo: 1100, precio: 66 },
    { id: 'galleta', nombre: 'Galleta copito', costo: 1.4e4, precio: 330 },
    { id: 'dona', nombre: 'Dona glaciar', costo: 1.9e5, precio: 1700 },
    { id: 'sopa', nombre: 'Sopita de krill', costo: 2.8e6, precio: 9000 },
    { id: 'pastel', nombre: 'Pastel de arándano', costo: 4.5e7, precio: 5e4 },
    { id: 'waffle', nombre: 'Waffle iceberg', costo: 8e8, precio: 3e5 },
    { id: 'fondue', nombre: 'Fondue aurora', costo: 1.6e10, precio: 1.9e6 },
    { id: 'parfait', nombre: 'Parfait del Polo', costo: 3.5e11, precio: 1.3e7 }
  ],
  crecReceta: 1.14,
  hitos: [10, 25, 50, 100, 150, 200, 300],   // en cada hito el valor se duplica

  personal: [
    { id: 'mesero', nombre: 'Mesero', max: 6, costo: 45, crec: 6, hace: 'Toma pedidos y los lleva a la mesa' },
    { id: 'barista', nombre: 'Barista', max: 5, costo: 110, crec: 6.5, hace: 'Prepara los pedidos en las máquinas' },
    { id: 'limpieza', nombre: 'Limpieza', max: 3, costo: 160, crec: 14, hace: 'Recoge mesas y seca charquitos' },
    { id: 'cajero', nombre: 'Cajero', max: 1, costo: 260, crec: 1, hace: 'Cobra las mesas desde la caja' },
    { id: 'proveedor', nombre: 'Proveedor', max: 1, costo: 450, crec: 1, hace: 'Trae insumos en trineo sin que lo llames' },
    { id: 'admin', nombre: 'Administradora', max: 1, costo: 2500, crec: 1, hace: 'Compra mejoras por ti, según lo que le permitas' },
    { id: 'gerente', nombre: 'Gerente', max: 1, costo: 1.2e4, crec: 1, hace: 'Todo el equipo trabaja 25% más rápido, y más con cada nivel' },
    { id: 'musico', nombre: 'Músico', max: 1, costo: 5e4, crec: 1, hace: 'Los clientes dejan 20% más, y más con cada nivel' },
    { id: 'botarga', nombre: 'Botarga', max: 1, costo: 4e5, crec: 1, hace: 'Baila en la entrada y atrae 30% más clientes' },
    { id: 'fotografa', nombre: 'Fotógrafa', max: 1, costo: 6e6, crec: 1, hace: 'Atrae clientes dorados con más frecuencia' }
  ],
  nivelMax: 25, crecNivel: 1.85,

  local: [
    { id: 'mesas', nombre: 'Mesa nueva', max: 12, ini: 2, costo: 30, crec: 3.4, hace: 'Un cliente más a la vez' },
    { id: 'maquinas', nombre: 'Cafetera nueva', max: 5, ini: 1, costo: 150, crec: 9, hace: 'Un pedido más a la vez' },
    { id: 'promo', nombre: 'Volantes', max: 20, ini: 0, costo: 40, crec: 2.5, hace: 'Llegan clientes más seguido' },
    { id: 'turbo', nombre: 'Tueste turbo', max: 15, ini: 0, costo: 120, crec: 2.9, hace: 'Preparar es 15% más rápido' },
    { id: 'bodega', nombre: 'Bodega', max: 12, ini: 0, costo: 100, crec: 3.2, hace: 'Caben 20 insumos más' },
    { id: 'patines', nombre: 'Patines', max: 8, ini: 0, costo: 80, crec: 4, hace: 'Tu pingüino se mueve 15% más rápido' }
  ],
  estilos: [
    { nombre: 'Iglú acogedor', costo: 0 },
    { nombre: 'Cabaña de invierno', costo: 6000 },
    { nombre: 'Salón de cerezos', costo: 8e6 },
    { nombre: 'Palacio aurora', costo: 2e10 }
  ],
  decor: [
    { id: 'planta', nombre: 'Pinito en maceta', costo: 250, x: 1165, y: 425 },
    { id: 'lampara', nombre: 'Lámpara de luna', costo: 3500, x: 52, y: 330 },
    { id: 'pecera', nombre: 'Pecera de medusas', costo: 6e4, x: 1310, y: 420 },
    { id: 'chimenea', nombre: 'Chimenea', costo: 1.2e6, x: 1055, y: 84 },
    { id: 'peluche', nombre: 'Peluche gigante', costo: 3e7, x: 1310, y: 762 },
    { id: 'fuente', nombre: 'Fuente de chocolate', costo: 2e9, x: 1165, y: 765 }
  ],

  // Cada región llega a 100% del mercado en el nivel 50.
  regiones: [
    { id: 'shetland', nombre: 'Shetland del Sur', polo: 'S' },
    { id: 'laponia', nombre: 'Laponia', polo: 'N' },
    { id: 'islandia', nombre: 'Islandia', polo: 'N' },
    { id: 'ross', nombre: 'Mar de Ross', polo: 'S' },
    { id: 'groenlandia', nombre: 'Groenlandia', polo: 'N' },
    { id: 'svalbard', nombre: 'Svalbard', polo: 'N' },
    { id: 'alaska', nombre: 'Alaska', polo: 'N' },
    { id: 'maud', nombre: 'Reina Maud', polo: 'S' },
    { id: 'nunavut', nombre: 'Nunavut', polo: 'N' },
    { id: 'siberia', nombre: 'Siberia', polo: 'N' },
    { id: 'polosur', nombre: 'Polo Sur', polo: 'S' },
    { id: 'polonorte', nombre: 'Polo Norte', polo: 'N' }
  ],
  region: { costo: 2e4, salto: 8, crec: 1.15, recupera: 260, tope: 50, gerente: 6 },

  especies: [
    { id: 'foca', nombre: 'Foca', paga: 1, desde: 0 },
    { id: 'conejo', nombre: 'Liebre ártica', paga: 1.05, desde: 0 },
    { id: 'zorro', nombre: 'Zorro ártico', paga: 1.1, desde: 12 },
    { id: 'oso', nombre: 'Oso polar', paga: 1.2, desde: 30 },
    { id: 'morsa', nombre: 'Morsa', paga: 1.25, desde: 70 },
    { id: 'reno', nombre: 'Reno', paga: 1.3, desde: 150 },
    { id: 'buho', nombre: 'Búho nival', paga: 1.35, desde: 300 },
    { id: 'frailecillo', nombre: 'Frailecillo', paga: 1.4, desde: 550 },
    { id: 'armino', nombre: 'Armiño', paga: 1.45, desde: 900 },
    { id: 'buey', nombre: 'Buey almizclero', paga: 1.5, desde: 1500 },
    { id: 'orca', nombre: 'Orca', paga: 1.6, desde: 2500 },
    { id: 'narval', nombre: 'Narval', paga: 1.8, desde: 4000 }
  ],
  album: [1, 25, 150, 600],   // visitas para ganar cada corazón; cada uno da +2% de ingresos

  ventajas: [
    { id: 'fiel', nombre: 'Equipo fiel', costo: 5, hace: 'Empiezas con un mesero y una barista' },
    { id: 'plumas', nombre: 'Plumas ligeras', costo: 6, hace: 'Tu pingüino va 50% más rápido' },
    { id: 'propina', nombre: 'Encanto natural', costo: 10, hace: 'Las caricias a clientes dejan 5 veces más propina' },
    { id: 'siesta', nombre: 'Siesta productiva', costo: 15, hace: 'La cafetería gana al 100% mientras no estás' },
    { id: 'regalos', nombre: 'Correo aéreo', costo: 25, hace: 'Los regalos pasan el doble de seguido' },
    { id: 'expres', nombre: 'Franquicia exprés', costo: 60, hace: 'Cada sucursal abre con su gerente incluido' }
  ],

  metas: [
    { txt: 'Sirve tu primer pedido: globito, cafetera y taza', de: s => s.servidos, meta: 1, premio: 10 },
    { txt: 'Sube el Café de nieve a nivel 3', de: s => s.recetas.cafe, meta: 3, premio: 20 },
    { txt: 'Contrata a tu primer mesero', de: s => s.personal.mesero, meta: 1, premio: 40 },
    { txt: 'Desbloquea la Cocoa', de: s => s.recetas.cocoa || 0, meta: 1, premio: 60 },
    { txt: 'Contrata una barista', de: s => s.personal.barista, meta: 1, premio: 80 },
    { txt: 'Ten 4 mesas', de: s => s.local.mesas, meta: 4, premio: 100 },
    { txt: 'Contrata limpieza', de: s => s.personal.limpieza, meta: 1, premio: 150 },
    { txt: 'Contrata un cajero', de: s => s.personal.cajero, meta: 1, premio: 200 },
    { txt: 'Firma con un proveedor', de: s => s.personal.proveedor, meta: 1, premio: 400 },
    { txt: 'Atiende a 60 clientes', de: s => s.servidos, meta: 60, premio: 600 },
    { txt: 'Contrata a la administradora', de: s => s.personal.admin, meta: 1, premio: 1500 },
    { txt: 'Remodela la cafetería', de: s => s.estilo, meta: 1, premio: 4000 },
    { txt: 'Abre tu primera sucursal', de: s => Object.keys(s.suc).length, meta: 1, premio: 1e4 },
    { txt: 'Dale un gerente a una sucursal', de: s => Object.values(s.suc).filter(b => b.g).length, meta: 1, premio: 3e4 },
    { txt: 'Sube una receta a nivel 25', de: s => Math.max(...Object.values(s.recetas)), meta: 25, premio: 5e4 },
    { txt: 'Ten 3 sucursales', de: s => Object.keys(s.suc).length, meta: 3, premio: 5e5 },
    { txt: 'Atiende a 1000 clientes', de: s => s.servidos, meta: 1000, premio: 2e6 },
    { txt: 'Domina una región al 100%', de: s => Object.values(s.suc).filter(b => b.n >= 50).length, meta: 1, premio: 5e6 },
    { txt: 'Ten 8 sucursales', de: s => Object.keys(s.suc).length, meta: 8, premio: 1e9 },
    { txt: 'Conquista las 12 regiones al 100%', de: s => Object.values(s.suc).filter(b => b.n >= 50).length, meta: 12, premio: 1e15 }
  ]
};
if (typeof module !== 'undefined') module.exports = DATOS;
