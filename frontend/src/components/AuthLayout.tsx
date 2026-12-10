import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured } from '../services/supabaseClient';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export default function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-sage-100">
        <Link to="/" className="text-sm font-semibold uppercase tracking-wider text-sage-600">
          NutriCompanion
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-sage-700">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-slate-600">{subtitle}</p>}

        {!isSupabaseConfigured && (
          <p className="mt-4 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800">
            Supabase no está configurado. Revisa frontend/.env.local.
          </p>
        )}

        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
      </div>
    </main>
  );
}
