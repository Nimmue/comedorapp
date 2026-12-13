/**
 * Configuración de la aplicación Express.
 * Aquí se registran los middlewares de seguridad (helmet, CORS, límite de tamaño),
 * las rutas de la API y el manejador central de errores.
 */
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.disable('x-powered-by');
app.use(helmet()); // cabeceras HTTP seguras (OWASP A05)
app.use(cors({ origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',') }));
app.use(express.json({ limit: '100kb' })); // evita cuerpos de petición excesivos

app.get('/api/salud', (req, res) => res.json({ ok: true, servicio: 'ComedorApp API' }));
app.use('/api', routes);

app.use((req, res) => res.status(404).json({ msg: 'Recurso no encontrado' }));
app.use(errorHandler);

module.exports = app;
