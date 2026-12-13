/**
 * Definición de rutas de la API REST.
 * Cada ruta encadena: autenticación → autorización por rol → validación → controlador.
 */
const { Router } = require('express');
const { body, param } = require('express-validator');
const rateLimit = require('express-rate-limit');

const { verificarToken, permitir } = require('../middlewares/auth');
const validar = require('../middlewares/validar');
const auth = require('../controllers/authController');
const beneficiarios = require('../controllers/beneficiarioController');
const insumos = require('../controllers/insumoController');
const raciones = require('../controllers/racionController');
const comedores = require('../controllers/comedorController');
const usuarios = require('../controllers/usuarioController');
const reportes = require('../controllers/reporteController');
const { Beneficiario, Racion, Usuario } = require('../models');

const router = Router();

// Límite de intentos de inicio de sesión: 5 fallidos cada 15 minutos (OWASP A07)
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { msg: 'Demasiados intentos fallidos. Espere 15 minutos e inténtelo de nuevo.' },
});

const id = param('id').isInt({ min: 1 }).withMessage('Identificador inválido');
const fecha = (campo) => body(campo).optional({ values: 'falsy' }).isISO8601().withMessage('Fecha inválida');
const password = (campo) => body(campo).isLength({ min: 8, max: 100 }).withMessage('La contraseña debe tener al menos 8 caracteres');

// ---------------- Autenticación ----------------
router.post('/auth/login', limiteLogin,
  body('email').trim().isEmail().withMessage('Correo inválido'),
  body('password').notEmpty().withMessage('Ingrese su contraseña'),
  validar, auth.login);
router.get('/auth/perfil', verificarToken, auth.perfil);
router.put('/auth/password', verificarToken,
  body('actual').notEmpty().withMessage('Ingrese su contraseña actual'), password('nueva'), validar, auth.cambiarPassword);

// A partir de aquí todas las rutas requieren sesión
router.use(verificarToken);

// ---------------- Beneficiarios ----------------
const reglasBeneficiario = (opcional = false) => {
  const o = (r) => (opcional ? r.optional() : r);
  return [
    o(body('dni')).trim().matches(/^[0-9]{8}$/).withMessage('El DNI debe tener 8 dígitos'),
    o(body('nombres')).trim().isLength({ min: 3, max: 120 }).withMessage('Ingrese los nombres completos'),
    o(body('grupoVulnerable')).isIn(Beneficiario.GRUPOS).withMessage('Grupo vulnerable inválido'),
    fecha('fechaNacimiento'),
    body('activo').optional().isBoolean().toBoolean(),
  ];
};
router.get('/beneficiarios', beneficiarios.listar);
router.get('/beneficiarios/:id', id, validar, beneficiarios.obtener);
router.post('/beneficiarios', permitir('PRESIDENTA'), ...reglasBeneficiario(),
  body('consentimiento').custom((v) => v === true || v === 'true')
    .withMessage('Debe registrar el consentimiento del beneficiario para el uso de sus datos').toBoolean(),
  validar, beneficiarios.crear);
router.put('/beneficiarios/:id', permitir('PRESIDENTA'), id, ...reglasBeneficiario(true),
  body('consentimiento').optional().isBoolean().toBoolean(), validar, beneficiarios.actualizar);
router.delete('/beneficiarios/:id', permitir('PRESIDENTA'), id, validar, beneficiarios.eliminar);

// ---------------- Insumos ----------------
const reglasInsumo = (opcional = false) => {
  const o = (r) => (opcional ? r.optional() : r);
  return [
    o(body('nombre')).trim().isLength({ min: 2, max: 80 }).withMessage('Ingrese el nombre del insumo'),
    o(body('unidad')).trim().isLength({ min: 1, max: 15 }).withMessage('Ingrese la unidad'),
    body('stockMinimo').optional().isFloat({ min: 0 }).withMessage('El stock mínimo no puede ser negativo').toFloat(),
  ];
};
router.get('/insumos', insumos.listar);
router.post('/insumos', permitir('PRESIDENTA'), ...reglasInsumo(),
  body('stockInicial').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Stock inicial inválido').toFloat(),
  fecha('fechaVencimiento'), validar, insumos.crear);
router.put('/insumos/:id', permitir('PRESIDENTA'), id, ...reglasInsumo(true), validar, insumos.actualizar);
router.delete('/insumos/:id', permitir('PRESIDENTA'), id, validar, insumos.eliminar);
router.get('/insumos/:id/movimientos', id, validar, insumos.movimientos);
router.post('/insumos/:id/movimientos', permitir('PRESIDENTA', 'SOCIA'), id,
  body('tipo').isIn(['ENTRADA', 'SALIDA']).withMessage('Tipo de movimiento inválido'),
  body('cantidad').isFloat({ gt: 0 }).withMessage('La cantidad debe ser mayor que cero').toFloat(),
  fecha('fechaVencimiento'),
  body('origen').optional().trim().isLength({ max: 120 }),
  validar, insumos.registrarMovimiento);

