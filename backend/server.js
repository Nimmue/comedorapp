/**
 * Punto de entrada del servidor.
 * Carga variables de entorno, verifica la conexión a la base de datos,
 * sincroniza los modelos y levanta la API REST.
 */
require('dotenv').config();

if (!process.env.JWT_SECRET) {
  console.error('Falta la variable JWT_SECRET en el archivo .env');
  process.exit(1);
}

const app = require('./src/app');
const { sequelize } = require('./src/models');

const PORT = process.env.PORT || 4000;

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // crea las tablas que no existan
    app.listen(PORT, () => console.log(`API ComedorApp escuchando en http://localhost:${PORT}`));
  } catch (err) {
    console.error('No se pudo conectar a la base de datos:', err.message);
    process.exit(1);
  }
})();
