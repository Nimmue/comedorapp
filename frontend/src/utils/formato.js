/**
 * Etiquetas y funciones de formato reutilizables.
 */
export const GRUPOS = {
  NINO: 'Niño/a',
  ADULTO_MAYOR: 'Adulto mayor',
  GESTANTE: 'Gestante',
  DISCAPACIDAD: 'Discapacidad',
  TBC: 'Paciente TBC',
  OTRO: 'Otro',
};

export const TURNOS = { DESAYUNO: 'Desayuno', ALMUERZO: 'Almuerzo', CENA: 'Cena' };

export const ROLES = { ADMIN: 'Administrador municipal', PRESIDENTA: 'Presidenta', SOCIA: 'Socia' };

export const UNIDADES = ['kg', 'g', 'L', 'und', 'lata', 'bolsa', 'saco'];

export const DISTRITOS = [
  'Huancayo', 'El Tambo', 'Chilca', 'Pilcomayo', 'Sapallanga', 'Huancán', 'Huayucachi', 'Viques',
  'Sicaya', 'San Agustín de Cajas', 'Quilcas', 'Hualhuas', 'San Jerónimo de Tunán', 'Pucará',
  'Santo Domingo de Acobamba', 'Pariahuanca', 'Otro',
];

/** Fecha de hoy (YYYY-MM-DD) en hora de Perú. */
export const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

/** "2026-12-07" → "lunes 7 de diciembre" */
export const fechaLarga = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });

/** Primera letra en mayúscula. */
export const capitalizar = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

/** "2026-12-07" → "07/12/2026" */
export const fechaCorta = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');

/** "2026-12" → "diciembre de 2026" */
export const nombreMes = (mes) =>
  new Date(`${mes}-15T12:00:00`).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });

/** Oculta parte del DNI en los listados (protección de datos). */
export const ocultarDni = (dni) => `${dni.slice(0, 4)}••••`;

/** Número con separador de miles. */
export const num = (n) => Number(n || 0).toLocaleString('es-PE', { maximumFractionDigits: 2 });
