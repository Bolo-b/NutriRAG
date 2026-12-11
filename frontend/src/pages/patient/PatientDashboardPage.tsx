import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import LogsByDayChart from '../../components/charts/LogsByDayChart';
import RedeemInvitationForm from '../../components/RedeemInvitationForm';
import StatCard from '../../components/StatCard';
import { useAuth } from '../../hooks/useAuth';
import { fetchPatientOverview } from '../../services/patientData';
import type { PatientOverview } from '../../types/data';
import { MEAL_LABELS, firstName, formatDateTime, formatItem } from '../../utils/format';
import { navLinksFor } from '../../utils/nav';

const PATIENT_LINKS = navLinksFor('patient');

export default function PatientDashboardPage() {
  const { user, profile } = useAuth();
  const [overview, setOverview] = useState<PatientOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      setOverview(await fetchPatientOverview(user.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar la información.');
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <DashboardLayout links={PATIENT_LINKS}>
      <section className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">
            Hola, {firstName(profile?.full_name)}
          </h1>
          <p className="mt-1 text-slate-600">Tu seguimiento de hoy y tu plan vigente.</p>
        </div>

        {error && (
          <div role="alert" className="flex items-center justify-between rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button type="button" onClick={() => void load()} className="font-semibold underline">
              Reintentar
            </button>
          </div>
        )}

        {!overview && !error && <p className="text-slate-500">Cargando tu información...</p>}

        {overview && (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <StatCard
                label="Comidas registradas hoy"
                value={overview.todayLogs.length}
                hint={overview.todayLogs.length === 0 ? 'Aún no hay registros de hoy' : undefined}
              />
              <StatCard
                label="Plan vigente"
                value={overview.plan ? `Versión ${overview.plan.version}` : 'Sin plan'}
                hint={overview.plan?.title}
              />
              <StatCard
                label="Nutriólogo"
                value={overview.nutritionistName ? 'Vinculado' : 'Sin vincular'}
                hint={overview.nutritionistName ?? 'Usa un código de invitación'}
              />
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
              <LogsByDayChart logs={overview.weekLogs} title="Comidas registradas por día (últimos 7 días)" />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-800">Comidas de hoy</h2>
                  <Link to="/paciente/registro-comidas" className="text-sm font-semibold text-sage-600">
                    Registrar comida
                  </Link>
                </div>
                {overview.todayLogs.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No tienes comidas registradas hoy. Registra una cuando quieras.
                  </p>
                ) : (
                  <ul className="mt-4 flex flex-col gap-3">
                    {overview.todayLogs.map((log) => (
                      <li key={log.id} className="rounded-lg bg-sage-50 p-3">
                        <p className="text-sm font-semibold text-slate-800">
                          {MEAL_LABELS[log.meal_type]} · {formatDateTime(log.logged_at)}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          {log.food_log_items.map(formatItem).join(', ')}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-col gap-6">
                <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
                  <h2 className="text-lg font-semibold text-slate-800">Plan alimenticio</h2>
                  {overview.plan ? (
                    <p className="mt-3 text-sm text-slate-700">
                      {overview.plan.title} (versión {overview.plan.version})
                    </p>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      Tu nutriólogo aún no tiene un plan activo para ti.
                    </p>
                  )}
                  <p className="mt-3 text-xs text-slate-500">
                    El documento completo del plan y el asistente llegarán en una fase posterior.
                  </p>
                </div>

                <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
                  <h2 className="text-lg font-semibold text-slate-800">Vincular con mi nutriólogo</h2>
                  {overview.nutritionistName ? (
                    <p className="mt-3 text-sm text-slate-700">
                      Estás vinculado con {overview.nutritionistName}.
                    </p>
                  ) : (
                    <div className="mt-4">
                      <RedeemInvitationForm onLinked={() => void load()} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </section>
    </DashboardLayout>
  );
}
