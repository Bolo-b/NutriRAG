import { Link } from 'react-router-dom';
import { isSupabaseConfigured } from '../services/supabaseClient';

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="rounded-2xl bg-white px-10 py-12 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wider text-sage-600">
          NutriCompanion
        </p>
        <h1 className="mt-3 text-3xl font-bold text-sage-700">
          Acompañamiento nutricional con inteligencia artificial
        </h1>
        <p className="mt-4 max-w-xl text-slate-600">
          Base del proyecto con autenticación y control de roles. Las funcionalidades se incorporarán por fases.
        </p>
        <p
          className={`mt-6 inline-block rounded-full px-4 py-1 text-sm ${
            isSupabaseConfigured
              ? 'bg-sage-100 text-sage-700'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          {isSupabaseConfigured
            ? 'Supabase configurado'
            : 'Supabase no configurado: revisa frontend/.env.local'}
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/registro"
            className="rounded-lg bg-sage-600 px-5 py-2.5 font-semibold text-white hover:bg-sage-700"
          >
            Crear cuenta
          </Link>
          <Link
            to="/inicio-sesion"
            className="rounded-lg border border-sage-600 px-5 py-2.5 font-semibold text-sage-700 hover:bg-sage-50"
          >
            Iniciar sesión
          </Link>
        </div>
      </div>
    </main>
  );
}
