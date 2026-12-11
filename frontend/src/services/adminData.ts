import type { AdminStats, AdminUserRow } from '../types/data';
import { requireSupabase } from './supabaseClient';

const GENERIC_ERROR = 'No pudimos cargar la información. Intenta de nuevo.';

export async function fetchAdminStats(): Promise<AdminStats> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('admin_platform_stats');
  if (error || !data) throw new Error(GENERIC_ERROR);
  return data as AdminStats;
}

export async function fetchUsers(): Promise<AdminUserRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, is_active, created_at')
    .order('created_at', { ascending: false });
  if (error) throw new Error(GENERIC_ERROR);
  return (data as AdminUserRow[]) ?? [];
}

export async function setUserActive(userId: string, active: boolean): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('profiles').update({ is_active: active }).eq('id', userId);
  if (error) throw new Error('No pudimos cambiar el estado de la cuenta.');
}
