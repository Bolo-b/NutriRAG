import { useCallback, useEffect, useState, type FormEvent } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { fetchMyProfile, updateMyName, updateNutritionistInfo } from '../services/profileData';
import type { MyProfile } from '../types/data';
import { formatDate } from '../utils/format';
import { navLinksFor } from '../utils/nav';

const ROLE_LABELS: Record<MyProfile['role'], string> = {
  patient: 'Paciente',
  nutritionist: 'Nutriólogo',
  admin: 'Administrador',
};

const inputClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sage-500 focus:ring-2 focus:ring-sage-100';

export default function SettingsPage() {
  const { user, profile, updatePassword } = useAuth();
  const [myProfile, setMyProfile] = useState<MyProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [license, setLicense] = useState('');
  const [clinic, setClinic] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const p = await fetchMyProfile(user.id);
      setMyProfile(p);
      setFullName(p.full_name);
      setLicense(p.professional_license ?? '');
      setClinic(p.clinic_name ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar tu perfil.');
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setError(null);
    setMessage(null);
    if (fullName.trim().length < 2 || fullName.trim().length > 120) {
      setError('Tu nombre debe tener entre 2 y 120 caracteres.');
      return;
    }
    setBusy(true);
    try {
      await updateMyName(user.id, fullName);
      if (myProfile?.role === 'nutritionist') {
        await updateNutritionistInfo(user.id, license, clinic);
      }
      setMessage('Perfil actualizado.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar tu perfil.');
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('La contraseña debe tener al menos 8 caracteres, con una letra y un número.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setBusy(true);
    try {
      const result = await updatePassword(newPassword);
      if (result) {
        setError(result);
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      setMessage('Contraseña actualizada.');
    } finally {
      setBusy(false);
    }
  }

  const role = myProfile?.role ?? profile?.role;
  const links = role ? navLinksFor(role) : [];

  return (
    <DashboardLayout links={links}>
      <div className="flex max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">Configuración y perfil</h1>
          <p className="mt-1 text-sm text-slate-600">Actualiza tus datos. El rol de tu cuenta no se puede cambiar desde aquí.</p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="rounded-lg bg-sage-100 px-4 py-3 text-sm text-sage-700">
            {message}
          </p>
        )}
        {!myProfile && !error && <p className="text-slate-500">Cargando tu perfil…</p>}

        {myProfile && (
          <>
            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
              <h2 className="text-lg font-semibold text-slate-800">Mis datos</h2>
              <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Rol</dt>
                  <dd className="font-medium text-slate-800">{ROLE_LABELS[myProfile.role]}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Estado</dt>
                  <dd className="font-medium text-slate-800">{myProfile.is_active ? 'Activa' : 'Inactiva'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Correo</dt>
                  <dd className="font-medium text-slate-800">{user?.email}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Cuenta creada</dt>
                  <dd className="font-medium text-slate-800">{formatDate(myProfile.created_at)}</dd>
                </div>
                {myProfile.consent_accepted_at && (
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Aviso de privacidad aceptado</dt>
                    <dd className="font-medium text-slate-800">{formatDate(myProfile.consent_accepted_at)}</dd>
                  </div>
                )}
              </dl>

              <form onSubmit={handleSaveProfile} noValidate className="mt-6 flex flex-col gap-4">
                <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                  Nombre completo
                  <input className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
                </label>

                {myProfile.role === 'nutritionist' && (
                  <>
                    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                      Cédula / licencia profesional (opcional)
                      <input className={inputClass} value={license} onChange={(e) => setLicense(e.target.value)} maxLength={50} />
                    </label>
                    <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                      Clínica o consultorio (opcional)
                      <input className={inputClass} value={clinic} onChange={(e) => setClinic(e.target.value)} maxLength={120} />
                    </label>
                  </>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="self-start rounded-lg bg-sage-600 px-4 py-2.5 font-semibold text-white hover:bg-sage-700 disabled:opacity-60"
                >
                  {busy ? 'Guardando…' : 'Guardar perfil'}
                </button>
              </form>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
              <h2 className="text-lg font-semibold text-slate-800">Cambiar contraseña</h2>
              <form onSubmit={handleChangePassword} noValidate className="mt-4 flex flex-col gap-4">
                <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                  Nueva contraseña
                  <input type="password" autoComplete="new-password" className={inputClass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                  Confirmar contraseña
                  <input type="password" autoComplete="new-password" className={inputClass} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="self-start rounded-lg bg-sage-600 px-4 py-2.5 font-semibold text-white hover:bg-sage-700 disabled:opacity-60"
                >
                  {busy ? 'Guardando…' : 'Actualizar contraseña'}
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
