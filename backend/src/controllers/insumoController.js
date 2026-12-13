/**
 * CONTROLADOR de insumos y sus movimientos (entradas y salidas).
 */
const { Op } = require('sequelize');
const { sequelize, Insumo, MovimientoInsumo, Usuario } = require('../models');
const { conEstados } = require('../services/insumoService');
const { httpError, filtroComedor, comedorDelUsuario, hoyLima, redondear } = require('../utils/helpers');

/** Busca un insumo dentro del alcance del usuario o lanza 404. */
const buscar = async (req, opciones = {}) => {
  const insumo = await Insumo.findOne({ where: { id: req.params.id, ...filtroComedor(req) }, ...opciones });
  if (!insumo) throw httpError(404, 'Insumo no encontrado');
  return insumo;
};

/** GET /api/insumos — lista con alertas de stock bajo y vencimiento. */
exports.listar = async (req, res, next) => {
  try {
    const insumos = await Insumo.findAll({ where: filtroComedor(req), order: [['nombre', 'ASC']] });
    res.json(await conEstados(insumos));
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/insumos
 * @body { nombre, unidad, stockMinimo, stockInicial?, fechaVencimiento? }
 * Si se indica stock inicial, se registra como una primera entrada.
 */
exports.crear = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const comedorId = comedorDelUsuario(req);
    const { nombre, unidad, stockMinimo = 0, stockInicial = 0, fechaVencimiento } = req.body;
    const repetido = await Insumo.findOne({ where: { comedorId, nombre: nombre.trim() }, transaction: t });
    if (repetido) throw httpError(409, 'Ya existe un insumo con ese nombre');

    const insumo = await Insumo.create(
      { nombre: nombre.trim(), unidad, stockMinimo, stockActual: Number(stockInicial) || 0, comedorId },
      { transaction: t },
    );
    if (Number(stockInicial) > 0) {
      await MovimientoInsumo.create({
        tipo: 'ENTRADA', cantidad: Number(stockInicial), fecha: hoyLima(),
        fechaVencimiento: fechaVencimiento || null, origen: 'Stock inicial',
        insumoId: insumo.id, usuarioId: req.user.id,
      }, { transaction: t });
    }
    await t.commit();
    const [conEstado] = await conEstados([insumo]);
    res.status(201).json(conEstado);
  } catch (err) {
    if (!t.finished) await t.rollback();
    next(err);
  }
};

/** PUT /api/insumos/:id — solo nombre, unidad y stock mínimo (el stock cambia con movimientos). */
exports.actualizar = async (req, res, next) => {
  try {
    const insumo = await buscar(req);
    const { nombre, unidad, stockMinimo } = req.body;
    if (nombre && nombre.trim() !== insumo.nombre) {
      const repetido = await Insumo.findOne({
        where: { comedorId: insumo.comedorId, nombre: nombre.trim(), id: { [Op.ne]: insumo.id } },
      });
      if (repetido) throw httpError(409, 'Ya existe un insumo con ese nombre');
    }
    await insumo.update({
      ...(nombre !== undefined && { nombre: nombre.trim() }),
      ...(unidad !== undefined && { unidad }),
      ...(stockMinimo !== undefined && { stockMinimo }),
    });
    const [conEstado] = await conEstados([insumo]);
    res.json(conEstado);
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/insumos/:id — solo si no tiene movimientos (se protege el historial). */
exports.eliminar = async (req, res, next) => {
  try {
    const insumo = await buscar(req);
    const movimientos = await MovimientoInsumo.count({ where: { insumoId: insumo.id } });
    if (movimientos > 0) {
      throw httpError(409, 'No se puede eliminar: el insumo tiene movimientos registrados');
    }
    await insumo.destroy();
    res.json({ msg: 'Insumo eliminado' });
  } catch (err) {
    next(err);
  }
};

/** GET /api/insumos/:id/movimientos — últimos 50 movimientos. */
exports.movimientos = async (req, res, next) => {
  try {
    const insumo = await buscar(req);
    const lista = await MovimientoInsumo.findAll({
      where: { insumoId: insumo.id },
      order: [['fecha', 'DESC'], ['id', 'DESC']],
      limit: 50,
      include: [{ model: Usuario, attributes: ['id', 'nombre'] }],
    });
    res.json({ insumo, movimientos: lista });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/insumos/:id/movimientos
 * @body { tipo: ENTRADA|SALIDA, cantidad, fechaVencimiento?, origen? }
 * Actualiza el stock dentro de una transacción; rechaza salidas mayores al stock.
 */
exports.registrarMovimiento = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const comedorId = comedorDelUsuario(req);
    const insumo = await Insumo.findOne({ where: { id: req.params.id, comedorId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!insumo) throw httpError(404, 'Insumo no encontrado');

    const { tipo, fechaVencimiento, origen } = req.body;
    const cantidad = Number(req.body.cantidad);
    if (tipo === 'SALIDA' && cantidad > insumo.stockActual) {
      throw httpError(400, `Stock insuficiente: quedan ${insumo.stockActual} ${insumo.unidad}`);
    }
    insumo.stockActual = redondear(insumo.stockActual + (tipo === 'ENTRADA' ? cantidad : -cantidad));
    await insumo.save({ transaction: t });

    const movimiento = await MovimientoInsumo.create({
      tipo, cantidad, fecha: hoyLima(),
      fechaVencimiento: tipo === 'ENTRADA' ? fechaVencimiento || null : null,
      origen: origen || (tipo === 'ENTRADA' ? 'Entrega municipal' : 'Salida manual'),
      insumoId: insumo.id, usuarioId: req.user.id,
    }, { transaction: t });

    await t.commit();
    const [conEstado] = await conEstados([insumo]);
    res.status(201).json({ movimiento, insumo: conEstado });
  } catch (err) {
    if (!t.finished) await t.rollback();
    next(err);
  }
};
