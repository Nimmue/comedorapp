/**
 * VISTA del padrón de beneficiarios: búsqueda, filtros y CRUD.
 * Solo la presidenta puede crear, editar o dar de baja.
 */
import { useCallback, useEffect, useState } from 'react';
import api, { mensajeError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Aviso, Cargando, Confirmar, Modal, Paginacion, SelectorComedor, Vacio } from '../components/ui';
import { GRUPOS, ocultarDni } from '../utils/formato';

const VACIO = { dni: '', nombres: '', fechaNacimiento: '', grupoVulnerable: 'ADULTO_MAYOR', consentimiento: false };

function FormBeneficiario({ inicial, onGuardado, onCerrar }) {
  const [form, setForm] = useState(inicial || VACIO);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const editando = Boolean(inicial?.id);
  const set = (campo) => (e) => setForm({ ...form, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const datos = {
        dni: form.dni.trim(), nombres: form.nombres.trim(), fechaNacimiento: form.fechaNacimiento || null,
        grupoVulnerable: form.grupoVulnerable, consentimiento: form.consentimiento,
      };
      if (editando) await api.put(`/beneficiarios/${inicial.id}`, datos);
      else await api.post('/beneficiarios', datos);
      onGuardado(editando ? 'Datos actualizados' : 'Beneficiario registrado');
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} noValidate>
      <Aviso tipo="error">{error}</Aviso>
      <label className="block">
        <span className="etiqueta">DNI (8 números)</span>
        <input className="campo" inputMode="numeric" maxLength={8} value={form.dni}
          onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\D/g, '') })} required />
      </label>
      <label className="block">
        <span className="etiqueta">Apellidos y nombres</span>
        <input className="campo" value={form.nombres} onChange={set('nombres')} placeholder="Ej.: Quispe Huamán, Rosa" required />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="etiqueta">Fecha de nacimiento</span>
          <input className="campo" type="date" value={form.fechaNacimiento || ''} onChange={set('fechaNacimiento')} />
        </label>
        <label className="block">
          <span className="etiqueta">Grupo</span>
          <select className="campo" value={form.grupoVulnerable} onChange={set('grupoVulnerable')}>
            {Object.entries(GRUPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
      <label className="mb-4 flex items-start gap-3 rounded-xl bg-marca-50 p-3 text-sm">
        <input type="checkbox" className="mt-1 h-5 w-5" checked={form.consentimiento} onChange={set('consentimiento')} />
        <span>Le expliqué al beneficiario (o a su apoderado) que sus datos solo se usarán para la atención del comedor y aceptó registrarse (Ley N.° 29733).</span>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-borde" onClick={onCerrar}>Cancelar</button>
        <button className="btn-verde" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  );
}

