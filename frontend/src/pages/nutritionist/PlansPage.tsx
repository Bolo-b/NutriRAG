import { useCallback, useEffect, useState, type FormEvent } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../hooks/useAuth';
import {
  activatePlan,
  createDraftPlan,
  fetchNutritionistOverview,
  fetchPatientPlans,
  fetchPlanDocuments,
  uploadPlanDocument,
} from '../../services/nutritionistData';
import type { LinkedPatient, PlanDocumentRow, PlanRow } from '../../types/data';
import { formatDate } from '../../utils/format';
import { navLinksFor } from '../../utils/nav';

const PLAN_STATUS_LABELS: Record<PlanRow['status'], string> = {
  draft: 'Borrador',
  active: 'Vigente',
  archived: 'Archivado',
};

const inputClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100';

export default function PlansPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<LinkedPatient[] | null>(null);
  const [patientId, setPatientId] = useState<string>('');
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [documents, setDocuments] = useState<PlanDocumentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploadPlanId, setUploadPlanId] = useState<string>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchNutritionistOverview()
      .then((overview) => {
        setPatients(overview.patients);
        if (overview.patients[0]) setPatientId(overview.patients[0].patientId);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No pudimos cargar tus pacientes.'));
  }, []);

  const loadPatientData = useCallback(async (id: string) => {
    if (!id) return;
    setError(null);
    try {
      const [p, d] = await Promise.all([fetchPatientPlans(id), fetchPlanDocuments(id)]);
      setPlans(p);
      setDocuments(d);
      setUploadPlanId(p.find((plan) => plan.status === 'active')?.id ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar los planes.');
    }
  }, []);

  useEffect(() => {
    void loadPatientData(patientId);
  }, [patientId, loadPatientData]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (!user || !patientId) return;
    if (title.trim().length < 3) {
      setError('El título del plan debe tener al menos 3 caracteres.');
      return;
    }
    setBusy(true);
    try {
      await createDraftPlan(user.id, patientId, title);
      setTitle('');
      setMessage('Borrador creado. Actívalo cuando esté listo.');
      await loadPatientData(patientId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos crear el plan.');
    } finally {
      setBusy(false);
    }
  }

  async function handleActivate(planId: string) {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      await activatePlan(planId);
      setMessage('Plan activado. El plan vigente anterior se archivó.');
      await loadPatientData(patientId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos activar el plan.');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (!user || !patientId || !file) {
      setError('Selecciona un archivo para subir.');
      return;
    }
    setBusy(true);
    try {
      await uploadPlanDocument(user.id, patientId, uploadPlanId || null, file);
      setFile(null);
      setMessage('Documento subido. Queda pendiente de aprobación.');
      await loadPatientData(patientId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos subir el documento.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardLayout links={navLinksFor('nutritionist')}>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">Planes alimenticios</h1>
          <p className="mt-1 text-sm text-slate-600">Crea borradores, activa el plan vigente y sube documentos de tus pacientes.</p>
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

        {patients && patients.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm ring-1 ring-sage-100">
            Aún no tienes pacientes vinculados. Genera una invitación desde el panel de inicio.
          </p>
        )}

        {patients && patients.length > 0 && (
          <>
            <label className="flex max-w-md flex-col gap-1 text-sm font-medium text-slate-700">
              Paciente
              <select className={inputClass} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                {patients.map((p) => (
                  <option key={p.patientId} value={p.patientId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
                <h2 className="text-lg font-semibold text-slate-800">Planes</h2>
                <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    aria-label="Título del nuevo plan"
                    placeholder="Título del nuevo plan"
                    className={`${inputClass} flex-1`}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-sage-600 px-4 py-2 font-semibold text-white hover:bg-sage-700 disabled:opacity-60"
                  >
                    Crear borrador
                  </button>
                </form>

                {plans.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">Este paciente aún no tiene planes.</p>
                ) : (
                  <ul className="mt-4 divide-y divide-slate-100">
                    {plans.map((plan) => (
                      <li key={plan.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {plan.title} (v{plan.version})
                          </p>
                          <p className="text-xs text-slate-500">
                            {PLAN_STATUS_LABELS[plan.status]} · creado el {formatDate(plan.created_at)}
                          </p>
                        </div>
                        {plan.status !== 'active' && (
                          <button
                            type="button"
                            onClick={() => void handleActivate(plan.id)}
                            disabled={busy}
                            className="rounded-lg border border-sage-600 px-3 py-1 text-sm font-medium text-sage-700 hover:bg-sage-50 disabled:opacity-60"
                          >
                            Activar
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
                <h2 className="text-lg font-semibold text-slate-800">Documentos del plan</h2>
                <form onSubmit={handleUpload} className="mt-4 flex flex-col gap-3">
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    Archivo (PDF, texto o Markdown, máximo 10 MB)
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                      className="text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    Asociar al plan
                    <select className={inputClass} value={uploadPlanId} onChange={(e) => setUploadPlanId(e.target.value)}>
                      <option value="">Sin plan</option>
                      {plans.map((plan) => (
                        <option key={plan.id} value={plan.id}>
                          {plan.title} (v{plan.version})
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="submit"
                    disabled={busy || !file}
                    className="self-start rounded-lg bg-sage-600 px-4 py-2 font-semibold text-white hover:bg-sage-700 disabled:opacity-60"
                  >
                    Subir documento
                  </button>
                </form>

                {documents.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">No hay documentos para este paciente.</p>
                ) : (
                  <ul className="mt-4 divide-y divide-slate-100 text-sm">
                    {documents.map((doc) => (
                      <li key={doc.id} className="py-2">
                        <p className="font-medium text-slate-800">{doc.file_name}</p>
                        <p className="text-xs text-slate-500">
                          {(doc.size_bytes / 1024).toFixed(0)} KB · subido el {formatDate(doc.created_at)} · pendiente de aprobación
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 text-xs text-slate-500">
                  Los documentos aún no alimentan al asistente. La indexación y aprobación llegarán con el workflow de ingesta (WF01).
                </p>
              </section>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
