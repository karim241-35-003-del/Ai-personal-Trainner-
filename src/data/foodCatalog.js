import { generatePersonalizedDiet } from "../utils/dietGenerator.js";

// Curated 20-item food database with exact serving sizes, protein (gm), and calories (kcal).
export const FOOD_CATALOG = [
  {
    id: "rolled-oats",
    name: "Rolled Oats",
    category: "Grains & Carbs",
    servingSize: "100g (dry)",
    unit: "gm",
    unitLabel: "gm (dry)",
    baseAmount: 100,
    baseProtein: 16.9,
    baseCalories: 389,
    defaultAmount: 100,
    quickAmounts: [50, 75, 100, 150],
  },
  {
    id: "cooked-white-rice",
    name: "Cooked White Rice",
    category: "Grains & Carbs",
    servingSize: "100g (cooked)",
    unit: "gm",
    unitLabel: "gm (cooked)",
    baseAmount: 100,
    baseProtein: 2.7,
    baseCalories: 130,
    defaultAmount: 100,
    quickAmounts: [100, 150, 200, 250],
  },
  {
    id: "cooked-chicken-breast",
    name: "Cooked Chicken Breast",
    category: "Protein & Dairy",
    servingSize: "100g (cooked)",
    unit: "gm",
    unitLabel: "gm (cooked)",
    baseAmount: 100,
    baseProtein: 31,
    baseCalories: 165,
    defaultAmount: 100,
    quickAmounts: [100, 150, 200, 250],
  },
  {
    id: "cooked-tilapia-fish",
    name: "Cooked Tilapia Fish",
    category: "Protein & Dairy",
    servingSize: "100g (cooked)",
    unit: "gm",
    unitLabel: "gm (cooked)",
    baseAmount: 100,
    baseProtein: 26.2,
    baseCalories: 128,
    defaultAmount: 100,
    quickAmounts: [100, 150, 200, 250],
  },
  {
    id: "boiled-potato",
    name: "Boiled Potato",
    category: "Grains & Carbs",
    servingSize: "100g (boiled)",
    unit: "gm",
    unitLabel: "gm (boiled)",
    baseAmount: 100,
    baseProtein: 1.9,
    baseCalories: 87,
    defaultAmount: 100,
    quickAmounts: [100, 150, 200, 250],
  },
  {
    id: "boiled-chickpeas",
    name: "Boiled Chickpeas / Chola",
    category: "Grains & Carbs",
    servingSize: "100g (boiled)",
    unit: "gm",
    unitLabel: "gm (boiled)",
    baseAmount: 100,
    baseProtein: 8.9,
    baseCalories: 164,
    defaultAmount: 100,
    quickAmounts: [50, 100, 150, 200],
  },
  {
    id: "plain-yogurt",
    name: "Plain Yogurt / Tok Doi",
    category: "Protein & Dairy",
    servingSize: "100g",
    unit: "gm",
    unitLabel: "gm",
    baseAmount: 100,
    baseProtein: 3.5,
    baseCalories: 61,
    defaultAmount: 100,
    quickAmounts: [100, 150, 200, 250],
  },
  {
    id: "mixed-green-salad",
    name: "Mixed Green Salad",
    category: "Fruits & Veggies",
    servingSize: "100g",
    unit: "gm",
    unitLabel: "gm",
    baseAmount: 100,
    baseProtein: 1.2,
    baseCalories: 20,
    defaultAmount: 100,
    quickAmounts: [50, 100, 150, 200],
  },
  {
    id: "spinach",
    name: "Spinach",
    category: "Fruits & Veggies",
    servingSize: "100g",
    unit: "gm",
    unitLabel: "gm",
    baseAmount: 100,
    baseProtein: 2.9,
    baseCalories: 23,
    defaultAmount: 100,
    quickAmounts: [50, 100, 150, 200],
  },
  {
    id: "seasonal-vitamin-c-fruits",
    name: "Seasonal Vitamin C Fruits",
    category: "Fruits & Veggies",
    servingSize: "100g",
    unit: "gm",
    unitLabel: "gm",
    baseAmount: 100,
    baseProtein: 1.5,
    baseCalories: 55,
    defaultAmount: 100,
    quickAmounts: [100, 150, 200],
  },
  {
    id: "whole-milk",
    name: "Whole Milk",
    category: "Protein & Dairy",
    servingSize: "100ml",
    unit: "ml",
    unitLabel: "ml",
    baseAmount: 100,
    baseProtein: 3.2,
    baseCalories: 61,
    defaultAmount: 100,
    quickAmounts: [100, 200, 250, 300],
  },
  {
    id: "almonds",
    name: "Almonds",
    category: "Healthy Fats & Extras",
    servingSize: "15 pcs (~18g)",
    unit: "pcs",
    unitLabel: "pcs (15 pcs ~18g)",
    baseAmount: 15,
    baseProtein: 3.8,
    baseCalories: 104,
    defaultAmount: 15,
    quickAmounts: [10, 15, 20, 30],
  },
  {
    id: "whole-egg",
    name: "Whole Egg",
    category: "Protein & Dairy",
    servingSize: "1 large (~50g)",
    unit: "piece",
    unitLabel: "piece(s) (1 large ~50g)",
    baseAmount: 1,
    baseProtein: 6.3,
    baseCalories: 72,
    defaultAmount: 2,
    quickAmounts: [1, 2, 3, 4, 6],
  },
  {
    id: "bread",
    name: "Bread",
    category: "Grains & Carbs",
    servingSize: "1 slice (~28g)",
    unit: "slice",
    unitLabel: "slice(s) (~28g each)",
    baseAmount: 1,
    baseProtein: 2.7,
    baseCalories: 75,
    defaultAmount: 2,
    quickAmounts: [1, 2, 3, 4],
  },
  {
    id: "peanut-butter",
    name: "Peanut Butter",
    category: "Healthy Fats & Extras",
    servingSize: "1 tbsp (16g)",
    unit: "tbsp",
    unitLabel: "tbsp (16g each)",
    baseAmount: 1,
    baseProtein: 4,
    baseCalories: 94,
    defaultAmount: 1,
    quickAmounts: [1, 2, 3],
  },
  {
    id: "honey",
    name: "Honey",
    category: "Healthy Fats & Extras",
    servingSize: "1 tbsp (21g)",
    unit: "tbsp",
    unitLabel: "tbsp (21g each)",
    baseAmount: 1,
    baseProtein: 0.1,
    baseCalories: 64,
    defaultAmount: 1,
    quickAmounts: [1, 2, 3],
  },
  {
    id: "butter",
    name: "Butter",
    category: "Healthy Fats & Extras",
    servingSize: "1 tbsp (14g)",
    unit: "tbsp",
    unitLabel: "tbsp (14g each)",
    baseAmount: 1,
    baseProtein: 0.1,
    baseCalories: 102,
    defaultAmount: 1,
    quickAmounts: [1, 2],
  },
  {
    id: "olive-oil",
    name: "Olive Oil",
    category: "Healthy Fats & Extras",
    servingSize: "1 tbsp (14g)",
    unit: "tbsp",
    unitLabel: "tbsp (14g each)",
    baseAmount: 1,
    baseProtein: 0,
    baseCalories: 119,
    defaultAmount: 1,
    quickAmounts: [1, 2],
  },
  {
    id: "medium-apple",
    name: "Medium Apple",
    category: "Fruits & Veggies",
    servingSize: "1 pc (~182g)",
    unit: "pc",
    unitLabel: "pc (~182g each)",
    baseAmount: 1,
    baseProtein: 0.5,
    baseCalories: 95,
    defaultAmount: 1,
    quickAmounts: [1, 2],
  },
  {
    id: "medium-banana",
    name: "Medium Banana",
    category: "Fruits & Veggies",
    servingSize: "1 pc (~118g)",
    unit: "pc",
    unitLabel: "pc (~118g each)",
    baseAmount: 1,
    baseProtein: 1.3,
    baseCalories: 105,
    defaultAmount: 1,
    quickAmounts: [1, 2, 3],
  },
];

