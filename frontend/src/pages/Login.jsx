/**
 * VISTA de inicio de sesión.
 */
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { mensajeError } from '../services/api';
import { Aviso } from '../components/ui';

const CUENTAS_DEMO = [
  ['Presidenta', 'presidenta@comedorapp.pe', 'Comedor2026!'],
  ['Socia', 'socia@comedorapp.pe', 'Comedor2026!'],
  ['Municipalidad', 'admin@comedorapp.pe', 'Admin2026!'],
];

export default function Login() {
  const { usuario, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-marca-700 px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center text-white">
          <div className="text-6xl" aria-hidden="true">🍲</div>
          <h1 className="mt-2 text-3xl font-bold">ComedorApp</h1>
          <p className="opacity-85">Comedores populares de Huancayo</p>
        </div>

        <form onSubmit={enviar} className="tarjeta p-6" noValidate>
          <Aviso tipo="error">{error}</Aviso>
          <label className="block">
            <span className="etiqueta">Correo</span>
            <input className="campo" type="email" autoComplete="username" required
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="block">
            <span className="etiqueta">Contraseña</span>
            <input className="campo" type="password" autoComplete="current-password" required
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
          <button className="btn-primario mt-1 w-full" disabled={enviando || !form.email || !form.password}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>
          <p className="mt-4 text-center text-xs text-slate-500">¿Olvidó su contraseña? Comuníquese con la municipalidad.</p>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-5 rounded-2xl bg-marca-800/60 p-4 text-sm text-white">
            <p className="mb-2 font-bold">Cuentas de prueba (solo en desarrollo)</p>
            {CUENTAS_DEMO.map(([rol, email, password]) => (
              <button key={email} type="button" onClick={() => setForm({ email, password })}
                className="block w-full rounded-lg px-2 py-1 text-left hover:bg-marca-700">
                <b>{rol}:</b> {email}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
