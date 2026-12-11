import { useCallback, useEffect, useMemo, useState } from 'react';
import CreateInvitationPanel from '../../components/CreateInvitationPanel';
import DashboardLayout from '../../components/DashboardLayout';
import LogsByDayChart from '../../components/charts/LogsByDayChart';
import PatientsWeekChart from '../../components/charts/PatientsWeekChart';
import StatCard from '../../components/StatCard';
import { useAuth } from '../../hooks/useAuth';
import { fetchNutritionistOverview } from '../../services/nutritionistData';
import type { NutritionistOverview } from '../../types/data';
import { MEAL_LABELS, firstName, formatDate, formatDateTime, formatItem } from '../../utils/format';
import { navLinksFor } from '../../utils/nav';

const NUTRITIONIST_LINKS = navLinksFor('nutritionist');

export default function NutritionistDashboardPage() {
  const { profile } = useAuth();
  const [overview, setOverview] = useState<NutritionistOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      setOverview(await fetchNutritionistOverview());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar la información.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredPatients = useMemo(() => {
    if (!overview) return [];
    const term = search.trim().toLowerCase();
    return overview.patients.filter((p) => p.name.toLowerCase().includes(term));
  }, [overview, search]);

  const activeLast7 = overview?.patients.filter((p) => p.logsLast7Days > 0).length ?? 0;
  const withoutPlan = overview?.patients.filter((p) => !p.plan).length ?? 0;
  const logsLast7 = overview?.patients.reduce((total, p) => total + p.logsLast7Days, 0) ?? 0;

  return (
    <DashboardLayout links={NUTRITIONIST_LINKS}>
      <section className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">
            Hola, {firstName(profile?.full_name)}
          </h1>
          <p className="mt-1 text-slate-600">Resumen de tus pacientes vinculados. Cifras calculadas con registros reales.</p>
        </div>

        {error && (
          <div role="alert" className="flex items-center justify-between rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button type="button" onClick={() => void load()} className="font-semibold underline">
              Reintentar
            </button>
          </div>
        )}

        {!overview && !error && <p className="text-slate-500">Cargando información...</p>}

        {overview && (
          <>
            <div className="grid gap-4 md:grid-cols-4">
              <StatCard label="Pacientes vinculados" value={overview.patients.length} />
              <StatCard label="Con registros en 7 días" value={activeLast7} />
              <StatCard label="Registros en 7 días" value={logsLast7} />
              <StatCard label="Sin plan activo" value={withoutPlan} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
                <h2 className="mb-3 text-lg font-semibold text-slate-800">Comidas por paciente (7 días)</h2>
                <PatientsWeekChart patients={overview.patients} />
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
                <LogsByDayChart logs={overview.chartLogs} title="Comidas de todos tus pacientes por día (7 días)" />
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-slate-800">Mis pacientes</h2>
                  <input
                    type="search"
                    aria-label="Buscar paciente"
                    placeholder="Buscar por nombre"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100"
                  />
                </div>

                {overview.patients.length === 0 ? (
                  <p className="mt-6 text-sm text-slate-500">
                    Aún no tienes pacientes vinculados. Genera una invitación para comenzar.
                  </p>
                ) : filteredPatients.length === 0 ? (
                  <p className="mt-6 text-sm text-slate-500">No hay pacientes que coincidan con la búsqueda.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-slate-500">
                        <tr>
                          <th className="py-2 font-medium">Paciente</th>
                          <th className="py-2 font-medium">Plan vigente</th>
                          <th className="py-2 font-medium">Último registro</th>
                          <th className="py-2 font-medium">7 días</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPatients.map((patient) => (
                          <tr key={patient.patientId}>
                            <td className="py-3 font-medium text-slate-800">{patient.name}</td>
                            <td className="py-3 text-slate-600">
                              {patient.plan ? `${patient.plan.title} (v${patient.plan.version})` : 'Sin plan activo'}
                            </td>
                            <td className="py-3 text-slate-600">
                              {patient.lastLogAt ? formatDate(patient.lastLogAt) : 'Sin registros'}
                            </td>
                            <td className="py-3 text-slate-600">{patient.logsLast7Days}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
                <h2 className="text-lg font-semibold text-slate-800">Invitar paciente</h2>
                <div className="mt-4">
                  <CreateInvitationPanel />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
              <h2 className="text-lg font-semibold text-slate-800">Registros recientes</h2>
              {overview.recentLogs.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">Tus pacientes aún no tienen registros de comidas.</p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {overview.recentLogs.map((log) => (
                    <li key={log.id} className="rounded-lg bg-sage-50 p-3">
                      <p className="text-sm font-semibold text-slate-800">
                        {log.patientName} · {MEAL_LABELS[log.meal_type]} · {formatDateTime(log.logged_at)}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {log.food_log_items.map(formatItem).join(', ')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </section>
    </DashboardLayout>
  );
}
