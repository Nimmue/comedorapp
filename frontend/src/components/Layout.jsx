/**
 * Estructura general: barra superior, menú lateral (escritorio)
 * y menú inferior con íconos grandes (celular).
 */
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/formato';

const MENU = {
  ADMIN: [
    { to: '/', icono: '🏠', texto: 'Inicio' },
    { to: '/comedores', icono: '🏘️', texto: 'Comedores' },
    { to: '/beneficiarios', icono: '👥', texto: 'Padrón' },
    { to: '/usuarios', icono: '🔑', texto: 'Usuarios' },
    { to: '/reportes', icono: '📊', texto: 'Reportes' },
  ],
  PRESIDENTA: [
    { to: '/', icono: '🏠', texto: 'Inicio' },
    { to: '/beneficiarios', icono: '👥', texto: 'Beneficiarios' },
    { to: '/insumos', icono: '📦', texto: 'Insumos' },
    { to: '/raciones', icono: '🍽️', texto: 'Raciones' },
    { to: '/reportes', icono: '📊', texto: 'Reportes' },
  ],
  SOCIA: [
    { to: '/', icono: '🏠', texto: 'Inicio' },
    { to: '/beneficiarios', icono: '👥', texto: 'Beneficiarios' },
    { to: '/insumos', icono: '📦', texto: 'Insumos' },
    { to: '/raciones', icono: '🍽️', texto: 'Raciones' },
  ],
};

export default function Layout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const items = MENU[usuario.rol] || [];

  const salir = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen md:flex">
      {/* Menú lateral (escritorio) */}
      <aside className="hidden w-60 shrink-0 bg-marca-800 text-white md:block print:hidden">
        <div className="px-5 py-6 text-xl font-bold">🍲 ComedorApp</div>
        <nav className="space-y-1 px-3" aria-label="Menú principal">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 font-bold ${isActive ? 'bg-white text-marca-800' : 'hover:bg-marca-700'}`}>
              <span aria-hidden="true" className="text-xl">{i.icono}</span>{i.texto}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between bg-marca-700 px-4 py-3 text-white print:hidden">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">
              {usuario.Comedor ? `Comedor ${usuario.Comedor.nombre}` : 'Municipalidad Provincial de Huancayo'}
            </p>
            <p className="truncate text-sm opacity-85">
              {usuario.Comedor ? `${usuario.Comedor.distrito} · ` : ''}{usuario.nombre} · {ROLES[usuario.rol]}
            </p>
          </div>
          <div className="flex shrink-0 gap-1">
            <NavLink to="/perfil" className="rounded-lg px-2 py-2 text-xl hover:bg-marca-800" aria-label="Mi perfil" title="Mi perfil">👤</NavLink>
            <button onClick={salir} className="rounded-lg px-3 py-2 text-sm font-bold hover:bg-marca-800" aria-label="Cerrar sesión">Salir</button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-28 md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Menú inferior (celular) */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-slate-200 bg-white pb-2 pt-1 md:hidden print:hidden" aria-label="Menú principal">
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end
            className={({ isActive }) => `flex min-w-14 flex-col items-center rounded-lg px-1 py-1 text-[11px] ${isActive ? 'font-bold text-marca-700' : 'text-slate-500'}`}>
            <span aria-hidden="true" className="text-2xl leading-7">{i.icono}</span>{i.texto}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
