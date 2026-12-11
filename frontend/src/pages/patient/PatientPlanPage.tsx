import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../hooks/useAuth';
import { navLinksFor } from '../../utils/nav';
import { fetchPatientOverview, fetchPatientPlanHistory } from '../../services/patientData';
import type { PatientOverview, PlanRow } from '../../types/data';
import { formatDate } from '../../utils/format';

export default function PatientPlanPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<PatientOverview | null>(null);
  const [history, setHistory] = useState<PlanRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const [o, h] = await Promise.all([fetchPatientOverview(user.id), fetchPatientPlanHistory(user.id)]);
      setOverview(o);
      setHistory(h);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar tu plan.');
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <DashboardLayout links={navLinksFor('patient')}>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">Mi plan alimenticio</h1>
          <p className="mt-1 text-sm text-slate-600">
            Aquí ves el plan vigente que estableció tu nutriólogo. Ante cualquier duda, usa "Solicitar atención".
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {!overview && !error && <p className="text-slate-500">Cargando tu plan...</p>}

        {overview && (
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
            <h2 className="text-lg font-semibold text-slate-800">Plan vigente</h2>
            {overview.plan ? (
              <>
                <p className="mt-3 text-base font-semibold text-sage-700">{overview.plan.title}</p>
                <p className="text-sm text-slate-600">Versión {overview.plan.version}</p>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                Tu nutriólogo aún no tiene un plan activo para ti. Cuando lo active, aparecerá aquí.
              </p>
            )}
            <p className="mt-4 text-xs text-slate-500">
              El contenido completo del documento del plan y las consultas al asistente se incorporarán en una fase posterior.
            </p>
          </section>
        )}

        {history && history.length > 1 && (
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
            <h2 className="text-lg font-semibold text-slate-800">Versiones anteriores</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {history
                .filter((plan) => plan.status === 'archived')
                .map((plan) => (
                  <li key={plan.id} className="py-2 text-slate-600">
                    {plan.title} · versión {plan.version} · creado el {formatDate(plan.created_at)}
                  </li>
                ))}
            </ul>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