export const FOOD_CATEGORIES = [
  "All",
  "Protein & Dairy",
  "Grains & Carbs",
  "Fruits & Veggies",
  "Healthy Fats & Extras",
];

export const MEAL_SLOTS = [
  { id: "meal-1", number: 1, name: "Meal 1", timeLabel: "Breakfast" },
  { id: "meal-2", number: 2, name: "Meal 2", timeLabel: "Mid-Morning" },
  { id: "meal-3", number: 3, name: "Meal 3", timeLabel: "Lunch" },
  { id: "meal-4", number: 4, name: "Meal 4", timeLabel: "Afternoon / Pre-Workout" },
  { id: "meal-5", number: 5, name: "Meal 5", timeLabel: "Post-Workout" },
  { id: "meal-6", number: 6, name: "Meal 6", timeLabel: "Dinner & Bedtime" },
];

export function calculateFoodCalories(food, amount) {
  const qty = Number(amount) || 0;
  if (!food || qty <= 0) return { calories: 0, protein: 0 };

  const factor = qty / (food.baseAmount || 1);
  return {
    calories: Math.round((food.baseCalories || 0) * factor),
    protein: Math.round((food.baseProtein || 0) * factor * 10) / 10,
  };
}

const FOOD_BY_ID = Object.fromEntries(FOOD_CATALOG.map((f) => [f.id, f]));

