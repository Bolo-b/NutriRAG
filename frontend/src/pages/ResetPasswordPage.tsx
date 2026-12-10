import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import PageStatus from '../components/PageStatus';
import { useAuth } from '../hooks/useAuth';
import { errorContrasena } from '../utils/validation';

export default function ResetPasswordPage() {
  const { session, loading, updatePassword, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  if (loading) return <PageStatus message="Cargando..." />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nuevosErrores: { password?: string; confirmPassword?: string } = {};
    const errorClave = errorContrasena(password);
    if (errorClave) nuevosErrores.password = errorClave;
    if (confirmPassword !== password) nuevosErrores.confirmPassword = 'Las contraseñas no coinciden.';
    setErrors(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setSubmitting(true);
    const result = await updatePassword(password);
    if (result) {
      setSubmitting(false);
      setFormError(result);
      return;
    }
    await signOut();
    setSubmitting(false);
    setDone(true);
  }

  if (done) {
    return (
      <AuthLayout title="Contraseña actualizada" subtitle="Ya puedes iniciar sesión con tu nueva contraseña.">
        <Link to="/inicio-sesion" className="block rounded-lg bg-sage-600 px-4 py-2.5 text-center font-semibold text-white hover:bg-sage-700">
          Ir a inicio de sesión
        </Link>
      </AuthLayout>
    );
  }

  if (!session) {
    return (
      <AuthLayout title="Enlace no válido" subtitle="El enlace no es válido o ya venció.">
        <Link to="/recuperar-contrasena" className="block rounded-lg bg-sage-600 px-4 py-2.5 text-center font-semibold text-white hover:bg-sage-700">
          Solicitar un nuevo enlace
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Nueva contraseña" subtitle="Escribe tu nueva contraseña.">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormField
          id="password"
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <FormField
          id="confirmPassword"
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          error={errors.confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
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
          {submitting ? 'Guardando...' : 'Guardar contraseña'}
        </button>
      </form>
    </AuthLayout>
  );
}
