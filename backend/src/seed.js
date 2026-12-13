/**
 * Carga datos de prueba para la demostración.
 * ¡ATENCIÓN! Borra y vuelve a crear todas las tablas.
 * Uso: npm run seed
 *
 * Los nombres y DNI son ficticios.
 */
require('dotenv').config();
const { sequelize, Comedor, Usuario, Beneficiario, Insumo, MovimientoInsumo, Racion } = require('./models');
const { hoyLima, sumarDias, redondear } = require('./utils/helpers');

const NOMBRES = [
  ['Quispe Huamán, Rosa', 'ADULTO_MAYOR'], ['Ccanto Rojas, Luis', 'NINO'], ['Poma Inga, Maribel', 'GESTANTE'],
  ['Huari Soto, Teodoro', 'DISCAPACIDAD'], ['Mallma Ríos, Julia', 'ADULTO_MAYOR'], ['Rojas Cóndor, Ana', 'NINO'],
  ['Ticse Ñaupari, Pedro', 'ADULTO_MAYOR'], ['Lazo Mucha, Carmen', 'OTRO'], ['Baltazar Yupanqui, José', 'NINO'],
  ['Meza Orihuela, Elena', 'ADULTO_MAYOR'], ['Arias Canchanya, Sofía', 'NINO'], ['Ríos Paucar, Felipe', 'TBC'],
  ['Inga Tovar, Doris', 'GESTANTE'], ['Vilcahuamán Ore, Martín', 'NINO'], ['Cárdenas Huamán, Nilda', 'ADULTO_MAYOR'],
  ['Zevallos Quinto, Raúl', 'DISCAPACIDAD'], ['Ñahui Matos, Lucía', 'NINO'], ['Sedano Bravo, Hilda', 'OTRO'],
  ['Palacios Arroyo, Mateo', 'NINO'], ['Ortiz Chupurgo, Marta', 'ADULTO_MAYOR'], ['Torres Gaspar, Valeria', 'NINO'],
  ['Salazar Ninanya, Eusebio', 'ADULTO_MAYOR'], ['Hinostroza Limaylla, Gloria', 'OTRO'], ['Gómez Unchupaico, Iker', 'NINO'],
];

const DNI = (n) => String(40000000 + n * 7919).slice(0, 8);

