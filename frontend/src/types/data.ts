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
