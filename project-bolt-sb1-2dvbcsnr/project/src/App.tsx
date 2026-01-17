import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { ModalProvider } from './contexts/ModalContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Dashboard from './pages/Dashboard';
import NuevoSermon from './pages/NuevoSermon';
import MisSermones from './pages/MisSermones';
import GenerarContenido from './pages/GenerarContenido';
import GenerarFrases from './pages/GenerarFrases';
import MiContenido from './pages/MiContenido';
import PlantillaVisual from './pages/PlantillaVisual';
import Exegeta from './pages/Exegeta';
import Calendario from './pages/Calendario';
import Series from './pages/Series';
import Bienestar from './pages/Bienestar';
import MiPlan from './pages/MiPlan';

function App() {
  return (
    <AuthProvider>
      <ModalProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />

            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }>
              <Route index element={<Dashboard />} />
              <Route path="sermon/nuevo" element={<NuevoSermon />} />
              <Route path="sermones" element={<MisSermones />} />
              <Route path="contenido" element={<GenerarContenido />} />
              <Route path="generar-frases" element={<GenerarFrases />} />
              <Route path="mi-contenido" element={<MiContenido />} />
              <Route path="plantilla-visual" element={<PlantillaVisual />} />
              <Route path="exegeta" element={<Exegeta />} />
              <Route path="calendario" element={<Calendario />} />
              <Route path="series" element={<Series />} />
              <Route path="bienestar" element={<Bienestar />} />
              <Route path="plan" element={<MiPlan />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ModalProvider>
    </AuthProvider>
  );
}

export default App;
