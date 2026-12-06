import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { EQUIPMENT, FITNESS_LEVELS, GOALS } from "../constants.js";
import { buildDefaultTodayMeals, getLast7DaysNutrition } from "../data/foodCatalog.js";
import { detectInjuries } from "../utils/injuryRules.js";
import "../styles/progress-pages.css";

const labelFor = (list, val) => list.find((o) => o.value === val)?.label ?? val;
const LOWER_MUSCLES = new Set(["legs", "glutes", "calves", "hamstrings", "quads"]);

function computeBMI(weightKg, heightCm) {
  const w = Number(weightKg);
  const h = Number(heightCm);
  if (!w || !h || w <= 0 || h <= 0) return null;
  const val = w / ((h / 100) ** 2);
  const rounded = Math.round(val * 10) / 10;
  let category = "Normal";
  let cls = "normal";
  if (rounded < 18.5) {
    category = "Underweight";
    cls = "under";
  } else if (rounded >= 30) {
    category = "Obese";
    cls = "obese";
  } else if (rounded >= 25) {
    category = "Overweight";
    cls = "over";
  }
  return { value: rounded, category, cls };
}

function localDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function actionFor(item) {
  if (item.id && item.id.startsWith("daily-meal-")) return { to: "/daily-meal", label: "Open Daily Meal →" };
  if (item.id === "sync-profile-weight") return { to: "/profile", label: "Edit Profile →" };
  if (item.id === "equipment-picks") return { to: "/exercises", label: "Exercise Library →" };
  if (item.category === "workout") return { to: "/workouts", label: "Open Workout Log →" };
  if (item.category === "nutrition") return { to: "/progress", label: "Update Progress →" };
  if (item.category === "form") return { to: "/form-check", label: "Check Form →" };
  return { to: "/dashboard", label: "View Dashboard →" };
}

