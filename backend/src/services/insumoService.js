/**
 * Lógica compartida de insumos: cálculo de alertas de stock bajo y vencimiento.
 */
const { Op } = require('sequelize');
const { MovimientoInsumo } = require('../models');
const { hoyLima, sumarDias, isoFecha } = require('../utils/helpers');

const DIAS_ALERTA_VENCIMIENTO = 7;

/**
 * Agrega a cada insumo: proximoVencimiento, porVencer y stockBajo.
 * @param {Array<Model>} insumos
 * @returns {Promise<Array<object>>}
 */
exports.conEstados = async (insumos) => {
  const ids = insumos.map((i) => i.id);
  const hoy = hoyLima();
  const limite = sumarDias(hoy, DIAS_ALERTA_VENCIMIENTO);

  const entradas = ids.length
    ? await MovimientoInsumo.findAll({
        where: { insumoId: ids, tipo: 'ENTRADA', fechaVencimiento: { [Op.gte]: hoy } },
        attributes: ['insumoId', 'fechaVencimiento'],
        raw: true,
      })
    : [];

  const proximo = {};
  entradas.forEach((e) => {
    const f = isoFecha(e.fechaVencimiento);
    if (!proximo[e.insumoId] || f < proximo[e.insumoId]) proximo[e.insumoId] = f;
  });

  return insumos.map((insumo) => {
    const i = insumo.toJSON();
    i.proximoVencimiento = proximo[i.id] || null;
    i.porVencer = Boolean(i.proximoVencimiento && i.proximoVencimiento <= limite && i.stockActual > 0);
    i.stockBajo = i.stockActual <= i.stockMinimo;
    return i;
  });
};
