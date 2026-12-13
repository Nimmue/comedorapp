/**
 * Registro de modelos y sus relaciones (capa MODELO del patrón MVC).
 */
const sequelize = require('../config/db');

const Usuario = require('./Usuario')(sequelize);
const Comedor = require('./Comedor')(sequelize);
const Beneficiario = require('./Beneficiario')(sequelize);
const Insumo = require('./Insumo')(sequelize);
const MovimientoInsumo = require('./MovimientoInsumo')(sequelize);
const Racion = require('./Racion')(sequelize);

const fk = (name, allowNull = false) => ({ foreignKey: { name, allowNull } });

// Un comedor tiene usuarios, beneficiarios, insumos y raciones
Comedor.hasMany(Usuario, fk('comedorId', true));
Usuario.belongsTo(Comedor, fk('comedorId', true)); // el ADMIN no pertenece a un comedor

Comedor.hasMany(Beneficiario, fk('comedorId'));
Beneficiario.belongsTo(Comedor, fk('comedorId'));

Comedor.hasMany(Insumo, fk('comedorId'));
Insumo.belongsTo(Comedor, fk('comedorId'));

Comedor.hasMany(Racion, fk('comedorId'));
Racion.belongsTo(Comedor, fk('comedorId'));

// Movimientos: pertenecen a un insumo, los registra un usuario y pueden venir de una ración
Insumo.hasMany(MovimientoInsumo, { as: 'movimientos', ...fk('insumoId') });
MovimientoInsumo.belongsTo(Insumo, fk('insumoId'));

Usuario.hasMany(MovimientoInsumo, fk('usuarioId'));
MovimientoInsumo.belongsTo(Usuario, fk('usuarioId'));

Usuario.hasMany(Racion, fk('usuarioId'));
Racion.belongsTo(Usuario, fk('usuarioId'));

Racion.hasMany(MovimientoInsumo, { as: 'insumosUsados', ...fk('racionId', true) });
MovimientoInsumo.belongsTo(Racion, fk('racionId', true));

module.exports = { sequelize, Usuario, Comedor, Beneficiario, Insumo, MovimientoInsumo, Racion };
