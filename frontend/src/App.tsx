import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthProvider';
import ProtectedRoute from './components/ProtectedRoute';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import PlaceholderDashboardPage from './pages/PlaceholderDashboardPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import FoodLogPage from './pages/patient/FoodLogPage';
import PatientDashboardPage from './pages/patient/PatientDashboardPage';
import NutritionistDashboardPage from './pages/nutritionist/NutritionistDashboardPage';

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
            path="/paciente/registro-comidas"
            element={
              <ProtectedRoute allowedRoles={['patient']}>
                <FoodLogPage />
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
            path="/administracion"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <PlaceholderDashboardPage title="Administración" />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