// ---------------- Raciones ----------------
router.get('/raciones', raciones.listar);
router.post('/raciones', permitir('PRESIDENTA', 'SOCIA'),
  fecha('fecha'),
  body('turno').optional().isIn(Racion.TURNOS).withMessage('Turno inválido'),
  body('cantidadServida').isInt({ min: 0, max: 5000 }).withMessage('Ingrese las raciones servidas').toInt(),
  body('cantidadGratuita').optional().isInt({ min: 0, max: 5000 }).withMessage('Cantidad gratuita inválida').toInt(),
  body('observaciones').optional().trim().isLength({ max: 255 }),
  body('insumos').optional().isArray({ max: 30 }),
  body('insumos.*.insumoId').isInt({ min: 1 }).withMessage('Insumo inválido').toInt(),
  body('insumos.*.cantidad').isFloat({ min: 0 }).withMessage('Cantidad de insumo inválida').toFloat(),
  validar, raciones.crear);
router.put('/raciones/:id', permitir('PRESIDENTA'), id,
  body('cantidadServida').optional().isInt({ min: 0, max: 5000 }).toInt(),
  body('cantidadGratuita').optional().isInt({ min: 0, max: 5000 }).toInt(),
  body('observaciones').optional().trim().isLength({ max: 255 }),
  validar, raciones.actualizar);
router.delete('/raciones/:id', permitir('PRESIDENTA'), id, validar, raciones.eliminar);

// ---------------- Reportes ----------------
router.get('/reportes/resumen', reportes.resumen);
router.get('/reportes/mensual', permitir('ADMIN', 'PRESIDENTA'), reportes.mensual);

// ---------------- Comedores (municipalidad) ----------------
const reglasComedor = (opcional = false) => {
  const o = (r) => (opcional ? r.optional() : r);
  return [
    o(body('nombre')).trim().isLength({ min: 3, max: 120 }).withMessage('Ingrese el nombre del comedor'),
    o(body('distrito')).trim().isLength({ min: 3, max: 60 }).withMessage('Ingrese el distrito'),
    body('direccion').optional().trim().isLength({ max: 160 }),
    body('presidenta').optional().trim().isLength({ max: 120 }),
    body('capacidadRaciones').optional().isInt({ min: 1, max: 5000 }).withMessage('Capacidad inválida').toInt(),
    body('activo').optional().isBoolean().toBoolean(),
  ];
};
router.get('/comedores', permitir('ADMIN'), comedores.listar);
router.get('/comedores/:id', permitir('ADMIN'), id, validar, comedores.obtener);
router.post('/comedores', permitir('ADMIN'), ...reglasComedor(), validar, comedores.crear);
router.put('/comedores/:id', permitir('ADMIN'), id, ...reglasComedor(true), validar, comedores.actualizar);
router.delete('/comedores/:id', permitir('ADMIN'), id, validar, comedores.eliminar);

// ---------------- Usuarios (municipalidad) ----------------
router.get('/usuarios', permitir('ADMIN'), usuarios.listar);
router.post('/usuarios', permitir('ADMIN'),
  body('nombre').trim().isLength({ min: 3, max: 120 }).withMessage('Ingrese el nombre'),
  body('email').trim().isEmail().withMessage('Correo inválido'),
  password('password'),
  body('rol').isIn(Usuario.ROLES).withMessage('Rol inválido'),
  body('comedorId').optional({ values: 'falsy' }).isInt({ min: 1 }).toInt(),
  validar, usuarios.crear);
router.put('/usuarios/:id', permitir('ADMIN'), id,
  body('nombre').optional().trim().isLength({ min: 3, max: 120 }),
  body('email').optional().trim().isEmail().withMessage('Correo inválido'),
  body('password').optional({ values: 'falsy' }).isLength({ min: 8, max: 100 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
  body('rol').optional().isIn(Usuario.ROLES).withMessage('Rol inválido'),
  body('comedorId').optional({ values: 'null' }).isInt({ min: 1 }).toInt(),
  body('activo').optional().isBoolean().toBoolean(),
  validar, usuarios.actualizar);
router.delete('/usuarios/:id', permitir('ADMIN'), id, validar, usuarios.eliminar);

module.exports = router;
