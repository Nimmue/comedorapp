/**
 * MODELO Racion
 * Registro diario de las raciones servidas por un comedor en un turno.
 */
const { DataTypes } = require('sequelize');

const TURNOS = ['DESAYUNO', 'ALMUERZO', 'CENA'];

module.exports = (sequelize) => {
  const Racion = sequelize.define('Racion', {
    fecha: { type: DataTypes.DATEONLY, allowNull: false },
    turno: { type: DataTypes.ENUM(...TURNOS), allowNull: false, defaultValue: 'ALMUERZO' },
    cantidadServida: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 0 } },
    cantidadGratuita: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
    observaciones: { type: DataTypes.STRING(255) },
  }, { tableName: 'raciones', underscored: true });

  Racion.TURNOS = TURNOS;
  return Racion;
};
