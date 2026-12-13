/**
 * Funciones auxiliares compartidas por los controladores.
 */

/** Crea un error con código HTTP para que lo procese el errorHandler. */
exports.httpError = (status, msg) => Object.assign(new Error(msg), { status });

/** Fecha de hoy (YYYY-MM-DD) en la zona horaria de Perú. */
exports.hoyLima = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

/** Suma (o resta) días a una fecha YYYY-MM-DD. */
exports.sumarDias = (iso, dias) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};

/** Primer y último día de un mes "YYYY-MM". */
exports.rangoMes = (mes) => {
  const [anio, m] = mes.split('-').map(Number);
  const fin = new Date(Date.UTC(anio, m, 0)).toISOString().slice(0, 10);
  return [`${mes}-01`, fin];
};

/** Normaliza un valor DATEONLY (string o Date) a YYYY-MM-DD. */
exports.isoFecha = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v);

/** Redondea cantidades para evitar errores de coma flotante. */
exports.redondear = (n) => Math.round(n * 1000) / 1000;

/**
 * Filtro por comedor para LECTURAS.
 * El ADMIN puede ver todo (o filtrar con ?comedorId); el resto solo ve su comedor.
 * El comedorId se toma del token, nunca del cliente (OWASP A01).
 */
exports.filtroComedor = (req) => {
  if (req.user.rol === 'ADMIN') {
    return req.query.comedorId ? { comedorId: Number(req.query.comedorId) } : {};
  }
  return { comedorId: req.user.comedorId };
};

/** comedorId para ESCRITURAS: siempre el del usuario autenticado. */
exports.comedorDelUsuario = (req) => {
  if (!req.user.comedorId) throw exports.httpError(400, 'Su usuario no tiene un comedor asignado');
  return req.user.comedorId;
};

/** Paginación a partir de ?page y ?limit. */
exports.paginacion = (req, limiteMax = 50) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(limiteMax, Math.max(1, parseInt(req.query.limit, 10) || 10));
  return { page, limit, offset: (page - 1) * limit };
};
