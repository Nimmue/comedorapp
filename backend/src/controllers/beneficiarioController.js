/**
 * CONTROLADOR del padrón de beneficiarios (CRUD).
 */
const { Op } = require('sequelize');
const { Beneficiario, Comedor } = require('../models');
const { httpError, filtroComedor, comedorDelUsuario, paginacion } = require('../utils/helpers');

const CAMPOS = ['dni', 'nombres', 'fechaNacimiento', 'grupoVulnerable', 'consentimiento', 'activo'];

const elegir = (body) => Object.fromEntries(CAMPOS.filter((c) => body[c] !== undefined).map((c) => [c, body[c]]));

/** Busca un beneficiario dentro del alcance del usuario o lanza 404. */
const buscar = async (req) => {
  const b = await Beneficiario.findOne({ where: { id: req.params.id, ...filtroComedor(req) } });
  if (!b) throw httpError(404, 'Beneficiario no encontrado');
  return b;
};

/**
 * GET /api/beneficiarios?q=&grupo=&estado=activos|inactivos|todos&page=&limit=
 * Lista paginada del padrón con búsqueda por DNI o nombre.
 */
exports.listar = async (req, res, next) => {
  try {
    const { q, grupo, estado = 'activos' } = req.query;
    const { page, limit, offset } = paginacion(req);
    const where = { ...filtroComedor(req) };
    if (estado === 'activos') where.activo = true;
    if (estado === 'inactivos') where.activo = false;
    if (grupo) where.grupoVulnerable = grupo;
    if (q) where[Op.or] = [{ dni: { [Op.like]: `%${q}%` } }, { nombres: { [Op.like]: `%${q}%` } }];

    const { rows, count } = await Beneficiario.findAndCountAll({
      where, limit, offset, order: [['nombres', 'ASC']],
      include: [{ model: Comedor, attributes: ['id', 'nombre'] }],
    });
    res.json({ data: rows, total: count, page, pages: Math.max(1, Math.ceil(count / limit)) });
  } catch (err) {
    next(err);
  }
};

/** GET /api/beneficiarios/:id */
exports.obtener = async (req, res, next) => {
  try {
    res.json(await buscar(req));
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/beneficiarios
 * Crea un beneficiario en el comedor del usuario autenticado.
 * @returns 201 con el registro | 409 si el DNI ya existe en cualquier comedor
 */
exports.crear = async (req, res, next) => {
  try {
    const comedorId = comedorDelUsuario(req); // nunca se acepta desde el cliente
    const datos = elegir(req.body);
    if (await Beneficiario.findOne({ where: { dni: datos.dni } })) {
      throw httpError(409, 'El DNI ya está registrado en el padrón');
    }
    const nuevo = await Beneficiario.create({ ...datos, fechaNacimiento: datos.fechaNacimiento || null, comedorId });
    res.status(201).json(nuevo);
  } catch (err) {
    next(err);
  }
};

/** PUT /api/beneficiarios/:id */
exports.actualizar = async (req, res, next) => {
  try {
    const b = await buscar(req);
    const datos = elegir(req.body);
    if (datos.dni && datos.dni !== b.dni) {
      const existe = await Beneficiario.findOne({ where: { dni: datos.dni, id: { [Op.ne]: b.id } } });
      if (existe) throw httpError(409, 'El DNI ya está registrado en el padrón');
    }
    if (datos.fechaNacimiento === '') datos.fechaNacimiento = null;
    await b.update(datos);
    res.json(b);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/beneficiarios/:id
 * Baja lógica: el registro se conserva para auditoría, pero deja de contar como activo.
 */
exports.eliminar = async (req, res, next) => {
  try {
    const b = await buscar(req);
    await b.update({ activo: false });
    res.json({ msg: 'Beneficiario dado de baja', beneficiario: b });
  } catch (err) {
    next(err);
  }
};
