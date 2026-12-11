import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import { useAuth } from '../hooks/useAuth';
import { dashboardPathFor } from '../utils/routes';
import { esCorreoValido } from '../utils/validation';

export default function LoginPage() {
  const { session, profile, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (session && profile) {
    return <Navigate to={dashboardPathFor(profile.role)} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!esCorreoValido(email)) {
      setFormError('Escribe un correo válido.');
      return;
    }
    if (!password) {
      setFormError('Escribe tu contraseña.');
      return;
    }

    setSubmitting(true);
    const result = await signIn(email.trim(), password);
    setSubmitting(false);
    if (result) setFormError(result);
  }

  return (
    <AuthLayout
      title="Inicia sesión"
      subtitle="Accede a tu cuenta de NutriCompanion."
      footer={
        <>
          ¿No tienes cuenta? <Link to="/registro" className="font-semibold text-sage-600">Regístrate</Link>
          <br />
          <Link to="/recuperar-contrasena" className="font-semibold text-sage-600">
            Olvidé mi contraseña
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormField
          id="email"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormField
          id="password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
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
          {submitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
        </button>
      </form>
    </AuthLayout>
  );
}
