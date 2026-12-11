import type { NavLink } from '../components/DashboardLayout';
import type { UserRole } from '../types/auth';

export function navLinksFor(role: UserRole): NavLink[] {
  switch (role) {
    case 'patient':
      return [
        { to: '/paciente', label: 'Inicio' },
        { to: '/paciente/plan', label: 'Mi plan' },
        { to: '/paciente/registro-comidas', label: 'Registro de comidas' },
        { to: '/paciente/solicitudes', label: 'Solicitar atención' },
        { to: '/paciente/biblioteca', label: 'Biblioteca' },
        { to: '/configuracion', label: 'Configuración' },
      ];
    case 'nutritionist':
      return [
        { to: '/nutriologo', label: 'Inicio' },
        { to: '/nutriologo/planes', label: 'Planes' },
        { to: '/nutriologo/alertas', label: 'Alertas y tickets' },
        { to: '/nutriologo/reportes', label: 'Reportes' },
        { to: '/nutriologo/biblioteca', label: 'Biblioteca' },
        { to: '/configuracion', label: 'Configuración' },
      ];
    case 'admin':
      return [
        { to: '/administracion', label: 'Panel' },
        { to: '/configuracion', label: 'Configuración' },
      ];
  }
}