const SAMPLE_MEAL_SPECS = [
  { slot: "meal-1", suffix: "1-1", foodId: "whole-egg", base: 2, min: 1, max: 5, step: 1, role: "protein" },
  { slot: "meal-1", suffix: "1-2", foodId: "rolled-oats", base: 100, min: 40, max: 160, step: 5, role: "energy" },
  { slot: "meal-1", suffix: "1-3", foodId: "medium-banana", base: 1, min: 1, max: 2, step: 1, role: "fruit" },
  { slot: "meal-2", suffix: "2-1", foodId: "medium-apple", base: 1, min: 1, max: 2, step: 1, role: "fruit" },
  { slot: "meal-2", suffix: "2-2", foodId: "almonds", base: 15, min: 10, max: 35, step: 5, role: "energy" },
  { slot: "meal-3", suffix: "3-1", foodId: "cooked-chicken-breast", base: 150, min: 30, max: 260, step: 5, role: "protein" },
  { slot: "meal-3", suffix: "3-2", foodId: "cooked-white-rice", base: 150, min: 60, max: 450, step: 5, role: "energy" },
  { slot: "meal-3", suffix: "3-3", foodId: "mixed-green-salad", base: 100, min: 100, max: 150, step: 25, role: "veg" },
  { slot: "meal-4", suffix: "4-1", foodId: "bread", base: 2, min: 1, max: 4, step: 1, role: "energy" },
  { slot: "meal-4", suffix: "4-2", foodId: "peanut-butter", base: 1, min: 0.5, max: 2.5, step: 0.5, role: "energy" },
  { slot: "meal-4", suffix: "4-3", foodId: "plain-yogurt", base: 100, min: 50, max: 250, step: 25, role: "lightProtein" },
  { slot: "meal-5", suffix: "5-1", foodId: "cooked-tilapia-fish", base: 150, min: 30, max: 260, step: 5, role: "protein" },
  { slot: "meal-5", suffix: "5-2", foodId: "boiled-potato", base: 150, min: 60, max: 450, step: 5, role: "energy" },
  { slot: "meal-5", suffix: "5-3", foodId: "spinach", base: 100, min: 100, max: 150, step: 25, role: "veg" },
  { slot: "meal-6", suffix: "6-1", foodId: "whole-milk", base: 200, min: 50, max: 350, step: 25, role: "lightProtein" },
  { slot: "meal-6", suffix: "6-2", foodId: "honey", base: 1, min: 0.5, max: 2, step: 0.5, role: "energy" },
];

const BASE_SAMPLE_CALORIES = 2137;
const BASE_SAMPLE_PROTEIN = 151.3;
const PROTEIN_TUNING_ORDER = [5, 11, 0, 10, 14];
const ENERGY_TUNING_ORDER = [6, 12, 1, 9, 15, 8, 4, 2, 3];

function clampSteppedAmount(val, min, max, step) {
  const stepped = Math.round(val / step) * step;
  return Math.round(Math.max(min, Math.min(max, stepped)) * 10) / 10;
}

function makeSampleItem(idSuffix, foodId, amount) {
  const food = FOOD_BY_ID[foodId];
  const { calories, protein } = calculateFoodCalories(food, amount);
  return {
    id: `sample-${idSuffix}`,
    foodId: food.id,
    name: food.name,
    amount,
    unit: food.unit,
    calories,
    protein,
  };
}

