import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import EducationalContentList from '../../components/EducationalContentList';
import { useAuth } from '../../hooks/useAuth';
import { createContent, fetchAllContent, setContentStatus } from '../../services/nutritionistData';
import type { EducationalItem } from '../../types/data';
import { navLinksFor } from '../../utils/nav';

const inputClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100';

export default function LibraryPage() {
  const { user, profile } = useAuth();
  const [items, setItems] = useState<EducationalItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [tagsText, setTagsText] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await fetchAllContent());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar la biblioteca.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const mine = useMemo(() => (items ?? []).filter((i) => i.author_id === user?.id), [items, user]);
  const others = useMemo(() => (items ?? []).filter((i) => i.author_id !== user?.id), [items, user]);
  const pending = useMemo(() => (items ?? []).filter((i) => i.status === 'pendiente'), [items]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (!user) return;
    if (title.trim().length < 3) {
      setError('El título debe tener al menos 3 caracteres.');
      return;
    }
    if (summary.trim().length < 10) {
      setError('El resumen debe tener al menos 10 caracteres.');
      return;
    }
    if (sourceUrl.trim() && !/^https?:\/\//i.test(sourceUrl.trim())) {
      setError('La URL de la fuente debe empezar con http:// o https://.');
      return;
    }
    setBusy(true);
    try {
      await createContent(user.id, {
        title,
        summary,
        sourceName,
        sourceUrl,
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      });
      setTitle('');
      setSummary('');
      setSourceName('');
      setSourceUrl('');
      setTagsText('');
      setMessage('Contenido creado como pendiente de revisión. Apruébalo cuando esté listo.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos crear el contenido.');
    } finally {
      setBusy(false);
    }
  }

  async function handleStatus(item: EducationalItem, status: 'aprobado' | 'rechazado') {
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      await setContentStatus(item.id, user.id, status);
      setMessage(status === 'aprobado' ? 'Contenido aprobado. Ya es visible para pacientes.' : 'Contenido rechazado.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos actualizar el contenido.');
    } finally {
      setBusy(false);
    }
  }

  const actions = (item: EducationalItem) => (
    <>
      {item.status !== 'aprobado' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleStatus(item, 'aprobado')}
          className="rounded-lg bg-sage-600 px-3 py-1 text-sm font-medium text-white hover:bg-sage-700 disabled:opacity-60"
        >
          Aprobar
        </button>
      )}
      {item.status !== 'rechazado' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleStatus(item, 'rechazado')}
          className="rounded-lg border border-red-200 px-3 py-1 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          Rechazar
        </button>
      )}
    </>
  );

  return (
    <DashboardLayout links={navLinksFor('nutritionist')}>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">Biblioteca educativa</h1>
          <p className="mt-1 text-sm text-slate-600">
            Crea recursos, revísalos y aprueba solo el contenido adecuado. El contenido pendiente no lo ven los pacientes.
            {profile ? ` Revisión como ${profile.full_name}.` : ''}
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

        <div className="grid gap-6 lg:grid-cols-5">
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100 lg:col-span-2">
            <h2 className="text-lg font-semibold text-slate-800">Crear contenido</h2>
            <form onSubmit={handleCreate} noValidate className="mt-4 flex flex-col gap-4">
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                Título
                <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                Resumen
                <textarea className={inputClass} rows={5} value={summary} onChange={(e) => setSummary(e.target.value)} />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                Fuente (nombre)
                <input className={inputClass} value={sourceName} onChange={(e) => setSourceName(e.target.value)} placeholder="Ej. Institución / sitio" />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                URL de la fuente (opcional)
                <input className={inputClass} value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://…" />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                Etiquetas (separadas por coma)
                <input className={inputClass} value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="agua, plato, ejemplo" />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-sage-600 px-4 py-2.5 font-semibold text-white hover:bg-sage-700 disabled:opacity-60"
              >
                {busy ? 'Guardando…' : 'Guardar como pendiente'}
              </button>
            </form>
          </section>

          <section className="flex flex-col gap-6 lg:col-span-3">
            {!items && !error && <p className="text-slate-500">Cargando biblioteca…</p>}

            {items && (
              <>
                <div>
                  <h2 className="mb-3 text-lg font-semibold text-slate-800">
                    Pendientes de revisión ({pending.length})
                  </h2>
                  <EducationalContentList
                    items={pending}
                    renderActions={actions}
                    emptyMessage="No hay contenido pendiente de revisión."
                  />
                </div>

                <div>
                  <h2 className="mb-3 text-lg font-semibold text-slate-800">Mi contenido</h2>
                  <EducationalContentList
                    items={mine}
                    renderActions={actions}
                    emptyMessage="Aún no creaste contenido."
                  />
                </div>

                {others.length > 0 && (
                  <div>
                    <h2 className="mb-3 text-lg font-semibold text-slate-800">Contenido de otros nutriólogos</h2>
                    <EducationalContentList items={others} renderActions={actions} emptyMessage="" />
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
