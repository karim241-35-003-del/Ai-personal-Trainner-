import { FOOD_MAP as NUTRITION_FOOD_MAP, createFoodFallbackSvg } from "./foodNutrition.js";

export { createFoodFallbackSvg };

const NUTRITION_ID_BY_CATALOG_ID = {
  "rolled-oats": "rolled_oats",
  "cooked-white-rice": "white_rice",
  "cooked-chicken-breast": "chicken_breast",
  "cooked-tilapia-fish": "tilapia_fish",
  "boiled-potato": "boiled_potato",
  "boiled-chickpeas": "boiled_chola",
  "plain-yogurt": "tok_doi",
  "mixed-green-salad": "green_salad",
  spinach: "spinach",
  "seasonal-vitamin-c-fruits": "vitamin_c_fruits",
  "whole-milk": "whole_milk",
  almonds: "almonds",
  "whole-egg": "whole_egg",
  bread: "bread",
  "peanut-butter": "peanut_butter",
  honey: "honey",
  butter: "butter",
  "olive-oil": "olive_oil",
  "medium-apple": "apple",
  "medium-banana": "banana",
  "whey-protein": "whey_protein",
};

// Curated 20-item food database with exact serving sizes, protein (gm), and calories (kcal).
const RAW_FOOD_CATALOG = [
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

export const FOOD_CATALOG = RAW_FOOD_CATALOG.map((item) => {
  const nutrition = NUTRITION_FOOD_MAP[NUTRITION_ID_BY_CATALOG_ID[item.id]];
  return {
    ...item,
    image: nutrition?.image || "",
    fallbackEmoji: nutrition?.fallbackEmoji || "🍽️",
    fallbackBg: nutrition?.fallbackBg || "#f1f5f9",
  };
});

export function getFoodMedia(foodId, name = "") {
  const normalizedName = String(name || "").trim().toLowerCase();
  const byCatalogId = FOOD_CATALOG.find((f) => f.id === foodId);
  const byNutritionId =
    NUTRITION_FOOD_MAP[foodId] || NUTRITION_FOOD_MAP[NUTRITION_ID_BY_CATALOG_ID[foodId]];
  const byName = normalizedName
    ? FOOD_CATALOG.find((f) => f.name.toLowerCase() === normalizedName) ||
      Object.values(NUTRITION_FOOD_MAP).find((f) => f.name.toLowerCase() === normalizedName)
    : null;
  const match = byCatalogId || byNutritionId || byName;
  return {
    image: match?.image || "",
    fallbackEmoji: match?.fallbackEmoji || "🍽️",
    fallbackBg: match?.fallbackBg || "#f1f5f9",
  };
}

export const FOOD_CATEGORIES = [
  "All",
  "Protein & Dairy",
  "Grains & Carbs",
  "Fruits & Veggies",
  "Healthy Fats & Extras",
];

export const MEAL_SLOTS = [
  { id: "meal-1", number: 1, name: "Meal 1", timeLabel: "Breakfast / Morning" },
  { id: "meal-2", number: 2, name: "Meal 2", timeLabel: "Mid-Morning Snack" },
  { id: "meal-3", number: 3, name: "Meal 3", timeLabel: "Lunch" },
  { id: "meal-4", number: 4, name: "Meal 4", timeLabel: "Afternoon Snack" },
  { id: "meal-5", number: 5, name: "Meal 5", timeLabel: "Dinner" },
  { id: "meal-6", number: 6, name: "Meal 6", timeLabel: "Post-Workout / Night" },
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

function makeSampleItem(idSuffix, foodId, amount) {
  const food = FOOD_CATALOG.find((f) => f.id === foodId);
  const { calories, protein } = calculateFoodCalories(food, amount);
  return {
    id: `sample-${idSuffix}`,
    foodId: food.id,
    name: food.name,
    amount,
    unit: food.unit,
    calories,
    protein,
    image: food.image,
    fallbackEmoji: food.fallbackEmoji,
    fallbackBg: food.fallbackBg,
  };
}

export function getDefaultSampleMeals() {
  return {
    "meal-1": [
      makeSampleItem("1-1", "whole-egg", 2),
      makeSampleItem("1-2", "rolled-oats", 100),
      makeSampleItem("1-3", "medium-banana", 1),
    ],
    "meal-2": [
      makeSampleItem("2-1", "medium-apple", 1),
      makeSampleItem("2-2", "almonds", 15),
    ],
    "meal-3": [
      makeSampleItem("3-1", "cooked-chicken-breast", 150),
      makeSampleItem("3-2", "cooked-white-rice", 150),
      makeSampleItem("3-3", "mixed-green-salad", 100),
    ],
    "meal-4": [
      makeSampleItem("4-1", "bread", 2),
      makeSampleItem("4-2", "peanut-butter", 1),
      makeSampleItem("4-3", "plain-yogurt", 100),
    ],
    "meal-5": [
      makeSampleItem("5-1", "cooked-tilapia-fish", 150),
      makeSampleItem("5-2", "boiled-potato", 150),
      makeSampleItem("5-3", "spinach", 100),
    ],
    "meal-6": [
      makeSampleItem("6-1", "whole-milk", 200),
      makeSampleItem("6-2", "honey", 1),
    ],
  };
}

export const DAILY_MEAL_STORAGE_PREFIX = "ai_trainer_daily_meals_v2_";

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

export function getMealsForDate(dateStr, todayStr) {
  try {
    const raw = localStorage.getItem(DAILY_MEAL_STORAGE_PREFIX + dateStr);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { meals: parsed, isLogged: true };
    }
  } catch {
    /* ignore storage errors */
  }

  if (dateStr === todayStr) {
    return { meals: getDefaultSampleMeals(), isLogged: true };
  }

  return { meals: null, isLogged: false };
}

export function getLast7DaysNutrition(todayStr) {
  const days = [];
  const baseDate = new Date(todayStr + "T00:00:00");

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() - offset);
    const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const weekday = d.toLocaleDateString(undefined, { weekday: "short" });
    const { meals, isLogged } = getMealsForDate(iso, todayStr);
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

export function buildDailyMealTips(todayMeal, nutrition7Days, plan, profile) {
  if (!plan && !profile) return [];

  const calTarget = plan?.daily_calorie_target || 2200;
  const w = Number(profile?.weight) || 70;
  const active = profile?.activity !== "sedentary";
  const protMin = plan?.protein_min_g ?? Math.round(w * (active ? 1.5 : 1));
  const protMax = plan?.protein_max_g ?? Math.round(w * (active ? 2 : 1));
  const proteinRange = protMin === protMax ? `${protMin}g` : `${protMin}–${protMax}g`;

  const calToday = todayMeal?.calories || 0;
  const protToday = todayMeal?.protein || 0;
  const calDiff = calTarget - calToday;
  const loggedDays = (nutrition7Days || []).filter((d) => d.isLogged);
  const avgCal = loggedDays.length
    ? Math.round(loggedDays.reduce((s, d) => s + d.calories, 0) / loggedDays.length)
    : 0;

  const tips = [];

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
