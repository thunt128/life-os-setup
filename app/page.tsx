"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  CALORIE_TARGET,
  LIFE_CATEGORIES,
  type FinanceRow,
  type GoalRow,
  type HabitRow,
  type JournalRow,
  type NutritionRow,
  type TaskRow,
} from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  DEFAULTS                                                           */
/*  Not shown as data — used only to seed starter rows when a table   */
/*  is empty, so a fresh database still fills the dashboard on one     */
/*  click instead of staring back blank.                              */
/* ------------------------------------------------------------------ */

const DEFAULT_HABIT_GROUPS = [
  { name: "Morning", items: ["Warm-up", "Lift", "Stretch"] },
  { name: "Supplements", items: ["Creatine", "Omega-3", "Vit D", "Magnesium"] },
  { name: "Deep work", items: ["Scroll X", "Market research", "Ideate"] },
  { name: "Comms", items: ["Reply DMs", "Engage comments"] },
  { name: "Build", items: ["Portfolio", "Risk scan", "Dashboard"] },
];

const DEFAULT_GOALS = [
  "Ship the OS mobile PWA",
  "Publish 20 videos",
  "Gym every day",
  "Close 2 enterprise deals",
];

// Calendar has no table in schema.sql yet, so it stays a static
// placeholder until a calendar table lands in a later phase.
const CALENDAR = [
  { time: "09:30", label: "Standup w/ team" },
  { time: "11:30", label: "Investor call — fund II" },
  { time: "14:00", label: "Record finance video" },
  { time: "16:30", label: "1:1 with editor" },
];

/* ------------------------------------------------------------------ */
/*  HELPERS                                                            */
/* ------------------------------------------------------------------ */

const todayISODate = () => new Date().toISOString().slice(0, 10);
const startOfTodayISO = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};
const money = (n: number) =>
  "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });

/* ------------------------------------------------------------------ */
/*  SMALL UI HELPERS                                                   */
/* ------------------------------------------------------------------ */

function PanelTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <span className="panel-title">{children}</span>
      {right}
    </div>
  );
}