function buildDailyMealTips(todayMeal, nutrition7Days, plan, profile) {
  if (!plan && !profile) return [];

  const w = Number(profile?.weight) || 70;
  const active = profile?.activity !== "sedentary";
  const calTarget = plan?.daily_calorie_target
    ? Number(plan.daily_calorie_target)
    : Math.round((10 * w + 6.25 * (Number(profile?.height) || 170) - 5 * (Number(profile?.age) || 25) + (profile?.sex === "female" ? -161 : 5)) * 1.375);
  const protMin = plan?.protein_min_g ?? Math.round(w * (active ? 1.5 : 1));
  const protMax = plan?.protein_max_g ?? Math.round(w * (active ? 2 : 1));
  const proteinRange = protMin === protMax ? `${protMin}g` : `${protMin}–${protMax}g`;

  const calToday = todayMeal?.calories || 0;
  const protToday = todayMeal?.protein || 0;
  const calDiff = calTarget - calToday;
  const loggedDays = nutrition7Days.filter((d) => d.isLogged);
  const avgCal = loggedDays.length
    ? Math.round(loggedDays.reduce((s, d) => s + d.calories, 0) / loggedDays.length)
    : 0;

  const tips = [];

  // 1. Calorie Tip based on Daily Meal input vs target
  if (calToday === 0) {
    tips.push({
      id: "daily-meal-calories",
      category: "nutrition",
      title: `Daily Meal: Log your meals toward ${calTarget} kcal target`,
      detail: `No foods are logged in Daily Meal for today yet. Start filling Meal 1–6 toward your ${calTarget} kcal target using staples like Rolled Oats (389 kcal/100g), Whole Eggs (72 kcal each), Cooked White Rice (130 kcal/100g), and Cooked Chicken Breast (165 kcal/100g).`,
      reason: `Today's Daily Meal shows 0 kcal against your ${calTarget} kcal profile target.`,
    });
  } else if (calDiff > 250) {
    tips.push({
      id: "daily-meal-calories",
      category: "nutrition",
      title: `Daily Meal: ${calDiff} kcal remaining to hit today's calorie target`,
      detail: `You've logged ${calToday} kcal today (${avgCal > 0 ? `7-day avg: ${avgCal} kcal/day` : "today"}) against your ${calTarget} kcal target. To close the ${calDiff} kcal gap cleanly, add energy-rich Daily Meal items like Rolled Oats (389 kcal/100g), Cooked White Rice (130 kcal/100g), Peanut Butter (94 kcal/tbsp), Almonds (104 kcal/15 pcs), or a Medium Banana (105 kcal).`,
      reason: `Daily Meal intake (${calToday} kcal) is ${calDiff} kcal below your ${calTarget} kcal target.`,
    });
  } else if (calDiff < -150) {
    const over = Math.abs(calDiff);
    tips.push({
      id: "daily-meal-calories",
      category: "nutrition",
      title: `Daily Meal: ${over} kcal over your daily calorie target`,
      detail: `Today's logged meals total ${calToday} kcal (${over} kcal above your ${calTarget} kcal target). For lighter volume on upcoming meals, swap toward Mixed Green Salad (20 kcal/100g), Spinach (23 kcal/100g), Boiled Potato (87 kcal/100g), and lean Cooked Tilapia Fish (128 kcal/100g) while moderating Butter, Honey, or Olive Oil portions.`,
      reason: `Daily Meal intake (${calToday} kcal) exceeds your ${calTarget} kcal profile target.`,
    });
  } else {
    tips.push({
      id: "daily-meal-calories",
      category: "nutrition",
      title: `Daily Meal calories are right on target (${calToday} / ${calTarget} kcal)`,
      detail: `Great balance! Today's Daily Meal total (${calToday} kcal) sits right within your ${calTarget} kcal target zone. Keep distributing meals steadily across Meal 1–6 to sustain steady energy.`,
      reason: `Daily Meal calories (${calToday} kcal) match your ${calTarget} kcal target.`,
    });
  }

  // 2. Protein Tip based on Daily Meal input vs target
  if (protToday < protMin) {
    const gap = Math.round((protMin - protToday) * 10) / 10;
    tips.push({
      id: "daily-meal-protein",
      category: "nutrition",
      title: `Boost Daily Meal protein by ${gap}g to reach ${proteinRange}`,
      detail: `Your Daily Meal intake currently provides ${protToday}g protein out of your ${proteinRange} target. High-protein additions from your Daily Meal list: 100g Cooked Chicken Breast (+31g protein, 165 kcal), 100g Cooked Tilapia Fish (+26.2g, 128 kcal), 2 Whole Eggs (+12.6g, 144 kcal), or 100g Boiled Chickpeas / Chola (+8.9g, 164 kcal).`,
      reason: `Daily Meal protein (${protToday}g) is below your ${proteinRange} profile target.`,
    });
  } else if (protToday <= protMax) {
    tips.push({
      id: "daily-meal-protein",
      category: "nutrition",
      title: `Daily Meal protein is in your optimal target range (${protToday}g)`,
      detail: `Nice work hitting ${protToday}g protein today inside your ${proteinRange} daily goal. Pair remaining meals with Plain Yogurt / Tok Doi (3.5g/100g), Spinach, or Seasonal Vitamin C Fruits for smooth recovery and micronutrients.`,
      reason: `Daily Meal protein (${protToday}g) meets your ${proteinRange} profile target.`,
    });
  } else {
    const extra = Math.round((protToday - protMax) * 10) / 10;
    tips.push({
      id: "daily-meal-protein",
      category: "nutrition",
      title: `Daily Meal protein goal exceeded (${protToday}g logged)`,
      detail: `You've reached ${protToday}g protein today (+${extra}g over ${protMax}g max). Your muscle protein synthesis needs are well covered—focus the rest of your day's intake on hydration, Mixed Green Salad, Spinach, or Seasonal Vitamin C Fruits.`,
      reason: `Daily Meal protein (${protToday}g) is above your ${proteinRange} range.`,
    });
  }

  return tips;
}

