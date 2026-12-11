import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import StatCard from '../../components/StatCard';
import { fetchAdminStats, fetchUsers, setUserActive } from '../../services/adminData';
import type { AdminStats, AdminUserRow } from '../../types/data';
import { formatDate } from '../../utils/format';
import { navLinksFor } from '../../utils/nav';

const ROLE_LABELS: Record<AdminUserRow['role'], string> = {
  patient: 'Paciente',
  nutritionist: 'Nutriólogo',
  admin: 'Administrador',
};

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, u] = await Promise.all([fetchAdminStats(), fetchUsers()]);
      setStats(s);
      setUsers(u);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar la administración.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleToggle(user: AdminUserRow) {
    setError(null);
    setMessage(null);
    setBusyId(user.id);
    try {
      await setUserActive(user.id, !user.is_active);
      setMessage(user.is_active ? `Cuenta de ${user.full_name} desactivada.` : `Cuenta de ${user.full_name} reactivada.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cambiar el estado de la cuenta.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <DashboardLayout links={navLinksFor('admin')}>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">Administración</h1>
          <p className="mt-1 text-sm text-slate-600">
            Estadísticas generales y estado de cuentas. Por privacidad, aquí no se muestran datos clínicos individuales.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="rounded-lg bg-sage-100 px-4 py-3 text-sm text-sage-700">
            {message}
          </p>
        )}
        {!stats && !error && <p className="text-slate-500">Cargando estadísticas…</p>}

        {stats && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Usuarios totales" value={stats.usuarios_total} />
            <StatCard label="Nutriólogos" value={stats.nutriologos} />
            <StatCard label="Pacientes" value={stats.pacientes} />
            <StatCard label="Cuentas inactivas" value={stats.cuentas_inactivas} />
            <StatCard label="Vinculaciones activas" value={stats.vinculaciones_activas} />
            <StatCard label="Planes activos" value={stats.planes_activos} />
            <StatCard label="Registros de comidas (7 días)" value={stats.registros_de_comidas_7_dias} />
            <StatCard label="Solicitudes abiertas" value={stats.solicitudes_abiertas} hint={`Contenido pendiente de revisión: ${stats.contenido_pendiente_revision}`} />
          </div>
        )}

        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
          <h2 className="text-lg font-semibold text-slate-800">Usuarios</h2>
          <p className="mt-1 text-xs text-slate-500">
            Solo se muestra nombre, rol y estado. Activar/desactivar bloquea el acceso al panel, pero no borra la cuenta.
          </p>
          {!users && !error && <p className="mt-4 text-slate-500">Cargando usuarios…</p>}
          {users && users.length === 0 && <p className="mt-4 text-sm text-slate-500">Sin usuarios registrados.</p>}
          {users && users.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-slate-500">
                  <tr>
                    <th className="py-2 font-medium">Nombre</th>
                    <th className="py-2 font-medium">Rol</th>
                    <th className="py-2 font-medium">Estado</th>
                    <th className="py-2 font-medium">Creada</th>
                    <th className="py-2 font-medium">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 font-medium text-slate-800">{u.full_name}</td>
                      <td className="py-3 text-slate-600">{ROLE_LABELS[u.role]}</td>
                      <td className="py-3 text-slate-600">{u.is_active ? 'Activa' : 'Inactiva'}</td>
                      <td className="py-3 text-slate-600">{formatDate(u.created_at)}</td>
                      <td className="py-3">
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => void handleToggle(u)}
                          className={
                            u.is_active
                              ? 'rounded-lg border border-red-200 px-3 py-1 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60'
                              : 'rounded-lg border border-sage-600 px-3 py-1 text-sm font-medium text-sage-700 hover:bg-sage-50 disabled:opacity-60'
                          }
                        >
                          {busyId === u.id ? '…' : u.is_active ? 'Desactivar' : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
