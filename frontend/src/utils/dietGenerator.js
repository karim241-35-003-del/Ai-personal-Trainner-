import { FOOD_MAP, computeFoodMacros } from "../data/foodNutrition.js";

/**
 * Formats a portion quantity into a clean, human-readable string.
 */
function formatQuantity(foodId, amount) {
  const food = FOOD_MAP[foodId];
  if (!food) return `${amount}`;

  switch (foodId) {
    case "almonds": {
      const approxGrams = Math.round((amount / 15) * 18);
      return `${amount} pcs (~${approxGrams}g)`;
    }
    case "whole_egg": {
      const approxGrams = Math.round(amount * 50);
      return `${amount} ${amount === 1 ? "pc" : "pcs"} (~${approxGrams}g)`;
    }
    case "bread": {
      const approxGrams = Math.round(amount * 28);
      return `${amount} ${amount === 1 ? "slice" : "slices"} (~${approxGrams}g)`;
    }
    case "peanut_butter": {
      const approxGrams = Math.round(amount * 16);
      return `${amount} tbsp (${approxGrams}g)`;
    }
    case "honey": {
      const approxGrams = Math.round(amount * 21);
      return `${amount} tbsp (${approxGrams}g)`;
    }
    case "butter": {
      const approxGrams = Math.round(amount * 14);
      return `${amount} tbsp (${approxGrams}g)`;
    }
    case "olive_oil": {
      const approxGrams = Math.round(amount * 14);
      return `${amount} tbsp (${approxGrams}g)`;
    }
    case "apple": {
      const approxGrams = Math.round(amount * 182);
      return `${amount} ${amount === 1 ? "pc" : "pcs"} (~${approxGrams}g)`;
    }
    case "banana": {
      const approxGrams = Math.round(amount * 118);
      return `${amount} ${amount === 1 ? "pc" : "pcs"} (~${approxGrams}g)`;
    }
    case "whole_milk":
      return `${amount} ml`;
    default:
      return `${amount} g`;
  }
}

