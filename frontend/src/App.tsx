import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthProvider';
import ProtectedRoute from './components/ProtectedRoute';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SettingsPage from './pages/SettingsPage';
import AdminPage from './pages/admin/AdminPage';
import AlertsPage from './pages/nutritionist/AlertsPage';
import LibraryPage from './pages/nutritionist/LibraryPage';
import NutritionistDashboardPage from './pages/nutritionist/NutritionistDashboardPage';
import PlansPage from './pages/nutritionist/PlansPage';
import ReportsPage from './pages/nutritionist/ReportsPage';
import FoodLogPage from './pages/patient/FoodLogPage';
import PatientDashboardPage from './pages/patient/PatientDashboardPage';
import PatientLibraryPage from './pages/patient/PatientLibraryPage';
import PatientPlanPage from './pages/patient/PatientPlanPage';
import PatientSupportPage from './pages/patient/PatientSupportPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/inicio-sesion" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/recuperar-contrasena" element={<ForgotPasswordPage />} />
          <Route path="/restablecer-contrasena" element={<ResetPasswordPage />} />

          <Route
            path="/paciente"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <PatientDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/paciente/plan"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <PatientPlanPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/paciente/registro-comidas"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <FoodLogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/paciente/solicitudes"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <PatientSupportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/paciente/biblioteca"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <PatientLibraryPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/nutriologo"
            element={
              <ProtectedRoute allowedRoles={['nutritionist']}>
                <NutritionistDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/nutriologo/planes"
            element={
              <ProtectedRoute allowedRoles={['nutritionist']}>
                <PlansPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/nutriologo/alertas"
            element={
              <ProtectedRoute allowedRoles={['nutritionist']}>
                <AlertsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/nutriologo/reportes"
            element={
              <ProtectedRoute allowedRoles={['nutritionist']}>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/nutriologo/biblioteca"
            element={
              <ProtectedRoute allowedRoles={['nutritionist']}>
                <LibraryPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/administracion"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/configuracion"
            element={
              <ProtectedRoute allowedRoles={['patient', 'nutritionist', 'admin']}>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
