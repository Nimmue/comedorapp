/**
 * VISTA de raciones: registro diario (con descuento automático de insumos)
 * e historial. La presidenta puede eliminar un registro equivocado.
 */
import { useCallback, useEffect, useState } from 'react';
import api, { mensajeError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Aviso, Cargando, Confirmar, Paginacion, Vacio } from '../components/ui';
import { TURNOS, fechaCorta, hoy, num } from '../utils/formato';

const formInicial = () => ({ fecha: hoy(), turno: 'ALMUERZO', cantidadServida: '', cantidadGratuita: '', observaciones: '' });

export default function Raciones() {
  const { usuario } = useAuth();
  const [form, setForm] = useState(formInicial);
  const [insumos, setInsumos] = useState([]);
  const [usados, setUsados] = useState({});
  const [historial, setHistorial] = useState(null);
  const [page, setPage] = useState(1);
  const [aviso, setAviso] = useState({ tipo: 'ok', texto: '' });
  const [enviando, setEnviando] = useState(false);
  const [aEliminar, setAEliminar] = useState(null);

  const cargarInsumos = () => api.get('/insumos').then(({ data }) => setInsumos(data)).catch(() => {});
  const cargarHistorial = useCallback(() => {
    api.get('/raciones', { params: { page, limit: 7 } }).then(({ data }) => setHistorial(data))
      .catch((err) => setAviso({ tipo: 'error', texto: mensajeError(err) }));
  }, [page]);

  useEffect(() => { cargarInsumos(); }, []);
  useEffect(() => { cargarHistorial(); }, [cargarHistorial]);

  const set = (c) => (e) => setForm({ ...form, [c]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setAviso({ tipo: 'ok', texto: '' });
    try {
      await api.post('/raciones', {
        ...form,
        cantidadServida: Number(form.cantidadServida),
        cantidadGratuita: Number(form.cantidadGratuita) || 0,
        observaciones: form.observaciones || undefined,
        insumos: Object.entries(usados).filter(([, c]) => Number(c) > 0)
          .map(([insumoId, cantidad]) => ({ insumoId: Number(insumoId), cantidad: Number(cantidad) })),
      });
      setAviso({ tipo: 'ok', texto: `Se registraron ${form.cantidadServida} raciones. Los insumos se descontaron del stock.` });
      setForm(formInicial());
      setUsados({});
      setPage(1);
      cargarHistorial();
      cargarInsumos();
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeError(err) });
    } finally {
      setEnviando(false);
    }
  };

  const eliminar = async () => {
    try {
      await api.delete(`/raciones/${aEliminar.id}`);
      setAviso({ tipo: 'ok', texto: 'Registro eliminado. Los insumos se devolvieron al stock.' });
      cargarHistorial();
      cargarInsumos();
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeError(err) });
    }
    setAEliminar(null);
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 md:items-start">
      <section>
        <h1 className="mb-3 text-2xl font-bold">Registrar raciones</h1>
        <Aviso tipo={aviso.tipo} onCerrar={() => setAviso({ ...aviso, texto: '' })}>{aviso.texto}</Aviso>
        <form onSubmit={guardar} className="tarjeta" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="etiqueta">Fecha</span>
              <input className="campo" type="date" max={hoy()} value={form.fecha} onChange={set('fecha')} /></label>
            <label className="block"><span className="etiqueta">Turno</span>
              <select className="campo" value={form.turno} onChange={set('turno')}>
                {Object.entries(TURNOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></label>
          </div>
          <label className="block"><span className="etiqueta">Raciones servidas</span>
            <input className="campo text-xl" type="number" min="0" inputMode="numeric" value={form.cantidadServida} onChange={set('cantidadServida')} required /></label>
          <label className="block"><span className="etiqueta">Raciones gratuitas (casos sociales)</span>
            <input className="campo" type="number" min="0" inputMode="numeric" value={form.cantidadGratuita} onChange={set('cantidadGratuita')} /></label>

          <fieldset className="mb-3">
            <legend className="etiqueta mb-1">Insumos usados (opcional)</legend>
            {insumos.length === 0 && <p className="text-sm text-slate-500">No hay insumos registrados.</p>}
            {insumos.map((i) => (
              <label key={i.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-1.5">
                <span className="text-sm">{i.nombre} <span className="text-xs text-slate-400">(hay {num(i.stockActual)} {i.unidad})</span></span>
                <span className="flex items-center gap-1">
                  <input type="number" min="0" step="0.1" inputMode="decimal" aria-label={`Cantidad de ${i.nombre}`}
                    className="w-20 rounded-lg border-2 border-slate-300 px-2 py-1.5 text-right focus:border-marca-600 focus:outline-none"
                    value={usados[i.id] || ''} onChange={(e) => setUsados({ ...usados, [i.id]: e.target.value })} />
                  <span className="w-8 text-xs text-slate-500">{i.unidad}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <label className="block"><span className="etiqueta">Observaciones (opcional)</span>
            <input className="campo" value={form.observaciones} onChange={set('observaciones')} /></label>

          <button className="btn-verde w-full" disabled={enviando || form.cantidadServida === ''}>
            {enviando ? 'Guardando…' : '✓ Guardar'}
          </button>
        </form>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold md:mt-1">Historial</h2>
        {!historial ? <Cargando /> : historial.data.length === 0 ? <Vacio>Aún no hay raciones registradas.</Vacio> : (
          <ul className="space-y-2">
            {historial.data.map((r) => (
              <li key={r.id} className="tarjeta py-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{fechaCorta(r.fecha)} · {TURNOS[r.turno]}</p>
                    <p className="text-xs text-slate-500">Registró: {r.Usuario?.nombre}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-marca-700">{r.cantidadServida}</p>
                    <p className="text-xs text-slate-500">{r.cantidadGratuita} gratuitas</p>
                  </div>
                </div>
                {r.insumosUsados?.length > 0 && (
                  <p className="mt-1 text-xs text-slate-600">
                    {r.insumosUsados.map((m) => `${m.Insumo?.nombre} ${num(m.cantidad)} ${m.Insumo?.unidad}`).join(' · ')}
                  </p>
                )}
                {r.observaciones && <p className="mt-1 text-xs italic text-slate-500">{r.observaciones}</p>}
                {usuario.rol === 'PRESIDENTA' && (
                  <div className="text-right">
                    <button className="rounded-lg px-2 py-1 text-sm font-bold text-red-600 hover:bg-red-50" onClick={() => setAEliminar(r)}>Eliminar</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {historial && <Paginacion page={historial.page} pages={historial.pages} onCambiar={setPage} />}
      </section>

      <Confirmar abierto={Boolean(aEliminar)} titulo="Eliminar registro" textoBoton="Eliminar"
        mensaje={`¿Eliminar las raciones del ${fechaCorta(aEliminar?.fecha)}? Los insumos usados se devolverán al stock.`}
        onConfirmar={eliminar} onCerrar={() => setAEliminar(null)} />
    </div>
  );
}