function buildMealsFromAmounts(amounts) {
  const grouped = {};
  for (const slot of MEAL_SLOTS) grouped[slot.id] = [];
  SAMPLE_MEAL_SPECS.forEach((spec, idx) => {
    grouped[spec.slot].push(makeSampleItem(spec.suffix, spec.foodId, amounts[idx]));
  });
  return grouped;
}

function computeSampleTotals(amounts) {
  let calories = 0;
  let protein = 0;
  SAMPLE_MEAL_SPECS.forEach((spec, idx) => {
    const res = calculateFoodCalories(FOOD_BY_ID[spec.foodId], amounts[idx]);
    calories += res.calories;
    protein += res.protein;
  });
  return { calories: Math.round(calories), protein: Math.round(protein * 10) / 10 };
}

/**
 * Returns the 6 default sample meals. When `targets` includes `calorieTarget`
 * (and optional `proteinTarget` `{ min, max }`), portions scale to match them.
 */
export function getDefaultSampleMeals(targets) {
  const calTarget = Number(targets?.calorieTarget);
  if (!calTarget || calTarget <= 0) {
    return buildMealsFromAmounts(SAMPLE_MEAL_SPECS.map((s) => s.base));
  }

  const rawMin = Number(targets?.proteinTarget?.min);
  const rawMax = Number(targets?.proteinTarget?.max);
  const pMin = rawMin > 0 ? rawMin : Math.round((calTarget * 0.14) / 4);
  const pMax = rawMax >= pMin ? rawMax : pMin;
  const pMid = (pMin + pMax) / 2;

  const calRatio = calTarget / BASE_SAMPLE_CALORIES;
  const protRatio = pMid / BASE_SAMPLE_PROTEIN;

  const amounts = SAMPLE_MEAL_SPECS.map((spec) => {
    if (spec.role === "protein") return clampSteppedAmount(spec.base * protRatio, spec.min, spec.max, spec.step);
    if (spec.role === "lightProtein") {
      return clampSteppedAmount(spec.base * (0.5 * protRatio + 0.5 * calRatio), spec.min, spec.max, spec.step);
    }
    if (spec.role === "energy") return clampSteppedAmount(spec.base * calRatio, spec.min, spec.max, spec.step);
    if (spec.role === "fruit" && calRatio >= 1.35) {
      return clampSteppedAmount(spec.base * calRatio, spec.min, spec.max, spec.step);
    }
    return spec.base;
  });

  const stepItem = (idx, dir, stepOverride) => {
    const spec = SAMPLE_MEAL_SPECS[idx];
    const step = stepOverride ?? spec.step;
    const next = clampSteppedAmount(amounts[idx] + dir * step, spec.min, spec.max, step);
    if (next === amounts[idx]) return false;
    amounts[idx] = next;
    return true;
  };

  for (let iter = 0; iter < 180; iter++) {
    const t = computeSampleTotals(amounts);
    const calDiff = calTarget - t.calories;
    const pInRange = t.protein >= pMin && t.protein <= pMax;
    if (pInRange && calDiff === 0) break;

    let changed = false;
    if (!pInRange || (calDiff > 15 && t.protein > pMid + 4) || (calDiff < -15 && t.protein < pMid - 4)) {
      const dir = t.protein < pMin ? 1 : (t.protein > pMax || (calDiff > 15 && t.protein > pMid)) ? -1 : 1;
      const orderedProteins = [...PROTEIN_TUNING_ORDER].sort((a, b) => {
        const ra = amounts[a] / SAMPLE_MEAL_SPECS[a].base;
        const rb = amounts[b] / SAMPLE_MEAL_SPECS[b].base;
        return dir < 0 ? rb - ra : ra - rb;
      });
      for (const idx of orderedProteins) {
        const old = amounts[idx];
        if (stepItem(idx, dir)) {
          const nt = computeSampleTotals(amounts);
          if (
            (nt.protein >= pMin && nt.protein <= pMax) ||
            (t.protein < pMin && nt.protein > t.protein) ||
            (t.protein > pMax && nt.protein < t.protein)
          ) {
            changed = true;
            break;
          }
          amounts[idx] = old;
        }
      }
    }

    const t2 = computeSampleTotals(amounts);
    const calDiff2 = calTarget - t2.calories;
    if (calDiff2 !== 0) {
      const dir = calDiff2 > 0 ? 1 : -1;
      const fineMode = Math.abs(calDiff2) < 12;
      let bestIdx = -1;
      let bestNext = 0;
      let bestScore = Infinity;

      for (const idx of ENERGY_TUNING_ORDER) {
        const spec = SAMPLE_MEAL_SPECS[idx];
        const step = fineMode && (idx === 6 || idx === 12) ? 1 : spec.step;
        const old = amounts[idx];
        if (!stepItem(idx, dir, step)) continue;
        const nt = computeSampleTotals(amounts);
        amounts[idx] = old;
        if (t2.protein >= pMin && t2.protein <= pMax && (nt.protein < pMin || nt.protein > pMax)) continue;
        const err = Math.abs(calTarget - nt.calories);
        if (err >= Math.abs(calDiff2)) continue;
        const nextVal = clampSteppedAmount(old + dir * step, spec.min, spec.max, step);
        const ratioPenalty = fineMode ? 0 : Math.abs(nextVal / spec.base - calRatio) * 8;
        const score = err + ratioPenalty;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = idx;
          bestNext = nextVal;
        }
      }
      if (bestIdx !== -1) {
        amounts[bestIdx] = bestNext;
        changed = true;
      }
    }

    if (!changed) break;
  }

  return buildMealsFromAmounts(amounts);
}

