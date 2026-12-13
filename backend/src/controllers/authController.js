/**
 * CONTROLADOR de autenticación: inicio de sesión, perfil y cambio de contraseña.
 */
const jwt = require('jsonwebtoken');
const { Usuario, Comedor } = require('../models');

const incluirComedor = [{ model: Comedor, attributes: ['id', 'nombre', 'distrito'] }];

/**
 * POST /api/auth/login
 * @body { email, password }
 * @returns { token, usuario } | 401 si las credenciales no son válidas
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const usuario = await Usuario.scope('conPassword').findOne({
      where: { email: email.trim().toLowerCase() },
      include: incluirComedor,
    });
    // Mismo mensaje para usuario inexistente o contraseña errada: no revela qué correos existen
    if (!usuario || !usuario.activo || !(await usuario.verificarPassword(password))) {
      return res.status(401).json({ msg: 'Correo o contraseña incorrectos' });
    }
    const token = jwt.sign(
      { id: usuario.id, rol: usuario.rol, comedorId: usuario.comedorId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || '8h' },
    );
    res.json({ token, usuario });
  } catch (err) {
    next(err);
  }
};

/** GET /api/auth/perfil — datos del usuario autenticado. */
exports.perfil = async (req, res, next) => {
  try {
    const usuario = await Usuario.findByPk(req.user.id, { include: incluirComedor });
    res.json(usuario);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/auth/password
 * @body { actual, nueva }
 */
exports.cambiarPassword = async (req, res, next) => {
  try {
    const usuario = await Usuario.scope('conPassword').findByPk(req.user.id);
    if (!(await usuario.verificarPassword(req.body.actual))) {
      return res.status(400).json({ msg: 'La contraseña actual no es correcta' });
    }
    usuario.password = req.body.nueva;
    await usuario.save();
    res.json({ msg: 'Contraseña actualizada' });
  } catch (err) {
    next(err);
  }
};
