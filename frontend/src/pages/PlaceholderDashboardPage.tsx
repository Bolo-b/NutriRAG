import { useAuth } from '../hooks/useAuth';

interface PlaceholderDashboardPageProps {
  title: string;
}

export default function PlaceholderDashboardPage({ title }: PlaceholderDashboardPageProps) {
  const { profile, signOut } = useAuth();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-sage-600">NutriCompanion</p>
          <h1 className="text-2xl font-bold text-sage-700">{title}</h1>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white"
        >
          Cerrar sesión
        </button>
      </header>

      <section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-sage-100">
        <p className="text-slate-700">Hola, {profile?.full_name}.</p>
        <p className="mt-2 text-sm text-slate-500">
          Este panel se construirá en la fase 3 del proyecto. Por ahora solo se verifica el inicio de sesión y el control de roles.
        </p>
      </section>
    </main>
  );
}
