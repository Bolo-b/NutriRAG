import type {
  ActivePlan,
  ContentStatus,
  EducationalItem,
  FoodLog,
  LinkedPatient,
  NutritionistOverview,
  PlanDocumentRow,
  PlanRow,
  RecentLog,
  ReportContent,
  ReportRow,
  Ticket,
  TicketPriority,
  TicketStatus,
} from '../types/data';
import { requireSupabase } from './supabaseClient';

const GENERIC_ERROR = 'No pudimos cargar la información. Intenta de nuevo.';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const ALLOWED_DOCUMENT_TYPES = ['application/pdf', 'text/plain', 'text/markdown'];
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

interface LinkRow {
  patient_id: string;
  started_at: string;
  patients: { profiles: { full_name: string } | null } | null;
}

interface PlanRowLite extends ActivePlan {
  patient_id: string;
}

interface RecentLogRow extends FoodLog {
  patient_id: string;
}

function patientNameFrom(row: { patients?: { profiles?: { full_name: string } | null } | null }): string {
  return row.patients?.profiles?.full_name ?? 'Sin nombre';
}

export async function fetchNutritionistOverview(): Promise<NutritionistOverview> {
  const supabase = requireSupabase();

  const { data: linksData, error: linksError } = await supabase
    .from('patient_nutritionist_relationships')
    .select('patient_id, started_at, patients(profiles(full_name))')
    .eq('status', 'active');

  if (linksError) throw new Error(GENERIC_ERROR);

  const links = (linksData as unknown as LinkRow[]) ?? [];
  if (links.length === 0) return { patients: [], recentLogs: [], chartLogs: [] };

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

  const plans = (plansRes.data as PlanRowLite[]) ?? [];
  const logs = (logsRes.data as RecentLogRow[]) ?? [];
  const sinceWeek = Date.now() - SEVEN_DAYS_MS;
  const nameById = new Map(links.map((link) => [link.patient_id, patientNameFrom({ patients: link.patients })]));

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

  return {
    patients,
    recentLogs,
    chartLogs: logs.map((log) => ({ logged_at: log.logged_at, patient_id: log.patient_id })),
  };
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

export async function fetchPatientPlans(patientId: string): Promise<PlanRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('nutritional_plans')
    .select('id, patient_id, title, version, status, created_at')
    .eq('patient_id', patientId)
    .order('version', { ascending: false });
  if (error) throw new Error(GENERIC_ERROR);
  return (data as PlanRow[]) ?? [];
}

export async function createDraftPlan(userId: string, patientId: string, title: string): Promise<void> {
  const supabase = requireSupabase();
  const { data: existing, error: readError } = await supabase
    .from('nutritional_plans')
    .select('version')
    .eq('patient_id', patientId)
    .order('version', { ascending: false })
    .limit(1);
  if (readError) throw new Error(GENERIC_ERROR);

  const nextVersion = (((existing as { version: number }[]) ?? [])[0]?.version ?? 0) + 1;
  const { error } = await supabase.from('nutritional_plans').insert({
    patient_id: patientId,
    nutritionist_id: userId,
    title: title.trim(),
    version: nextVersion,
    status: 'draft',
  });
  if (error) throw new Error('No pudimos crear el plan. Revisa el título e intenta de nuevo.');
}

export async function activatePlan(planId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('set_active_plan', { p_plan_id: planId });
  if (error) throw new Error('No pudimos activar el plan. Intenta de nuevo.');
}

export function validatePlanDocument(file: File): string | null {
  if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
    return 'Solo se permiten archivos PDF, de texto o Markdown.';
  }
  if (file.size <= 0 || file.size > MAX_DOCUMENT_BYTES) {
    return 'El archivo debe pesar entre 1 byte y 10 MB.';
  }
  return null;
}

