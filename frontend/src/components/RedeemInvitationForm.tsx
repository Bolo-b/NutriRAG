import { useState, type FormEvent } from 'react';
import { redeemInvitation } from '../services/patientData';

interface RedeemInvitationFormProps {
  onLinked: () => void;
}

export default function RedeemInvitationForm({ onLinked }: RedeemInvitationFormProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (code.trim().length !== 64) {
      setError('El código de invitación debe tener 64 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      await redeemInvitation(code);
      setCode('');
      setSuccess('Te vinculaste con tu nutriólogo.');
      onLinked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos vincularte. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <label htmlFor="invitation-code" className="text-sm font-medium text-slate-700">
        Código de invitación de tu nutriólogo
      </label>
      <input
        id="invitation-code"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        autoComplete="off"
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100"
      />
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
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
        className="rounded-lg bg-sage-600 px-4 py-2 font-semibold text-white hover:bg-sage-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Vinculando...' : 'Vincular con mi nutriólogo'}
      </button>
    </form>
  );
}
