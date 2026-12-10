import type { UserRole } from '../types/auth';

export function dashboardPathFor(role: UserRole): string {
  switch (role) {
    case 'patient':
      return '/paciente';
    case 'nutritionist':
      return '/nutriologo';
    case 'admin':
      return '/administracion';
  }
}
