import type {
  ActivePlan,
  FoodLog,
  LinkedPatient,
  NutritionistOverview,
  RecentLog,
} from '../types/data';
import { requireSupabase } from './supabaseClient';

const GENERIC_ERROR = 'No pudimos cargar la información. Intenta de nuevo.';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface LinkRow {
  patient_id: string;
  started_at: string;
  patients: { profiles: { full_name: string } | null } | null;
}

interface PlanRow extends ActivePlan {
  patient_id: string;
}

interface RecentLogRow extends FoodLog {
  patient_id: string;
}

export async function fetchNutritionistOverview(): Promise<NutritionistOverview> {
  const supabase = requireSupabase();

  const { data: linksData, error: linksError } = await supabase
    .from('patient_nutritionist_relationships')
    .select('patient_id, started_at, patients(profiles(full_name))')
    .eq('status', 'active');

  if (linksError) throw new Error(GENERIC_ERROR);

  const links = (linksData as unknown as LinkRow[]) ?? [];
  if (links.length === 0) return { patients: [], recentLogs: [] };

  const patientIds = links.map((link) => link.patient_id);

  const [plansRes, logsRes] = await Promise.all([
    supabase
      .from('nutritional_plans')
      .select('patient_id, id, title, version')
      .in('patient_id', patientIds)
      .eq('status', 'active'),
    supabase
      .from('food_logs')
      .select('id, patient_id, logged_at, meal_type, notes, food_log_items(id, food_name, quantity, unit)')
      .in('patient_id', patientIds)
      .order('logged_at', { ascending: false })
      .limit(200),
  ]);

  if (plansRes.error || logsRes.error) throw new Error(GENERIC_ERROR);

  const plans = (plansRes.data as PlanRow[]) ?? [];
  const logs = (logsRes.data as RecentLogRow[]) ?? [];
  const sinceWeek = Date.now() - SEVEN_DAYS_MS;
  const nameById = new Map(
    links.map((link) => [link.patient_id, link.patients?.profiles?.full_name ?? 'Sin nombre']),
  );

  const patients: LinkedPatient[] = links
    .map((link) => {
      const patientLogs = logs.filter((log) => log.patient_id === link.patient_id);
      const plan = plans.find((p) => p.patient_id === link.patient_id) ?? null;
      return {
        patientId: link.patient_id,
        name: nameById.get(link.patient_id) ?? 'Sin nombre',
        startedAt: link.started_at,
        plan: plan ? { id: plan.id, title: plan.title, version: plan.version } : null,
        lastLogAt: patientLogs[0]?.logged_at ?? null,
        logsLast7Days: patientLogs.filter((log) => new Date(log.logged_at).getTime() >= sinceWeek).length,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const recentLogs: RecentLog[] = logs.slice(0, 10).map((log) => ({
    ...log,
    patientName: nameById.get(log.patient_id) ?? 'Sin nombre',
  }));

  return { patients, recentLogs };
}

export async function createInvitation(expiresInDays = 7): Promise<string> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('create_invitation', {
    p_expires_in_days: expiresInDays,
  });
  if (error || typeof data !== 'string') {
    throw new Error('No pudimos crear la invitación. Intenta de nuevo.');
  }
  return data;
}
