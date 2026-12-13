/**
 * MODELO Usuario
 * Persona que inicia sesión en el sistema. Su rol define qué puede hacer:
 *  - ADMIN: personal de la municipalidad (gestiona comedores y usuarios).
 *  - PRESIDENTA: directiva de un comedor (gestiona padrón, insumos y raciones).
 *  - SOCIA: integrante del comedor (registra raciones y movimientos de insumos).
 * La contraseña nunca se guarda en texto plano: se cifra con bcrypt.
 */
const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

const ROLES = ['ADMIN', 'PRESIDENTA', 'SOCIA'];

module.exports = (sequelize) => {
  const Usuario = sequelize.define('Usuario', {
    nombre: { type: DataTypes.STRING(120), allowNull: false, validate: { notEmpty: true } },
    email: { type: DataTypes.STRING(120), allowNull: false, unique: true, validate: { isEmail: true } },
    passwordHash: { type: DataTypes.STRING(100), allowNull: false },
    // Campo virtual: no existe en la BD, solo sirve para recibir la contraseña en texto plano
    password: { type: DataTypes.VIRTUAL, validate: { len: [8, 100] } },
    rol: { type: DataTypes.ENUM(...ROLES), allowNull: false },
    activo: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, {
    tableName: 'usuarios',
    underscored: true,
    defaultScope: { attributes: { exclude: ['passwordHash'] } },
    scopes: { conPassword: {} },
    hooks: {
      // Cifra la contraseña antes de validar y guardar (OWASP A02)
      beforeValidate: async (usuario) => {
        if (usuario.password) usuario.passwordHash = await bcrypt.hash(usuario.password, 10);
        if (usuario.email) usuario.email = usuario.email.trim().toLowerCase();
      },
    },
  });

  /** Compara una contraseña en texto plano con el hash almacenado. */
  Usuario.prototype.verificarPassword = function (password) {
    return bcrypt.compare(password, this.passwordHash);
  };

  /** Nunca enviar el hash ni la contraseña al cliente. */
  Usuario.prototype.toJSON = function () {
    const valores = { ...this.get() };
    delete valores.passwordHash;
    delete valores.password;
    return valores;
  };

  Usuario.ROLES = ROLES;
  return Usuario;
};
