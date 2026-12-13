/**
 * VISTA de perfil: datos del usuario y cambio de contraseña.
 */
import { useState } from 'react';
import api, { mensajeError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Aviso } from '../components/ui';
import { ROLES } from '../utils/formato';

export default function Perfil() {
  const { usuario } = useAuth();
  const [form, setForm] = useState({ actual: '', nueva: '', repetir: '' });
  const [aviso, setAviso] = useState({ tipo: 'ok', texto: '' });

  const guardar = async (e) => {
    e.preventDefault();
    if (form.nueva !== form.repetir) {
      setAviso({ tipo: 'error', texto: 'Las contraseñas nuevas no coinciden' });
      return;
    }
    try {
      await api.put('/auth/password', { actual: form.actual, nueva: form.nueva });
      setAviso({ tipo: 'ok', texto: 'Contraseña actualizada' });
      setForm({ actual: '', nueva: '', repetir: '' });
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeError(err) });
    }
  };

  return (
    <div className="max-w-lg">
      <h1 className="mb-3 text-2xl font-bold">Mi perfil</h1>
      <div className="tarjeta mb-4 space-y-1">
        <p><b>Nombre:</b> {usuario.nombre}</p>
        <p><b>Correo:</b> {usuario.email}</p>
        <p><b>Rol:</b> {ROLES[usuario.rol]}</p>
        {usuario.Comedor && <p><b>Comedor:</b> {usuario.Comedor.nombre} ({usuario.Comedor.distrito})</p>}
      </div>

      <form onSubmit={guardar} className="tarjeta" noValidate>
        <h2 className="mb-3 text-lg font-bold">Cambiar contraseña</h2>
        <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>
        {[['actual', 'Contraseña actual', 'current-password'], ['nueva', 'Nueva contraseña (mínimo 8 caracteres)', 'new-password'], ['repetir', 'Repetir nueva contraseña', 'new-password']].map(([c, t, ac]) => (
          <label key={c} className="block"><span className="etiqueta">{t}</span>
            <input className="campo" type="password" autoComplete={ac} value={form[c]} onChange={(e) => setForm({ ...form, [c]: e.target.value })} /></label>
        ))}
        <button className="btn-primario w-full" disabled={!form.actual || form.nueva.length < 8}>Actualizar contraseña</button>
      </form>
    </div>
  );
}
