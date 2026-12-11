import type {
  ActivePlan,
  EducationalItem,
  FoodLog,
  FoodLogInput,
  PatientOverview,
  PlanRow,
  Ticket,
  TicketPriority,
} from '../types/data';
import { requireSupabase } from './supabaseClient';

const FOOD_LOG_SELECT = 'id, patient_id, logged_at, meal_type, notes, food_log_items(id, food_name, quantity, unit)';

const GENERIC_ERROR = 'No pudimos cargar la información. Intenta de nuevo.';

function startOfToday(): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

interface NutritionistEmbed {
  nutritionists: { profiles: { full_name: string } | null } | null;
}

export async function fetchPatientOverview(patientId: string): Promise<PatientOverview> {
  const supabase = requireSupabase();

  const [planRes, linkRes, todayRes, weekRes] = await Promise.all([
    supabase
      .from('nutritional_plans')
      .select('id, title, version')
      .eq('patient_id', patientId)
      .eq('status', 'active')
      .maybeSingle(),
    supabase
      .from('patient_nutritionist_relationships')
      .select('nutritionists(profiles(full_name))')
      .eq('patient_id', patientId)
      .eq('status', 'active')
      .maybeSingle(),
    supabase
      .from('food_logs')
      .select(FOOD_LOG_SELECT)
      .eq('patient_id', patientId)
      .gte('logged_at', startOfToday())
      .order('logged_at', { ascending: false }),
    supabase
      .from('food_logs')
      .select('logged_at')
      .eq('patient_id', patientId)
      .gte('logged_at', daysAgo(7)),
  ]);

  if (planRes.error || linkRes.error || todayRes.error || weekRes.error) {
    throw new Error(GENERIC_ERROR);
  }

  const link = linkRes.data as NutritionistEmbed | null;

  return {
    plan: (planRes.data as ActivePlan | null) ?? null,
    nutritionistName: link?.nutritionists?.profiles?.full_name ?? null,
    todayLogs: (todayRes.data as FoodLog[]) ?? [],
    weekLogs: (weekRes.data as { logged_at: string }[]) ?? [],
  };
}

export async function fetchPatientPlanHistory(patientId: string): Promise<PlanRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('nutritional_plans')
    .select('id, patient_id, title, version, status, created_at')
    .eq('patient_id', patientId)
    .neq('status', 'draft')
    .order('version', { ascending: false });
  if (error) throw new Error(GENERIC_ERROR);
  return (data as PlanRow[]) ?? [];
}

export async function fetchFoodLogs(patientId: string, limit = 50): Promise<FoodLog[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('food_logs')
    .select(FOOD_LOG_SELECT)
    .eq('patient_id', patientId)
    .order('logged_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(GENERIC_ERROR);
  return (data as FoodLog[]) ?? [];
}

export async function createFoodLog(input: FoodLogInput): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('create_food_log', {
    p_logged_at: input.loggedAt,
    p_meal_type: input.mealType,
    p_notes: input.notes,
    p_client_request_id: crypto.randomUUID(),
    p_items: input.items,
  });

  if (error) throw new Error('No pudimos guardar el registro. Revisa los datos e intenta de nuevo.');
}

export async function updateFoodLog(logId: string, input: FoodLogInput): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('update_food_log', {
    p_log_id: logId,
    p_logged_at: input.loggedAt,
    p_meal_type: input.mealType,
    p_notes: input.notes,
    p_items: input.items,
  });

  if (error) throw new Error('No pudimos actualizar el registro. Revisa los datos e intenta de nuevo.');
}

export async function deleteFoodLog(logId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('food_logs').delete().eq('id', logId);
  if (error) throw new Error('No pudimos eliminar el registro. Intenta de nuevo.');
}

export async function redeemInvitation(code: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('redeem_invitation', { p_code: code.trim() });
  if (error) {
    throw new Error('La invitación no es válida, ya fue usada o venció.');
  }
}

export async function fetchMyTickets(): Promise<Ticket[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('tickets')
    .select('id, patient_id, priority, status, summary, nutritionist_response, created_at, resolved_at')
    .order('created_at', { ascending: false });
  if (error) throw new Error(GENERIC_ERROR);
  return (data as Ticket[]) ?? [];
}

export async function createSupportTicket(summary: string, priority: TicketPriority): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('create_support_ticket', {
    p_summary: summary,
    p_priority: priority,
  });
  if (error) {
    throw new Error(
      error.message.includes('vinculado')
        ? 'Necesitas estar vinculado con un nutriólogo para solicitar atención.'
        : 'No pudimos enviar tu solicitud. Intenta de nuevo.',
    );
  }
}

export async function fetchApprovedContent(): Promise<EducationalItem[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('educational_content')
    .select('id, author_id, title, summary, source_name, source_url, tags, status, created_at')
    .eq('status', 'aprobado')
    .order('created_at', { ascending: false });
  if (error) throw new Error(GENERIC_ERROR);
  return (data as EducationalItem[]) ?? [];
}
