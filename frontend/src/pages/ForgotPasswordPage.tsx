import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import { useAuth } from '../hooks/useAuth';
import { esCorreoValido } from '../utils/validation';

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!esCorreoValido(email)) {
      setEmailError('Escribe un correo válido.');
      return;
    }
    setEmailError(undefined);

    setSubmitting(true);
    const result = await requestPasswordReset(email);
    setSubmitting(false);

    if (result) {
      setFormError(result);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <AuthLayout title="Revisa tu correo" subtitle="Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña.">
        <Link to="/inicio-sesion" className="block rounded-lg bg-sage-600 px-4 py-2.5 text-center font-semibold text-white hover:bg-sage-700">
          Volver a inicio de sesión
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Recupera tu contraseña"
      subtitle="Te enviaremos un enlace para crear una nueva contraseña."
      footer={
        <Link to="/inicio-sesion" className="font-semibold text-sage-600">
          Volver a inicio de sesión
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormField
          id="email"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          value={email}
          error={emailError}
          onChange={(event) => setEmail(event.target.value)}
        />

        {formError && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-sage-600 px-4 py-2.5 font-semibold text-white transition hover:bg-sage-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Enviando...' : 'Enviar enlace'}
        </button>
      </form>
    </AuthLayout>
  );
}
