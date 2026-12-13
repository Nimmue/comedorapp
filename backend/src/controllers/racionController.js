/**
 * CONTROLADOR de raciones diarias.
 * Al registrar una ración se descuentan automáticamente los insumos usados;
 * al eliminarla, el stock se devuelve. Todo ocurre dentro de una transacción.
 */
const { Op } = require('sequelize');
const { sequelize, Racion, Insumo, MovimientoInsumo, Usuario } = require('../models');
const { httpError, filtroComedor, comedorDelUsuario, hoyLima, paginacion, redondear } = require('../utils/helpers');

const incluir = [
  {
    model: MovimientoInsumo, as: 'insumosUsados', attributes: ['id', 'cantidad', 'insumoId'],
    include: [{ model: Insumo, attributes: ['id', 'nombre', 'unidad'] }],
  },
  { model: Usuario, attributes: ['id', 'nombre'] },
];

/** GET /api/raciones?desde=&hasta=&page=&limit= */
exports.listar = async (req, res, next) => {
  try {
    const { desde, hasta } = req.query;
    const { page, limit, offset } = paginacion(req);
    const where = { ...filtroComedor(req) };
    if (desde || hasta) {
      where.fecha = {};
      if (desde) where.fecha[Op.gte] = desde;
      if (hasta) where.fecha[Op.lte] = hasta;
    }
    const { rows, count } = await Racion.findAndCountAll({
      where, limit, offset, distinct: true, include: incluir,
      order: [['fecha', 'DESC'], ['id', 'DESC']],
    });
    res.json({ data: rows, total: count, page, pages: Math.max(1, Math.ceil(count / limit)) });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/raciones
 * @body { fecha?, turno?, cantidadServida, cantidadGratuita?, observaciones?, insumos?: [{ insumoId, cantidad }] }
 */
exports.crear = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const comedorId = comedorDelUsuario(req);
    const {
      fecha = hoyLima(), turno = 'ALMUERZO', cantidadServida, cantidadGratuita = 0, observaciones, insumos = [],
    } = req.body;

    if (fecha > hoyLima()) throw httpError(400, 'No se pueden registrar raciones de fechas futuras');
    if (Number(cantidadGratuita) > Number(cantidadServida)) {
      throw httpError(400, 'Las raciones gratuitas no pueden ser más que las servidas');
    }
    const existe = await Racion.findOne({ where: { comedorId, fecha, turno }, transaction: t });
    if (existe) throw httpError(409, 'Ya se registraron las raciones de ese turno en esa fecha');

    const racion = await Racion.create(
      { fecha, turno, cantidadServida, cantidadGratuita, observaciones, comedorId, usuarioId: req.user.id },
      { transaction: t },
    );

    // Agrupa por insumo por si se envió el mismo insumo dos veces
    const usados = {};
    insumos.filter((i) => Number(i.cantidad) > 0).forEach((i) => {
      usados[i.insumoId] = (usados[i.insumoId] || 0) + Number(i.cantidad);
    });

    for (const [insumoId, cantidad] of Object.entries(usados)) {
      const insumo = await Insumo.findOne({ where: { id: insumoId, comedorId }, transaction: t, lock: t.LOCK.UPDATE });
      if (!insumo) throw httpError(400, 'Uno de los insumos no pertenece a su comedor');
      if (cantidad > insumo.stockActual) {
        throw httpError(400, `No hay suficiente ${insumo.nombre}: quedan ${insumo.stockActual} ${insumo.unidad}`);
      }
      insumo.stockActual = redondear(insumo.stockActual - cantidad);
      await insumo.save({ transaction: t });
      await MovimientoInsumo.create({
        tipo: 'SALIDA', cantidad, fecha, origen: `Ración ${fecha} ${turno.toLowerCase()}`,
        insumoId: insumo.id, usuarioId: req.user.id, racionId: racion.id,
      }, { transaction: t });
    }

    await t.commit();
    res.status(201).json(await Racion.findByPk(racion.id, { include: incluir }));
  } catch (err) {
    if (!t.finished) await t.rollback();
    next(err);
  }
};

/** PUT /api/raciones/:id — corrige cantidades u observaciones (no los insumos). */
exports.actualizar = async (req, res, next) => {
  try {
    const racion = await Racion.findOne({ where: { id: req.params.id, comedorId: comedorDelUsuario(req) } });
    if (!racion) throw httpError(404, 'Registro no encontrado');
    const servida = req.body.cantidadServida ?? racion.cantidadServida;
    const gratuita = req.body.cantidadGratuita ?? racion.cantidadGratuita;
    if (Number(gratuita) > Number(servida)) {
      throw httpError(400, 'Las raciones gratuitas no pueden ser más que las servidas');
    }
    await racion.update({
      cantidadServida: servida, cantidadGratuita: gratuita,
      ...(req.body.observaciones !== undefined && { observaciones: req.body.observaciones }),
    });
    res.json(await Racion.findByPk(racion.id, { include: incluir }));
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/raciones/:id — elimina el registro y devuelve los insumos al stock. */
exports.eliminar = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const racion = await Racion.findOne({
      where: { id: req.params.id, comedorId: comedorDelUsuario(req) }, transaction: t,
    });
    if (!racion) throw httpError(404, 'Registro no encontrado');

    const movimientos = await MovimientoInsumo.findAll({ where: { racionId: racion.id }, transaction: t });
    for (const mov of movimientos) {
      const insumo = await Insumo.findByPk(mov.insumoId, { transaction: t, lock: t.LOCK.UPDATE });
      insumo.stockActual = redondear(insumo.stockActual + mov.cantidad);
      await insumo.save({ transaction: t });
      await mov.destroy({ transaction: t });
    }
    await racion.destroy({ transaction: t });
    await t.commit();
    res.json({ msg: 'Registro eliminado y stock restituido' });
  } catch (err) {
    if (!t.finished) await t.rollback();
    next(err);
  }
};