function buildLiveCrossPageTips({ profile, stats, workouts, weights, exercises }) {
  if (!profile) return [];
  const tips = [];

  // 1. Progress weight vs Profile weight sync check
  if (weights.length > 0 && stats.latestWeight !== null && profile.weight != null) {
    const diff = Number(stats.latestWeight) - Number(profile.weight);
    if (Math.abs(diff) >= 1.5) {
      tips.push({
        id: "sync-profile-weight",
        category: "nutrition",
        title: `Update your Profile weight (${profile.weight} kg → ${stats.latestWeight} kg)`,
        detail: `Your latest Progress log is ${stats.latestWeight} kg, while your Profile still uses ${profile.weight} kg. Updating Profile keeps your Dashboard calorie/protein targets and Diet Plan portions accurate.`,
        reason: `Latest Progress weight differs by ${Math.abs(diff).toFixed(1)} kg from your Profile.`,
      });
    }
  }

  // 2. Workout Log upper/lower split balance check
  if (workouts.length >= 3) {
    if (stats.lowerCount === 0 && stats.upperCount >= 3) {
      tips.push({
        id: "workout-split-balance",
        category: "workout",
        title: "Add Lower Body exercises to balance your training",
        detail: `You have ${stats.upperCount} Upper Body logs and 0 Lower Body logs so far. Include squats, glute bridges, Romanian deadlifts, or calf raises in your Workout Log for balanced strength.`,
        reason: "Detected from your Workout Log upper/lower exercise split.",
      });
    } else if (stats.upperCount === 0 && stats.lowerCount >= 3) {
      tips.push({
        id: "workout-split-balance",
        category: "workout",
        title: "Add Upper Body exercises to balance your training",
        detail: `You have ${stats.lowerCount} Lower Body logs and 0 Upper Body logs so far. Mix in push-ups, rows, shoulder presses, or curls in your Workout Log.`,
        reason: "Detected from your Workout Log upper/lower exercise split.",
      });
    }
  }

  // 3. Injury adaptation check (also covers API mode if backend omitted it)
  const detected = detectInjuries(profile.limitations);
  if (detected.length > 0) {
    const injuryNames = detected.map((i) => i.label).join(", ");
    tips.push({
      id: "injury-adaptation",
      category: "workout",
      title: `Exercise adaptations for your ${injuryNames} injury`,
      detail: `Your profile records "${profile.limitations}". Exercises placing stress on your ${injuryNames} are flagged with safer alternatives in Exercise Routine and Workout Log.`,
      reason: `Profile limitation detected: "${profile.limitations}".`,
    });
  }

  // 4. Equipment & location routine tip
  const equip = Array.isArray(profile.equipment) && profile.equipment.length ? profile.equipment : ["bodyweight"];
  const available = new Set([...equip, "bodyweight"]);
  if (profile.location === "gym" && (available.has("gym_machines") || available.has("dumbbell"))) {
    available.add("barbell");
  }
  const matchingCount = exercises.filter((ex) => {
    if (profile.location === "home" && (ex.location === "gym" || ex.routine_type === "gym_beginner" || ex.routine_type === "intermediate_split")) {
      return false;
    }
    const req = Array.isArray(ex.equipment) && ex.equipment.length ? ex.equipment : ["bodyweight"];
    return req.some((eq) => available.has(eq));
  }).length;

  if (matchingCount > 0) {
    const equipNames = equip.map((eq) => labelFor(EQUIPMENT, eq)).join(", ");
    tips.push({
      id: "equipment-picks",
      category: "general",
      title: `${matchingCount} exercises matched to your ${profile.location === "gym" ? "gym" : "home"} setup`,
      detail: `Your ${labelFor(FITNESS_LEVELS, profile.fitness_level)} routine is synced to ${profile.location === "gym" ? "At a gym" : "At home"} (${equipNames}). Open Exercise Routine to see sets, reps, rest times, and form cues.`,
      reason: "Synced from your Profile workout location, level, and equipment.",
    });
  }

  return tips;
}

const CAT_LABELS = {
  workout: "Workout",
  nutrition: "Nutrition",
  form: "Form & Safety",
  general: "General",
};

