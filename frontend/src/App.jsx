/**
 * Rutas de la aplicación. Las rutas internas requieren sesión
 * y algunas están restringidas por rol.
 */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import RutaProtegida from './components/RutaProtegida';
import Layout from './components/Layout';
import Login from './pages/Login';
import Panel from './pages/Panel';
import Beneficiarios from './pages/Beneficiarios';
import Insumos from './pages/Insumos';
import Raciones from './pages/Raciones';
import Reportes from './pages/Reportes';
import Comedores from './pages/Comedores';
import Usuarios from './pages/Usuarios';
import Perfil from './pages/Perfil';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<RutaProtegida />}>
            <Route element={<Layout />}>
              <Route index element={<Panel />} />
              <Route path="beneficiarios" element={<Beneficiarios />} />
              <Route path="insumos" element={<RutaProtegida roles={['PRESIDENTA', 'SOCIA']}><Insumos /></RutaProtegida>} />
              <Route path="raciones" element={<RutaProtegida roles={['PRESIDENTA', 'SOCIA']}><Raciones /></RutaProtegida>} />
              <Route path="reportes" element={<RutaProtegida roles={['ADMIN', 'PRESIDENTA']}><Reportes /></RutaProtegida>} />
              <Route path="comedores" element={<RutaProtegida roles={['ADMIN']}><Comedores /></RutaProtegida>} />
              <Route path="usuarios" element={<RutaProtegida roles={['ADMIN']}><Usuarios /></RutaProtegida>} />
              <Route path="perfil" element={<Perfil />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
