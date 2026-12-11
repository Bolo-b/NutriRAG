import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { fetchNutritionistTickets, respondTicket } from '../../services/nutritionistData';
import type { Ticket, TicketPriority, TicketStatus } from '../../types/data';
import { formatDateTime } from '../../utils/format';
import { navLinksFor } from '../../utils/nav';

const PRIORITY_LABELS: Record<TicketPriority, string> = { baja: 'Baja', media: 'Media', alta: 'Alta', urgente: 'Urgente' };
const STATUS_LABELS: Record<TicketStatus, string> = { abierto: 'Abierta', en_proceso: 'En proceso', resuelto: 'Resuelta' };

const inputClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100';

function TicketCard({ ticket, onSaved }: { ticket: Ticket; onSaved: () => void }) {
  const [response, setResponse] = useState(ticket.nutritionist_response ?? '');
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setError(null);
    setSaving(true);
    try {
      await respondTicket(ticket.id, response, status, priority);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-sage-100">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {ticket.patientName} · {formatDateTime(ticket.created_at)}
        </span>
        <span>
          Prioridad {PRIORITY_LABELS[ticket.priority]} · {STATUS_LABELS[ticket.status]}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-800">{ticket.summary}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Estado
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as TicketStatus)}>
            {(Object.keys(STATUS_LABELS) as TicketStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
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
      </div>
      <label className="mt-3 flex flex-col gap-1 text-sm font-medium text-slate-700">
        Respuesta
        <textarea className={inputClass} rows={3} maxLength={2000} value={response} onChange={(e) => setResponse(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={() => void handleSave()}
        disabled={saving}
        className="mt-3 rounded-lg bg-sage-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sage-700 disabled:opacity-60"
      >
        {saving ? 'Guardando...' : 'Guardar seguimiento'}
      </button>
    </li>
  );
}

export default function AlertsPage() {
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [filter, setFilter] = useState<TicketStatus | 'todas'>('todas');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setTickets(await fetchNutritionistTickets());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar las solicitudes.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = (tickets ?? []).filter((t) => filter === 'todas' || t.status === filter);

  return (
    <DashboardLayout links={navLinksFor('nutritionist')}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-sage-700">Alertas y tickets</h1>
            <p className="mt-1 text-sm text-slate-600">Solicitudes de atención de tus pacientes. Responde, actualiza el estado y marca como resueltas.</p>
          </div>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Filtrar por estado
            <select className={inputClass} value={filter} onChange={(e) => setFilter(e.target.value as TicketStatus | 'todas')}>
              <option value="todas">Todas</option>
              {(Object.keys(STATUS_LABELS) as TicketStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {!tickets && !error && <p className="text-slate-500">Cargando solicitudes...</p>}
        {tickets && visible.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm ring-1 ring-sage-100">No hay solicitudes con este filtro.</p>
        )}
        {visible.length > 0 && (
          <ul className="flex flex-col gap-4">
            {visible.map((ticket) => (
              <TicketCard key={`${ticket.id}-${ticket.status}-${ticket.priority}`} ticket={ticket} onSaved={() => void load()} />
            ))}
          </ul>
        )}
      </div>
    </DashboardLayout>
  );
}
