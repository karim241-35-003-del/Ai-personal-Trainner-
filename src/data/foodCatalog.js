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
