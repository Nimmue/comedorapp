/**
 * MODELO Comedor
 * Comedor popular registrado en el Programa de Complementación Alimentaria.
 */
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => sequelize.define('Comedor', {
  nombre: { type: DataTypes.STRING(120), allowNull: false, validate: { notEmpty: true } },
  distrito: { type: DataTypes.STRING(60), allowNull: false },
  direccion: { type: DataTypes.STRING(160) },
  presidenta: { type: DataTypes.STRING(120) }, // nombre de la presidenta registrada
  capacidadRaciones: { type: DataTypes.INTEGER, defaultValue: 100, validate: { min: 1 } },
  activo: { type: DataTypes.BOOLEAN, defaultValue: true },
}, { tableName: 'comedores', underscored: true });
