/**
 * Manejador central de errores.
 * Traduce errores conocidos a respuestas claras y oculta los detalles
 * internos en los errores 500 para no exponer información sensible.
 */
module.exports = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ msg: 'Ya existe un registro con esos datos' });
  }
  if (err.name === 'SequelizeValidationError') {
    const errores = err.errors.map((e) => ({ campo: e.path, msg: e.message }));
    return res.status(400).json({ msg: 'Datos inválidos', errores });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({ msg: 'El registro está relacionado con otros datos' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ msg: 'JSON mal formado' });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ msg: status === 500 ? 'Error interno del servidor' : err.message });
};
