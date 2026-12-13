/**
 * VISTA de usuarios (ADMIN): crear cuentas, asignar rol y comedor, activar/desactivar.
 */
import { useCallback, useEffect, useState } from 'react';
import api, { mensajeError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Aviso, Cargando, Confirmar, Modal } from '../components/ui';
import { ROLES } from '../utils/formato';

function FormUsuario({ inicial, comedores, onGuardado, onCerrar }) {
  const [form, setForm] = useState(inicial
    ? { nombre: inicial.nombre, email: inicial.email, rol: inicial.rol, comedorId: inicial.comedorId || '', password: '', activo: inicial.activo }
    : { nombre: '', email: '', rol: 'PRESIDENTA', comedorId: comedores[0]?.id || '', password: '', activo: true });
  const [error, setError] = useState('');
  const set = (c) => (e) => setForm({ ...form, [c]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const datos = { ...form, comedorId: form.rol === 'ADMIN' ? null : Number(form.comedorId) || null };
      if (inicial && !datos.password) delete datos.password;
      if (inicial) await api.put(`/usuarios/${inicial.id}`, datos);
      else await api.post('/usuarios', datos);
      onGuardado(inicial ? 'Usuario actualizado' : 'Usuario creado');
    } catch (err) {
      setError(mensajeError(err));
    }
  };

  return (
    <form onSubmit={guardar} noValidate>
      <Aviso tipo="error">{error}</Aviso>
      <label className="block"><span className="etiqueta">Nombre completo</span>
        <input className="campo" value={form.nombre} onChange={set('nombre')} required /></label>
      <label className="block"><span className="etiqueta">Correo</span>
        <input className="campo" type="email" value={form.email} onChange={set('email')} required /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="etiqueta">Rol</span>
          <select className="campo" value={form.rol} onChange={set('rol')}>
            {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></label>
        {form.rol !== 'ADMIN' && (
          <label className="block"><span className="etiqueta">Comedor</span>
            <select className="campo" value={form.comedorId} onChange={set('comedorId')}>
              {comedores.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select></label>
        )}
      </div>
      <label className="block"><span className="etiqueta">{inicial ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña (mínimo 8 caracteres)'}</span>
        <input className="campo" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></label>
      {inicial && (
        <label className="mb-4 flex items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={form.activo} onChange={set('activo')} /> Cuenta activa
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-borde" onClick={onCerrar}>Cancelar</button>
        <button className="btn-verde">Guardar</button>
      </div>
    </form>
  );
}

export default function Usuarios() {
  const { usuario: yo } = useAuth();
  const [lista, setLista] = useState(null);
  const [comedores, setComedores] = useState([]);
  const [aviso, setAviso] = useState({ tipo: 'ok', texto: '' });
  const [form, setForm] = useState(null);
  const [aDesactivar, setADesactivar] = useState(null);

  const cargar = useCallback(() => {
    api.get('/usuarios').then(({ data }) => setLista(data)).catch((err) => setAviso({ tipo: 'error', texto: mensajeError(err) }));
  }, []);
  useEffect(() => {
    cargar();
    api.get('/comedores').then(({ data }) => setComedores(data.filter((c) => c.activo))).catch(() => {});
  }, [cargar]);

  const listo = (texto) => { setForm(null); setAviso({ tipo: 'ok', texto }); cargar(); };

  const desactivar = async () => {
    try {
      await api.delete(`/usuarios/${aDesactivar.id}`);
      listo('Usuario desactivado');
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeError(err) });
    }
    setADesactivar(null);
  };

  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">Usuarios</h1>
      <Aviso tipo={aviso.tipo} onCerrar={() => setAviso({ ...aviso, texto: '' })}>{aviso.texto}</Aviso>
      <button className="btn-primario mb-3 w-full md:w-auto" onClick={() => setForm({})}>+ Nuevo usuario</button>

      {!lista ? <Cargando /> : (
        <ul className="tarjeta divide-y divide-slate-100 py-1">
          {lista.map((u) => (
            <li key={u.id} className={`flex flex-wrap items-center justify-between gap-2 py-3 ${u.activo ? '' : 'opacity-50'}`}>
              <div className="min-w-0">
                <p className="font-bold">{u.nombre} {!u.activo && <span className="insignia bg-slate-200 text-slate-600">Inactivo</span>}</p>
                <p className="truncate text-xs text-slate-500">{u.email} · {ROLES[u.rol]}{u.Comedor ? ` · ${u.Comedor.nombre}` : ''}</p>
              </div>
              <div className="flex gap-1 text-sm font-bold">
                <button className="rounded-lg px-2 py-1 text-marca-600 hover:bg-marca-50" onClick={() => setForm(u)}>Editar</button>
                {u.activo && u.id !== yo.id && (
                  <button className="rounded-lg px-2 py-1 text-red-600 hover:bg-red-50" onClick={() => setADesactivar(u)}>Desactivar</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal titulo={form?.id ? 'Editar usuario' : 'Nuevo usuario'} abierto={Boolean(form)} onCerrar={() => setForm(null)}>
        {form && <FormUsuario inicial={form.id ? form : null} comedores={comedores} onGuardado={listo} onCerrar={() => setForm(null)} />}
      </Modal>
      <Confirmar abierto={Boolean(aDesactivar)} titulo="Desactivar usuario" textoBoton="Desactivar"
        mensaje={`¿Desactivar la cuenta de ${aDesactivar?.nombre}? Ya no podrá ingresar, pero sus registros se conservan.`}
        onConfirmar={desactivar} onCerrar={() => setADesactivar(null)} />
    </div>
  );
}
