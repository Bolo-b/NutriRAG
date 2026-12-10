import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/auth';
import { dashboardPathFor } from '../utils/routes';
import PageStatus from './PageStatus';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export default function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { session, profile, profileError, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageStatus message="Cargando..." />;

  if (!session) {
    return <Navigate to="/inicio-sesion" replace state={{ from: location.pathname }} />;
  }

  if (profileError) {
    return <PageStatus message="No pudimos cargar tu perfil. Intenta de nuevo más tarde." />;
  }

  if (!profile) return <PageStatus message="Cargando tu perfil..." />;

  if (!profile.is_active) {
    return <PageStatus message="Tu cuenta está desactivada. Contacta al equipo de soporte." />;
  }

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to={dashboardPathFor(profile.role)} replace />;
  }

  return <>{children}</>;
}
