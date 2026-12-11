import { useCallback, useEffect, useState, type FormEvent } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../hooks/useAuth';
import { createFoodLog, deleteFoodLog, fetchFoodLogs, updateFoodLog } from '../../services/patientData';
import type { FoodLog, FoodLogItemInput, MealType } from '../../types/data';
import { MEAL_LABELS, formatDateTime, formatItem, toLocalInputValue } from '../../utils/format';

const PATIENT_LINKS = [
  { to: '/paciente', label: 'Inicio' },
  { to: '/paciente/registro-comidas', label: 'Registro de comidas' },
];

const MEAL_TYPES = Object.keys(MEAL_LABELS) as MealType[];
const MAX_ITEMS = 30;
const MAX_NOTES = 1000;

interface ItemRow {
  food_name: string;
  quantity: string;
  unit: string;
}

const emptyItem = (): ItemRow => ({ food_name: '', quantity: '', unit: '' });

function validate(
  mealLoggedAt: string,
  notes: string,
  rows: ItemRow[],
): { error: string | null; items: FoodLogItemInput[] } {
  if (!mealLoggedAt || Number.isNaN(new Date(mealLoggedAt).getTime())) {
    return { error: 'Indica la fecha y hora de la comida.', items: [] };
  }
  if (notes.length > MAX_NOTES) {
    return { error: `Las notas no pueden tener más de ${MAX_NOTES} caracteres.`, items: [] };
  }

  const items: FoodLogItemInput[] = [];
  for (const row of rows) {
    const name = row.food_name.trim();
    if (!name && !row.quantity.trim() && !row.unit.trim()) continue;
    if (name.length < 1 || name.length > 120) {
      return { error: 'Cada alimento necesita un nombre de 1 a 120 caracteres.', items: [] };
    }
    let quantity: number | null = null;
    if (row.quantity.trim()) {
      quantity = Number(row.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return { error: 'La cantidad debe ser un número mayor que cero.', items: [] };
      }
    }
    items.push({ food_name: name, quantity, unit: row.unit.trim() || null });
  }

  if (items.length === 0) {
    return { error: 'Agrega al menos un alimento.', items: [] };
  }
  if (items.length > MAX_ITEMS) {
    return { error: `Puedes registrar hasta ${MAX_ITEMS} alimentos por comida.`, items: [] };
  }
  return { error: null, items };
}

