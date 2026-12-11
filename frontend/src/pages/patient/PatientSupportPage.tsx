import { useCallback, useEffect, useState, type FormEvent } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { navLinksFor } from '../../utils/nav';
import { createSupportTicket, fetchMyTickets } from '../../services/patientData';
import type { Ticket, TicketPriority } from '../../types/data';
import { formatDateTime } from '../../utils/format';

const PRIORITY_LABELS: Record<TicketPriority, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
  urgente: 'Urgente',
};

const STATUS_LABELS: Record<Ticket['status'], string> = {
  abierto: 'Abierta',
  en_proceso: 'En proceso',
  resuelto: 'Resuelta',
};

export default function PatientSupportPage() {
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [summary, setSummary] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('media');
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setListError(null);
    try {
      setTickets(await fetchMyTickets());
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'No pudimos cargar tus solicitudes.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);
    const text = summary.trim();
    if (text.length < 5 || text.length > 1000) {
      setFormError('Describe tu solicitud en 5 a 1000 caracteres.');
      return;
    }
    setSubmitting(true);
    try {
      await createSupportTicket(text, priority);
      setSummary('');
      setPriority('media');
      setSuccess('Tu solicitud fue enviada a tu nutriólogo.');
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No pudimos enviar tu solicitud.');
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100';

  return (
    <DashboardLayout links={navLinksFor('patient')}>
      <div className="grid gap-8 lg:grid-cols-5">
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100 lg:col-span-2">
          <h1 className="text-xl font-bold text-sage-700">Solicitar atención</h1>
          <p className="mt-1 text-sm text-slate-600">
            Envía una duda o solicitud a tu nutriólogo. Si tienes síntomas que te preocupan, busca atención médica de inmediato.
          </p>
          <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Describe tu solicitud
              <textarea
                className={inputClass}
                rows={4}
                maxLength={1000}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Prioridad
              <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)}>
                {(Object.keys(PRIORITY_LABELS) as TicketPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </label>
            {formError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </p>
            )}
            {success && (
              <p role="status" className="rounded-lg bg-sage-100 px-3 py-2 text-sm text-sage-700">
                {success}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-sage-600 px-4 py-2.5 font-semibold text-white hover:bg-sage-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Enviando...' : 'Enviar solicitud'}
            </button>
          </form>
        </section>

        <section className="lg:col-span-3">
          <h2 className="text-xl font-bold text-slate-800">Mis solicitudes</h2>
          {listError && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {listError}
            </p>
          )}
          {!tickets && !listError && <p className="mt-4 text-slate-500">Cargando solicitudes...</p>}
          {tickets && tickets.length === 0 && (
            <p className="mt-4 rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm ring-1 ring-sage-100">
              No has enviado solicitudes todavía.
            </p>
          )}
          {tickets && tickets.length > 0 && (
            <ul className="mt-4 flex flex-col gap-3">
              {tickets.map((ticket) => (
                <li key={ticket.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-sage-100">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{formatDateTime(ticket.created_at)}</span>
                    <span>
                      Prioridad {PRIORITY_LABELS[ticket.priority]} · {STATUS_LABELS[ticket.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-800">{ticket.summary}</p>
                  {ticket.nutritionist_response ? (
                    <p className="mt-3 rounded-lg bg-sage-50 p-3 text-sm text-slate-700">
                      <span className="font-semibold">Respuesta de tu nutriólogo:</span> {ticket.nutritionist_response}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">Esperando respuesta de tu nutriólogo.</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
