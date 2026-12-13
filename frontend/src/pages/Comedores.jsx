/**
 * VISTA de comedores (ADMIN): CRUD de los comedores de la provincia.
 */
import { useCallback, useEffect, useState } from 'react';
import api, { mensajeError } from '../services/api';
import { Aviso, Cargando, Confirmar, Modal, Vacio } from '../components/ui';
import { DISTRITOS } from '../utils/formato';

const VACIO = { nombre: '', distrito: 'Huancayo', direccion: '', presidenta: '', capacidadRaciones: 100, activo: true };

function FormComedor({ inicial, onGuardado, onCerrar }) {
  const [form, setForm] = useState(inicial || VACIO);
  const [error, setError] = useState('');
  const set = (c) => (e) => setForm({ ...form, [c]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { nombre, distrito, direccion, presidenta, capacidadRaciones, activo } = form;
      const datos = { nombre, distrito, direccion, presidenta, capacidadRaciones: Number(capacidadRaciones), activo };
      if (inicial) await api.put(`/comedores/${inicial.id}`, datos);
      else await api.post('/comedores', datos);
      onGuardado(inicial ? 'Comedor actualizado' : 'Comedor registrado');
    } catch (err) {
      setError(mensajeError(err));
    }
  };

  return (
    <form onSubmit={guardar} noValidate>
      <Aviso tipo="error">{error}</Aviso>
      <label className="block"><span className="etiqueta">Nombre del comedor</span>
        <input className="campo" value={form.nombre} onChange={set('nombre')} required /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="etiqueta">Distrito</span>
          <select className="campo" value={form.distrito} onChange={set('distrito')}>
            {DISTRITOS.map((d) => <option key={d}>{d}</option>)}
          </select></label>
        <label className="block"><span className="etiqueta">Capacidad (raciones)</span>
          <input className="campo" type="number" min="1" value={form.capacidadRaciones} onChange={set('capacidadRaciones')} /></label>
      </div>
      <label className="block"><span className="etiqueta">Dirección</span>
        <input className="campo" value={form.direccion || ''} onChange={set('direccion')} /></label>
      <label className="block"><span className="etiqueta">Presidenta</span>
        <input className="campo" value={form.presidenta || ''} onChange={set('presidenta')} /></label>
      {inicial && (
        <label className="mb-4 flex items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={form.activo} onChange={set('activo')} /> Comedor activo
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-borde" onClick={onCerrar}>Cancelar</button>
        <button className="btn-verde">Guardar</button>
      </div>
    </form>
  );
}

export default function Comedores() {
  const [lista, setLista] = useState(null);
  const [aviso, setAviso] = useState({ tipo: 'ok', texto: '' });
  const [form, setForm] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);

  const cargar = useCallback(() => {
    api.get('/comedores').then(({ data }) => setLista(data)).catch((err) => setAviso({ tipo: 'error', texto: mensajeError(err) }));
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const listo = (texto) => { setForm(null); setAviso({ tipo: 'ok', texto }); cargar(); };

  const eliminar = async () => {
    try {
      await api.delete(`/comedores/${aEliminar.id}`);
      listo('Comedor eliminado');
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeError(err) });
    }
    setAEliminar(null);
  };

  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">Comedores populares</h1>
      <Aviso tipo={aviso.tipo} onCerrar={() => setAviso({ ...aviso, texto: '' })}>{aviso.texto}</Aviso>
      <button className="btn-primario mb-3 w-full md:w-auto" onClick={() => setForm({})}>+ Nuevo comedor</button>

      {!lista ? <Cargando /> : lista.length === 0 ? <Vacio>No hay comedores registrados.</Vacio> : (
        <div className="grid gap-3 md:grid-cols-2">
          {lista.map((c) => (
            <article key={c.id} className={`tarjeta ${c.activo ? '' : 'opacity-60'}`}>
              <div className="flex justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{c.nombre}</h2>
                  <p className="text-sm text-slate-500">{c.distrito}{c.direccion ? ` · ${c.direccion}` : ''}</p>
                  <p className="text-sm text-slate-500">Presidenta: {c.presidenta || '—'}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-marca-700">{c.beneficiariosActivos}</p>
                  <p className="text-xs text-slate-500">beneficiarios</p>
                  {!c.activo && <span className="insignia bg-slate-200 text-slate-600">Inactivo</span>}
                </div>
              </div>
              <div className="mt-2 flex justify-end gap-1 text-sm font-bold">
                <button className="rounded-lg px-2 py-1 text-marca-600 hover:bg-marca-50" onClick={() => setForm(c)}>Editar</button>
                <button className="rounded-lg px-2 py-1 text-red-600 hover:bg-red-50" onClick={() => setAEliminar(c)}>Eliminar</button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal titulo={form?.id ? 'Editar comedor' : 'Nuevo comedor'} abierto={Boolean(form)} onCerrar={() => setForm(null)}>
        {form && <FormComedor inicial={form.id ? form : null} onGuardado={listo} onCerrar={() => setForm(null)} />}
      </Modal>
      <Confirmar abierto={Boolean(aEliminar)} titulo="Eliminar comedor" textoBoton="Eliminar"
        mensaje={`¿Eliminar "${aEliminar?.nombre}"? Si tiene datos registrados, deberá desactivarlo en su lugar.`}
        onConfirmar={eliminar} onCerrar={() => setAEliminar(null)} />
    </div>
  );
}