export default function Beneficiarios() {
  const { usuario } = useAuth();
  const puedeEditar = usuario.rol === 'PRESIDENTA';
  const [filtros, setFiltros] = useState({ q: '', grupo: '', estado: 'activos', comedorId: '' });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [datos, setDatos] = useState(null);
  const [aviso, setAviso] = useState({ tipo: 'ok', texto: '' });
  const [formulario, setFormulario] = useState(null); // null | {} | beneficiario
  const [aBaja, setABaja] = useState(null);

  // Espera a que la usuaria deje de escribir antes de buscar
  useEffect(() => {
    const t = setTimeout(() => { setFiltros((f) => ({ ...f, q })); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const cargar = useCallback(() => {
    const params = { ...filtros, page, limit: 10 };
    Object.keys(params).forEach((k) => params[k] === '' && delete params[k]);
    api.get('/beneficiarios', { params })
      .then(({ data }) => setDatos(data))
      .catch((err) => setAviso({ tipo: 'error', texto: mensajeError(err) }));
  }, [filtros, page]);

  useEffect(() => { cargar(); }, [cargar]);

  const cambiarFiltro = (campo) => (valor) => { setFiltros({ ...filtros, [campo]: valor }); setPage(1); };

  const guardado = (texto) => {
    setFormulario(null);
    setAviso({ tipo: 'ok', texto });
    cargar();
  };

  const cambiarEstado = async (b, activo) => {
    try {
      if (activo) await api.put(`/beneficiarios/${b.id}`, { activo: true });
      else await api.delete(`/beneficiarios/${b.id}`);
      setAviso({ tipo: 'ok', texto: activo ? 'Beneficiario reactivado' : 'Beneficiario dado de baja' });
      setABaja(null);
      cargar();
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeError(err) });
      setABaja(null);
    }
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Padrón de beneficiarios</h1>
        {datos && <span className="text-sm text-slate-500">{datos.total} {datos.total === 1 ? 'registro' : 'registros'}</span>}
      </div>

      <Aviso tipo={aviso.tipo} onCerrar={() => setAviso({ ...aviso, texto: '' })}>{aviso.texto}</Aviso>

      {usuario.rol === 'ADMIN' && <SelectorComedor valor={filtros.comedorId} onCambiar={cambiarFiltro('comedorId')} />}

      <input className="campo" type="search" placeholder="🔍 Buscar por DNI o nombre" aria-label="Buscar por DNI o nombre"
        value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <select className="campo" aria-label="Filtrar por grupo" value={filtros.grupo} onChange={(e) => cambiarFiltro('grupo')(e.target.value)}>
          <option value="">Todos los grupos</option>
          {Object.entries(GRUPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="campo" aria-label="Filtrar por estado" value={filtros.estado} onChange={(e) => cambiarFiltro('estado')(e.target.value)}>
          <option value="activos">Activos</option>
          <option value="inactivos">Dados de baja</option>
          <option value="todos">Todos</option>
        </select>
      </div>

      {puedeEditar && (
        <button className="btn-primario mb-3 w-full md:w-auto" onClick={() => setFormulario({})}>+ Nuevo beneficiario</button>
      )}

      {!datos ? <Cargando /> : datos.data.length === 0 ? <Vacio>No se encontraron beneficiarios.</Vacio> : (
        <ul className="tarjeta divide-y divide-slate-100 py-1">
          {datos.data.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0">
                <p className={`font-bold ${b.activo ? '' : 'text-slate-400 line-through'}`}>{b.nombres}</p>
                <p className="text-xs text-slate-500">
                  DNI {ocultarDni(b.dni)}{usuario.rol === 'ADMIN' && b.Comedor ? ` · ${b.Comedor.nombre}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="insignia bg-marca-50 text-marca-700">{GRUPOS[b.grupoVulnerable]}</span>
                {puedeEditar && b.activo && (
                  <>
                    <button className="rounded-lg px-2 py-1 text-sm font-bold text-marca-600 hover:bg-marca-50"
                      onClick={() => setFormulario({ ...b, fechaNacimiento: b.fechaNacimiento || '' })}>Editar</button>
                    <button className="rounded-lg px-2 py-1 text-sm font-bold text-red-600 hover:bg-red-50" onClick={() => setABaja(b)}>Baja</button>
                  </>
                )}
                {puedeEditar && !b.activo && (
                  <button className="rounded-lg px-2 py-1 text-sm font-bold text-verde-600 hover:bg-green-50" onClick={() => cambiarEstado(b, true)}>Reactivar</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {datos && <Paginacion page={datos.page} pages={datos.pages} onCambiar={setPage} />}

      <Modal titulo={formulario?.id ? 'Editar beneficiario' : 'Nuevo beneficiario'} abierto={Boolean(formulario)} onCerrar={() => setFormulario(null)}>
        {formulario && <FormBeneficiario inicial={formulario.id ? formulario : null} onGuardado={guardado} onCerrar={() => setFormulario(null)} />}
      </Modal>

      <Confirmar abierto={Boolean(aBaja)} titulo="Dar de baja" textoBoton="Dar de baja"
        mensaje={`¿Dar de baja a ${aBaja?.nombres}? Dejará de figurar en el padrón activo, pero su registro se conserva.`}
        onConfirmar={() => cambiarEstado(aBaja, false)} onCerrar={() => setABaja(null)} />
    </div>
  );
}
