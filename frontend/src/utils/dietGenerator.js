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

  // Guard low absolute protein caps so realistic chicken/fish fits without exceeding pMax
  if (pMax < 75 && eggs > 1) eggs = 1;
  else if (pMax <= 112 && eggs > 3) eggs = 3;

  return clamp(eggs, 1, 4);
}

/**
 * Dynamically calculates a personalized 6-meal diet plan calibrated strictly
 * to the user's Daily Calorie Target (kcal), Protein Target Range (min–max g),
 * Goal ('lose' | 'maintain' | 'gain'), and Activity/Location context.
 *
 * @param {number} targetCalories
 * @param {{ min: number, max: number } | [number, number]} proteinRange
 * @param {'lose' | 'maintain' | 'gain'} goal
 * @param {{ activity?: string, location?: string } | string} [userContext]
 */
export function generatePersonalizedDiet(
  targetCalories,
  proteinRange,
  goal = "maintain",
  userContext = {}
) {
  const safeCalories = clamp(Math.round(Number(targetCalories) || 2000), 1000, 5000);

  let pMin = 80;
  let pMax = 120;
  if (Array.isArray(proteinRange)) {
    pMin = Number(proteinRange[0]) || 80;
    pMax = Number(proteinRange[1]) || pMin;
  } else if (proteinRange && typeof proteinRange === "object") {
    pMin = Number(proteinRange.min) || 80;
    pMax = Number(proteinRange.max) || pMin;
  }
  if (pMax < pMin) pMax = pMin;

  const ctx =
    typeof userContext === "string"
      ? { activity: userContext, location: "home" }
      : userContext || {};
  const activity = ctx.activity || "moderate";
  const location = ctx.location || "home";
  const normalizedGoal = ["lose", "maintain", "gain"].includes(goal) ? goal : "maintain";

  // Target upper-middle of protein range while guaranteeing final protein <= pMax
  const targetProtein = pMin + (pMax - pMin) * 0.65;

  const isLose = normalizedGoal === "lose";
  const isGain = normalizedGoal === "gain";
  const isHighProteinBudget = pMax > 125;
  const isTightProteinBudget = pMax <= 115;
  const isVeryTightProtein = pMax <= 75;

  // 1. Egg allocation based on activity & goal (hard max: 4)
  let eggsPcs = determineEggAllocation(normalizedGoal, activity, location, pMax);

  // 2. Primary Meat Portions (realistic 80g to 180g servings, never tiny 40g)
  // Meal-5 includes Chicken Breast only when user's protein target is higher (>125g)
  const includeMeal5Chicken = isHighProteinBudget;
  let chickenLunchG = isHighProteinBudget ? 110 : 80;
  let tilapiaG = isVeryTightProtein ? 0 : isHighProteinBudget ? 100 : 80;
  let chickenPostG = includeMeal5Chicken ? (pMax >= 165 ? 110 : 90) : 0;

  // 3. Secondary protein & micronutrient foods scaled proportionally
  let oatsG = isTightProteinBudget || safeCalories < 1800 ? 40 : isGain ? 60 : 50;
  let almondsPcs = isTightProteinBudget || safeCalories < 1800 ? 10 : 15;
  let milkMeal1Ml = isTightProteinBudget || safeCalories < 1800 ? 150 : isGain ? 250 : 200;
  let milkMeal6Ml = isHighProteinBudget && safeCalories >= 2000 ? (isGain ? 250 : 200) : 0;

  let honeyTbsp = isLose || safeCalories < 1800 ? 0.5 : 1;
  let oliveOilTbsp = isLose || safeCalories < 1800 ? 0.5 : 1;
  let pbTbsp = isTightProteinBudget || safeCalories < 1800 ? 0.5 : isGain && safeCalories >= 3100 ? 1.5 : 1;

  // Meal-2 choice: Tok Doi for lose (when calories allow), Butter for gain/maintain
  const useTokDoiInMeal2 = isLose && safeCalories >= 1800;
  let butterTbsp = useTokDoiInMeal2 ? 0 : safeCalories < 1800 ? 0.5 : isGain ? 1 : 0.5;
  let tokDoiMeal2Grams = useTokDoiInMeal2 ? 80 : 0;

  let tokDoiMeal3Grams = isVeryTightProtein ? 0 : isTightProteinBudget || safeCalories < 1800 ? 50 : 100;
  let tokDoiMeal5Grams = !includeMeal5Chicken && !isTightProteinBudget && safeCalories >= 1800 ? 80 : 0;

  let cholaGrams = isVeryTightProtein ? 0 : isTightProteinBudget || safeCalories < 1800 ? 40 : isGain ? 60 : 50;

  const saladGrams = safeCalories < 1700 ? 80 : 100;
  const spinachGrams = safeCalories < 1700 ? 80 : 100;
  const vitCFruitGrams = safeCalories < 1700 ? 80 : 100;

  let breadMeal2Slices = safeCalories >= 2800 ? 2 : 1;
  let breadMeal4Slices = isVeryTightProtein ? 0 : safeCalories >= 3200 ? 2 : 1;

  const meal4FruitId = isLose ? "apple" : "banana";
  const meal4FruitAmount = 1;
  const meal5FruitId = isGain ? "banana" : "apple";
  let meal5FruitAmount = !includeMeal5Chicken && tokDoiMeal5Grams === 0 && safeCalories >= 1800 ? 1 : 0;

  // Carb portions in practical 25g steps (100g to 250g standard)
  let riceLunchG = safeCalories < 1700 ? 100 : safeCalories >= 3000 ? 200 : 150;
  let riceDinnerG = safeCalories < 1700 ? 100 : safeCalories >= 3000 ? 200 : 150;
  let potatoG = safeCalories < 1700 ? 100 : safeCalories >= 3000 ? 200 : 150;

  const buildActiveList = () => [
    ["rolled_oats", oatsG],
    ["almonds", almondsPcs],
    ["whole_milk", milkMeal1Ml],
    ["honey", honeyTbsp],
    ["whole_egg", eggsPcs],
    ["vitamin_c_fruits", vitCFruitGrams],
    ...(breadMeal2Slices > 0 ? [["bread", breadMeal2Slices]] : []),
    ...(butterTbsp > 0 ? [["butter", butterTbsp]] : []),
    ...(tokDoiMeal2Grams > 0 ? [["tok_doi", tokDoiMeal2Grams]] : []),
    ["white_rice", riceLunchG],
    ["chicken_breast", chickenLunchG],
    ["green_salad", saladGrams],
    ["olive_oil", oliveOilTbsp],
    ...(tokDoiMeal3Grams > 0 ? [["tok_doi", tokDoiMeal3Grams]] : []),
    ...(breadMeal4Slices > 0 ? [["bread", breadMeal4Slices]] : []),
    ...(pbTbsp > 0 ? [["peanut_butter", pbTbsp]] : []),
    ...(cholaGrams > 0 ? [["boiled_chola", cholaGrams]] : []),
    [meal4FruitId, meal4FruitAmount],
    ["boiled_potato", potatoG],
    ...(chickenPostG > 0 ? [["chicken_breast", chickenPostG]] : []),
    ...(tokDoiMeal5Grams > 0 ? [["tok_doi", tokDoiMeal5Grams]] : []),
    ...(meal5FruitAmount > 0 ? [[meal5FruitId, meal5FruitAmount]] : []),
    ["white_rice", riceDinnerG],
    ...(tilapiaG > 0 ? [["tilapia_fish", tilapiaG]] : []),
    ["spinach", spinachGrams],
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

  const trimSecondaryProtein = () => {
    for (let step = 0; step < 30; step++) {
      const t = calcTotals();
      if (t.protein <= targetProtein && t.protein <= pMax) break;
      if (cholaGrams > 30) cholaGrams -= 10;
      else if (tokDoiMeal5Grams > 50) tokDoiMeal5Grams -= 10;
      else if (tokDoiMeal2Grams > 50) tokDoiMeal2Grams -= 10;
      else if (milkMeal6Ml > 150) milkMeal6Ml -= 50;
      else if (milkMeal6Ml > 0 && pMax <= 125) milkMeal6Ml = 0;
      else if (tokDoiMeal3Grams > 40) tokDoiMeal3Grams -= 10;
      else if (oatsG > 40) oatsG -= 10;
      else if (pbTbsp > 0.5) pbTbsp = 0.5;
      else if (almondsPcs > 6) almondsPcs -= 2;
      else if (breadMeal4Slices > 1) breadMeal4Slices -= 1;
      else if (breadMeal2Slices > 1) breadMeal2Slices -= 1;
      else if (milkMeal1Ml > 150 && t.protein > pMax) milkMeal1Ml -= 50;
      else if (cholaGrams > 0 && t.protein > pMax) cholaGrams = 0;
      else if (tokDoiMeal3Grams > 0 && t.protein > pMax) tokDoiMeal3Grams = 0;
      else break;
    }
  };

  // Pass 1..4: Tune Protein foods first, then Carb/Fat foods so meats never get starved by oils/butters
  for (let pass = 0; pass < 4; pass++) {
    // A. Tune Protein toward targetProtein (upper-middle of [pMin, pMax], strictly <= pMax)
    for (let step = 0; step < 30; step++) {
      const t = calcTotals();
      const diff = targetProtein - t.protein;

      if (t.protein > pMax) {
        if (chickenPostG > 80) chickenPostG -= 10;
        else if (tilapiaG > 80) tilapiaG -= 10;
        else if (chickenLunchG > 80) chickenLunchG -= 10;
        else {
          trimSecondaryProtein();
          break;
        }
      } else if (diff > 2.2) {
        // Reserve ~10g protein headroom if calorie target still needs a big carb boost (>300 kcal away)
        const reserveForCarbs = safeCalories - t.calories > 300 ? Math.min(12, Math.max(0, pMax - targetProtein)) : 0;
        const capWithReserve = pMax - reserveForCarbs;
        if (chickenLunchG <= tilapiaG && chickenLunchG + 10 <= 180 && t.protein + 3.1 <= capWithReserve && t.calories + 17 <= safeCalories + 60) {
          chickenLunchG += 10;
        } else if (tilapiaG > 0 && tilapiaG + 10 <= 180 && t.protein + 2.62 <= capWithReserve && t.calories + 13 <= safeCalories + 60) {
          tilapiaG += 10;
        } else if (chickenPostG > 0 && chickenPostG + 10 <= 180 && t.protein + 3.1 <= capWithReserve && t.calories + 17 <= safeCalories + 60) {
          chickenPostG += 10;
        } else if (oatsG + 10 <= 80 && t.protein + 1.69 <= capWithReserve && t.calories + 39 <= safeCalories + 60) {
          oatsG += 10;
        } else if (cholaGrams > 0 && cholaGrams + 10 <= 80 && t.protein + 0.89 <= capWithReserve && t.calories + 17 <= safeCalories + 60) {
          cholaGrams += 10;
        } else {
          break;
        }
      } else {
        break;
      }
    }

    // B. Scale Carbs & Healthy Fats cleanly to match safeCalories within ±22 kcal
    for (let iter = 0; iter < 40; iter++) {
      const t = calcTotals();
      const calGap = safeCalories - t.calories;
      if (Math.abs(calGap) <= 22) break;

      const pRoom = pMax - t.protein;

      if (calGap > 22) {
        if (riceLunchG <= riceDinnerG && riceLunchG + 25 <= 250 && pRoom >= 0.7) {
          riceLunchG += 25;
        } else if (riceDinnerG + 25 <= 250 && pRoom >= 0.7) {
          riceDinnerG += 25;
        } else if (potatoG + 25 <= 250 && pRoom >= 0.5) {
          potatoG += 25;
        } else if (oatsG + 10 <= 80 && pRoom >= 1.7 && t.protein + 1.7 <= targetProtein + 5) {
          oatsG += 10;
        } else if (oliveOilTbsp + 0.5 <= 1.5) {
          oliveOilTbsp += 0.5;
        } else if (butterTbsp + 0.5 <= 1.5 && !useTokDoiInMeal2) {
          butterTbsp += 0.5;
        } else if (honeyTbsp + 0.5 <= 1.5) {
          honeyTbsp += 0.5;
        } else if (meal5FruitAmount < 1) {
          meal5FruitAmount = 1;
        } else if (breadMeal2Slices < 2 && pRoom >= 2.7) {
          breadMeal2Slices += 1;
        } else if (breadMeal4Slices < 2 && pRoom >= 2.7) {
          breadMeal4Slices += 1;
        } else if (riceLunchG + 25 <= 300 && pRoom >= 0.7) {
          riceLunchG += 25;
        } else if (riceDinnerG + 25 <= 300 && pRoom >= 0.7) {
          riceDinnerG += 25;
        } else if (potatoG + 25 <= 300 && pRoom >= 0.5) {
          potatoG += 25;
        } else if (oliveOilTbsp + 0.5 <= 3) {
          oliveOilTbsp += 0.5;
        } else if (butterTbsp + 0.5 <= 3 && !useTokDoiInMeal2) {
          butterTbsp += 0.5;
        } else if (honeyTbsp + 0.5 <= 2.5) {
          honeyTbsp += 0.5;
        } else {
          break;
        }
      } else {
        // Reduce calories cleanly
        if (butterTbsp > 0.5) butterTbsp -= 0.5;
        else if (oliveOilTbsp > 0.5) oliveOilTbsp -= 0.5;
        else if (honeyTbsp > 0.5) honeyTbsp -= 0.5;
        else if (riceDinnerG >= riceLunchG && riceDinnerG - 25 >= 100) riceDinnerG -= 25;
        else if (riceLunchG - 25 >= 100) riceLunchG -= 25;
        else if (potatoG - 25 >= 100) potatoG -= 25;
        else if (breadMeal4Slices > 1) breadMeal4Slices -= 1;
        else if (breadMeal2Slices > 1) breadMeal2Slices -= 1;
        else if (oatsG - 10 >= 40) oatsG -= 10;
        else if (tokDoiMeal5Grams > 0) tokDoiMeal5Grams = 0;
        else if (meal5FruitAmount > 0) meal5FruitAmount = 0;
        else if (tokDoiMeal2Grams > 0) tokDoiMeal2Grams = 0;
        else if (cholaGrams > 40) cholaGrams -= 10;
        else if (tokDoiMeal3Grams > 50) tokDoiMeal3Grams -= 10;
        else if (milkMeal1Ml > 150) milkMeal1Ml -= 50;
        else if (riceDinnerG - 25 >= 75) riceDinnerG -= 25;
        else if (riceLunchG - 25 >= 75) riceLunchG -= 25;
        else if (potatoG - 25 >= 75) potatoG -= 25;
        else if (cholaGrams > 0) cholaGrams = 0;
        else if (tokDoiMeal3Grams > 0) tokDoiMeal3Grams = 0;
        else if (breadMeal4Slices > 0 && calGap < -60) breadMeal4Slices = 0;
        else break;
      }
    }
  }

  // Final safety pass
  for (let polish = 0; polish < 25; polish++) {
    const t = calcTotals();
    if (t.protein > pMax) {
      trimSecondaryProtein();
      continue;
    }
    const calGap = safeCalories - t.calories;
    if (Math.abs(calGap) <= 35 && t.protein >= pMin && t.protein <= pMax) break;

    if (calGap > 35) {
      const pRoom = pMax - t.protein;
      if (pRoom >= 0.5 && potatoG + 25 <= 250) potatoG += 25;
      else if (pRoom >= 0.7 && riceLunchG + 25 <= 250) riceLunchG += 25;
      else if (pRoom >= 0.7 && riceDinnerG + 25 <= 250) riceDinnerG += 25;
      else if (oliveOilTbsp + 0.5 <= 3) oliveOilTbsp += 0.5;
      else if (butterTbsp + 0.5 <= 3 && !useTokDoiInMeal2) butterTbsp += 0.5;
      else if (honeyTbsp + 0.5 <= 2.5) honeyTbsp += 0.5;
      else break;
    } else if (calGap < -35) {
      if (butterTbsp > 0.5) butterTbsp -= 0.5;
      else if (oliveOilTbsp > 0.5) oliveOilTbsp -= 0.5;
      else if (honeyTbsp > 0.5) honeyTbsp -= 0.5;
      else if (riceDinnerG - 25 >= 75) riceDinnerG -= 25;
      else if (riceLunchG - 25 >= 75) riceLunchG -= 25;
      else if (potatoG - 25 >= 75) potatoG -= 25;
      else if (cholaGrams > 0) cholaGrams = 0;
      else if (tokDoiMeal3Grams > 0) tokDoiMeal3Grams = 0;
      else break;
    } else if (t.protein < pMin) {
      if (chickenLunchG + 10 <= 180 && t.protein + 3.1 <= pMax) chickenLunchG += 10;
      else if (tilapiaG > 0 && tilapiaG + 10 <= 180 && t.protein + 2.62 <= pMax) tilapiaG += 10;
      else if (chickenPostG > 0 && chickenPostG + 10 <= 180 && t.protein + 3.1 <= pMax) chickenPostG += 10;
      else break;
    } else {
      break;
    }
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
          note: "Optional: swap eggs for 1 scoop Whey Protein (24g protein, 120 kcal)",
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
      items: [
        buildItem("white_rice", riceLunchG),
        buildItem("chicken_breast", chickenLunchG),
        buildItem("green_salad", saladGrams, { displayName: "Mixed Green Salad" }),
        buildItem("olive_oil", oliveOilTbsp, {
          displayName: "Olive Oil (Salad Dressing)",
          note: "Drizzle over your mixed green salad",
        }),
        ...(tokDoiMeal3Grams > 0 ? [buildItem("tok_doi", tokDoiMeal3Grams)] : []),
      ],
    },
    {
      id: "meal-4",
      title: "Meal-4",
      subtitle: "Afternoon / Pre-Workout",
      timing: "Pre-Workout · Sustained Energy",
      items: [
        ...(breadMeal4Slices > 0 ? [buildItem("bread", breadMeal4Slices)] : []),
        ...(pbTbsp > 0 ? [buildItem("peanut_butter", pbTbsp)] : []),
        ...(cholaGrams > 0 ? [buildItem("boiled_chola", cholaGrams)] : []),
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
        ...(chickenPostG > 0 ? [buildItem("chicken_breast", chickenPostG)] : []),
        ...(tokDoiMeal5Grams > 0 ? [buildItem("tok_doi", tokDoiMeal5Grams)] : []),
        ...(meal5FruitAmount > 0 ? [buildItem(meal5FruitId, meal5FruitAmount)] : []),
      ],
    },
    {
      id: "meal-6",
      title: "Meal-6",
      subtitle: "Dinner & Bedtime",
      timing: "Evening · Slow-Digesting Recovery",
      items: [
        buildItem("white_rice", riceDinnerG),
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
      tokDoiMeal5Grams,
      meal5FruitAmount,
      riceDinnerG,
      tilapiaG,
      spinachGrams,
      milkMeal6Ml,
    },
  };
}
