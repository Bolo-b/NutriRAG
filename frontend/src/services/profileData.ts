import type { MyProfile } from '../types/data';
import { requireSupabase } from './supabaseClient';

const GENERIC_ERROR = 'No pudimos cargar tu perfil. Intenta de nuevo.';

export async function fetchMyProfile(userId: string): Promise<MyProfile> {
  const supabase = requireSupabase();
  const [profileRes, nutriRes, patientRes] = await Promise.all([
    supabase.from('profiles').select('id, full_name, role, is_active, created_at').eq('id', userId).single(),
    supabase.from('nutritionists').select('professional_license, clinic_name').eq('id', userId).maybeSingle(),
    supabase.from('patients').select('consent_accepted_at').eq('id', userId).maybeSingle(),
  ]);

  if (profileRes.error || !profileRes.data) throw new Error(GENERIC_ERROR);

  const profile = profileRes.data as Omit<MyProfile, 'professional_license' | 'clinic_name' | 'consent_accepted_at'>;
  const nutri = nutriRes.data as { professional_license: string | null; clinic_name: string | null } | null;
  const patient = patientRes.data as { consent_accepted_at: string } | null;

  return {
    ...profile,
    professional_license: nutri?.professional_license ?? null,
    clinic_name: nutri?.clinic_name ?? null,
    consent_accepted_at: patient?.consent_accepted_at ?? null,
  };
}

export async function updateMyName(userId: string, fullName: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', userId);
  if (error) throw new Error('No pudimos guardar tu nombre. Revisa que tenga entre 2 y 120 caracteres.');
}

export async function updateNutritionistInfo(
  userId: string,
  professionalLicense: string,
  clinicName: string,
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('nutritionists')
    .update({
      professional_license: professionalLicense.trim() || null,
      clinic_name: clinicName.trim() || null,
    })
    .eq('id', userId);
  if (error) throw new Error('No pudimos guardar los datos profesionales.');
}
