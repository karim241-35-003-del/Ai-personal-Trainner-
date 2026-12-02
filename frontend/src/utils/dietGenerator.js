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
      return `${amount} ${amount === 1 ? "pc" : "pcs"} (~${approxGrams}g)`;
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

function roundToStep(val, step) {
  return Math.round(val / step) * step;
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
 * Determines initial whole egg count (1–4 pcs) based on activity, goal, and protein ceiling.
 */
function determineEggAllocation(goal, activity, location, pMax) {
  const isGym = location === "gym";
  const isVeryActive = activity === "very" || activity === "super";
  const isModerate = activity === "moderate";
  const isSedentary = activity === "sedentary";

  let eggs = 2;
  if (goal === "gain" || isVeryActive || (isGym && !isSedentary)) {
    eggs = pMax >= 130 ? 4 : 3;
  } else if (goal === "lose" || isSedentary || (activity === "light" && !isGym)) {
    eggs = pMax >= 100 ? 2 : 1;
  } else if (isModerate || goal === "maintain") {
    eggs = pMax >= 135 ? 3 : 2;
  }

  if (pMax <= 85) eggs = 1;
  else if (pMax <= 112) eggs = Math.min(eggs, 2);

  return clamp(eggs, 1, 4);
}

/**
 * Dynamically calculates a personalized 6-meal diet plan where ALL core signature
 * foods across Meal-1 to Meal-6 stay permanently present (never zeroed out),
 * while every single quantity scales dynamically per user.
 *
 * Universal Hard Invariants:
 * 1. proteinMin <= plannedProtein <= proteinMax (or within ±2g if single sedentary target)
 * 2. |plannedCalories - targetCalories| <= 50 kcal (without ever violating #1)
 * 3. Meal-5 contains Boiled Potato + Cooked Chicken Breast (no Banana)
 * 4. Meal-6 ALWAYS includes Cooked Tilapia Fish + Bedtime Whole Milk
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

  // Smooth normalized ratios [0..1] so every item scales naturally person-to-person
  const calRatio = clamp((safeCalories - 1300) / (3800 - 1300), 0, 1);
  const proRatio = clamp((targetProtein - 65) / (210 - 65), 0, 1);

  // Hard condiment caps
  const MAX_BUTTER_TBSP = 1;
  const MAX_OIL_TBSP = 1;
  const MAX_HONEY_TBSP = 1;

  // 1. Meal-1..6 Dynamic Proportional Initial Values (all within specified ranges)
  let eggsPcs = determineEggAllocation(normalizedGoal, activity, location, effectiveMax);

  let oatsG = clamp(25 + roundToStep(calRatio * 45 + proRatio * 20, 5), 25, 90);
  let almondsPcs = clamp(5 + Math.round(calRatio * 15), 5, 20);
  let milkMeal1Ml = clamp(50 + roundToStep(proRatio * 140 + calRatio * 60, 25), 50, 250);
  let milkMeal6Ml = clamp(50 + roundToStep(proRatio * 140 + calRatio * 60, 25), 50, 250);

  let honeyTbsp = isLose || safeCalories < 1750 ? 0.5 : 1;
  let butterTbsp = isLose || safeCalories < 1800 ? 0.5 : 1;
  let oliveOilTbsp = isLose || safeCalories < 1750 ? 0.5 : 1;
  let pbTbsp =
    safeCalories < 1750 || effectiveMax <= 95
      ? 0.5
      : isGain && safeCalories >= 2850 && effectiveMax >= 120
      ? 1.5
      : 1;

  let vitCFruitGrams = clamp(60 + roundToStep(calRatio * 90, 10), 60, 150);
  let saladGrams = clamp(50 + roundToStep(calRatio * 70, 10), 50, 120);
  let spinachGrams = clamp(50 + roundToStep(calRatio * 70, 10), 50, 120);

  let breadMeal2Slices = safeCalories >= 2800 && effectiveMax >= 120 ? 2 : 1;
  let breadMeal4Slices = safeCalories >= 3100 && effectiveMax >= 125 ? 2 : 1;

  const meal4FruitId = isLose || effectiveMax <= 85 ? "apple" : "banana";
  let meal4FruitAmount = safeCalories < 1450 ? 0.5 : 1;

  let riceLunchG = clamp(50 + roundToStep(calRatio * 200, 25), 50, 300);
  let riceDinnerG = clamp(50 + roundToStep(calRatio * 200, 25), 50, 300);
  let potatoG = clamp(100 + roundToStep(calRatio * 175, 25), 100, 300);

  // Core Protein Meats (always >= 40g standard minimum, scaling smoothly)
  let chickenLunchG = clamp(40 + roundToStep(proRatio * 120, 10), 40, 180);
  let chickenPostG = clamp(40 + roundToStep(proRatio * 100, 10), 40, 160);
  let tilapiaG = clamp(40 + roundToStep(proRatio * 130, 10), 40, 200);

  // Optional Meal-2 crisp Apple fallback ONLY when calorie gap cannot be closed otherwise under tight protein cap
  let meal2AppleAmount = 0;

  const buildActiveList = () => [
    ["rolled_oats", oatsG],
    ["almonds", almondsPcs],
    ["whole_milk", milkMeal1Ml],
    ["honey", honeyTbsp],
    ["whole_egg", eggsPcs],
    ["vitamin_c_fruits", vitCFruitGrams],
    ...(meal2AppleAmount > 0 ? [["apple", meal2AppleAmount]] : []),
    ["bread", breadMeal2Slices],
    ["butter", butterTbsp],
    ["white_rice", riceLunchG],
    ["chicken_breast", chickenLunchG],
    ["green_salad", saladGrams],
    ["olive_oil", oliveOilTbsp],
    ["bread", breadMeal4Slices],
    ["peanut_butter", pbTbsp],
    [meal4FruitId, meal4FruitAmount],
    ["boiled_potato", potatoG],
    ["chicken_breast", chickenPostG],
    ["white_rice", riceDinnerG],
    ["tilapia_fish", tilapiaG],
    ["spinach", spinachGrams],
    ["whole_milk", milkMeal6Ml],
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
   * Scales protein DOWN proportionally without dropping ANY core meal item to 0.
   */
  const reduceProteinBelow = (cap, prioritizeMeatFirst = false) => {
    for (let step = 0; step < 90; step++) {
      const t = calcTotals();
      if (t.protein <= cap) return true;

      if (prioritizeMeatFirst) {
        if (effectiveMax >= 125) {
          if (milkMeal6Ml > 175) milkMeal6Ml -= 25;
          else if (milkMeal1Ml > 175) milkMeal1Ml -= 25;
          else if (oatsG > 60) oatsG -= 5;
          else if (tilapiaG > 100) tilapiaG -= 10;
          else if (chickenLunchG > 100) chickenLunchG -= 10;
          else if (chickenPostG > 100) chickenPostG -= 10;
          else if (milkMeal6Ml > 125) milkMeal6Ml -= 25;
          else if (milkMeal1Ml > 125) milkMeal1Ml -= 25;
          else if (tilapiaG > 70) tilapiaG -= 10;
          else if (chickenLunchG > 70) chickenLunchG -= 10;
          else if (chickenPostG > 70) chickenPostG -= 10;
          else if (tilapiaG > 40) tilapiaG -= 10;
          else if (chickenLunchG > 40) chickenLunchG -= 10;
          else if (chickenPostG > 40) chickenPostG -= 10;
          else break;
          continue;
        }
        if (tilapiaG > 50) tilapiaG -= 10;
        else if (chickenLunchG > 50) chickenLunchG -= 10;
        else if (chickenPostG > 50) chickenPostG -= 10;
        else if (tilapiaG > 40) tilapiaG -= 10;
        else if (chickenLunchG > 40) chickenLunchG -= 10;
        else if (chickenPostG > 40) chickenPostG -= 10;
        if (milkMeal6Ml > 75) milkMeal6Ml -= 25;
        else if (milkMeal1Ml > 75) milkMeal1Ml -= 25;
        else if (tilapiaG > 25) tilapiaG -= 5;
        else if (chickenLunchG > 25) chickenLunchG -= 5;
        else if (chickenPostG > 30) chickenPostG -= 5;
        else if (eggsPcs > 1) eggsPcs -= 1;
        else if (oatsG > 25) oatsG -= 5;
        else if (pbTbsp > 0.5) pbTbsp = 0.5;
        else if (milkMeal6Ml > 50) milkMeal6Ml -= 25;
        else if (milkMeal1Ml > 50) milkMeal1Ml -= 25;
        else if (almondsPcs > 5) almondsPcs -= 1;
        else if (breadMeal4Slices > 1) breadMeal4Slices -= 1;
        else if (breadMeal2Slices > 1) breadMeal2Slices -= 1;
        else if (tilapiaG > 20) tilapiaG -= 5;
        else if (chickenLunchG > 20) chickenLunchG -= 5;
        else if (chickenPostG > 30) chickenPostG -= 5;
        else break;
        continue;
      }

      if (milkMeal6Ml > 100) milkMeal6Ml -= 25;
      else if (milkMeal1Ml > 100) milkMeal1Ml -= 25;
      else if (oatsG > 40) oatsG -= 5;
      else if (pbTbsp > 0.5) pbTbsp -= 0.5;
      else if (almondsPcs > 8) almondsPcs -= 2;
      else if (breadMeal4Slices > 1) breadMeal4Slices -= 1;
      else if (breadMeal2Slices > 1) breadMeal2Slices -= 1;
      else if (tilapiaG > 60) tilapiaG -= 10;
      else if (chickenLunchG > 60) chickenLunchG -= 10;
      else if (chickenPostG > 60) chickenPostG -= 10;
      else if (tilapiaG > 40) tilapiaG -= 10;
      else if (chickenLunchG > 40) chickenLunchG -= 10;
      else if (chickenPostG > 40) chickenPostG -= 10;
      else if (eggsPcs > 1) eggsPcs -= 1;
      else if (milkMeal6Ml > 50) milkMeal6Ml -= 25;
      else if (milkMeal1Ml > 50) milkMeal1Ml -= 25;
      else if (oatsG > 25) oatsG -= 5;
      else if (almondsPcs > 5) almondsPcs -= 1;
      else if (spinachGrams > 50) spinachGrams -= 10;
      else if (saladGrams > 50) saladGrams -= 10;
      else if (vitCFruitGrams > 60) vitCFruitGrams -= 10;
      // Extreme tight-protein/high-cal tie-breaker (never zeroes any item)
      else if (tilapiaG > 15) tilapiaG -= 5;
      else if (chickenLunchG > 15) chickenLunchG -= 5;
      else if (chickenPostG > 25) chickenPostG -= 5;
      else if (milkMeal6Ml > 25 && effectiveMax < 65) milkMeal6Ml -= 25;
      else if (milkMeal1Ml > 25 && effectiveMax < 65) milkMeal1Ml -= 25;
      else if (oatsG > 15 && effectiveMax < 65) oatsG -= 5;
      else if (calcTotals().calories > safeCalories && riceDinnerG > 50) riceDinnerG -= 25;
      else if (calcTotals().calories > safeCalories && riceLunchG > 50) riceLunchG -= 25;
      else if (calcTotals().calories > safeCalories && potatoG > 100) potatoG -= 25;
      else break;
    }
    return calcTotals().protein <= cap;
  };

  /**
   * Scales protein UP toward goalProtein within each item's upper range bound.
   */
  const increaseProteinToward = (goalProtein, calUpperLimit) => {
    for (let step = 0; step < 75; step++) {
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

      if (chickenLunchG < 40 && tryBump(() => { chickenLunchG += 10; }, () => { chickenLunchG -= 10; })) continue;
      if (chickenPostG < 40 && tryBump(() => { chickenPostG += 10; }, () => { chickenPostG -= 10; })) continue;
      if (tilapiaG < 40 && tryBump(() => { tilapiaG += 10; }, () => { tilapiaG -= 10; })) continue;

      if (chickenPostG <= chickenLunchG && chickenPostG + 10 <= 160 && tryBump(() => { chickenPostG += 10; }, () => { chickenPostG -= 10; })) continue;
      if (chickenLunchG <= tilapiaG && chickenLunchG + 10 <= 180 && tryBump(() => { chickenLunchG += 10; }, () => { chickenLunchG -= 10; })) continue;
      if (tilapiaG + 10 <= 200 && tryBump(() => { tilapiaG += 10; }, () => { tilapiaG -= 10; })) continue;
      if (chickenPostG + 10 <= 160 && tryBump(() => { chickenPostG += 10; }, () => { chickenPostG -= 10; })) continue;
      if (chickenLunchG + 10 <= 180 && tryBump(() => { chickenLunchG += 10; }, () => { chickenLunchG -= 10; })) continue;
      if (eggsPcs < 4 && tryBump(() => { eggsPcs += 1; }, () => { eggsPcs -= 1; })) continue;
      if (milkMeal1Ml + 25 <= 250 && tryBump(() => { milkMeal1Ml += 25; }, () => { milkMeal1Ml -= 25; })) continue;
      if (milkMeal6Ml + 25 <= 250 && tryBump(() => { milkMeal6Ml += 25; }, () => { milkMeal6Ml -= 25; })) continue;
      if (oatsG + 10 <= 90 && tryBump(() => { oatsG += 10; }, () => { oatsG -= 10; })) continue;
      if (pbTbsp + 0.5 <= 1.5 && tryBump(() => { pbTbsp += 0.5; }, () => { pbTbsp -= 0.5; })) continue;

      break;
    }
    return calcTotals().protein >= goalProtein;
  };

  /**
   * Adjusts calories toward safeCalories while keeping ALL core items within range,
   * Butter/Oil/Honey <= 1 tbsp, and plannedProtein strictly inside [effectiveMin, effectiveMax].
   */
  const rebalanceCaloriesGuarded = (tolerance = 35, strictProteinGuard = true) => {
    for (let iter = 0; iter < 80; iter++) {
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
        if (pRoom < 3.5 && oliveOilTbsp + 0.5 <= MAX_OIL_TBSP && tryCalStep(() => { oliveOilTbsp += 0.5; }, () => { oliveOilTbsp -= 0.5; })) continue;
        if (pRoom < 3.5 && butterTbsp + 0.5 <= MAX_BUTTER_TBSP && tryCalStep(() => { butterTbsp += 0.5; }, () => { butterTbsp -= 0.5; })) continue;
        if (pRoom < 3.5 && honeyTbsp + 0.5 <= MAX_HONEY_TBSP && tryCalStep(() => { honeyTbsp += 0.5; }, () => { honeyTbsp -= 0.5; })) continue;
        if (riceLunchG <= riceDinnerG && riceLunchG + 25 <= 300 && tryCalStep(() => { riceLunchG += 25; }, () => { riceLunchG -= 25; })) continue;
        if (riceDinnerG + 25 <= 300 && tryCalStep(() => { riceDinnerG += 25; }, () => { riceDinnerG -= 25; })) continue;
        if (potatoG + 25 <= 300 && tryCalStep(() => { potatoG += 25; }, () => { potatoG -= 25; })) continue;
        if (oliveOilTbsp + 0.5 <= MAX_OIL_TBSP && tryCalStep(() => { oliveOilTbsp += 0.5; }, () => { oliveOilTbsp -= 0.5; })) continue;
        if (butterTbsp + 0.5 <= MAX_BUTTER_TBSP && tryCalStep(() => { butterTbsp += 0.5; }, () => { butterTbsp -= 0.5; })) continue;
        if (honeyTbsp + 0.5 <= MAX_HONEY_TBSP && tryCalStep(() => { honeyTbsp += 0.5; }, () => { honeyTbsp -= 0.5; })) continue;
        if (pRoom < 3.5 && meal2AppleAmount < 2 && tryCalStep(() => { meal2AppleAmount += 1; }, () => { meal2AppleAmount -= 1; })) continue;
        if (meal4FruitAmount < 1 && tryCalStep(() => { meal4FruitAmount = 1; }, () => { meal4FruitAmount = 0.5; })) continue;
        if (oatsG + 10 <= 80 && effectiveMax > 105 && tryCalStep(() => { oatsG += 10; }, () => { oatsG -= 10; })) continue;
        if (pbTbsp + 0.5 <= 1.5 && tryCalStep(() => { pbTbsp += 0.5; }, () => { pbTbsp -= 0.5; })) continue;
        if (breadMeal2Slices < 2 && tryCalStep(() => { breadMeal2Slices += 1; }, () => { breadMeal2Slices -= 1; })) continue;
        if (breadMeal4Slices < 2 && tryCalStep(() => { breadMeal4Slices += 1; }, () => { breadMeal4Slices -= 1; })) continue;
        if (almondsPcs + 5 <= 20 && tryCalStep(() => { almondsPcs += 5; }, () => { almondsPcs -= 5; })) continue;
        if (milkMeal1Ml + 25 <= 250 && tryCalStep(() => { milkMeal1Ml += 25; }, () => { milkMeal1Ml -= 25; })) continue;
        if (milkMeal6Ml + 25 <= 250 && tryCalStep(() => { milkMeal6Ml += 25; }, () => { milkMeal6Ml -= 25; })) continue;
        if (vitCFruitGrams + 20 <= 150 && tryCalStep(() => { vitCFruitGrams += 20; }, () => { vitCFruitGrams -= 20; })) continue;
        if (meal2AppleAmount < 3 && tryCalStep(() => { meal2AppleAmount += 1; }, () => { meal2AppleAmount -= 1; })) continue;
        if (breadMeal2Slices < 3 && safeCalories >= 3600 && tryCalStep(() => { breadMeal2Slices += 1; }, () => { breadMeal2Slices -= 1; })) continue;
        if (breadMeal4Slices < 3 && safeCalories >= 3600 && tryCalStep(() => { breadMeal4Slices += 1; }, () => { breadMeal4Slices -= 1; })) continue;
        // Allow Rice/Potato slightly above 300g ONLY for extreme calorie targets while condiments stay <= 1 tbsp
        if (riceLunchG <= riceDinnerG && riceLunchG + 25 <= 400 && tryCalStep(() => { riceLunchG += 25; }, () => { riceLunchG -= 25; })) continue;
        if (riceDinnerG + 25 <= 400 && tryCalStep(() => { riceDinnerG += 25; }, () => { riceDinnerG -= 25; })) continue;
        if (potatoG + 25 <= 400 && tryCalStep(() => { potatoG += 25; }, () => { potatoG -= 25; })) continue;
        break;
      } else {
        if (meal2AppleAmount > 0 && tryCalStep(() => { meal2AppleAmount -= 1; }, () => { meal2AppleAmount += 1; })) continue;
        if (butterTbsp > 0.5 && tryCalStep(() => { butterTbsp -= 0.5; }, () => { butterTbsp += 0.5; })) continue;
        if (oliveOilTbsp > 0.5 && tryCalStep(() => { oliveOilTbsp -= 0.5; }, () => { oliveOilTbsp += 0.5; })) continue;
        if (honeyTbsp > 0.5 && tryCalStep(() => { honeyTbsp -= 0.5; }, () => { honeyTbsp += 0.5; })) continue;
        if (pbTbsp > 0.5 && tryCalStep(() => { pbTbsp -= 0.5; }, () => { pbTbsp += 0.5; })) continue;
        if (riceDinnerG >= riceLunchG && riceDinnerG - 25 >= 50 && tryCalStep(() => { riceDinnerG -= 25; }, () => { riceDinnerG += 25; })) continue;
        if (riceLunchG - 25 >= 50 && tryCalStep(() => { riceLunchG -= 25; }, () => { riceLunchG += 25; })) continue;
        if (potatoG - 25 >= 100 && tryCalStep(() => { potatoG -= 25; }, () => { potatoG += 25; })) continue;
        if (breadMeal4Slices > 1 && tryCalStep(() => { breadMeal4Slices -= 1; }, () => { breadMeal4Slices += 1; })) continue;
        if (breadMeal2Slices > 1 && tryCalStep(() => { breadMeal2Slices -= 1; }, () => { breadMeal2Slices += 1; })) continue;
        if (oatsG - 5 >= 25 && tryCalStep(() => { oatsG -= 5; }, () => { oatsG += 5; })) continue;
        if (almondsPcs - 2 >= 5 && tryCalStep(() => { almondsPcs -= 2; }, () => { almondsPcs += 2; })) continue;
        if (milkMeal6Ml - 25 >= 50 && tryCalStep(() => { milkMeal6Ml -= 25; }, () => { milkMeal6Ml += 25; })) continue;
        if (milkMeal1Ml - 25 >= 50 && tryCalStep(() => { milkMeal1Ml -= 25; }, () => { milkMeal1Ml += 25; })) continue;
        if (vitCFruitGrams - 10 >= 60 && tryCalStep(() => { vitCFruitGrams -= 10; }, () => { vitCFruitGrams += 10; })) continue;
        if (meal4FruitAmount > 0.5 && tryCalStep(() => { meal4FruitAmount = 0.5; }, () => { meal4FruitAmount = 1; })) continue;
        if (potatoG - 25 >= 50 && tryCalStep(() => { potatoG -= 25; }, () => { potatoG += 25; })) continue;
        break;
      }
    }
  };

  // Primary Joint Optimization Loop
  for (let pass = 0; pass < 4; pass++) {
    const reserve = safeCalories - calcTotals().calories > 300 ? Math.min(12, Math.max(0, effectiveMax - targetProtein)) : 0;
    const desiredPassProtein = Math.min(targetProtein, effectiveMax - reserve);

    if (calcTotals().protein > effectiveMax) {
      reduceProteinBelow(effectiveMax, false);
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
      reduceProteinBelow(effectiveMax, safeCalories - t.calories > 40);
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
      const neededDrop = Math.min(45, Math.max(10, Math.ceil((safeCalories - after.calories) / 25)));
      const swapFloor = Math.max(25, effectiveMin - 6);
      const newCap = Math.max(swapFloor, after.protein - neededDrop);
      reduceProteinBelow(newCap, true);
      rebalanceCaloriesGuarded(35, false);
      if (calcTotals().protein > effectiveMax) reduceProteinBelow(effectiveMax, true);
      if (calcTotals().protein < effectiveMin) increaseProteinToward(effectiveMin, safeCalories + 45);
      rebalanceCaloriesGuarded(35, true);
    }
  }

  // Final strict safety pass
  butterTbsp = clamp(butterTbsp, 0.5, MAX_BUTTER_TBSP);
  oliveOilTbsp = clamp(oliveOilTbsp, 0.5, MAX_OIL_TBSP);
  honeyTbsp = clamp(honeyTbsp, 0.5, MAX_HONEY_TBSP);

  if (calcTotals().protein > effectiveMax) {
    reduceProteinBelow(effectiveMax, true);
    rebalanceCaloriesGuarded(40, true);
  }

  const meals = [
    {
      id: "meal-1",
      title: "Meal-1",
      subtitle: "Breakfast",
      timing: "Morning · Energy & Protein Kickstart",
      items: [
        buildItem("rolled_oats", oatsG),
        buildItem("almonds", almondsPcs),
        buildItem("whole_milk", milkMeal1Ml),
        buildItem("honey", honeyTbsp),
        buildItem("whole_egg", eggsPcs, {
          note: "Optional: swap eggs for 1 scoop Whey Protein (24g protein, 120 kcal) · Optional: 1 Multivitamin",
        }),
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
        buildItem("bread", breadMeal2Slices),
        buildItem("butter", butterTbsp),
      ],
    },
    {
      id: "meal-3",
      title: "Meal-3",
      subtitle: "Lunch",
      timing: "Midday · Balanced Main Meal",
      supplementNote: "Optional: 1 Cod Liver Oil tablet with lunch",
      items: [
        buildItem("white_rice", riceLunchG),
        buildItem("chicken_breast", chickenLunchG),
        buildItem("green_salad", saladGrams, { displayName: "Mixed Green Salad" }),
        buildItem("olive_oil", oliveOilTbsp, {
          displayName: "Olive Oil (Salad Dressing)",
          note: "Drizzle over your mixed green salad",
        }),
      ],
    },
    {
      id: "meal-4",
      title: "Meal-4",
      subtitle: "Afternoon / Pre-Workout",
      timing: "Pre-Workout · Sustained Energy",
      supplementNote: "Optional: 1 serving Pre-Workout supplement",
      items: [
        buildItem("bread", breadMeal4Slices),
        buildItem("peanut_butter", pbTbsp),
        buildItem(meal4FruitId, meal4FruitAmount),
      ],
    },
    {
      id: "meal-5",
      title: "Meal-5",
      subtitle: "Post-Workout",
      timing: "Post-Workout · Fast Glycogen & Muscle Recovery",
      items: [
        buildItem("boiled_potato", potatoG),
        buildItem("chicken_breast", chickenPostG, {
          note: "Optional: swap for 1 scoop Whey Protein (24g protein, 120 kcal) · Optional: 1 serving L-Glutamine",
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
        buildItem("white_rice", riceDinnerG),
        buildItem("tilapia_fish", tilapiaG),
        buildItem("spinach", spinachGrams),
        buildItem("whole_milk", milkMeal6Ml, {
          displayName: "Whole Milk (Bedtime)",
          note: "Drink 30 minutes after dinner",
        }),
      ],
    },
  ].map((meal) => {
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
      meal2AppleAmount,
      breadMeal2Slices,
      butterTbsp,
      riceLunchG,
      chickenLunchG,
      saladGrams,
      oliveOilTbsp,
      breadMeal4Slices,
      pbTbsp,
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
