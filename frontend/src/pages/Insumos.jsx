/**
 * VISTA de insumos: stock con alertas, registro de entradas/salidas,
 * historial de movimientos y CRUD (la presidenta crea, edita y elimina).
 */
import { useCallback, useEffect, useState } from 'react';
import api, { mensajeError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Aviso, Cargando, Confirmar, Modal, Vacio } from '../components/ui';
import { UNIDADES, fechaCorta, num } from '../utils/formato';

function Estado({ i }) {
  if (i.porVencer) return <span className="insignia bg-red-100 text-red-700">Por vencer</span>;
  if (i.stockBajo) return <span className="insignia bg-amber-100 text-amber-800">Stock bajo</span>;
  return <span className="insignia bg-green-100 text-green-800">Suficiente</span>;
}

function FormInsumo({ inicial, onGuardado, onCerrar }) {
  const editando = Boolean(inicial);
  const [form, setForm] = useState(inicial
    ? { nombre: inicial.nombre, unidad: inicial.unidad, stockMinimo: inicial.stockMinimo }
    : { nombre: '', unidad: 'kg', stockMinimo: '', stockInicial: '', fechaVencimiento: '' });
  const [error, setError] = useState('');
  const set = (c) => (e) => setForm({ ...form, [c]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const datos = { ...form, stockMinimo: Number(form.stockMinimo) || 0 };
      if (!editando) datos.stockInicial = Number(form.stockInicial) || 0;
      if (editando) await api.put(`/insumos/${inicial.id}`, datos);
      else await api.post('/insumos', datos);
      onGuardado(editando ? 'Insumo actualizado' : 'Insumo registrado');
    } catch (err) {
      setError(mensajeError(err));
    }
  };

  return (
    <form onSubmit={guardar} noValidate>
      <Aviso tipo="error">{error}</Aviso>
      <label className="block"><span className="etiqueta">Nombre del insumo</span>
        <input className="campo" value={form.nombre} onChange={set('nombre')} placeholder="Ej.: Arroz" required /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="etiqueta">Unidad</span>
          <select className="campo" value={form.unidad} onChange={set('unidad')}>
            {UNIDADES.map((u) => <option key={u}>{u}</option>)}
          </select></label>
        <label className="block"><span className="etiqueta">Stock mínimo</span>
          <input className="campo" type="number" min="0" step="0.1" inputMode="decimal" value={form.stockMinimo} onChange={set('stockMinimo')} /></label>
      </div>
      {!editando && (
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="etiqueta">Stock inicial</span>
            <input className="campo" type="number" min="0" step="0.1" inputMode="decimal" value={form.stockInicial} onChange={set('stockInicial')} /></label>
          <label className="block"><span className="etiqueta">Vence el</span>
            <input className="campo" type="date" value={form.fechaVencimiento} onChange={set('fechaVencimiento')} /></label>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-borde" onClick={onCerrar}>Cancelar</button>
        <button className="btn-verde">Guardar</button>
      </div>
    </form>
  );
}

function FormMovimiento({ insumo, tipo, onGuardado, onCerrar }) {
  const [form, setForm] = useState({ cantidad: '', fechaVencimiento: '', origen: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const entrada = tipo === 'ENTRADA';

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await api.post(`/insumos/${insumo.id}/movimientos`, {
        tipo, cantidad: Number(form.cantidad), origen: form.origen || undefined,
        fechaVencimiento: entrada ? form.fechaVencimiento || undefined : undefined,
      });
      onGuardado(`${entrada ? 'Entrada' : 'Salida'} de ${form.cantidad} ${insumo.unidad} de ${insumo.nombre} registrada`);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} noValidate>
      <Aviso tipo="error">{error}</Aviso>
      <p className="mb-3 text-sm text-slate-600">Stock actual: <b>{num(insumo.stockActual)} {insumo.unidad}</b></p>
      <label className="block"><span className="etiqueta">Cantidad ({insumo.unidad})</span>
        <input className="campo text-xl" type="number" min="0" step="0.1" inputMode="decimal" autoFocus
          value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })} required /></label>
      {entrada && (
        <label className="block"><span className="etiqueta">Fecha de vencimiento</span>
          <input className="campo" type="date" value={form.fechaVencimiento} onChange={(e) => setForm({ ...form, fechaVencimiento: e.target.value })} /></label>
      )}
      <label className="block"><span className="etiqueta">{entrada ? 'Procedencia' : 'Motivo'} (opcional)</span>
        <input className="campo" value={form.origen} placeholder={entrada ? 'Entrega municipal' : 'Ej.: producto en mal estado'}
          onChange={(e) => setForm({ ...form, origen: e.target.value })} /></label>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-borde" onClick={onCerrar}>Cancelar</button>
        <button className={entrada ? 'btn-verde' : 'btn-primario'} disabled={enviando || !(Number(form.cantidad) > 0)}>Guardar</button>
      </div>
    </form>
  );
}

