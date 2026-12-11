import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { createReport, fetchNutritionistOverview, fetchReports } from '../../services/nutritionistData';
import type { LinkedPatient, ReportRow } from '../../types/data';
import { MEAL_LABELS, formatDateTime } from '../../utils/format';
import { navLinksFor } from '../../utils/nav';

const inputClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100';

export default function ReportsPage() {
  const [patients, setPatients] = useState<LinkedPatient[] | null>(null);
  const [patientId, setPatientId] = useState('');
  const [periodDays, setPeriodDays] = useState<7 | 30>(7);
  const [reports, setReports] = useState<ReportRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadReports = useCallback(async () => {
    try {
      setReports(await fetchReports());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar los reportes.');
    }
  }, []);

  useEffect(() => {
    fetchNutritionistOverview()
      .then((overview) => {
        setPatients(overview.patients);
        if (overview.patients[0]) setPatientId(overview.patients[0].patientId);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No pudimos cargar tus pacientes.'));
    void loadReports();
  }, [loadReports]);

  async function handleGenerate() {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      await createReport(patientId, periodDays);
      setMessage('Reporte generado con los registros reales del periodo.');
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos generar el reporte.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardLayout links={navLinksFor('nutritionist')}>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">Reportes de seguimiento</h1>
          <p className="mt-1 text-sm text-slate-600">
            Resúmenes calculados con reglas y registros reales. Separan los hechos registrados de las interpretaciones.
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

        {patients && patients.length > 0 && (
          <section className="flex flex-wrap items-end gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Paciente
              <select className={inputClass} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                {patients.map((p) => (
                  <option key={p.patientId} value={p.patientId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Periodo
              <select className={inputClass} value={periodDays} onChange={(e) => setPeriodDays(Number(e.target.value) as 7 | 30)}>
                <option value={7}>Últimos 7 días</option>
                <option value={30}>Últimos 30 días</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={busy || !patientId}
              className="rounded-lg bg-sage-600 px-4 py-2 font-semibold text-white hover:bg-sage-700 disabled:opacity-60"
            >
              {busy ? 'Generando...' : 'Generar reporte'}
            </button>
          </section>
        )}

        {patients && patients.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm ring-1 ring-sage-100">
            Necesitas pacientes vinculados para generar reportes.
          </p>
        )}

        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-slate-800">Reportes generados</h2>
          {reports && reports.length === 0 && (
            <p className="text-sm text-slate-500">Todavía no hay reportes.</p>
          )}
          {reports?.map((report) => (
            <article key={report.id} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-800">
                    {report.patientName} · últimos {report.period_days} días
                  </p>
                  <p className="text-xs text-slate-500">Generado el {formatDateTime(report.created_at)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-lg border border-sage-600 px-3 py-1 text-sm font-medium text-sage-700 hover:bg-sage-50"
                >
                  Exportar a PDF (imprimir)
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-sage-50 p-3">
                  <p className="text-xs text-slate-600">Comidas registradas</p>
                  <p className="text-xl font-bold text-sage-700">{report.content.hechos_registrados.comidas_registradas}</p>
                </div>
                <div className="rounded-lg bg-sage-50 p-3">
                  <p className="text-xs text-slate-600">Días con registros</p>
                  <p className="text-xl font-bold text-sage-700">{report.content.hechos_registrados.dias_con_registros}</p>
                </div>
                <div className="rounded-lg bg-sage-50 p-3">
                  <p className="text-xs text-slate-600">Solicitudes abiertas</p>
                  <p className="text-xl font-bold text-sage-700">{report.content.hechos_registrados.solicitudes_abiertas}</p>
                </div>
              </div>

              <div className="mt-4 text-sm text-slate-700">
                <p className="font-semibold">Comidas por tipo</p>
                {Object.keys(report.content.hechos_registrados.comidas_por_tipo).length === 0 ? (
                  <p className="text-slate-500">Sin registros en el periodo.</p>
                ) : (
                  <ul className="mt-1 list-inside list-disc">
                    {Object.entries(report.content.hechos_registrados.comidas_por_tipo).map(([type, total]) => (
                      <li key={type}>
                        {MEAL_LABELS[type as keyof typeof MEAL_LABELS] ?? type}: {total}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {report.content.aspectos_a_revisar.length > 0 && (
                <div className="mt-4 text-sm text-slate-700">
                  <p className="font-semibold">Aspectos que podrías revisar</p>
                  <ul className="mt-1 list-inside list-disc">
                    {report.content.aspectos_a_revisar.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-4 text-xs text-slate-500">{report.content.nota}</p>
            </article>
          ))}
        </section>
      </div>
    </DashboardLayout>
  );
}
