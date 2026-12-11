import { useState } from 'react';
import { createInvitation } from '../services/nutritionistData';

export default function CreateInvitationPanel() {
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleCreate() {
    setError(null);
    setCopied(false);
    setSubmitting(true);
    try {
      setCode(await createInvitation(7));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos crear la invitación.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setError('No pudimos copiar automáticamente. Selecciona el código y cópialo manualmente.');
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-600">
        Genera un código de un solo uso válido por 7 días. Compártelo con tu paciente por un canal privado. El código se muestra una sola vez.
      </p>
      <button
        type="button"
        onClick={() => void handleCreate()}
        disabled={submitting}
        className="self-start rounded-lg bg-sage-600 px-4 py-2 font-semibold text-white hover:bg-sage-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Generando...' : 'Generar invitación'}
      </button>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {code && (
        <div className="flex flex-col gap-2 rounded-lg bg-sage-50 p-3">
          <code className="break-all font-mono text-xs text-slate-800">{code}</code>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="self-start rounded-lg border border-sage-600 px-3 py-1 text-sm font-medium text-sage-700 hover:bg-white"
          >
            {copied ? 'Copiado' : 'Copiar código'}
          </button>
        </div>
      )}
    </div>
  );
}
