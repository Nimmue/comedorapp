/**
 * MODELO Beneficiario
 * Persona inscrita en el padrón de un comedor.
 * El DNI es único en todo el sistema para evitar que una misma persona
 * figure en varios comedores (beneficiarios duplicados o "fantasma").
 */
const { DataTypes } = require('sequelize');

const GRUPOS = ['NINO', 'ADULTO_MAYOR', 'GESTANTE', 'DISCAPACIDAD', 'TBC', 'OTRO'];

module.exports = (sequelize) => {
  const Beneficiario = sequelize.define('Beneficiario', {
    dni: { type: DataTypes.STRING(8), allowNull: false, unique: true, validate: { is: /^[0-9]{8}$/ } },
    nombres: { type: DataTypes.STRING(120), allowNull: false, validate: { notEmpty: true } },
    fechaNacimiento: { type: DataTypes.DATEONLY },
    grupoVulnerable: { type: DataTypes.ENUM(...GRUPOS), defaultValue: 'OTRO' },
    consentimiento: { type: DataTypes.BOOLEAN, defaultValue: false }, // Ley 29733
    activo: { type: DataTypes.BOOLEAN, defaultValue: true },          // baja lógica
  }, { tableName: 'beneficiarios', underscored: true });

  Beneficiario.GRUPOS = GRUPOS;
  return Beneficiario;
};
