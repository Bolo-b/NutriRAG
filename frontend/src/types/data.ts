import type { UserRole } from './auth';

export type MealType = 'desayuno' | 'colacion' | 'comida' | 'cena' | 'otro';

export interface FoodLogItem {
  id: string;
  food_name: string;
  quantity: number | null;
  unit: string | null;
}

export interface FoodLog {
  id: string;
  patient_id: string;
  logged_at: string;
  meal_type: MealType;
  notes: string | null;
  food_log_items: FoodLogItem[];
}

export interface ActivePlan {
  id: string;
  title: string;
  version: number;
}

export interface PatientOverview {
  plan: ActivePlan | null;
  nutritionistName: string | null;
  todayLogs: FoodLog[];
  weekLogs: { logged_at: string }[];
}

export interface LinkedPatient {
  patientId: string;
  name: string;
  startedAt: string;
  plan: ActivePlan | null;
  lastLogAt: string | null;
  logsLast7Days: number;
}

export interface RecentLog extends FoodLog {
  patientName: string;
}

export interface NutritionistOverview {
  patients: LinkedPatient[];
  recentLogs: RecentLog[];
  chartLogs: { logged_at: string; patient_id: string }[];
}

export interface FoodLogItemInput {
  food_name: string;
  quantity: number | null;
  unit: string | null;
}

export interface FoodLogInput {
  loggedAt: string;
  mealType: MealType;
  notes: string;
  items: FoodLogItemInput[];
}

export type TicketStatus = 'abierto' | 'en_proceso' | 'resuelto';
export type TicketPriority = 'baja' | 'media' | 'alta' | 'urgente';

export interface Ticket {
  id: string;
  patient_id: string;
  priority: TicketPriority;
  status: TicketStatus;
  summary: string;
  nutritionist_response: string | null;
  created_at: string;
  resolved_at: string | null;
  patientName?: string;
}

export type PlanStatus = 'draft' | 'active' | 'archived';

export interface PlanRow {
  id: string;
  patient_id: string;
  title: string;
  version: number;
  status: PlanStatus;
  created_at: string;
}

export interface PlanDocumentRow {
  id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  status: string;
  created_at: string;
}

export interface ReportContent {
  periodo_dias: number;
  periodo_inicio: string;
  periodo_fin: string;
  hechos_registrados: {
    comidas_registradas: number;
    dias_con_registros: number;
    comidas_por_tipo: Record<string, number>;
    ultimo_registro: string | null;
    solicitudes_abiertas: number;
  };
  aspectos_a_revisar: string[];
  nota: string;
}

export interface ReportRow {
  id: string;
  patient_id: string;
  period_days: number;
  content: ReportContent;
  created_at: string;
  patientName?: string;
}

export type ContentStatus = 'pendiente' | 'aprobado' | 'rechazado';

export interface EducationalItem {
  id: string;
  author_id: string;
  title: string;
  summary: string;
  source_name: string | null;
  source_url: string | null;
  tags: string[];
  status: ContentStatus;
  created_at: string;
}

export interface AdminStats {
  usuarios_total: number;
  nutriologos: number;
  pacientes: number;
  cuentas_inactivas: number;
  vinculaciones_activas: number;
  planes_activos: number;
  registros_de_comidas_7_dias: number;
  solicitudes_abiertas: number;
  contenido_pendiente_revision: number;
}

export interface AdminUserRow {
  id: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface MyProfile {
  id: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  professional_license: string | null;
  clinic_name: string | null;
  consent_accepted_at: string | null;
}
