/**
 * Middlewares de autenticación y autorización.
 *  - verificarToken: valida el JWT y que el usuario siga activo.
 *  - permitir(...roles): restringe una ruta a determinados roles (OWASP A01).
 */
const jwt = require('jsonwebtoken');
const { Usuario } = require('../models');

exports.verificarToken = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ msg: 'No autenticado' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ msg: 'Sesión expirada o inválida' });
  }

  try {
    // Se consulta la BD para que un usuario desactivado pierda el acceso de inmediato
    const usuario = await Usuario.findByPk(payload.id);
    if (!usuario || !usuario.activo) return res.status(401).json({ msg: 'Usuario no autorizado' });
    req.user = { id: usuario.id, rol: usuario.rol, comedorId: usuario.comedorId, nombre: usuario.nombre };
    next();
  } catch (err) {
    next(err);
  }
};

exports.permitir = (...roles) => (req, res, next) =>
  roles.includes(req.user.rol) ? next() : res.status(403).json({ msg: 'No tiene permiso para esta acción' });