function Historial({ insumo }) {
  const [movs, setMovs] = useState(null);
  useEffect(() => {
    api.get(`/insumos/${insumo.id}/movimientos`).then(({ data }) => setMovs(data.movimientos)).catch(() => setMovs([]));
  }, [insumo.id]);
  if (!movs) return <Cargando />;
  if (!movs.length) return <Vacio>Sin movimientos.</Vacio>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {movs.map((m) => (
        <li key={m.id} className="flex justify-between gap-3 py-2">
          <div>
            <p className="font-bold">{m.origen}</p>
            <p className="text-xs text-slate-500">{fechaCorta(m.fecha)} · {m.Usuario?.nombre}{m.fechaVencimiento ? ` · vence ${fechaCorta(m.fechaVencimiento)}` : ''}</p>
          </div>
          <b className={m.tipo === 'ENTRADA' ? 'text-verde-600' : 'text-red-600'}>{m.tipo === 'ENTRADA' ? '+' : '−'}{num(m.cantidad)} {insumo.unidad}</b>
        </li>
      ))}
    </ul>
  );
}

export default function Insumos() {
  const { usuario } = useAuth();
  const esPresidenta = usuario.rol === 'PRESIDENTA';
  const [insumos, setInsumos] = useState(null);
  const [aviso, setAviso] = useState({ tipo: 'ok', texto: '' });
  const [modal, setModal] = useState(null); // { tipo: 'form'|'ENTRADA'|'SALIDA'|'historial', insumo }
  const [aEliminar, setAEliminar] = useState(null);

  const cargar = useCallback(() => {
    api.get('/insumos').then(({ data }) => setInsumos(data))
      .catch((err) => setAviso({ tipo: 'error', texto: mensajeError(err) }));
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const listo = (texto) => { setModal(null); setAviso({ tipo: 'ok', texto }); cargar(); };

  const eliminar = async () => {
    try {
      await api.delete(`/insumos/${aEliminar.id}`);
      listo('Insumo eliminado');
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeError(err) });
    }
    setAEliminar(null);
  };

  const titulos = { form: modal?.insumo ? 'Editar insumo' : 'Nuevo insumo', ENTRADA: `Entrada de ${modal?.insumo?.nombre}`, SALIDA: `Salida de ${modal?.insumo?.nombre}`, historial: `Historial: ${modal?.insumo?.nombre}` };

  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">Insumos del comedor</h1>
      <Aviso tipo={aviso.tipo} onCerrar={() => setAviso({ ...aviso, texto: '' })}>{aviso.texto}</Aviso>

      {esPresidenta && <button className="btn-primario mb-3 w-full md:w-auto" onClick={() => setModal({ tipo: 'form' })}>+ Nuevo insumo</button>}

      {!insumos ? <Cargando /> : insumos.length === 0 ? <Vacio>Todavía no hay insumos registrados.</Vacio> : (
        <div className="grid gap-3 md:grid-cols-2">
          {insumos.map((i) => (
            <article key={i.id} className="tarjeta">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{i.nombre}</h2>
                  <p className="text-xs text-slate-500">
                    Mínimo {num(i.stockMinimo)} {i.unidad}{i.proximoVencimiento ? ` · vence ${fechaCorta(i.proximoVencimiento)}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">{num(i.stockActual)} {i.unidad}</p>
                  <Estado i={i} />
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button className="btn-verde py-2 text-sm" onClick={() => setModal({ tipo: 'ENTRADA', insumo: i })}>+ Entrada</button>
                <button className="btn-borde py-2 text-sm" onClick={() => setModal({ tipo: 'SALIDA', insumo: i })}>− Salida</button>
              </div>
              <div className="mt-2 flex justify-end gap-1 text-sm font-bold">
                <button className="rounded-lg px-2 py-1 text-marca-600 hover:bg-marca-50" onClick={() => setModal({ tipo: 'historial', insumo: i })}>Historial</button>
                {esPresidenta && <button className="rounded-lg px-2 py-1 text-marca-600 hover:bg-marca-50" onClick={() => setModal({ tipo: 'form', insumo: i })}>Editar</button>}
                {esPresidenta && <button className="rounded-lg px-2 py-1 text-red-600 hover:bg-red-50" onClick={() => setAEliminar(i)}>Eliminar</button>}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal titulo={modal ? titulos[modal.tipo] : ''} abierto={Boolean(modal)} onCerrar={() => setModal(null)}>
        {modal?.tipo === 'form' && <FormInsumo inicial={modal.insumo} onGuardado={listo} onCerrar={() => setModal(null)} />}
        {(modal?.tipo === 'ENTRADA' || modal?.tipo === 'SALIDA') && (
          <FormMovimiento insumo={modal.insumo} tipo={modal.tipo} onGuardado={listo} onCerrar={() => setModal(null)} />
        )}
        {modal?.tipo === 'historial' && <Historial insumo={modal.insumo} />}
      </Modal>

      <Confirmar abierto={Boolean(aEliminar)} titulo="Eliminar insumo" textoBoton="Eliminar"
        mensaje={`¿Eliminar "${aEliminar?.nombre}"? Solo es posible si no tiene movimientos registrados.`}
        onConfirmar={eliminar} onCerrar={() => setAEliminar(null)} />
    </div>
  );
}