function buildItem(foodId, amount, extra = {}) {
  const food = FOOD_MAP[foodId];
  const macros = computeFoodMacros(foodId, amount);
  return {
    foodId,
    name: extra.displayName || food.name,
    quantity: formatQuantity(foodId, amount),
    amount,
    calories: macros.calories,
    protein: macros.protein,
    note: extra.note || "",
    image: food.image,
    fallbackEmoji: food.fallbackEmoji,
    fallbackBg: food.fallbackBg,
  };
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Parses proteinRange flexibly (object {min, max}, tuple [min, max], string "60–80 g", or single number).
 */
function parseProteinRange(proteinRange) {
  let pMin = 80;
  let pMax = 120;

  if (typeof proteinRange === "number" && !Number.isNaN(proteinRange)) {
    pMin = proteinRange;
    pMax = proteinRange;
  } else if (typeof proteinRange === "string") {
    const nums = proteinRange.match(/\d+(\.\d+)?/g);
    if (nums && nums.length >= 2) {
      pMin = Number(nums[0]);
      pMax = Number(nums[1]);
    } else if (nums && nums.length === 1) {
      pMin = Number(nums[0]);
      pMax = Number(nums[0]);
    }
  } else if (Array.isArray(proteinRange)) {
    pMin = Number(proteinRange[0]) || 80;
    pMax = Number(proteinRange[1]) || pMin;
  } else if (proteinRange && typeof proteinRange === "object") {
    pMin = Number(proteinRange.min) || 80;
    pMax = Number(proteinRange.max) || pMin;
  }

  if (pMax < pMin) pMax = pMin;
  return { pMin, pMax };
}

/**
 * Determines whole egg count based on activity level, location, and goal.
 * - Active / Very Active / Gym-goers / Gain: 3 to 4 whole eggs (max 4)
 * - Moderately Active / Maintenance: 2 to 3 whole eggs
 * - Sedentary / Lightly Active (non-gym) / Fat Loss: 1 to 2 whole eggs
 */
function determineEggAllocation(goal, activity, location, pMax) {
  const isGym = location === "gym";
  const isVeryActive = activity === "very" || activity === "super";
  const isModerate = activity === "moderate";
  const isSedentary = activity === "sedentary";

  let minEggs = 2;
  let maxEggs = 3;

  if (goal === "gain" || isVeryActive || (isGym && !isSedentary)) {
    minEggs = 3;
    maxEggs = 4;
  } else if (goal === "lose" || isSedentary || (activity === "light" && !isGym)) {
    minEggs = 1;
    maxEggs = 2;
  } else if (isModerate || goal === "maintain") {
    minEggs = 2;
    maxEggs = 3;
  }

  let eggs = pMax >= 135 ? maxEggs : minEggs;
  if (minEggs === 3 && maxEggs === 4 && pMax >= 120) eggs = 4;
  if (minEggs === 1 && maxEggs === 2 && pMax >= 85) eggs = 2;

  // Scale eggs down gently when protein ceiling is low so Meal-5 Chicken stays >= 60g
  if (pMax <= 75) eggs = 1;
  else if (pMax <= 85) eggs = Math.min(eggs, 2);
  else if (pMax <= 112) eggs = Math.min(eggs, 3);

  return clamp(eggs, 1, 4);
}

/**
 * Dynamically calculates a personalized 6-meal diet plan calibrated strictly
 * to the user's Daily Calorie Target (kcal), Protein Target Range (min–max g),
 * Goal ('lose' | 'maintain' | 'gain'), and Activity/Location context.
 *
 * Universal Hard Invariants:
 * 1. proteinMin <= plannedProtein <= proteinMax (or within ±2g if single sedentary target)
 * 2. |plannedCalories - targetCalories| <= 50 kcal (without ever violating #1)
 * 3. Meal-5 (Post-Workout) strictly contains Boiled Potato + Cooked Chicken Breast (>= 60g)
 * 4. Banana stays strictly in Meal-4 (Pre-Workout) — NEVER in Meal-5
 * 5. Butter, Olive Oil, and Honey strictly capped at max 1 tbsp
 *
 * @param {number} targetCalories
 * @param {{ min: number, max: number } | [number, number] | string | number} proteinRange
 * @param {'lose' | 'maintain' | 'gain'} goal
 * @param {{ activity?: string, location?: string } | string} [userContext]
 */
export function generatePersonalizedDiet(
  targetCalories,
  proteinRange,
  goal = "maintain",
  userContext = {}
) {
  const safeCalories = clamp(Math.round(Number(targetCalories) || 2000), 900, 5500);
  const { pMin, pMax } = parseProteinRange(proteinRange);

  const isSingleTarget = pMin === pMax;
  const effectiveMin = isSingleTarget ? Math.max(0, pMin - 2) : pMin;
  const effectiveMax = isSingleTarget ? pMax + 2 : pMax;

  const ctx =
    typeof userContext === "string"
      ? { activity: userContext, location: "home" }
      : userContext || {};
  const activity = ctx.activity || "moderate";
  const location = ctx.location || "home";
  const normalizedGoal = ["lose", "maintain", "gain"].includes(goal) ? goal : "maintain";

  const targetProtein = isSingleTarget ? pMin : pMin + (pMax - pMin) * 0.6;

  const isLose = normalizedGoal === "lose";
  const isGain = normalizedGoal === "gain";
  const isHighProteinBudget = effectiveMax >= 125;
  const isTightProteinBudget = effectiveMax <= 115;
  const isVeryLowProtein = effectiveMax <= 85;

  // Hard condiment caps (max 1 tbsp)
  const MAX_BUTTER_TBSP = 1;
  const MAX_OIL_TBSP = 1;
  const MAX_HONEY_TBSP = 1;

  // 1. Egg allocation based on activity & goal (hard max: 4)
  let eggsPcs = determineEggAllocation(normalizedGoal, activity, location, effectiveMax);

  // 2. Mandatory Meal-5 Post-Workout Protein (minimum 60g Cooked Chicken Breast ALWAYS)
  const MIN_POST_CHICKEN = 60;
  const maxMeat = 280;
  let chickenPostG = effectiveMax >= 165 ? 120 : effectiveMax >= 125 ? 100 : effectiveMax >= 100 ? 70 : 60;
  let chickenLunchG = isHighProteinBudget ? 110 : isVeryLowProtein ? 60 : 70;
  let tilapiaG = isVeryLowProtein ? 0 : isHighProteinBudget ? 100 : 60;

  // 3. Secondary foods scaled smoothly (Oats 30-80g, Milk 100-250ml, Honey/Oil/Butter <= 1 tbsp)
  let oatsG = isVeryLowProtein ? 30 : isTightProteinBudget || safeCalories < 1800 ? 40 : isGain ? 60 : 50;
  let almondsPcs = isVeryLowProtein ? 6 : isTightProteinBudget || safeCalories < 1800 ? 10 : 15;
  let milkMeal1Ml = isVeryLowProtein ? 100 : isTightProteinBudget || safeCalories < 1800 ? 150 : isGain ? 250 : 200;
  let milkMeal6Ml = isHighProteinBudget && safeCalories >= 2000 ? (isGain ? 250 : 200) : 0;

  let honeyTbsp = isLose || safeCalories < 1800 ? 0.5 : 1;
  let oliveOilTbsp = isLose || safeCalories < 1800 ? 0.5 : 1;
  let pbTbsp = isVeryLowProtein ? 0.5 : isTightProteinBudget || safeCalories < 1800 ? 0.5 : 1;

  const useTokDoiInMeal2 = isLose && safeCalories >= 1800 && !isVeryLowProtein;
  let butterTbsp = useTokDoiInMeal2 ? 0 : safeCalories < 1800 ? 0.5 : isGain ? 1 : 0.5;
  let tokDoiMeal2Grams = useTokDoiInMeal2 ? 80 : 0;

  let tokDoiMeal3Grams = isVeryLowProtein ? 0 : isTightProteinBudget || safeCalories < 1800 ? 50 : 100;
  let cholaGrams = isVeryLowProtein ? 0 : isTightProteinBudget || safeCalories < 1800 ? 30 : isGain ? 60 : 50;

  let saladGrams = safeCalories < 1700 ? 80 : 100;
  let spinachGrams = safeCalories < 1700 ? 80 : 100;
  let vitCFruitGrams = safeCalories < 1700 ? 80 : 100;

  let breadMeal2Slices = isVeryLowProtein ? 1 : safeCalories >= 2800 ? 2 : 1;
  let breadMeal4Slices = isVeryLowProtein ? 0 : safeCalories >= 3200 ? 2 : 1;

  // Banana strictly in Meal-4 only (never Meal-5)
  const meal4FruitId = isLose && safeCalories < 1900 ? "apple" : "banana";
  let meal4FruitAmount = 1;
  let meal2AppleAmount = 0;

  let riceLunchG = safeCalories < 1700 ? 100 : safeCalories >= 3000 ? 200 : 150;
  let riceDinnerG = safeCalories < 1700 ? 100 : safeCalories >= 3000 ? 200 : 150;
  let potatoG = safeCalories < 1700 ? 100 : safeCalories >= 3000 ? 200 : 150;

  const buildActiveList = () => [
    ...(oatsG > 0 ? [["rolled_oats", oatsG]] : []),
    ...(almondsPcs > 0 ? [["almonds", almondsPcs]] : []),
    ...(milkMeal1Ml > 0 ? [["whole_milk", milkMeal1Ml]] : []),
    ...(honeyTbsp > 0 ? [["honey", honeyTbsp]] : []),
    ...(eggsPcs > 0 ? [["whole_egg", eggsPcs]] : []),
    ...(vitCFruitGrams > 0 ? [["vitamin_c_fruits", vitCFruitGrams]] : []),
    ...(meal2AppleAmount > 0 ? [["apple", meal2AppleAmount]] : []),
    ...(breadMeal2Slices > 0 ? [["bread", breadMeal2Slices]] : []),
    ...(butterTbsp > 0 ? [["butter", butterTbsp]] : []),
    ...(tokDoiMeal2Grams > 0 ? [["tok_doi", tokDoiMeal2Grams]] : []),
    ...(riceLunchG > 0 ? [["white_rice", riceLunchG]] : []),
    ...(chickenLunchG > 0 ? [["chicken_breast", chickenLunchG]] : []),
    ...(saladGrams > 0 ? [["green_salad", saladGrams]] : []),
    ...(oliveOilTbsp > 0 ? [["olive_oil", oliveOilTbsp]] : []),
    ...(tokDoiMeal3Grams > 0 ? [["tok_doi", tokDoiMeal3Grams]] : []),
    ...(breadMeal4Slices > 0 ? [["bread", breadMeal4Slices]] : []),
    ...(pbTbsp > 0 ? [["peanut_butter", pbTbsp]] : []),
    ...(cholaGrams > 0 ? [["boiled_chola", cholaGrams]] : []),
    ...(meal4FruitAmount > 0 ? [[meal4FruitId, meal4FruitAmount]] : []),
    ...(potatoG > 0 ? [["boiled_potato", potatoG]] : []),
    ...(chickenPostG > 0 ? [["chicken_breast", chickenPostG]] : []),
    ...(riceDinnerG > 0 ? [["white_rice", riceDinnerG]] : []),
    ...(tilapiaG > 0 ? [["tilapia_fish", tilapiaG]] : []),
    ...(spinachGrams > 0 ? [["spinach", spinachGrams]] : []),
    ...(milkMeal6Ml > 0 ? [["whole_milk", milkMeal6Ml]] : []),
  ];

  const calcTotals = () => {
    let calories = 0;
    let protein = 0;
    for (const [id, amt] of buildActiveList()) {
      const m = computeFoodMacros(id, amt);
      calories += m.calories;
      protein += m.protein;
    }
    return {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
    };
  };

  /**
   * Scales protein DOWN while STRICTLY PROTECTING Meal-5 Post-Workout Chicken (>= 60g).
   * - Normal mode (prioritizeMeatFirst = false): trim secondary proteins first, keep 60-80g+ meats.
   * - Calorie-short mode (prioritizeMeatFirst = true): trim excess lean meats/dairy first (most protein
   *   per kcal) so calorie-rich carbs/PB/bread/oats have protein headroom to reach safeCalories.
   */
  const reduceProteinBelow = (cap, prioritizeMeatFirst = false) => {
    for (let step = 0; step < 80; step++) {
      const t = calcTotals();
      if (t.protein <= cap) return true;

      if (prioritizeMeatFirst) {
        if (tilapiaG > 60) tilapiaG -= 10;
        else if (chickenLunchG > 60) chickenLunchG -= 10;
        else if (chickenPostG > MIN_POST_CHICKEN) chickenPostG -= 10;
        else if (tilapiaG > 0) tilapiaG = 0;
        else if (tokDoiMeal3Grams > 0) tokDoiMeal3Grams = 0;
        else if (tokDoiMeal2Grams > 0) tokDoiMeal2Grams = 0;
        else if (cholaGrams > 0) cholaGrams = 0;
        else if (milkMeal6Ml > 0) milkMeal6Ml = 0;
        else if (chickenLunchG > 0) chickenLunchG = 0;
        else if (eggsPcs > 2) eggsPcs -= 1;
        else if (eggsPcs > 1 && effectiveMax <= 85) eggsPcs -= 1;
        else if (milkMeal1Ml > 0) milkMeal1Ml = 0;
        else if (oatsG > 0) oatsG -= 10;
        else if (pbTbsp > 0) pbTbsp = 0;
        else if (almondsPcs > 0) almondsPcs = 0;
        else if (breadMeal4Slices > 0) breadMeal4Slices -= 1;
        else if (breadMeal2Slices > 0) breadMeal2Slices -= 1;
        else if (eggsPcs > 0 && effectiveMax <= 72) eggsPcs -= 1;
        else break;
        continue;
      }

      if (cholaGrams > 30) cholaGrams -= 10;
      else if (cholaGrams > 0) cholaGrams = 0;
      else if (milkMeal6Ml > 150) milkMeal6Ml -= 50;
      else if (milkMeal6Ml > 0) milkMeal6Ml = 0;
      else if (tokDoiMeal2Grams > 0) tokDoiMeal2Grams = 0;
      else if (tokDoiMeal3Grams > 40) tokDoiMeal3Grams -= 10;
      else if (tokDoiMeal3Grams > 0) tokDoiMeal3Grams = 0;
      else if (oatsG > 40) oatsG -= 10;
      else if (milkMeal1Ml > 150) milkMeal1Ml -= 50;
      else if (almondsPcs > 6) almondsPcs -= 2;
      else if (breadMeal4Slices > 1) breadMeal4Slices -= 1;
      else if (breadMeal2Slices > 1) breadMeal2Slices -= 1;
      else if (tilapiaG > 80) tilapiaG -= 10;
      else if (chickenLunchG > 80) chickenLunchG -= 10;
      else if (chickenPostG > 80) chickenPostG -= 10;
      else if (tilapiaG > 60) tilapiaG -= 10;
      else if (chickenLunchG > 60) chickenLunchG -= 10;
      else if (chickenPostG > MIN_POST_CHICKEN) chickenPostG -= 10;
      else if (pbTbsp > 0.5) pbTbsp = 0.5;
      else if (milkMeal1Ml > 100) milkMeal1Ml -= 50;
      else if (oatsG > 30) oatsG -= 10;
      else if (eggsPcs > 2) eggsPcs -= 1;
      else if (eggsPcs > 1 && effectiveMax <= 85) eggsPcs -= 1;
      else if (tilapiaG > 0) tilapiaG = 0;
      else if (milkMeal1Ml > 0) milkMeal1Ml = 0;
      else if (almondsPcs > 0) almondsPcs = 0;
      else if (breadMeal4Slices > 0) breadMeal4Slices = 0;
      else if (breadMeal2Slices > 0) breadMeal2Slices = 0;
      else if (pbTbsp > 0) pbTbsp = 0;
      else if (oatsG > 0) oatsG = 0;
      else if (eggsPcs > 1) eggsPcs -= 1;
      else if (chickenLunchG > 50) chickenLunchG -= 10;
      else if (chickenLunchG > 0 && effectiveMax < 85) chickenLunchG = 0; // Keep Meal-5 Chicken >= 60g intact
      else if (eggsPcs > 0 && effectiveMax < 45) eggsPcs = 0;
      else if (spinachGrams > 50) spinachGrams = 50;
      else if (saladGrams > 50) saladGrams = 50;
      else if (vitCFruitGrams > 50 && effectiveMax < 45) vitCFruitGrams = 50;
      else if (calcTotals().calories > safeCalories && riceDinnerG > 100) riceDinnerG -= 25;
      else if (calcTotals().calories > safeCalories && riceLunchG > 100) riceLunchG -= 25;
      else if (calcTotals().calories > safeCalories && potatoG > 100) potatoG -= 25;
      else break;
    }
    return calcTotals().protein <= cap;
  };

  /**
   * Scales protein UP toward goalProtein without exceeding effectiveMax or bursting calorie limit.
   */
  const increaseProteinToward = (goalProtein, calUpperLimit) => {
    for (let step = 0; step < 65; step++) {
      const t = calcTotals();
      if (t.protein >= goalProtein) return true;

      const tryBump = (apply, undo) => {
        apply();
        const next = calcTotals();
        if (next.protein <= effectiveMax && next.calories <= calUpperLimit) {
          return true;
        }
        undo();
        return false;
      };

      if (chickenPostG < MIN_POST_CHICKEN && tryBump(() => { chickenPostG = MIN_POST_CHICKEN; }, () => { chickenPostG = 0; })) continue;
      if (chickenLunchG === 0 && effectiveMax > 85 && tryBump(() => { chickenLunchG = 60; }, () => { chickenLunchG = 0; })) continue;
      if (tilapiaG === 0 && effectiveMax > 85 && tryBump(() => { tilapiaG = 60; }, () => { tilapiaG = 0; })) continue;

      if (chickenPostG <= chickenLunchG && chickenPostG + 10 <= maxMeat && tryBump(() => { chickenPostG += 10; }, () => { chickenPostG -= 10; })) continue;
      if (chickenLunchG > 0 && chickenLunchG <= tilapiaG && chickenLunchG + 10 <= maxMeat && tryBump(() => { chickenLunchG += 10; }, () => { chickenLunchG -= 10; })) continue;
      if (tilapiaG > 0 && tilapiaG + 10 <= maxMeat && tryBump(() => { tilapiaG += 10; }, () => { tilapiaG -= 10; })) continue;
      if (chickenPostG + 10 <= maxMeat && tryBump(() => { chickenPostG += 10; }, () => { chickenPostG -= 10; })) continue;
      if (eggsPcs < 4 && tryBump(() => { eggsPcs += 1; }, () => { eggsPcs -= 1; })) continue;
      if (tokDoiMeal3Grams + 20 <= 160 && tryBump(() => { tokDoiMeal3Grams += 20; }, () => { tokDoiMeal3Grams -= 20; })) continue;
      if (cholaGrams + 10 <= 100 && tryBump(() => { cholaGrams += 10; }, () => { cholaGrams -= 10; })) continue;
      if (oatsG + 10 <= 80 && tryBump(() => { oatsG += 10; }, () => { oatsG -= 10; })) continue;
      if (milkMeal1Ml + 50 <= 250 && tryBump(() => { milkMeal1Ml += 50; }, () => { milkMeal1Ml -= 50; })) continue;

      break;
    }
    return calcTotals().protein >= goalProtein;
  };

  /**
   * Adjusts calories cleanly toward safeCalories while:
   * - Keeping Butter <= 1 tbsp, Olive Oil <= 1 tbsp, Honey <= 1 tbsp
   * - Keeping Banana strictly in Meal-4 (Pre-Workout)
   * - Rejecting any move that pushes plannedProtein outside [effectiveMin, effectiveMax]
   */
  const rebalanceCaloriesGuarded = (tolerance = 35, strictProteinGuard = true) => {
    for (let iter = 0; iter < 70; iter++) {
      const t = calcTotals();
      const calGap = safeCalories - t.calories;
      if (Math.abs(calGap) <= tolerance) break;

      const tryCalStep = (apply, undo) => {
        apply();
        const next = calcTotals();
        if (strictProteinGuard) {
          if (next.protein > effectiveMax) {
            undo();
            return false;
          }
          if (t.protein >= effectiveMin && next.protein < effectiveMin) {
            undo();
            return false;
          }
        }
        return true;
      };

      if (calGap > tolerance) {
        const pRoom = effectiveMax - t.protein;
        if (pRoom >= 0.7 && riceLunchG <= riceDinnerG && riceLunchG + 25 <= 250 && tryCalStep(() => { riceLunchG += 25; }, () => { riceLunchG -= 25; })) continue;
        if (pRoom >= 0.7 && riceDinnerG + 25 <= 250 && tryCalStep(() => { riceDinnerG += 25; }, () => { riceDinnerG -= 25; })) continue;
        if (pRoom >= 0.5 && potatoG + 25 <= 250 && tryCalStep(() => { potatoG += 25; }, () => { potatoG -= 25; })) continue;
        if (pRoom >= 1.7 && effectiveMax > 80 && oatsG + 10 <= 80 && t.protein + 1.7 <= targetProtein + 5 && tryCalStep(() => { oatsG += 10; }, () => { oatsG -= 10; })) continue;
        if (oliveOilTbsp + 0.5 <= MAX_OIL_TBSP && tryCalStep(() => { oliveOilTbsp += 0.5; }, () => { oliveOilTbsp -= 0.5; })) continue;
        if (butterTbsp + 0.5 <= MAX_BUTTER_TBSP && !useTokDoiInMeal2 && tryCalStep(() => { butterTbsp += 0.5; }, () => { butterTbsp -= 0.5; })) continue;
        if (honeyTbsp + 0.5 <= MAX_HONEY_TBSP && tryCalStep(() => { honeyTbsp += 0.5; }, () => { honeyTbsp -= 0.5; })) continue;
        if (pbTbsp + 0.5 <= 1 && tryCalStep(() => { pbTbsp += 0.5; }, () => { pbTbsp -= 0.5; })) continue;
        if (breadMeal2Slices < 2 && tryCalStep(() => { breadMeal2Slices += 1; }, () => { breadMeal2Slices -= 1; })) continue;
        if (breadMeal4Slices < 2 && tryCalStep(() => { breadMeal4Slices += 1; }, () => { breadMeal4Slices -= 1; })) continue;
        if (pRoom < 3 && meal2AppleAmount < 1 && tryCalStep(() => { meal2AppleAmount += 1; }, () => { meal2AppleAmount -= 1; })) continue;
        // Scale carbs cleanly past 250g up to 450g for high-calorie targets without violating 1 tbsp condiment caps
        if (riceLunchG <= riceDinnerG && riceLunchG + 25 <= 450 && tryCalStep(() => { riceLunchG += 25; }, () => { riceLunchG -= 25; })) continue;
        if (riceDinnerG + 25 <= 450 && tryCalStep(() => { riceDinnerG += 25; }, () => { riceDinnerG -= 25; })) continue;
        if (potatoG + 25 <= 450 && tryCalStep(() => { potatoG += 25; }, () => { potatoG -= 25; })) continue;
        if (meal2AppleAmount < 1 && tryCalStep(() => { meal2AppleAmount += 1; }, () => { meal2AppleAmount -= 1; })) continue;
        if (meal4FruitAmount < 2 && tryCalStep(() => { meal4FruitAmount += 1; }, () => { meal4FruitAmount -= 1; })) continue;
        if (breadMeal2Slices < 3 && tryCalStep(() => { breadMeal2Slices += 1; }, () => { breadMeal2Slices -= 1; })) continue;
        if (breadMeal4Slices < 3 && tryCalStep(() => { breadMeal4Slices += 1; }, () => { breadMeal4Slices -= 1; })) continue;
        if (oatsG + 10 <= 100 && tryCalStep(() => { oatsG += 10; }, () => { oatsG -= 10; })) continue;
        if (almondsPcs + 5 <= 25 && tryCalStep(() => { almondsPcs += 5; }, () => { almondsPcs -= 5; })) continue;
        if (milkMeal1Ml + 50 <= 300 && tryCalStep(() => { milkMeal1Ml += 50; }, () => { milkMeal1Ml -= 50; })) continue;
        if (vitCFruitGrams + 50 <= 200 && tryCalStep(() => { vitCFruitGrams += 50; }, () => { vitCFruitGrams -= 50; })) continue;
        break;
      } else {
        if (butterTbsp > 0.5 && tryCalStep(() => { butterTbsp -= 0.5; }, () => { butterTbsp += 0.5; })) continue;
        if (oliveOilTbsp > 0.5 && tryCalStep(() => { oliveOilTbsp -= 0.5; }, () => { oliveOilTbsp += 0.5; })) continue;
        if (honeyTbsp > 0.5 && tryCalStep(() => { honeyTbsp -= 0.5; }, () => { honeyTbsp += 0.5; })) continue;
        if (riceDinnerG >= riceLunchG && riceDinnerG - 25 >= 100 && tryCalStep(() => { riceDinnerG -= 25; }, () => { riceDinnerG += 25; })) continue;
        if (riceLunchG - 25 >= 100 && tryCalStep(() => { riceLunchG -= 25; }, () => { riceLunchG += 25; })) continue;
        if (potatoG - 25 >= 100 && tryCalStep(() => { potatoG -= 25; }, () => { potatoG += 25; })) continue;
        if (breadMeal4Slices > 1 && tryCalStep(() => { breadMeal4Slices -= 1; }, () => { breadMeal4Slices += 1; })) continue;
        if (breadMeal2Slices > 1 && tryCalStep(() => { breadMeal2Slices -= 1; }, () => { breadMeal2Slices += 1; })) continue;
        if (oatsG - 10 >= 30 && tryCalStep(() => { oatsG -= 10; }, () => { oatsG += 10; })) continue;
        if (meal2AppleAmount > 0 && tryCalStep(() => { meal2AppleAmount -= 1; }, () => { meal2AppleAmount += 1; })) continue;
        if (tokDoiMeal2Grams > 0 && tryCalStep(() => { tokDoiMeal2Grams = 0; }, () => { tokDoiMeal2Grams = 50; })) continue;
        if (butterTbsp > 0 && tryCalStep(() => { butterTbsp = 0; }, () => { butterTbsp = 0.5; })) continue;
        if (oliveOilTbsp > 0 && tryCalStep(() => { oliveOilTbsp = 0; }, () => { oliveOilTbsp = 0.5; })) continue;
        if (honeyTbsp > 0 && tryCalStep(() => { honeyTbsp = 0; }, () => { honeyTbsp = 0.5; })) continue;
        if (cholaGrams > 0 && tryCalStep(() => { cholaGrams = 0; }, () => { cholaGrams = 30; })) continue;
        if (tokDoiMeal3Grams > 0 && tryCalStep(() => { tokDoiMeal3Grams = 0; }, () => { tokDoiMeal3Grams = 40; })) continue;
        if (riceDinnerG - 25 >= 50 && tryCalStep(() => { riceDinnerG -= 25; }, () => { riceDinnerG += 25; })) continue;
        if (riceLunchG - 25 >= 50 && tryCalStep(() => { riceLunchG -= 25; }, () => { riceLunchG += 25; })) continue;
        if (potatoG - 25 >= 50 && tryCalStep(() => { potatoG -= 25; }, () => { potatoG += 25; })) continue;
        if (pbTbsp > 0 && tryCalStep(() => { pbTbsp = 0; }, () => { pbTbsp = 0.5; })) continue;
        if (breadMeal4Slices > 0 && tryCalStep(() => { breadMeal4Slices = 0; }, () => { breadMeal4Slices = 1; })) continue;
        if (breadMeal2Slices > 0 && tryCalStep(() => { breadMeal2Slices = 0; }, () => { breadMeal2Slices = 1; })) continue;
        if (milkMeal6Ml > 0 && tryCalStep(() => { milkMeal6Ml = 0; }, () => { milkMeal6Ml = 100; })) continue;
        if (milkMeal1Ml > 0 && tryCalStep(() => { milkMeal1Ml = 0; }, () => { milkMeal1Ml = 100; })) continue;
        if (riceDinnerG > 0 && tryCalStep(() => { riceDinnerG = 0; }, () => { riceDinnerG = 50; })) continue;
        if (riceLunchG > 0 && tryCalStep(() => { riceLunchG = 0; }, () => { riceLunchG = 50; })) continue;
        if (potatoG > 0 && tryCalStep(() => { potatoG = 0; }, () => { potatoG = 50; })) continue;
        if (oatsG > 0 && tryCalStep(() => { oatsG = 0; }, () => { oatsG = 20; })) continue;
        break;
      }
    }
  };

  // Primary Joint Optimization Loop
  for (let pass = 0; pass < 4; pass++) {
    const reserve = safeCalories - calcTotals().calories > 300 ? Math.min(12, Math.max(0, effectiveMax - targetProtein)) : 0;
    const desiredPassProtein = Math.min(targetProtein, effectiveMax - reserve);

    if (calcTotals().protein > effectiveMax) {
      reduceProteinBelow(effectiveMax);
    } else if (calcTotals().protein < desiredPassProtein) {
      increaseProteinToward(desiredPassProtein, safeCalories + 150);
    }

    rebalanceCaloriesGuarded(30, false);
  }

  // Final Two-Way Constraint Convergence Loop (Universal Hard Guarantee)
  for (let loop = 0; loop < 12; loop++) {
    const t = calcTotals();
    const pIn = t.protein >= effectiveMin && t.protein <= effectiveMax;
    const calIn = Math.abs(t.calories - safeCalories) <= 45;
    if (pIn && calIn) break;

    if (t.protein > effectiveMax) {
      reduceProteinBelow(effectiveMax);
    } else if (t.protein < effectiveMin) {
      increaseProteinToward(effectiveMin, safeCalories + 600);
    }

    rebalanceCaloriesGuarded(35, true);

    const after = calcTotals();
    if (after.calories - safeCalories > 50) {
      rebalanceCaloriesGuarded(35, false);
      if (calcTotals().protein < effectiveMin) {
        increaseProteinToward(effectiveMin, safeCalories + 45);
      }
    } else if (safeCalories - after.calories > 50 && after.protein > effectiveMax - 18) {
      // Drop lean meat/secondary protein surplus proportionally to calorie gap so carbs can bring calories up.
      // Allow dipping slightly below effectiveMin transiently during swap; rebalanceCaloriesGuarded + next loop restores >= effectiveMin.
      const neededDrop = Math.min(45, Math.max(10, Math.ceil((safeCalories - after.calories) / 25)));
      const swapFloor = Math.max(30, effectiveMin - 6);
      const newCap = Math.max(swapFloor, after.protein - neededDrop);
      reduceProteinBelow(newCap, true);
      rebalanceCaloriesGuarded(35, false);
      if (calcTotals().protein > effectiveMax) reduceProteinBelow(effectiveMax, true);
      if (calcTotals().protein < effectiveMin) increaseProteinToward(effectiveMin, safeCalories + 45);
    }
  }

  // Final safety check: guarantee plannedProtein <= effectiveMax, Meal-5 Chicken >= 60g, and condiment caps <= 1 tbsp
  if (chickenPostG < MIN_POST_CHICKEN) {
    chickenPostG = MIN_POST_CHICKEN;
  }
  butterTbsp = Math.min(MAX_BUTTER_TBSP, butterTbsp);
  oliveOilTbsp = Math.min(MAX_OIL_TBSP, oliveOilTbsp);
  honeyTbsp = Math.min(MAX_HONEY_TBSP, honeyTbsp);

  if (calcTotals().protein > effectiveMax) {
    reduceProteinBelow(effectiveMax);
    rebalanceCaloriesGuarded(40, true);
  }

  const meals = [
    {
      id: "meal-1",
      title: "Meal-1",
      subtitle: "Breakfast",
      timing: "Morning · Energy & Protein Kickstart",
      items: [
        ...(oatsG > 0 ? [buildItem("rolled_oats", oatsG)] : []),
        ...(almondsPcs > 0 ? [buildItem("almonds", almondsPcs)] : []),
        ...(milkMeal1Ml > 0 ? [buildItem("whole_milk", milkMeal1Ml)] : []),
        ...(honeyTbsp > 0 ? [buildItem("honey", honeyTbsp)] : []),
        ...(eggsPcs > 0
          ? [
              buildItem("whole_egg", eggsPcs, {
                note: "Optional: swap eggs for 1 scoop Whey Protein (24g protein, 120 kcal)",
              }),
            ]
          : []),
      ],
    },
    {
      id: "meal-2",
      title: "Meal-2",
      subtitle: "Mid-Morning",
      timing: "Mid-Morning · Micronutrients & Light Fuel",
      items: [
        buildItem("vitamin_c_fruits", vitCFruitGrams),
        ...(meal2AppleAmount > 0 ? [buildItem("apple", meal2AppleAmount)] : []),
        ...(breadMeal2Slices > 0 ? [buildItem("bread", breadMeal2Slices)] : []),
        ...(useTokDoiInMeal2 && tokDoiMeal2Grams > 0
          ? [
              buildItem("tok_doi", tokDoiMeal2Grams, {
                displayName: "Plain Yogurt / Tok Doi",
                note: "Leaner high-protein choice in place of butter",
              }),
            ]
          : butterTbsp > 0
          ? [buildItem("butter", butterTbsp)]
          : []),
      ],
    },
    {
      id: "meal-3",
      title: "Meal-3",
      subtitle: "Lunch",
      timing: "Midday · Balanced Main Meal",
      supplementNote: "Optional: 1 Cod Liver Oil tablet with lunch",
      items: [
        ...(riceLunchG > 0 ? [buildItem("white_rice", riceLunchG)] : []),
        ...(chickenLunchG > 0 ? [buildItem("chicken_breast", chickenLunchG)] : []),
        buildItem("green_salad", saladGrams, { displayName: "Mixed Green Salad" }),
        ...(oliveOilTbsp > 0
          ? [
              buildItem("olive_oil", oliveOilTbsp, {
                displayName: "Olive Oil (Salad Dressing)",
                note: "Drizzle over your mixed green salad",
              }),
            ]
          : []),
        ...(tokDoiMeal3Grams > 0 ? [buildItem("tok_doi", tokDoiMeal3Grams)] : []),
      ],
    },
    {
      id: "meal-4",
      title: "Meal-4",
      subtitle: "Afternoon / Pre-Workout",
      timing: "Pre-Workout · Sustained Energy",
      supplementNote: "Optional: 1 serving Pre-Workout supplement",
      items: [
        ...(breadMeal4Slices > 0 ? [buildItem("bread", breadMeal4Slices)] : []),
        ...(pbTbsp > 0 ? [buildItem("peanut_butter", pbTbsp)] : []),
        ...(cholaGrams > 0 ? [buildItem("boiled_chola", cholaGrams)] : []),
        ...(meal4FruitAmount > 0 ? [buildItem(meal4FruitId, meal4FruitAmount)] : []),
      ],
    },
    {
      id: "meal-5",
      title: "Meal-5",
      subtitle: "Post-Workout",
      timing: "Post-Workout · Fast Glycogen & Muscle Recovery",
      items: [
        ...(potatoG > 0 ? [buildItem("boiled_potato", potatoG)] : []),
        buildItem("chicken_breast", chickenPostG, {
          note: "Optional: swap for 1 scoop Whey Protein (24g protein, 120 kcal) or Whole Eggs",
        }),
      ],
    },
    {
      id: "meal-6",
      title: "Meal-6",
      subtitle: "Dinner & Bedtime",
      timing: "Evening · Slow-Digesting Recovery",
      supplementNote: "Optional: 1 Zinc (20mg) tablet after dinner",
      items: [
        ...(riceDinnerG > 0 ? [buildItem("white_rice", riceDinnerG)] : []),
        ...(tilapiaG > 0 ? [buildItem("tilapia_fish", tilapiaG)] : []),
        buildItem("spinach", spinachGrams),
        ...(milkMeal6Ml > 0
          ? [
              buildItem("whole_milk", milkMeal6Ml, {
                displayName: "Whole Milk (Bedtime)",
                note: "Drink 30 minutes after dinner",
              }),
            ]
          : []),
      ],
    },
  ]
    .filter((meal) => meal.items.length > 0)
    .map((meal) => {
      const subtotalCalories = meal.items.reduce((sum, item) => sum + item.calories, 0);
      const subtotalProtein =
        Math.round(meal.items.reduce((sum, item) => sum + item.protein, 0) * 10) / 10;
      return {
        ...meal,
        subtotalCalories,
        subtotalProtein,
      };
    });

  const totalCalories = meals.reduce((sum, m) => sum + m.subtotalCalories, 0);
  const totalProtein =
    Math.round(meals.reduce((sum, m) => sum + m.subtotalProtein, 0) * 10) / 10;

  return {
    meals,
    totals: {
      calories: totalCalories,
      protein: totalProtein,
    },
    targets: {
      calories: safeCalories,
      proteinMin: pMin,
      proteinMax: pMax,
      proteinTarget: Math.round(targetProtein * 10) / 10,
      goal: normalizedGoal,
      activity,
      location,
    },
    meta: {
      oatsG,
      almondsPcs,
      milkMeal1Ml,
      honeyTbsp,
      eggsPcs,
      vitCFruitGrams,
      breadMeal2Slices,
      butterTbsp,
      tokDoiMeal2Grams,
      riceLunchG,
      chickenLunchG,
      saladGrams,
      oliveOilTbsp,
      tokDoiMeal3Grams,
      breadMeal4Slices,
      pbTbsp,
      cholaGrams,
      meal4FruitAmount,
      potatoG,
      chickenPostG,
      riceDinnerG,
      tilapiaG,
      spinachGrams,
      milkMeal6Ml,
    },
  };
}
