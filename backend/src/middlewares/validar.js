/**
 * Revisa el resultado de las reglas de express-validator y responde 400
 * con el primer mensaje de error si los datos no son válidos (OWASP A03).
 */
const { validationResult } = require('express-validator');

module.exports = (req, res, next) => {
  const resultado = validationResult(req);
  if (resultado.isEmpty()) return next();
  const errores = resultado.array().map((e) => ({ campo: e.path, msg: e.msg }));
  res.status(400).json({ msg: errores[0].msg, errores });
};
