# 🍲 ComedorApp

**Sistema de gestión para comedores populares de Huancayo**
Proyecto del curso Programación Web – Universidad Continental
Autor: Luis Fernando Huamán Rodríguez

ComedorApp digitaliza la gestión diaria de los comedores populares: el padrón de beneficiarios, el control de insumos con alertas de stock y vencimiento, el registro de raciones y el reporte mensual para la municipalidad.

---

## Tecnologías

| Capa | Tecnología |
|---|---|
| Vista (frontend) | React 18, Vite, React Router, Tailwind CSS, Axios |
| Controlador (backend) | Node.js, Express |
| Modelo | Sequelize ORM + MySQL 8 (o SQLite para pruebas) |
| Seguridad | JWT, bcrypt, helmet, CORS, express-rate-limit, express-validator |

## Arquitectura MVC

```
comedorapp/
├── backend/
│   ├── server.js              # punto de entrada
│   └── src/
│       ├── app.js             # configuración de Express y seguridad
│       ├── config/db.js       # conexión a la base de datos
│       ├── models/            # MODELO: Usuario, Comedor, Beneficiario, Insumo, MovimientoInsumo, Racion
│       ├── controllers/       # CONTROLADOR: lógica de negocio
│       ├── routes/index.js    # endpoints REST + validaciones
│       ├── middlewares/       # auth (JWT y roles), validación, manejo de errores
│       ├── services/          # cálculo de alertas de insumos
│       ├── utils/helpers.js   # funciones auxiliares
│       └── seed.js            # datos de prueba
└── frontend/
    └── src/
        ├── pages/             # VISTA: Login, Panel, Beneficiarios, Insumos, Raciones, Reportes, Comedores, Usuarios, Perfil
        ├── components/        # Layout, RutaProtegida, componentes de interfaz
        ├── context/           # AuthContext (sesión)
        ├── services/api.js    # cliente Axios con token JWT
        └── utils/formato.js   # etiquetas y formatos
```

## Requisitos

- **Node.js 18 o superior** (https://nodejs.org)
- **MySQL 8** (por ejemplo con XAMPP o MySQL Workbench). Si no tienes MySQL, puedes usar SQLite (ver paso 2).

## Instalación y ejecución

### 1. Crear la base de datos (MySQL)

```sql
CREATE DATABASE comedorapp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # en Windows: copy .env.example .env
```

Abre `.env` y coloca tu usuario y contraseña de MySQL en `DB_USER` y `DB_PASSWORD`, y una clave larga en `JWT_SECRET`.

> **Sin MySQL:** en `.env` cambia `DB_DIALECT=mysql` por `DB_DIALECT=sqlite` y listo. La base de datos se guarda en el archivo `comedorapp.sqlite`.

```bash
npm run seed     # crea las tablas y carga datos de prueba (¡borra los datos existentes!)
npm run dev      # inicia la API en http://localhost:4000
```

### 3. Frontend (en otra terminal)

```bash
cd frontend
npm install
npm run dev      # abre http://localhost:5173
```

## Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Presidenta (Comedor Virgen de Cocharcas, Chilca) | presidenta@comedorapp.pe | Comedor2026! |
| Socia (mismo comedor) | socia@comedorapp.pe | Comedor2026! |
| Presidenta (Comedor Santa Rosa de Lima, El Tambo) | tambo@comedorapp.pe | Comedor2026! |
| Administrador municipal | admin@comedorapp.pe | Admin2026! |

En modo desarrollo, la pantalla de inicio de sesión muestra estas cuentas para llenarlas con un clic.

## Funcionalidades y permisos

| Módulo | Qué hace | Quién |
|---|---|---|
| Autenticación | Inicio y cierre de sesión, cambio de contraseña, sesión de 8 h | Todos |
| Panel | Raciones del día, beneficiarios activos, alertas, gráfico de 7 días | Todos (la municipalidad ve el resumen por comedor) |
| Beneficiarios | CRUD del padrón, DNI único, consentimiento obligatorio, baja lógica, búsqueda y filtros | Presidenta (la socia y la municipalidad solo consultan) |
| Insumos | CRUD, entradas y salidas, historial, alertas de stock bajo y de vencimiento a 7 días | Presidenta; la socia registra entradas y salidas |
| Raciones | Registro diario con descuento automático de insumos; al eliminar se devuelve el stock | Presidenta y socia (solo la presidenta elimina) |
| Reportes | Reporte mensual imprimible o en PDF | Presidenta y municipalidad |
| Comedores | CRUD de comedores | Municipalidad |
| Usuarios | Crear cuentas, asignar rol y comedor, desactivar | Municipalidad |

## Seguridad aplicada (OWASP Top 10)

- **Control de acceso (A01):** middleware `permitir(rol)` en cada ruta; el `comedorId` se toma del token, así una presidenta no puede ver ni modificar datos de otro comedor.
- **Criptografía (A02):** contraseñas cifradas con bcrypt; secretos en `.env`, fuera del repositorio.
- **Inyección (A03):** consultas parametrizadas con Sequelize y validación de entradas con express-validator. React escapa el contenido que muestra.
- **Configuración (A05):** helmet (cabeceras seguras), CORS restringido, límite de 100 KB por petición, errores 500 sin detalles internos.
- **Autenticación (A07):** JWT con expiración y bloqueo temporal tras 5 intentos fallidos en 15 minutos.
- **Trazabilidad (A09):** cada movimiento y ración guarda quién lo registró y cuándo.

## API REST (resumen)

| Método | Ruta | Descripción |
|---|---|---|
| POST | /api/auth/login | Iniciar sesión |
| GET | /api/auth/perfil | Datos del usuario |
| PUT | /api/auth/password | Cambiar contraseña |
| GET/POST | /api/beneficiarios | Listar (q, grupo, estado, page) / crear |
| GET/PUT/DELETE | /api/beneficiarios/:id | Ver / editar / dar de baja |
| GET/POST | /api/insumos | Listar con alertas / crear |
| PUT/DELETE | /api/insumos/:id | Editar / eliminar |
| GET/POST | /api/insumos/:id/movimientos | Historial / registrar entrada o salida |
| GET/POST | /api/raciones | Listar / registrar con insumos usados |
| PUT/DELETE | /api/raciones/:id | Corregir / eliminar y devolver stock |
| GET | /api/reportes/resumen | Panel del día |
| GET | /api/reportes/mensual?mes=YYYY-MM | Reporte mensual |
| CRUD | /api/comedores, /api/usuarios | Gestión municipal |

## Producción

```bash
cd frontend && npm run build   # genera frontend/dist
```

Publica `frontend/dist` en Netlify o Vercel con la variable `VITE_API_URL=https://tu-api.com/api`, y el backend en Render o Railway con las variables del `.env` (`NODE_ENV=production`, `CORS_ORIGIN` con el dominio del frontend).

## Licencia

MIT. Ver [LICENSE](LICENSE). Las librerías de terceros conservan sus propias licencias (MIT; MySQL Community Server: GPL v2).
