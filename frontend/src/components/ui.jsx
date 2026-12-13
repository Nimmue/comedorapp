/**
 * Componentes de interfaz reutilizables: Modal, Aviso, Confirmar,
 * Paginacion, Cargando, Vacio, Kpi y SelectorComedor.
 */
import { useEffect, useState } from 'react';
import api from '../services/api';

/** Ventana modal accesible (se cierra con Esc). */
export function Modal({ titulo, abierto, onCerrar, children }) {
  useEffect(() => {
    if (!abierto) return undefined;
    const tecla = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierto, onCerrar]);

  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center" onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label={titulo}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 sm:max-w-lg sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{titulo}</h2>
          <button onClick={onCerrar} className="rounded-lg px-2 text-2xl text-slate-500 hover:bg-slate-100" aria-label="Cerrar">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Mensaje de éxito o error. */
export function Aviso({ tipo = 'ok', children, onCerrar }) {
  if (!children) return null;
  const estilos = {
    ok: 'bg-green-50 text-green-800 border-green-300',
    error: 'bg-red-50 text-red-800 border-red-300',
    alerta: 'bg-amber-50 text-amber-800 border-amber-300',
  };
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`mb-3 flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-sm ${estilos[tipo]}`}>
      <span>{tipo === 'error' ? '⛔ ' : tipo === 'alerta' ? '⚠️ ' : '✅ '}{children}</span>
      {onCerrar && <button onClick={onCerrar} aria-label="Cerrar aviso" className="font-bold">×</button>}
    </div>
  );
}

/** Diálogo de confirmación para acciones delicadas. */
export function Confirmar({ abierto, titulo, mensaje, textoBoton = 'Confirmar', onConfirmar, onCerrar, peligro = true }) {
  const [enviando, setEnviando] = useState(false);
  const confirmar = async () => {
    setEnviando(true);
    try {
      await onConfirmar();
    } finally {
      setEnviando(false);
    }
  };
  return (
    <Modal titulo={titulo} abierto={abierto} onCerrar={onCerrar}>
      <p className="mb-5 text-slate-700">{mensaje}</p>
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-borde" onClick={onCerrar}>Cancelar</button>
        <button className={peligro ? 'btn-peligro' : 'btn-primario'} onClick={confirmar} disabled={enviando}>{textoBoton}</button>
      </div>
    </Modal>
  );
}

export function Paginacion({ page, pages, onCambiar }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-center gap-3">
      <button className="btn-borde px-3 py-2" disabled={page <= 1} onClick={() => onCambiar(page - 1)} aria-label="Página anterior">‹</button>
      <span className="text-sm">Página {page} de {pages}</span>
      <button className="btn-borde px-3 py-2" disabled={page >= pages} onClick={() => onCambiar(page + 1)} aria-label="Página siguiente">›</button>
    </div>
  );
}

export const Cargando = () => <p className="py-8 text-center text-slate-500" role="status">Cargando…</p>;

export const Vacio = ({ children }) => <p className="py-8 text-center text-slate-500">{children}</p>;

export function Kpi({ valor, texto, color = 'text-marca-700' }) {
  return (
    <div className="tarjeta">
      <p className={`text-3xl font-bold ${color}`}>{valor}</p>
      <p className="text-sm text-slate-500">{texto}</p>
    </div>
  );
}

/** Selector de comedor para la vista municipal (ADMIN). */
export function SelectorComedor({ valor, onCambiar, todos = true }) {
  const [comedores, setComedores] = useState([]);
  useEffect(() => {
    api.get('/comedores').then(({ data }) => setComedores(data)).catch(() => {});
  }, []);
  return (
    <label className="block">
      <span className="etiqueta">Comedor</span>
      <select className="campo" value={valor} onChange={(e) => onCambiar(e.target.value)}>
        {todos && <option value="">Todos los comedores</option>}
        {comedores.map((c) => <option key={c.id} value={c.id}>{c.nombre} ({c.distrito})</option>)}
      </select>
    </label>
  );
}
