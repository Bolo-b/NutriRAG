import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export interface NavLink {
  to: string;
  label: string;
}

interface DashboardLayoutProps {
  links: NavLink[];
  children: ReactNode;
}

export default function DashboardLayout({ links, children }: DashboardLayoutProps) {
  const { profile, signOut } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen">
      <header className="border-b border-sage-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex flex-wrap items-center gap-6">
            <span className="font-bold text-sage-700">NutriCompanion</span>
            <nav className="flex flex-wrap gap-4 text-sm">
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={
                    location.pathname === link.to
                      ? 'font-semibold text-sage-700'
                      : 'text-slate-600 hover:text-sage-700'
                  }
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <span>{profile?.full_name}</span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-white"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