export default function FoodLogPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<FoodLog[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const [mealType, setMealType] = useState<MealType>('desayuno');
  const [loggedAt, setLoggedAt] = useState(() => toLocalInputValue(new Date()));
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<ItemRow[]>([emptyItem()]);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setListError(null);
    try {
      setLogs(await fetchFoodLogs(user.id));
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'No pudimos cargar tu historial.');
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  function updateRow(index: number, field: keyof ItemRow, value: string) {
    setRows((previous) => previous.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  }

  function resetForm() {
    setEditingId(null);
    setMealType('desayuno');
    setLoggedAt(toLocalInputValue(new Date()));
    setNotes('');
    setRows([emptyItem()]);
    setFormError(null);
  }

  function startEdit(log: FoodLog) {
    setSuccess(null);
    setFormError(null);
    setEditingId(log.id);
    setMealType(log.meal_type);
    setLoggedAt(toLocalInputValue(new Date(log.logged_at)));
    setNotes(log.notes ?? '');
    setRows(
      log.food_log_items.map((item) => ({
        food_name: item.food_name,
        quantity: item.quantity === null ? '' : String(item.quantity),
        unit: item.unit ?? '',
      })),
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccess(null);
    const result = validate(loggedAt, notes, rows);
    if (result.error) {
      setFormError(result.error);
      return;
    }
    setFormError(null);
    setSubmitting(true);
    const payload = {
      loggedAt: new Date(loggedAt).toISOString(),
      mealType,
      notes,
      items: result.items,
    };
    const wasEditing = editingId;
    const operation = wasEditing ? updateFoodLog(wasEditing, payload) : createFoodLog(payload);
    operation
      .then(async () => {
        setSuccess(wasEditing ? 'Registro actualizado.' : 'Registro guardado.');
        resetForm();
        await load();
      })
      .catch((err: unknown) => {
        setFormError(err instanceof Error ? err.message : 'No pudimos guardar el registro.');
      })
      .finally(() => setSubmitting(false));
  }

  async function handleDelete(logId: string) {
    if (!window.confirm('¿Eliminar este registro? Esta acción no se puede deshacer.')) return;
    setDeletingId(logId);
    try {
      await deleteFoodLog(logId);
      await load();
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'No pudimos eliminar el registro.');
    } finally {
      setDeletingId(null);
    }
  }

  const inputClass =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100';

  return (
    <DashboardLayout links={PATIENT_LINKS}>
      <div className="grid gap-8 lg:grid-cols-5">
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100 lg:col-span-2">
          <h1 className="text-xl font-bold text-sage-700">
            {editingId ? 'Editar comida' : 'Registrar comida'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {editingId
              ? 'Cambia los datos necesarios y guarda. Los alimentos se reemplazan por los de esta lista.'
              : 'Escribe lo que consumiste. Puedes registrar comidas pasadas cambiando la fecha y hora.'}
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                Tipo de comida
                <select className={inputClass} value={mealType} onChange={(e) => setMealType(e.target.value as MealType)}>
                  {MEAL_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {MEAL_LABELS[type]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                Fecha y hora
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={loggedAt}
                  onChange={(e) => setLoggedAt(e.target.value)}
                />
              </label>
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className="text-sm font-medium text-slate-700">Alimentos</legend>
              {rows.map((row, index) => (
                <div key={index} className="grid grid-cols-12 gap-2">
                  <input
                    aria-label={`Alimento ${index + 1}`}
                    placeholder="Alimento"
                    className={`${inputClass} col-span-6`}
                    value={row.food_name}
                    onChange={(e) => updateRow(index, 'food_name', e.target.value)}
                  />
                  <input
                    aria-label={`Cantidad ${index + 1}`}
                    placeholder="Cantidad"
                    inputMode="decimal"
                    className={`${inputClass} col-span-2`}
                    value={row.quantity}
                    onChange={(e) => updateRow(index, 'quantity', e.target.value)}
                  />
                  <input
                    aria-label={`Unidad ${index + 1}`}
                    placeholder="Unidad"
                    className={`${inputClass} col-span-3`}
                    value={row.unit}
                    onChange={(e) => updateRow(index, 'unit', e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setRows((previous) => previous.filter((_, i) => i !== index))}
                    disabled={rows.length === 1}
                    aria-label={`Quitar alimento ${index + 1}`}
                    className="col-span-1 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setRows((previous) => [...previous, emptyItem()])}
                disabled={rows.length >= MAX_ITEMS}
                className="self-start text-sm font-semibold text-sage-600 disabled:opacity-40"
              >
                + Agregar alimento
              </button>
            </fieldset>

            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Notas (opcional)
              <textarea
                className={inputClass}
                rows={2}
                maxLength={MAX_NOTES}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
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

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-lg bg-sage-600 px-4 py-2.5 font-semibold text-white hover:bg-sage-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Guardar registro'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setSuccess(null);
                  }}
                  disabled={submitting}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="lg:col-span-3">
          <h2 className="text-xl font-bold text-slate-800">Historial</h2>

          {listError && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {listError}
            </p>
          )}
          {!logs && !listError && <p className="mt-4 text-slate-500">Cargando historial...</p>}
          {logs && logs.length === 0 && (
            <p className="mt-4 rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm ring-1 ring-sage-100">
              Aún no tienes registros. Cuando registres una comida, aparecerá aquí.
            </p>
          )}

          {logs && logs.length > 0 && (
            <ul className="mt-4 flex flex-col gap-3">
              {logs.map((log) => (
                <li key={log.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-sage-100">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {MEAL_LABELS[log.meal_type]} · {formatDateTime(log.logged_at)}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {log.food_log_items.map(formatItem).join(', ')}
                      </p>
                      {log.notes && <p className="mt-1 text-sm italic text-slate-500">{log.notes}</p>}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(log)}
                        disabled={deletingId === log.id}
                        className="rounded-lg border border-sage-600 px-3 py-1 text-sm font-medium text-sage-700 hover:bg-sage-50 disabled:opacity-60"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(log.id)}
                        disabled={deletingId === log.id}
                        className="rounded-lg border border-red-200 px-3 py-1 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60"
                      >
                        {deletingId === log.id ? 'Eliminando...' : 'Eliminar'}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
