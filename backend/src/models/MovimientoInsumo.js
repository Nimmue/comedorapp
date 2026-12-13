/**
 * MODELO MovimientoInsumo
 * Registro de cada entrada (alimentos recibidos) o salida (alimentos usados)
 * de un insumo. Guarda quién lo registró y, si corresponde, la ración asociada.
 */
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => sequelize.define('MovimientoInsumo', {
  tipo: { type: DataTypes.ENUM('ENTRADA', 'SALIDA'), allowNull: false },
  cantidad: { type: DataTypes.FLOAT, allowNull: false, validate: { min: 0.001 } },
  fecha: { type: DataTypes.DATEONLY, allowNull: false },
  fechaVencimiento: { type: DataTypes.DATEONLY }, // solo para entradas
  origen: { type: DataTypes.STRING(120) },        // ej.: "Municipalidad - PCA", "Ración 2026-12-07 ALMUERZO"
}, { tableName: 'movimientos_insumo', underscored: true });