const DIET_TO_CATALOG_ID = {
  rolled_oats: "rolled-oats",
  white_rice: "cooked-white-rice",
  chicken_breast: "cooked-chicken-breast",
  tilapia_fish: "cooked-tilapia-fish",
  boiled_potato: "boiled-potato",
  boiled_chola: "boiled-chickpeas",
  tok_doi: "plain-yogurt",
  green_salad: "mixed-green-salad",
  spinach: "spinach",
  vitamin_c_fruits: "seasonal-vitamin-c-fruits",
  whole_milk: "whole-milk",
  almonds: "almonds",
  whole_egg: "whole-egg",
  bread: "bread",
  peanut_butter: "peanut-butter",
  honey: "honey",
  butter: "butter",
  olive_oil: "olive-oil",
  apple: "medium-apple",
  banana: "medium-banana",
};

/**
 * Converts a generated 6-meal diet plan from `generatePersonalizedDiet()` into
 * the `{ "meal-1": [...], ..., "meal-6": [...] }` structure used by DailyMeal.
 */
export function dietPlanToDailyMeals(diet) {
  const result = {};
  for (const slot of MEAL_SLOTS) result[slot.id] = [];

  if (!diet || !Array.isArray(diet.meals)) return result;

  for (const meal of diet.meals) {
    if (!result[meal.id]) result[meal.id] = [];
    (meal.items || []).forEach((item, idx) => {
      const catalogId = DIET_TO_CATALOG_ID[item.foodId] || item.foodId;
      const catalogFood = FOOD_BY_ID[catalogId];
      result[meal.id].push({
        id: `diet-${meal.id}-${idx}-${catalogId}`,
        foodId: catalogFood?.id || catalogId,
        name: item.name || catalogFood?.name || item.foodId,
        amount: item.amount,
        unit: catalogFood?.unit || "gm",
        calories: item.calories,
        protein: item.protein,
      });
    });
  }

  return result;
}

const CORE_DIET_MEAL_COUNTS = {
  "meal-1": 5,
  "meal-2": 3,
  "meal-3": 4,
  "meal-4": 3,
  "meal-5": 2,
  "meal-6": 4,
};

export function isUnmodifiedSampleMeals(mealsObj) {
  if (!mealsObj || typeof mealsObj !== "object") return false;
  const allItems = MEAL_SLOTS.flatMap((slot) => (Array.isArray(mealsObj[slot.id]) ? mealsObj[slot.id] : []));
  if (allItems.length !== SAMPLE_MEAL_SPECS.length) return false;
  return allItems.every((item) => typeof item?.id === "string" && item.id.startsWith("sample-"));
}

export function isUnmodifiedDietMeals(mealsObj) {
  if (!mealsObj || typeof mealsObj !== "object") return false;
  const allItems = MEAL_SLOTS.flatMap((slot) => (Array.isArray(mealsObj[slot.id]) ? mealsObj[slot.id] : []));
  if (allItems.length < 21) return false;
  const hasCoreCounts = MEAL_SLOTS.every(
    (slot) => Array.isArray(mealsObj[slot.id]) && mealsObj[slot.id].length >= (CORE_DIET_MEAL_COUNTS[slot.id] || 0)
  );
  if (!hasCoreCounts) return false;
  return allItems.every((item) => typeof item?.id === "string" && item.id.startsWith("diet-"));
}

