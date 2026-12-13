/**
 * CONTROLADOR de usuarios (solo ADMIN).
 */
const { Op } = require('sequelize');
const { Usuario, Comedor } = require('../models');
const { httpError } = require('../utils/helpers');

const incluir = [{ model: Comedor, attributes: ['id', 'nombre', 'distrito'] }];

const buscar = async (id) => {
  const u = await Usuario.findByPk(id, { include: incluir });
  if (!u) throw httpError(404, 'Usuario no encontrado');
  return u;
};

/** Los roles de comedor necesitan un comedor válido; el ADMIN no lleva comedor. */
const validarComedor = async (rol, comedorId) => {
  if (rol === 'ADMIN') return null;
  if (!comedorId) throw httpError(400, 'Debe asignar un comedor a este usuario');
  if (!(await Comedor.findByPk(comedorId))) throw httpError(400, 'El comedor no existe');
  return comedorId;
};

exports.listar = async (req, res, next) => {
  try {
    res.json(await Usuario.findAll({ include: incluir, order: [['rol', 'ASC'], ['nombre', 'ASC']] }));
  } catch (err) {
    next(err);
  }
};

exports.crear = async (req, res, next) => {
  try {
    const { nombre, email, password, rol, comedorId } = req.body;
    if (await Usuario.findOne({ where: { email: email.trim().toLowerCase() } })) {
      throw httpError(409, 'Ya existe un usuario con ese correo');
    }
    const u = await Usuario.create({ nombre, email, password, rol, comedorId: await validarComedor(rol, comedorId) });
    res.status(201).json(await buscar(u.id));
  } catch (err) {
    next(err);
  }
};

exports.actualizar = async (req, res, next) => {
  try {
    const u = await buscar(req.params.id);
    const { nombre, email, password, rol = u.rol, comedorId = u.comedorId, activo } = req.body;
    if (u.id === req.user.id && (activo === false || rol !== 'ADMIN')) {
      throw httpError(400, 'No puede desactivar ni quitarse el rol de administrador a sí mismo');
    }
    if (email && email.trim().toLowerCase() !== u.email) {
      const existe = await Usuario.findOne({ where: { email: email.trim().toLowerCase(), id: { [Op.ne]: u.id } } });
      if (existe) throw httpError(409, 'Ya existe un usuario con ese correo');
    }
    u.set({
      ...(nombre !== undefined && { nombre }),
      ...(email !== undefined && { email }),
      ...(activo !== undefined && { activo }),
      rol,
      comedorId: await validarComedor(rol, comedorId),
    });
    if (password) u.password = password;
    await u.save();
    res.json(await buscar(u.id));
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/usuarios/:id — desactiva la cuenta (se conserva para la trazabilidad de registros). */
exports.eliminar = async (req, res, next) => {
  try {
    const u = await buscar(req.params.id);
    if (u.id === req.user.id) throw httpError(400, 'No puede desactivar su propia cuenta');
    await u.update({ activo: false });
    res.json({ msg: 'Usuario desactivado' });
  } catch (err) {
    next(err);
  }
};
