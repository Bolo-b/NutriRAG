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
          Base del proyecto inicializada. Las funcionalidades se incorporarán por fases.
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
      </div>
    </main>
  );
}
