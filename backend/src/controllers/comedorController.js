/**
 * CONTROLADOR de comedores (solo ADMIN).
 */
const { Comedor, Beneficiario, Racion, Usuario } = require('../models');
const { httpError } = require('../utils/helpers');

const CAMPOS = ['nombre', 'distrito', 'direccion', 'presidenta', 'capacidadRaciones', 'activo'];
const elegir = (body) => Object.fromEntries(CAMPOS.filter((c) => body[c] !== undefined).map((c) => [c, body[c]]));

const buscar = async (id) => {
  const c = await Comedor.findByPk(id);
  if (!c) throw httpError(404, 'Comedor no encontrado');
  return c;
};

/** GET /api/comedores — incluye el número de beneficiarios activos. */
exports.listar = async (req, res, next) => {
  try {
    const comedores = await Comedor.findAll({ order: [['distrito', 'ASC'], ['nombre', 'ASC']] });
    const activos = await Beneficiario.findAll({ where: { activo: true }, attributes: ['comedorId'], raw: true });
    const conteo = activos.reduce((acc, b) => ({ ...acc, [b.comedorId]: (acc[b.comedorId] || 0) + 1 }), {});
    res.json(comedores.map((c) => ({ ...c.toJSON(), beneficiariosActivos: conteo[c.id] || 0 })));
  } catch (err) {
    next(err);
  }
};

exports.obtener = async (req, res, next) => {
  try {
    res.json(await buscar(req.params.id));
  } catch (err) {
    next(err);
  }
};

exports.crear = async (req, res, next) => {
  try {
    res.status(201).json(await Comedor.create(elegir(req.body)));
  } catch (err) {
    next(err);
  }
};

exports.actualizar = async (req, res, next) => {
  try {
    const c = await buscar(req.params.id);
    await c.update(elegir(req.body));
    res.json(c);
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/comedores/:id — solo si no tiene datos asociados; si no, se sugiere desactivarlo. */
exports.eliminar = async (req, res, next) => {
  try {
    const c = await buscar(req.params.id);
    const [b, r, u] = await Promise.all([
      Beneficiario.count({ where: { comedorId: c.id } }),
      Racion.count({ where: { comedorId: c.id } }),
      Usuario.count({ where: { comedorId: c.id } }),
    ]);
    if (b + r + u > 0) {
      throw httpError(409, 'El comedor tiene beneficiarios, raciones o usuarios registrados. Desactívelo en lugar de eliminarlo.');
    }
    await c.destroy();
    res.json({ msg: 'Comedor eliminado' });
  } catch (err) {
    next(err);
  }
};