(async () => {
  try {
    await sequelize.sync({ force: true });
    const hoy = hoyLima();

    // ---------- Comedores ----------
    const [chilca, tambo, huancayo] = await Comedor.bulkCreate([
      { nombre: 'Virgen de Cocharcas', distrito: 'Chilca', direccion: 'Jr. Ica 1250', presidenta: 'Marleni Huaroc', capacidadRaciones: 120 },
      { nombre: 'Santa Rosa de Lima', distrito: 'El Tambo', direccion: 'Av. Mariscal Castilla 3140', presidenta: 'Nélida Pariona', capacidadRaciones: 100 },
      { nombre: 'Señor de los Milagros', distrito: 'Huancayo', direccion: 'Jr. Puno 845', presidenta: 'Rocío Ticse', capacidadRaciones: 80 },
    ]);

    // ---------- Usuarios (individual para que se ejecute el hook de cifrado) ----------
    const admin = await Usuario.create({ nombre: 'Gerencia de Desarrollo Social', email: 'admin@comedorapp.pe', password: 'Admin2026!', rol: 'ADMIN' });
    const presidenta = await Usuario.create({ nombre: 'Marleni Huaroc', email: 'presidenta@comedorapp.pe', password: 'Comedor2026!', rol: 'PRESIDENTA', comedorId: chilca.id });
    const socia = await Usuario.create({ nombre: 'Teresa Canchari', email: 'socia@comedorapp.pe', password: 'Comedor2026!', rol: 'SOCIA', comedorId: chilca.id });
    const presTambo = await Usuario.create({ nombre: 'Nélida Pariona', email: 'tambo@comedorapp.pe', password: 'Comedor2026!', rol: 'PRESIDENTA', comedorId: tambo.id });
    await Usuario.create({ nombre: 'Rocío Ticse', email: 'huancayo@comedorapp.pe', password: 'Comedor2026!', rol: 'PRESIDENTA', comedorId: huancayo.id });

    // ---------- Beneficiarios ----------
    await Beneficiario.bulkCreate(NOMBRES.map(([nombres, grupoVulnerable], i) => ({
      dni: DNI(i + 1), nombres, grupoVulnerable, consentimiento: true,
      comedorId: i < 18 ? chilca.id : i < 22 ? tambo.id : huancayo.id,
      fechaNacimiento: grupoVulnerable === 'ADULTO_MAYOR' ? `19${45 + i}-0${(i % 9) + 1}-15` : grupoVulnerable === 'NINO' ? `20${16 + (i % 6)}-0${(i % 9) + 1}-10` : `19${85 + (i % 10)}-05-20`,
    })));

    // ---------- Insumos y raciones (últimos 21 días, sin domingos) ----------
    const dias = [];
    for (let k = 21; k >= 0; k--) {
      const f = sumarDias(hoy, -k);
      if (new Date(`${f}T12:00:00Z`).getUTCDay() !== 0) dias.push(f);
    }
    const diasPrevios = dias.filter((f) => f !== hoy);

    // [nombre, unidad, mínimo, consumo diario, stock final deseado, días hasta vencimiento]
    const catalogo = [
      ['Arroz', 'kg', 25, 9, 48, 180],
      ['Menestra (frijol)', 'kg', 10, 4, 17, 150],
      ['Aceite vegetal', 'L', 5, 1, 3, 200],
      ['Leche evaporada', 'und', 20, 0, 24, 4],
      ['Conserva de pescado', 'und', 20, 6, 36, 300],
      ['Azúcar', 'kg', 5, 1.5, 12, 365],
    ];

    for (const comedor of [chilca, tambo]) {
      const factor = comedor.id === chilca.id ? 1 : 0.8;
      const usuario = comedor.id === chilca.id ? presidenta : presTambo;
      const insumos = [];
      for (const [nombre, unidad, minimo, diario, final, venc] of catalogo) {
        const r = unidad === 'und' ? Math.round : redondear; // las unidades no llevan decimales
        const consumoTotal = r(r(diario * factor) * diasPrevios.length);
        const inicial = r(final * factor + consumoTotal);
        const ins = await Insumo.create({ nombre, unidad, stockMinimo: minimo, stockActual: inicial, comedorId: comedor.id });
        await MovimientoInsumo.create({
          tipo: 'ENTRADA', cantidad: inicial, fecha: sumarDias(hoy, -22), fechaVencimiento: sumarDias(hoy, venc),
          origen: 'Entrega municipal - PCA', insumoId: ins.id, usuarioId: usuario.id,
        });
        insumos.push({ ins, diario: r(diario * factor) });
      }

      for (const [idx, fecha] of diasPrevios.entries()) {
        const servida = Math.round((comedor.id === chilca.id ? 82 : 64) + ((idx * 7) % 13) - (new Date(`${fecha}T12:00:00Z`).getUTCDay() === 6 ? 25 : 0));
        const racion = await Racion.create({
          fecha, turno: 'ALMUERZO', cantidadServida: servida, cantidadGratuita: Math.round(servida * 0.13),
          comedorId: comedor.id, usuarioId: idx % 2 ? usuario.id : (comedor.id === chilca.id ? socia.id : usuario.id),
        });
        for (const { ins, diario } of insumos) {
          if (diario <= 0) continue;
          ins.stockActual = redondear(ins.stockActual - diario);
          await MovimientoInsumo.create({
            tipo: 'SALIDA', cantidad: redondear(diario), fecha, origen: `Ración ${fecha} almuerzo`,
            insumoId: ins.id, usuarioId: racion.usuarioId, racionId: racion.id,
          });
        }
      }
      for (const { ins } of insumos) await ins.save();
    }

    console.log('Datos de prueba cargados.');
    console.log('  ADMIN      admin@comedorapp.pe       / Admin2026!');
    console.log('  PRESIDENTA presidenta@comedorapp.pe  / Comedor2026!  (Comedor Virgen de Cocharcas, Chilca)');
    console.log('  SOCIA      socia@comedorapp.pe       / Comedor2026!');
    console.log('  PRESIDENTA tambo@comedorapp.pe       / Comedor2026!  (Comedor Santa Rosa de Lima, El Tambo)');
    void admin;
    process.exit(0);
  } catch (err) {
    console.error('Error al cargar datos:', err);
    process.exit(1);
  }
})();
