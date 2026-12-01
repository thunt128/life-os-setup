// Row shapes mirroring supabase/schema.sql.
// Keep these in sync with the CREATE TABLE statements there.

export type TaskRow = {
  id: string;
  content: string;
  category: string | null;
  priority: number;
  starred: boolean;
  status: "active" | "done" | "archived";
  view: "today" | "week" | "month";
  created_at?: string;
};

export type HabitRow = {
  id: string;
  name: string;
  parent_id: string | null;
  date: string; // YYYY-MM-DD
  completed: boolean;
};

export type GoalRow = {
  id: string;
  content: string;
  period: "week" | "month" | null;
  created_at?: string;
};

export type FinanceRow = {
  id: string;
  label: string; // e.g. net_worth | month_change | day_change
  amount: number | null;
  as_of: string;
};

export type NutritionRow = {
  id: string;
  meal: string;
  calories: number | null;
  protein: number | null;
  eaten_at: string;
};

export type JournalRow = {
  id: string;
  date: string;
  raw_transcript: string | null;
  ai_summary: string | null;
  created_at?: string;
};

// Daily calorie target used by the Nutrition panel until a settings
// table exists. Kept here so Phase 3/5 can lift it into the DB.
export const CALORIE_TARGET = 2040;

// The six life categories the Brain panel tracks (matches the
// category values documented in schema.sql for the tasks table).
export const LIFE_CATEGORIES = [
  "legal",
  "finance",
  "content",
  "products",
  "opsec",
  "business",
] as const;
