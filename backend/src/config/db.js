/**
 * Conexión a la base de datos con Sequelize.
 * Por defecto usa MySQL; con DB_DIALECT=sqlite se puede probar el sistema
 * sin instalar un servidor de base de datos.
 */
const { Sequelize } = require('sequelize');

const dialect = process.env.DB_DIALECT || 'mysql';

const sequelize = dialect === 'sqlite'
  ? new Sequelize({
      dialect: 'sqlite',
      storage: process.env.DB_STORAGE || './comedorapp.sqlite',
      logging: false,
    })
  : new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      dialect: 'mysql',
      logging: false,
      timezone: '-05:00', // hora de Perú
    });

module.exports = sequelize;