export async function uploadPlanDocument(
  userId: string,
  patientId: string,
  planId: string | null,
  file: File,
): Promise<void> {
  const problem = validatePlanDocument(file);
  if (problem) throw new Error(problem);

  const supabase = requireSupabase();
  const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, '_');
  const storagePath = `${userId}/${patientId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage.from('plan-documents').upload(storagePath, file, {
    contentType: file.type,
    upsert: false,
  });
  if (uploadError) throw new Error('No pudimos subir el archivo. Intenta de nuevo.');

  const { error } = await supabase.from('plan_documents').insert({
    uploaded_by: userId,
    patient_id: patientId,
    plan_id: planId,
    scope: 'patient',
    file_name: file.name.slice(0, 255),
    mime_type: file.type,
    size_bytes: file.size,
    storage_path: storagePath,
    version: 1,
    status: 'uploaded',
  });
  if (error) throw new Error('El archivo se subió, pero no pudimos registrarlo. Avisa al equipo.');
}

export async function fetchPlanDocuments(patientId: string): Promise<PlanDocumentRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('plan_documents')
    .select('id, file_name, mime_type, size_bytes, status, created_at')
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(GENERIC_ERROR);
  return (data as PlanDocumentRow[]) ?? [];
}

export async function fetchNutritionistTickets(): Promise<Ticket[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('tickets')
    .select('id, patient_id, priority, status, summary, nutritionist_response, created_at, resolved_at, patients(profiles(full_name))')
    .order('created_at', { ascending: false });
  if (error) throw new Error(GENERIC_ERROR);
  return ((data as unknown as (Ticket & { patients: LinkRow['patients'] })[]) ?? []).map((row) => ({
    ...row,
    patientName: patientNameFrom(row),
  }));
}

export async function respondTicket(
  ticketId: string,
  response: string,
  status: TicketStatus,
  priority: TicketPriority,
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('tickets')
    .update({
      nutritionist_response: response.trim() || null,
      status,
      priority,
    })
    .eq('id', ticketId);
  if (error) throw new Error('No pudimos guardar la respuesta. Intenta de nuevo.');
}

export async function createReport(patientId: string, periodDays: 7 | 30): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.rpc('create_patient_report', {
    p_patient_id: patientId,
    p_period_days: periodDays,
  });
  if (error) throw new Error('No pudimos generar el reporte. Revisa que el paciente esté vinculado.');
}

export async function fetchReports(): Promise<ReportRow[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('reports')
    .select('id, patient_id, period_days, content, created_at, patients(profiles(full_name))')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(GENERIC_ERROR);
  return ((data as unknown as (ReportRow & { patients: LinkRow['patients'] })[]) ?? []).map((row) => ({
    ...row,
    content: row.content as ReportContent,
    patientName: patientNameFrom(row),
  }));
}

export async function fetchAllContent(): Promise<EducationalItem[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('educational_content')
    .select('id, author_id, title, summary, source_name, source_url, tags, status, created_at')
    .order('created_at', { ascending: false });
  if (error) throw new Error(GENERIC_ERROR);
  return (data as EducationalItem[]) ?? [];
}

export async function createContent(
  userId: string,
  input: { title: string; summary: string; sourceName: string; sourceUrl: string; tags: string[] },
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('educational_content').insert({
    author_id: userId,
    title: input.title.trim(),
    summary: input.summary.trim(),
    source_name: input.sourceName.trim() || null,
    source_url: input.sourceUrl.trim() || null,
    tags: input.tags,
    status: 'pendiente',
  });
  if (error) throw new Error('No pudimos guardar el contenido. Revisa los campos (la URL debe empezar con http:// o https://).');
}

export async function setContentStatus(
  contentId: string,
  userId: string,
  status: ContentStatus,
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('educational_content')
    .update({ status, reviewed_by: userId, reviewed_at: new Date().toISOString() })
    .eq('id', contentId);
  if (error) throw new Error('No pudimos actualizar el estado del contenido.');
}
