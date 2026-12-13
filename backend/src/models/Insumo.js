/**
 * MODELO Insumo
 * Alimento que maneja un comedor (arroz, aceite, menestra...).
 * El stock solo cambia a través de movimientos (entradas y salidas),
 * lo que deja un historial auditable.
 */
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => sequelize.define('Insumo', {
  nombre: { type: DataTypes.STRING(80), allowNull: false, validate: { notEmpty: true } },
  unidad: { type: DataTypes.STRING(15), allowNull: false, defaultValue: 'kg' },
  stockActual: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  stockMinimo: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0, validate: { min: 0 } },
}, { tableName: 'insumos', underscored: true });