function Check({
  checked,
  onChange,
  label,
  meta,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  meta?: string;
}) {
  return (
    <button
      onClick={onChange}
      className="flex w-full items-center gap-2 py-1 text-left text-[13px] text-ghost hover:text-acid"
    >
      <span
        className={`flex h-3.5 w-3.5 items-center justify-center rounded-sm border ${
          checked ? "border-acid bg-acid/20 text-acid" : "border-line"
        }`}
      >
        {checked ? "✓" : ""}
      </span>
      <span className={checked ? "text-muted line-through" : ""}>{label}</span>
      {meta && <span className="ml-auto text-[11px] text-muted">{meta}</span>}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  const router = useRouter();
  const [authed, setAuthed] = useState(false);

  // Live data
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [finance, setFinance] = useState<FinanceRow[]>([]);
  const [meals, setMeals] = useState<NutritionRow[]>([]);
  const [journal, setJournal] = useState<JournalRow | null>(null);

  // Local UI state
  const [newTask, setNewTask] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [logging, setLogging] = useState(false);
  const [mealName, setMealName] = useState("");
  const [mealCals, setMealCals] = useState("");
  const [mealProtein, setMealProtein] = useState("");
  const [revealMoney, setRevealMoney] = useState(false);
  const [ask, setAsk] = useState("");

  // --- Auth gate: redirect to /login if not signed in ---
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace("/login");
      } else {
        setAuthed(true);
        loadAll();
      }
    });
  }, [router]);

  /* ----------------------------- loaders ----------------------------- */

  async function loadAll() {
    await Promise.all([
      loadTasks(),
      loadHabits(),
      loadGoals(),
      loadFinance(),
      loadMeals(),
      loadJournal(),
    ]);
  }

  async function loadTasks() {
    const { data } = await supabase
      .from("tasks")
      .select("*")
      .order("priority", { ascending: false });
    if (data) setTasks(data as TaskRow[]);
  }

  async function loadHabits() {
    const { data } = await supabase
      .from("habits")
      .select("*")
      .order("name", { ascending: true });
    if (data) setHabits(data as HabitRow[]);
  }

  async function loadGoals() {
    const { data } = await supabase
      .from("goals")
      .select("*")
      .order("created_at", { ascending: true });
    if (data) setGoals(data as GoalRow[]);
  }

  async function loadFinance() {
    const { data } = await supabase
      .from("finance")
      .select("*")
      .order("as_of", { ascending: true });
    if (data) setFinance(data as FinanceRow[]);
  }

  async function loadMeals() {
    const { data } = await supabase
      .from("nutrition")
      .select("*")
      .gte("eaten_at", startOfTodayISO())
      .order("eaten_at", { ascending: true });
    if (data) setMeals(data as NutritionRow[]);
  }

  async function loadJournal() {
    const { data } = await supabase
      .from("journal")
      .select("*")
      .order("date", { ascending: false })
      .limit(1);
    if (data && data.length) setJournal(data[0] as JournalRow);
  }

  /* ----------------------------- tasks ----------------------------- */

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    const content = newTask.trim();
    if (!content) return;
    setNewTask("");
    await supabase.from("tasks").insert({ content, starred: true, view: "today" });
    loadTasks();
  }

  async function completeTask(id: string) {
    await supabase.from("tasks").update({ status: "done" }).eq("id", id);
    loadTasks();
  }

  /* ----------------------------- habits ---------------------------- */

  async function toggleHabit(h: HabitRow) {
    await supabase
      .from("habits")
      .update({ completed: !h.completed, date: todayISODate() })
      .eq("id", h.id);
    loadHabits();
  }

  async function seedHabits() {
    for (const group of DEFAULT_HABIT_GROUPS) {
      const { data: parent } = await supabase
        .from("habits")
        .insert({ name: group.name })
        .select("id")
        .single();
      if (!parent) continue;
      await supabase
        .from("habits")
        .insert(
          group.items.map((item) => ({ name: item, parent_id: parent.id }))
        );
    }
    loadHabits();
  }

  /* ----------------------------- goals ----------------------------- */

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    const content = newGoal.trim();
    if (!content) return;
    setNewGoal("");
    await supabase.from("goals").insert({ content, period: "month" });
    loadGoals();
  }

  async function removeGoal(id: string) {
    await supabase.from("goals").delete().eq("id", id);
    loadGoals();
  }

  async function seedGoals() {
    await supabase
      .from("goals")
      .insert(DEFAULT_GOALS.map((content) => ({ content, period: "month" })));
    loadGoals();
  }

  /* --------------------------- nutrition --------------------------- */

  async function addMeal(e: React.FormEvent) {
    e.preventDefault();
    const meal = mealName.trim();
    if (!meal) return;
    const calories = mealCals ? parseInt(mealCals, 10) : null;
    const protein = mealProtein ? parseInt(mealProtein, 10) : null;
    setMealName("");
    setMealCals("");
    setMealProtein("");
    setLogging(false);
    await supabase.from("nutrition").insert({ meal, calories, protein });
    loadMeals();
  }

  /* ------------------------------ auth ----------------------------- */

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  /* --------------------------- derived ----------------------------- */

  const keyTasks = tasks.filter((t) => t.starred && t.status === "active");

  // Group habits: parents (parent_id null) hold the group name,
  // children reference a parent. Completion is persisted per-row.
  const habitGroups = useMemo(() => {
    const parents = habits.filter((h) => h.parent_id === null);
    return parents.map((p) => ({
      id: p.id,
      name: p.name,
      items: habits.filter((h) => h.parent_id === p.id),
    }));
  }, [habits]);

  const allHabitItems = useMemo(
    () => habits.filter((h) => h.parent_id !== null),
    [habits]
  );
  const habitPct =
    allHabitItems.length === 0
      ? 0
      : Math.round(
          (allHabitItems.filter((h) => h.completed).length /
            allHabitItems.length) *
            100
        );

  // Finance: read labelled rows; sparkline from net_worth history.
  const financeByLabel = (label: string) => {
    const rows = finance.filter((f) => f.label === label);
    return rows.length ? rows[rows.length - 1].amount ?? 0 : 0;
  };
  const netWorth = financeByLabel("net_worth");
  const monthChange = financeByLabel("month_change");
  const dayChange = financeByLabel("day_change");
  const netWorthHistory = finance
    .filter((f) => f.label === "net_worth")
    .map((f) => f.amount ?? 0);
  const hasFinance = finance.length > 0;
  const barMax = Math.max(1, ...netWorthHistory);

  // Nutrition totals from today's meals.
  const consumedCals = meals.reduce((s, m) => s + (m.calories ?? 0), 0);
  const consumedProtein = meals.reduce((s, m) => s + (m.protein ?? 0), 0);
  const kcalLeft = Math.max(CALORIE_TARGET - consumedCals, 0);

  // Kanban columns from live tasks grouped by view.
  const kanban = {
    today: tasks.filter((t) => t.status === "active" && t.view === "today"),
    week: tasks.filter((t) => t.status === "active" && t.view === "week"),
    month: tasks.filter((t) => t.status === "active" && t.view === "month"),
  };

  // Brain categories: live counts of active tasks per category.
  const categoryCounts = LIFE_CATEGORIES.map((key) => {
    const n = tasks.filter(
      (t) => t.status === "active" && t.category === key
    ).length;
    return { key, note: n ? `${n} open` : "clear", warn: false };
  });

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink text-muted">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink px-3 pb-28 pt-4 text-ghost md:px-5">
      {/* HEADER */}
      <header className="mb-4 flex items-center justify-between border-b border-line pb-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-semibold tracking-tight text-acid">Operator</h1>
          <span className="panel-title">Personal OS · V1</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="panel-title">{today} · {new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</span>
          <button onClick={signOut} className="chip hover:text-acid">Sign out</button>
        </div>
      </header>

      {/* GRID */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="space-y-3 lg:col-span-3">
          {/* Finance Pulse — LIVE from Supabase */}
          <section className="panel">
            <PanelTitle
              right={
                <button onClick={() => setRevealMoney((v) => !v)} className="chip hover:text-acid">
                  {revealMoney ? "Hide" : "Reveal"}
                </button>
              }
            >
              Finance Pulse
            </PanelTitle>
            {hasFinance ? (
              <>
                <div className={revealMoney ? "" : "select-none blur-md"}>
                  <div className="text-3xl font-semibold text-acid">{money(netWorth)}</div>
                  <div className="mt-1 flex gap-4 text-[12px]">
                    <span className="text-acidDim">Month +{money(monthChange)}</span>
                    <span className="text-acidDim">Today +{money(dayChange)}</span>
                  </div>
                </div>
                {netWorthHistory.length > 1 && (
                  <div className="mt-3 flex h-12 items-end gap-1">
                    {netWorthHistory.map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-sm bg-acid/60"
                        style={{ height: `${Math.round((h / barMax) * 100)}%` }}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="py-1 text-[12px] text-muted">
                No finance data yet. Add rows to the <code>finance</code> table
                (labels <code>net_worth</code>, <code>month_change</code>,{" "}
                <code>day_change</code>) to light this up.
              </p>
            )}
          </section>

          {/* Key Tasks — LIVE from Supabase */}
          <section className="panel">
            <PanelTitle right={<span className="text-[10px] text-acidDim">live</span>}>
              Key Tasks · Today
            </PanelTitle>
            {keyTasks.length === 0 && (
              <p className="py-1 text-[12px] text-muted">No starred tasks yet — add one below.</p>
            )}
            {keyTasks.map((t) => (
              <Check
                key={t.id}
                checked={false}
                onChange={() => completeTask(t.id)}
                label={t.content}
                meta={t.category ?? undefined}
              />
            ))}
            <form onSubmit={addTask} className="mt-2 flex gap-2">
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="+ add a key task"
                className="flex-1 rounded border border-line bg-panel2 px-2 py-1 text-[12px] text-ghost outline-none placeholder:text-muted focus:border-acid/50"
              />
              <button className="chip hover:text-acid">Add</button>
            </form>
          </section>

          {/* Daily Habits — LIVE from Supabase */}
          <section className="panel">
            <PanelTitle right={<span className="text-[11px] text-acid">{habitPct}%</span>}>
              Daily Habits
            </PanelTitle>
            <div className="mb-3 h-1 w-full overflow-hidden rounded bg-line">
              <div className="h-full bg-acid transition-all" style={{ width: `${habitPct}%` }} />
            </div>
            {habitGroups.length === 0 ? (
              <div className="space-y-2">
                <p className="text-[12px] text-muted">No habits yet.</p>
                <button onClick={seedHabits} className="chip hover:text-acid">
                  + Add starter habits
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {habitGroups.map((g) => {
                  const n = g.items.filter((h) => h.completed).length;
                  return (
                    <div key={g.id}>
                      <div className="mb-1 flex justify-between text-[11px] text-muted">
                        <span className="uppercase tracking-wider">{g.name}</span>
                        <span>{n}/{g.items.length}</span>
                      </div>
                      {g.items.map((item) => (
                        <Check
                          key={item.id}
                          checked={item.completed}
                          onChange={() => toggleHabit(item)}
                          label={item.name}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* CENTER COLUMN */}
        <div className="space-y-3 lg:col-span-5">
          {/* Kanban — LIVE from tasks (grouped by view) */}
          <section className="panel">
            <PanelTitle>CRM · Kanban</PanelTitle>
            <div className="grid grid-cols-3 gap-2">
              {(["today", "week", "month"] as const).map((col) => (
                <div key={col} className="rounded border border-line bg-panel2 p-2">
                  <div className="mb-2 text-[10px] uppercase tracking-wider text-muted">
                    {col === "today" ? "Today" : col === "week" ? "This week" : "This month"}
                  </div>
                  <div className="space-y-2">
                    {kanban[col].length === 0 && (
                      <div className="text-[11px] text-muted">—</div>
                    )}
                    {kanban[col].map((t) => (
                      <div key={t.id} className="rounded border border-line bg-panel p-2 text-[12px] text-ghost">
                        {t.content}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Brain — life categories, LIVE counts from tasks */}
          <section className="panel">
            <PanelTitle>Brain · Life Categories</PanelTitle>
            <div className="grid grid-cols-2 gap-2">
              {categoryCounts.map((c) => (
                <div
                  key={c.key}
                  className={`rounded border bg-panel2 p-3 ${
                    c.warn ? "border-acid/40" : "border-line"
                  }`}
                >
                  <div className={`text-[12px] uppercase tracking-wider ${c.warn ? "text-acid" : "text-ghost"}`}>
                    {c.key}
                  </div>
                  <div className="mt-1 text-[11px] text-muted">{c.note}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Journal — latest entry from Supabase (voice capture lands in Phase 4) */}
          <section className="panel">
            <PanelTitle>Journal</PanelTitle>
            <button className="mb-3 flex w-full items-center justify-center gap-2 rounded border border-acid/40 bg-acid/5 py-2 text-[12px] text-acid hover:bg-acid/10">
              <span className="h-2 w-2 rounded-full bg-acid" />
              Hold to voice-note your day
            </button>
            <div className="text-[11px] text-muted">
              {journal ? (
                <>
                  <div className="mb-1 uppercase tracking-wider">
                    {new Date(journal.date).toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                  {journal.ai_summary || journal.raw_transcript || "—"}
                </>
              ) : (
                <>
                  <div className="mb-1 uppercase tracking-wider">No entries yet</div>
                  Your journal is empty. Voice capture arrives in Phase 4.
                </>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-3 lg:col-span-4">
          {/* Calendar (static until a calendar table exists) */}
          <section className="panel">
            <PanelTitle right={<span className="h-1.5 w-1.5 rounded-full bg-acid" />}>
              Calendar · Today
            </PanelTitle>
            <div className="space-y-1">
              {CALENDAR.map((e, i) => (
                <div key={i} className="flex gap-3 rounded border border-line bg-panel2 px-2 py-1.5 text-[12px]">
                  <span className="text-acidDim">{e.time}</span>
                  <span className="text-ghost">{e.label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Goals — LIVE from Supabase */}
          <section className="panel">
            <PanelTitle>Goals · This Month</PanelTitle>
            {goals.length === 0 ? (
              <div className="space-y-2">
                <p className="text-[12px] text-muted">No goals yet.</p>
                <button onClick={seedGoals} className="chip hover:text-acid">
                  + Add starter goals
                </button>
              </div>
            ) : (
              <ol className="space-y-1.5">
                {goals.map((g, i) => (
                  <li key={g.id} className="group flex items-center gap-2 text-[13px] text-ghost">
                    <span className="text-acidDim">{i + 1}</span>
                    <span className="flex-1">{g.content}</span>
                    <button
                      onClick={() => removeGoal(g.id)}
                      className="text-[11px] text-muted opacity-0 transition hover:text-acid group-hover:opacity-100"
                      aria-label="Remove goal"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <form onSubmit={addGoal} className="mt-3 flex gap-2">
              <input
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
                placeholder="+ add a goal"
                className="flex-1 rounded border border-line bg-panel2 px-2 py-1 text-[12px] text-ghost outline-none placeholder:text-muted focus:border-acid/50"
              />
              <button className="chip hover:text-acid">Add</button>
            </form>
          </section>

          {/* Nutrition — LIVE from Supabase */}
          <section className="panel">
            <PanelTitle
              right={
                <button onClick={() => setLogging((v) => !v)} className="chip hover:text-acid">
                  {logging ? "Close" : "+ Log"}
                </button>
              }
            >
              Nutrition
            </PanelTitle>
            {logging && (
              <form onSubmit={addMeal} className="mb-3 space-y-2">
                <input
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  placeholder="meal"
                  className="w-full rounded border border-line bg-panel2 px-2 py-1 text-[12px] text-ghost outline-none placeholder:text-muted focus:border-acid/50"
                />
                <div className="flex gap-2">
                  <input
                    value={mealCals}
                    onChange={(e) => setMealCals(e.target.value)}
                    inputMode="numeric"
                    placeholder="kcal"
                    className="w-full rounded border border-line bg-panel2 px-2 py-1 text-[12px] text-ghost outline-none placeholder:text-muted focus:border-acid/50"
                  />
                  <input
                    value={mealProtein}
                    onChange={(e) => setMealProtein(e.target.value)}
                    inputMode="numeric"
                    placeholder="protein g"
                    className="w-full rounded border border-line bg-panel2 px-2 py-1 text-[12px] text-ghost outline-none placeholder:text-muted focus:border-acid/50"
                  />
                  <button className="chip hover:text-acid">Add</button>
                </div>
              </form>
            )}
            <div className="space-y-1">
              {meals.length === 0 && (
                <p className="py-1 text-[12px] text-muted">Nothing logged today.</p>
              )}
              {meals.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded border border-line bg-panel2 px-2 py-1.5 text-[12px]">
                  <span className="text-ghost">{m.meal}</span>
                  <span className="text-muted">{m.calories ?? 0} kcal · {m.protein ?? 0}p</span>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Stat n={consumedCals} label="kcal" />
              <Stat n={consumedProtein} label="protein g" />
              <Stat n={kcalLeft} label="kcal left" />
            </div>
          </section>
        </div>
      </div>

      {/* ASK BAR */}
      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-ink/95 px-3 py-3 backdrop-blur md:px-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            alert("Wired in Phase 3 (AI): this will ask Claude using your live task data.");
          }}
          className="mx-auto flex max-w-5xl gap-2"
        >
          <input
            value={ask}
            onChange={(e) => setAsk(e.target.value)}
            placeholder="Ask your OS:  what are the top 3 things I should do right now?"
            className="flex-1 rounded border border-line bg-panel px-3 py-2 text-[13px] text-ghost outline-none placeholder:text-muted focus:border-acid/50"
          />
          <button className="rounded bg-acid px-5 py-2 text-[13px] font-semibold text-ink hover:bg-acid/90">
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded border border-line bg-panel2 py-2">
      <div className="text-lg font-semibold text-acid">{n}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted">{label}</div>
    </div>
  );
}