export function isUnmodifiedDefaultMeals(mealsObj) {
  return isUnmodifiedSampleMeals(mealsObj) || isUnmodifiedDietMeals(mealsObj);
}

export function buildDefaultTodayMeals(profile, plan) {
  if (plan?.daily_calorie_target) {
    const w = Number(profile?.weight);
    const exercises = profile?.activity !== "sedentary";
    const proteinRange =
      plan.protein_min_g !== undefined && plan.protein_max_g !== undefined
        ? { min: Number(plan.protein_min_g), max: Number(plan.protein_max_g) }
        : w
          ? { min: Math.round(w * (exercises ? 1.5 : 1)), max: Math.round(w * (exercises ? 2 : 1)) }
          : { min: 105, max: 140 };
    const diet = generatePersonalizedDiet(
      Number(plan.daily_calorie_target),
      proteinRange,
      profile?.goal || plan.goal || "maintain",
      { activity: profile?.activity, location: profile?.location }
    );
    return dietPlanToDailyMeals(diet);
  }
  if (profile?.weight) {
    const w = Number(profile.weight);
    const exercises = profile.activity !== "sedentary";
    return getDefaultSampleMeals({
      calorieTarget: 2200,
      proteinTarget: {
        min: Math.round(w * (exercises ? 1.5 : 1)),
        max: Math.round(w * (exercises ? 2 : 1)),
      },
    });
  }
  return getDefaultSampleMeals();
}

export const DAILY_MEAL_STORAGE_PREFIX = "ai_trainer_daily_meals_v2_";

function currentUserStoragePrefix() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (user?.email) {
      return user.email.toLowerCase().replace(/[^a-z0-9@._-]/g, "_") + "_";
    }
  } catch {
    /* ignore */
  }
  return "";
}

export function getDailyMealStorageKey(dateStr) {
  return `${DAILY_MEAL_STORAGE_PREFIX}${currentUserStoragePrefix()}${dateStr}`;
}

export function summarizeMeals(mealsObj) {
  let calories = 0;
  let protein = 0;
  let itemCount = 0;
  let activeMeals = 0;

  if (!mealsObj || typeof mealsObj !== "object") {
    return { calories: 0, protein: 0, itemCount: 0, activeMeals: 0 };
  }

  for (const slot of MEAL_SLOTS) {
    const items = Array.isArray(mealsObj[slot.id]) ? mealsObj[slot.id] : [];
    if (items.length > 0) activeMeals += 1;
    for (const item of items) {
      calories += Number(item.calories) || 0;
      protein += Number(item.protein) || 0;
      itemCount += 1;
    }
  }

  return {
    calories: Math.round(calories),
    protein: Math.round(protein * 10) / 10,
    itemCount,
    activeMeals,
  };
}

export function getMealsForDate(dateStr, todayStr, defaultTodayMeals = null) {
  try {
    const raw = localStorage.getItem(getDailyMealStorageKey(dateStr));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (dateStr === todayStr && defaultTodayMeals && isUnmodifiedDefaultMeals(parsed)) {
        return { meals: defaultTodayMeals, isLogged: true };
      }
      return { meals: parsed, isLogged: true };
    }
  } catch {
    /* ignore storage errors */
  }

  if (dateStr === todayStr) {
    return { meals: defaultTodayMeals || getDefaultSampleMeals(), isLogged: true };
  }

  return { meals: null, isLogged: false };
}

export function getLast7DaysNutrition(todayStr, defaultTodayMeals = null) {
  const days = [];
  const baseDate = new Date(todayStr + "T00:00:00");

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() - offset);
    const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const weekday = d.toLocaleDateString(undefined, { weekday: "short" });
    const { meals, isLogged } = getMealsForDate(iso, todayStr, defaultTodayMeals);
    const summary = summarizeMeals(meals);
    days.push({
      date: iso,
      shortDate: iso.slice(5),
      weekday,
      isToday: iso === todayStr,
      isLogged: isLogged && summary.itemCount > 0,
      ...summary,
    });
  }

  return days;
}
