import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import { useAuth } from '../hooks/useAuth';
import type { SignUpInput } from '../types/auth';
import { errorContrasena, esCorreoValido } from '../utils/validation';

interface RegisterState {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: SignUpInput['role'];
  consent: boolean;
}

type RegisterErrors = Partial<Record<keyof RegisterState, string>>;

const initialState: RegisterState = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: 'patient',
  consent: false,
};

function validar(state: RegisterState): RegisterErrors {
  const errors: RegisterErrors = {};

  if (state.fullName.trim().length < 2) {
    errors.fullName = 'Escribe tu nombre completo (mínimo 2 caracteres).';
  }
  if (!esCorreoValido(state.email)) {
    errors.email = 'Escribe un correo válido.';
  }
  const errorClave = errorContrasena(state.password);
  if (errorClave) errors.password = errorClave;
  if (state.confirmPassword !== state.password) {
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  }
  if (!state.consent) {
    errors.consent = 'Debes aceptar el aviso de privacidad para continuar.';
  }

  return errors;
}

export default function RegisterPage() {
  const { signUp } = useAuth();
  const [state, setState] = useState<RegisterState>(initialState);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  function actualizar<K extends keyof RegisterState>(campo: K, valor: RegisterState[K]) {
    setState((previo) => ({ ...previo, [campo]: valor }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nuevosErrores = validar(state);
    setErrors(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setSubmitting(true);
    const result = await signUp({
      fullName: state.fullName,
      email: state.email,
      password: state.password,
      role: state.role,
      consent: state.consent,
    });
    setSubmitting(false);

    if (result) {
      setFormError(result);
      return;
    }
    setRegistered(true);
  }

  if (registered) {
    return (
      <AuthLayout title="Revisa tu correo" subtitle="Tu cuenta fue creada.">
        <p className="text-sm text-slate-700">
          Te enviamos un correo para confirmar tu cuenta. Después de confirmarla, podrás iniciar sesión.
        </p>
        <Link
          to="/inicio-sesion"
          className="mt-6 block rounded-lg bg-sage-600 px-4 py-2.5 text-center font-semibold text-white hover:bg-sage-700"
        >
          Ir a inicio de sesión
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Crea tu cuenta"
      subtitle="Regístrate como paciente o como nutriólogo."
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/inicio-sesion" className="font-semibold text-sage-600">
            Inicia sesión
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormField
          id="fullName"
          label="Nombre completo"
          autoComplete="name"
          value={state.fullName}
          error={errors.fullName}
          onChange={(event) => actualizar('fullName', event.target.value)}
        />
        <FormField
          id="email"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          value={state.email}
          error={errors.email}
          onChange={(event) => actualizar('email', event.target.value)}
        />
        <FormField
          id="password"
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          value={state.password}
          error={errors.password}
          onChange={(event) => actualizar('password', event.target.value)}
        />
        <FormField
          id="confirmPassword"
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          value={state.confirmPassword}
          error={errors.confirmPassword}
          onChange={(event) => actualizar('confirmPassword', event.target.value)}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-slate-700">Tipo de cuenta</legend>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="radio"
              name="role"
              value="patient"
              checked={state.role === 'patient'}
              onChange={() => actualizar('role', 'patient')}
            />
            Paciente
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="radio"
              name="role"
              value="nutritionist"
              checked={state.role === 'nutritionist'}
              onChange={() => actualizar('role', 'nutritionist')}
            />
            Nutriólogo
          </label>
        </fieldset>

        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-1"
              checked={state.consent}
              onChange={(event) => actualizar('consent', event.target.checked)}
              aria-invalid={Boolean(errors.consent)}
            />
            <span>
              Acepto que mis datos se usen para el acompañamiento nutricional. Esta es una aplicación
              académica y no debe usarse con información clínica real.
            </span>
          </label>
          {errors.consent && <p className="text-sm text-red-600">{errors.consent}</p>}
        </div>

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
          {submitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>
    </AuthLayout>
  );
}