export default function Recommendations() {
  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [plan, setPlan] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [weights, setWeights] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [nutritionTick, setNutritionTick] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const loadAll = (initial = false) => {
      Promise.all([
        api.getRecommendations(),
        api.getProfile(),
        api.getNutritionPlan(),
        api.listWorkouts(),
        api.listWeights(),
        api.getExercises(),
      ])
        .then(([rec, p, n, logs, w, exList]) => {
          if (cancelled) return;
          setData(rec);
          setProfile(p);
          setPlan(n);
          setWorkouts(logs || []);
          setWeights(w || []);
          setExercises(exList || []);
        })
        .catch((err) => {
          if (!cancelled) setError(err.message);
        })
        .finally(() => {
          if (!cancelled && initial) setLoading(false);
        });
    };

    loadAll(true);
    const syncOnFocus = () => {
      loadAll(false);
      setNutritionTick((t) => t + 1);
    };
    const syncStorage = () => setNutritionTick((t) => t + 1);
    window.addEventListener("focus", syncOnFocus);
    window.addEventListener("storage", syncStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", syncOnFocus);
      window.removeEventListener("storage", syncStorage);
    };
  }, []);

  const defaultTodayMeals = useMemo(
    () => buildDefaultTodayMeals(profile, plan),
    [profile, plan]
  );

  const nutrition7Days = useMemo(
    () => getLast7DaysNutrition(localDateStr(0), defaultTodayMeals),
    [defaultTodayMeals, nutritionTick]
  );

  const stats = useMemo(() => {
    const cutoffStr = localDateStr(-6);
    const recentDays = new Set(workouts.filter((w) => w.date >= cutoffStr).map((w) => w.date)).size;

    const exById = new Map(exercises.map((ex) => [ex.id, ex]));
    let upperCount = 0;
    let lowerCount = 0;
    for (const w of workouts) {
      const ex = exById.get(w.exercise_id);
      const isLower = ex?.body_part
        ? ex.body_part === "lower"
        : LOWER_MUSCLES.has((ex?.muscle_group || "").toLowerCase());
      if (isLower) lowerCount += 1;
      else upperCount += 1;
    }

    const sortedWeights = [...weights].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const latestWeight = sortedWeights.length
      ? sortedWeights[sortedWeights.length - 1].weight_kg
      : profile?.weight ?? null;
    const weightChange = sortedWeights.length >= 2
      ? sortedWeights[sortedWeights.length - 1].weight_kg - sortedWeights[0].weight_kg
      : null;

    let bmi = null;
    if (latestWeight !== null && profile?.height) {
      bmi = computeBMI(latestWeight, profile.height);
    } else if (plan?.bmi) {
      const v = Number(plan.bmi);
      let cls = "normal";
      if (v < 18.5) cls = "under";
      else if (v >= 30) cls = "obese";
      else if (v >= 25) cls = "over";
      bmi = { value: v, category: plan.bmi_category || "Normal", cls };
    }

    return { recentDays, upperCount, lowerCount, latestWeight, weightChange, bmi };
  }, [workouts, weights, exercises, profile, plan]);

  const todayMeal = nutrition7Days[nutrition7Days.length - 1] || { calories: 0, protein: 0 };
  const dailyMealTips = useMemo(
    () => buildDailyMealTips(todayMeal, nutrition7Days, plan, profile),
    [todayMeal, nutrition7Days, plan, profile]
  );
  const crossPageTips = useMemo(
    () => buildLiveCrossPageTips({ profile, stats, workouts, weights, exercises }),
    [profile, stats, workouts, weights, exercises]
  );
  const items = useMemo(() => {
    const merged = [...dailyMealTips, ...(data?.items || []), ...crossPageTips];
    const seen = new Set();
    return merged.filter((item) => {
      if (!item?.id || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [dailyMealTips, data, crossPageTips]);

  if (loading) return <p>Loading your recommendations...</p>;
  if (error) return <p className="error">{error}</p>;

  if (!data || !profile) {
    return (
      <div className="rc-card narrow" style={{ marginLeft: "auto", marginRight: "auto" }}>
        <h1>Recommendations</h1>
        <p>Fill in your fitness profile first, then personalized tips based on your profile and progress will appear here.</p>
        <Link className="btn" to="/profile">Complete my profile</Link>
      </div>
    );
  }

  const currentBMI = stats.bmi;

  const proteinText = plan
    ? (plan.protein_min_g === plan.protein_max_g
        ? `${plan.protein_min_g} g`
        : `${plan.protein_min_g}–${plan.protein_max_g} g`)
    : "-";

  const categories = ["workout", "nutrition", "form", "general"].filter((cat) =>
    items.some((r) => r.category === cat)
  );
  const visibleItems = categoryFilter === "all"
    ? items
    : items.filter((r) => r.category === categoryFilter);

  const changeText = stats.weightChange === null
    ? "Need 2+ weight logs"
    : `${stats.weightChange > 0 ? "+" : ""}${stats.weightChange.toFixed(1)} kg trend`;

  return (
    <div className="rc-page">
      <div className="rc-header">
        <div>
          <h1>Recommendations</h1>
          <p className="muted">Personalized advice synced with your fitness profile, workout logs, and weight progress.</p>
        </div>
        <Link className="rc-action-link" to="/profile">Update Profile</Link>
      </div>

      {data.demo && (
        <p className="rc-notice">
          Demo mode: recommendations are generated live from your Profile, Dashboard targets, Daily Meal intake, Workout Log entries, and Progress logs.
        </p>
      )}

      {/* Profile & Progress Snapshot */}
      <div className="rc-snapshot-grid">
        <div className="rc-snap-card">
          <span className="rc-snap-label">Goal &amp; Nutrition</span>
          <span className="rc-snap-value">{labelFor(GOALS, profile.goal)}</span>
          <span className="rc-snap-sub">
            {plan ? `${plan.daily_calorie_target} kcal • ${proteinText} protein` : "Save profile for targets"}
          </span>
        </div>

        <div className="rc-snap-card">
          <span className="rc-snap-label">Weight Progress</span>
          <span className="rc-snap-value">
            {stats.latestWeight !== null ? `${stats.latestWeight} kg` : "-"}
          </span>
          <span className="rc-snap-sub">{changeText}</span>
        </div>

        <div className="rc-snap-card">
          <span className="rc-snap-label">Current BMI</span>
          <span className="rc-snap-value" style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            {currentBMI ? currentBMI.value : "-"}
            {currentBMI && (
              <span className={`pg-bmi-pill ${currentBMI.cls}`} style={{ fontSize: "11px", padding: "2px 8px" }}>
                {currentBMI.category}
              </span>
            )}
          </span>
          <span className="rc-snap-sub">
            {profile?.height ? `Height: ${profile.height} cm` : "Add height in Profile"}
          </span>
        </div>

        <div className="rc-snap-card">
          <span className="rc-snap-label">Weekly Consistency</span>
          <span className="rc-snap-value">
            {stats.recentDays} / {profile.days_per_week} days
          </span>
          <span className="rc-snap-sub">Training days in last 7 days</span>
        </div>

        <div className="rc-snap-card">
          <span className="rc-snap-label">Daily Meal (Today)</span>
          <span className="rc-snap-value">
            {todayMeal.calories.toLocaleString()} kcal
          </span>
          <span className="rc-snap-sub">
            {todayMeal.protein}g protein logged today
          </span>
        </div>

        <div className="rc-snap-card">
          <span className="rc-snap-label">Workout Split Logs</span>
          <span className="rc-snap-value">
            {stats.upperCount} Upper • {stats.lowerCount} Lower
          </span>
          <span className="rc-snap-sub">Total entries: {workouts.length}</span>
        </div>
      </div>

      {/* Why this plan card */}
      {data.summary && (
        <div className="rc-card">
          <div className="rc-card-head">
            <h2>Why this plan?</h2>
            <span className="muted" style={{ fontSize: "13px" }}>
              {currentBMI
                ? `BMI ${currentBMI.value} (${currentBMI.category})`
                : plan?.bmi
                ? `BMI ${plan.bmi} (${plan.bmi_category})`
                : ""}
            </span>
          </div>
          <p style={{ margin: 0 }}>{data.summary}</p>
          <div className="rc-profile-chips">
            <span className="rc-profile-chip">Level: {labelFor(FITNESS_LEVELS, profile.fitness_level)}</span>
            <span className="rc-profile-chip">
              Location: {profile.location === "gym" ? "At a gym" : "At home"}
            </span>
            <span className="rc-profile-chip">
              Equipment: {(profile.equipment || []).map((eq) => labelFor(EQUIPMENT, eq)).join(", ")}
            </span>
            {profile.limitations && (
              <span className="rc-profile-chip warn">Limitation: {profile.limitations}</span>
            )}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      {items.length > 0 && (
        <div className="rc-filters">
          <button
            type="button"
            className={`rc-filter-btn ${categoryFilter === "all" ? "active" : ""}`}
            onClick={() => setCategoryFilter("all")}
          >
            All ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat}
              className={`rc-filter-btn ${categoryFilter === cat ? "active" : ""}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {CAT_LABELS[cat] || cat} ({items.filter((r) => r.category === cat).length})
            </button>
          ))}
        </div>
      )}

      {/* Recommendation Items */}
      {visibleItems.length === 0 ? (
        <div className="rc-card">
          <p className="empty" style={{ margin: 0 }}>No recommendations match this category.</p>
        </div>
      ) : (
        <div className="rec-list">
          {visibleItems.map((r) => {
            const action = actionFor(r);
            return (
              <article className={`rec cat-${r.category}`} key={r.id}>
                <div className="rec-top">
                  <h2>{r.title}</h2>
                  <span className={`rec-cat-badge cat-${r.category}`}>
                    {CAT_LABELS[r.category] || r.category}
                  </span>
                </div>
                <p>{r.detail}</p>
                <div className="rec-footer">
                  <p className="why">Why: {r.reason}</p>
                  <Link className="rc-action-link" to={action.to}>{action.label}</Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="rc-notice">
        This is general fitness guidance, not medical advice. Stop if you feel pain, and talk to a doctor if you
        have an injury or health condition.
      </p>
    </div>
  );
}
