/**
 * CONTROLADOR de reportes: resumen del día (panel) y reporte mensual.
 */
const { Op } = require('sequelize');
const { Racion, Beneficiario, Insumo, MovimientoInsumo, Comedor } = require('../models');
const { conEstados } = require('../services/insumoService');
const { filtroComedor, hoyLima, sumarDias, rangoMes, isoFecha } = require('../utils/helpers');

const sumar = (lista, campo) => lista.reduce((acc, x) => acc + Number(x[campo] || 0), 0);

/** GET /api/reportes/resumen — indicadores del día, alertas y raciones de los últimos 7 días. */
exports.resumen = async (req, res, next) => {
  try {
    const where = filtroComedor(req);
    const hoy = hoyLima();
    const desde = sumarDias(hoy, -6);

    const [racionesHoy, beneficiariosActivos, insumos, semana] = await Promise.all([
      Racion.findAll({ where: { ...where, fecha: hoy }, raw: true }),
      Beneficiario.count({ where: { ...where, activo: true } }),
      Insumo.findAll({ where, include: [{ model: Comedor, attributes: ['nombre'] }] }),
      Racion.findAll({ where: { ...where, fecha: { [Op.between]: [desde, hoy] } }, attributes: ['fecha', 'cantidadServida', 'comedorId'], raw: true }),
    ]);

    const alertas = [];
    (await conEstados(insumos)).forEach((i) => {
      const base = { insumoId: i.id, nombre: i.nombre, unidad: i.unidad, stockActual: i.stockActual, comedor: i.Comedor?.nombre };
      if (i.stockBajo) alertas.push({ ...base, tipo: 'STOCK', stockMinimo: i.stockMinimo });
      if (i.porVencer) alertas.push({ ...base, tipo: 'VENCIMIENTO', fechaVencimiento: i.proximoVencimiento });
    });

    const serie = Array.from({ length: 7 }, (_, k) => {
      const fecha = sumarDias(desde, k);
      return { fecha, total: sumar(semana.filter((r) => isoFecha(r.fecha) === fecha), 'cantidadServida') };
    });

    // Vista municipal: resumen por comedor
    let comedores = null;
    if (req.user.rol === 'ADMIN' && !where.comedorId) {
      const lista = await Comedor.findAll({ where: { activo: true }, order: [['nombre', 'ASC']] });
      const benef = await Beneficiario.findAll({ where: { activo: true }, attributes: ['comedorId'], raw: true });
      comedores = lista.map((c) => ({
        id: c.id, nombre: c.nombre, distrito: c.distrito,
        beneficiarios: benef.filter((b) => b.comedorId === c.id).length,
        racionesHoy: sumar(racionesHoy.filter((r) => r.comedorId === c.id), 'cantidadServida'),
        alertas: alertas.filter((a) => a.comedor === c.nombre).length,
      }));
    }

    res.json({
      hoy,
      servidasHoy: sumar(racionesHoy, 'cantidadServida'),
      gratuitasHoy: sumar(racionesHoy, 'cantidadGratuita'),
      beneficiariosActivos,
      alertas,
      serie,
      comedores,
    });
  } catch (err) {
    next(err);
  }
};

/** GET /api/reportes/mensual?mes=YYYY-MM — reporte para la rendición de cuentas. */
exports.mensual = async (req, res, next) => {
  try {
    const mes = /^\d{4}-\d{2}$/.test(req.query.mes || '') ? req.query.mes : hoyLima().slice(0, 7);
    const [inicio, fin] = rangoMes(mes);
    const where = filtroComedor(req);

    const [raciones, beneficiarios, movimientos, comedor] = await Promise.all([
      Racion.findAll({ where: { ...where, fecha: { [Op.between]: [inicio, fin] } }, raw: true }),
      Beneficiario.findAll({ where: { ...where, activo: true }, attributes: ['grupoVulnerable'], raw: true }),
      MovimientoInsumo.findAll({
        where: { fecha: { [Op.between]: [inicio, fin] } },
        include: [{ model: Insumo, where, attributes: ['id', 'nombre', 'unidad'] }],
      }),
      where.comedorId ? Comedor.findByPk(where.comedorId) : null,
    ]);

    const porGrupo = Beneficiario.GRUPOS.map((g) => ({
      grupo: g, total: beneficiarios.filter((b) => b.grupoVulnerable === g).length,
    }));

    const insumos = {};
    movimientos.forEach((m) => {
      const k = m.Insumo.nombre;
      insumos[k] = insumos[k] || { nombre: k, unidad: m.Insumo.unidad, entradas: 0, salidas: 0 };
      insumos[k][m.tipo === 'ENTRADA' ? 'entradas' : 'salidas'] += m.cantidad;
    });

    const dias = {};
    raciones.forEach((r) => {
      const f = isoFecha(r.fecha);
      dias[f] = dias[f] || { fecha: f, servidas: 0, gratuitas: 0 };
      dias[f].servidas += r.cantidadServida;
      dias[f].gratuitas += r.cantidadGratuita;
    });
    const porDia = Object.values(dias).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const totalRaciones = sumar(raciones, 'cantidadServida');

    res.json({
      mes,
      comedor: comedor ? { id: comedor.id, nombre: comedor.nombre, distrito: comedor.distrito } : null,
      totalRaciones,
      totalGratuitas: sumar(raciones, 'cantidadGratuita'),
      diasAtencion: porDia.length,
      promedioDiario: porDia.length ? Math.round(totalRaciones / porDia.length) : 0,
      beneficiariosActivos: beneficiarios.length,
      porGrupo,
      insumos: Object.values(insumos).sort((a, b) => a.nombre.localeCompare(b.nombre))
        .map((i) => ({ ...i, entradas: Math.round(i.entradas * 100) / 100, salidas: Math.round(i.salidas * 100) / 100 })),
      porDia,
    });
  } catch (err) {
    next(err);
  }
};
