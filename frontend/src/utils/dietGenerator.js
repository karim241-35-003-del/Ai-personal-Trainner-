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

function roundToStep(val, step) {
  return Math.round(val / step) * step;
}

/**
 * Dynamically calculates a personalized 6-meal diet plan for the user's
 * Daily Calorie Target (kcal), Protein Target Range (min-max g), and Goal.
 *
 * @param {number} targetCalories
 * @param {{ min: number, max: number } | [number, number]} proteinRange
 * @param {'lose' | 'maintain' | 'gain'} goal
 */
export function generatePersonalizedDiet(targetCalories, proteinRange, goal = "maintain") {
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

  const targetProteinMid = (pMin + pMax) / 2;
  const normalizedGoal = ["lose", "maintain", "gain"].includes(goal) ? goal : "maintain";

  const isLose = normalizedGoal === "lose";
  const isGain = normalizedGoal === "gain";
  const isLowProtein = targetProteinMid < 75;

  // 1. Base micronutrients & goal-appropriate healthy fats / dairy
  const saladGrams = 100;
  const spinachGrams = 100;
  const vitCFruitGrams = safeCalories < 1450 ? 50 : 100;

  // Healthy fats scaled by goal & calorie budget
  let almondsPcs = isLose ? 10 : 15;
  if (isGain && safeCalories >= 3100) almondsPcs = 20;
  if (safeCalories < 1450) almondsPcs = 6;

  let honeyTbsp = isLose || safeCalories < 1600 ? 0.5 : isGain && safeCalories >= 3200 ? 1.5 : 1;
  let oliveOilTbsp = isLose || safeCalories < 1750 ? 0.5 : isGain && safeCalories >= 3300 ? 1.5 : 1;
  let pbTbsp = safeCalories < 1600 ? 0.5 : isGain && safeCalories >= 2900 ? 1.5 : 1;
  if (isGain && safeCalories >= 3500) pbTbsp = 2;

  // Meal-2 fat/dairy: Tok Doi for fat loss, Butter for maintain/gain (unless very low calorie)
  const useTokDoiInMeal2 = isLose || safeCalories < 1850;
  const butterTbsp = useTokDoiInMeal2 ? 0 : isGain && safeCalories >= 2800 ? 1 : 0.5;
  const tokDoiMeal2Grams = useTokDoiInMeal2 ? (safeCalories < 1450 ? 50 : 100) : 0;

  // Meal-4 fruit: Apple for fat loss/lower cal, Banana for gain/higher cal
  const meal4FruitId = isLose || safeCalories < 2100 ? "apple" : "banana";
  const meal4FruitAmount = safeCalories < 1350 ? 0.5 : 1;

  // Milk (Meal-1 & Meal-6) in 50ml steps
  let milkMeal1Ml = isLose ? 150 : isGain ? 250 : 200;
  let milkMeal6Ml = isLose ? 150 : isGain ? 250 : 200;
  if (safeCalories < 1450) {
    milkMeal1Ml = 100;
    milkMeal6Ml = 100;
  } else if (safeCalories >= 3300) {
    milkMeal1Ml = 300;
    milkMeal6Ml = 250;
  }

  // Secondary protein items (Tok Doi in Meal-3, Chola in Meal-4)
  let tokDoiMeal3Grams = isLowProtein ? 50 : safeCalories < 1450 ? 50 : 100;
  let cholaGrams = isLowProtein ? 30 : isLose ? 40 : isGain ? 80 : 60;
  if (safeCalories < 1450) cholaGrams = 30;
  if (safeCalories >= 3200) cholaGrams = 100;

  // 2. Practical rounding constraints & realistic caps
  const minEggs = isLowProtein ? 1 : 2;
  let eggsPcs = clamp(Math.round(targetProteinMid / 42), minEggs, 5);

  const minMeat = targetProteinMid < 75 ? 30 : targetProteinMid < 125 ? 40 : safeCalories < 1500 ? 50 : 60;
  const maxMeat = 260;
  let chickenLunchG = isLowProtein ? 50 : 110;
  let chickenPostG = isLowProtein ? 50 : 110;
  let tilapiaG = isLowProtein ? 50 : 110;

  const minOats = safeCalories < 1500 ? 20 : 30;
  const maxOats = safeCalories >= 3200 ? 90 : 80; // Keep oats realistic so rice/potato carry main carbs
  const minRice = safeCalories < 1550 ? 50 : 75;
  const maxRice = 325;
  const minPotato = safeCalories < 1550 ? 50 : 75;
  const maxPotato = 350;

  let oatsG = clamp(roundToStep(safeCalories / 45, 10), minOats, maxOats);
  let breadMeal2Slices = safeCalories >= 2800 ? 2 : 1;
  let breadMeal4Slices = safeCalories >= 3100 ? 2 : 1;
  let riceLunchG = 150;
  let riceDinnerG = 150;
  let potatoG = 150;

  const calcTotals = () => {
    const items = [
      ["rolled_oats", oatsG],
      ["almonds", almondsPcs],
      ["whole_milk", milkMeal1Ml],
      ["honey", honeyTbsp],
      ["whole_egg", eggsPcs],
      ["vitamin_c_fruits", vitCFruitGrams],
      ["bread", breadMeal2Slices],
      ...(butterTbsp > 0 ? [["butter", butterTbsp]] : []),
      ...(tokDoiMeal2Grams > 0 ? [["tok_doi", tokDoiMeal2Grams]] : []),
      ["white_rice", riceLunchG],
      ["chicken_breast", chickenLunchG],
      ["green_salad", saladGrams],
      ["olive_oil", oliveOilTbsp],
      ["tok_doi", tokDoiMeal3Grams],
      ["bread", breadMeal4Slices],
      ["peanut_butter", pbTbsp],
      ["boiled_chola", cholaGrams],
      [meal4FruitId, meal4FruitAmount],
      ["boiled_potato", potatoG],
      ["chicken_breast", chickenPostG],
      ["white_rice", riceDinnerG],
      ["tilapia_fish", tilapiaG],
      ["spinach", spinachGrams],
      ["whole_milk", milkMeal6Ml],
    ];
    let calories = 0;
    let protein = 0;
    for (const [id, amt] of items) {
      const m = computeFoodMacros(id, amt);
      calories += m.calories;
      protein += m.protein;
    }
    return {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
    };
  };

  // Iterative Joint Macro Solver (4 passes to converge both Protein and Calories smoothly)
  for (let pass = 0; pass < 4; pass++) {
    // Pass A: Tune Primary Protein Foods toward targetProteinMid
    let current = calcTotals();
    let proteinGap = targetProteinMid - current.protein;

    if (pass === 0) {
      eggsPcs = clamp(
        roundToStep(eggsPcs + (proteinGap > 18 ? 1 : proteinGap < -18 ? -1 : 0), 1),
        minEggs,
        5
      );
      current = calcTotals();
      proteinGap = targetProteinMid - current.protein;
    }

    const totalMeatProteinPerGram = 0.31 + 0.31 + 0.262;
    const deltaEachG = roundToStep(proteinGap / totalMeatProteinPerGram, 10);

    chickenLunchG = clamp(chickenLunchG + deltaEachG, minMeat, maxMeat);
    chickenPostG = clamp(chickenPostG + deltaEachG, minMeat, maxMeat);
    tilapiaG = clamp(tilapiaG + deltaEachG, minMeat, maxMeat);

    for (let step = 0; step < 15; step++) {
      const t = calcTotals();
      const diff = targetProteinMid - t.protein;
      if (Math.abs(diff) <= 1.8) break;
      if (diff > 1.8) {
        if (chickenLunchG <= chickenPostG && chickenLunchG <= tilapiaG && chickenLunchG + 10 <= maxMeat) {
          chickenLunchG += 10;
        } else if (chickenPostG <= tilapiaG && chickenPostG + 10 <= maxMeat) {
          chickenPostG += 10;
        } else if (tilapiaG + 10 <= maxMeat) {
          tilapiaG += 10;
        } else if (tokDoiMeal3Grams + 20 <= 200) {
          tokDoiMeal3Grams += 20;
        } else {
          break;
        }
      } else {
        if (tilapiaG >= chickenLunchG && tilapiaG >= chickenPostG && tilapiaG - 10 >= minMeat) {
          tilapiaG -= 10;
        } else if (chickenPostG >= chickenLunchG && chickenPostG - 10 >= minMeat) {
          chickenPostG -= 10;
        } else if (chickenLunchG - 10 >= minMeat) {
          chickenLunchG -= 10;
        } else if (eggsPcs - 1 >= minEggs) {
          eggsPcs -= 1;
        } else {
          break;
        }
      }
    }

    // Pass B: Tune Carb Foods (Rice 25g steps, Potato 25g steps, Oats 10g steps, Bread 1-3 slices)
    // Prefer Rice and Potato for surplus calories to avoid inflated protein from Oats
    current = calcTotals();
    let calGap = safeCalories - current.calories;

    const coarseScale = roundToStep(calGap / 95, 1);
    if (coarseScale !== 0) {
      riceLunchG = clamp(riceLunchG + coarseScale * 25, minRice, maxRice);
      riceDinnerG = clamp(riceDinnerG + coarseScale * 25, minRice, maxRice);
      potatoG = clamp(potatoG + coarseScale * 25, minPotato, maxPotato);
      if (Math.abs(coarseScale) >= 2 && !isLowProtein) {
        oatsG = clamp(oatsG + Math.sign(coarseScale) * 10, minOats, maxOats);
      }
    }

    for (let i = 0; i < 35; i++) {
      const t = calcTotals();
      const gap = safeCalories - t.calories;
      if (Math.abs(gap) <= 22) break;

      if (gap > 22) {
        if (riceLunchG <= riceDinnerG && riceLunchG + 25 <= maxRice) {
          riceLunchG += 25;
        } else if (riceDinnerG + 25 <= maxRice) {
          riceDinnerG += 25;
        } else if (potatoG + 25 <= maxPotato) {
          potatoG += 25;
        } else if (gap >= 55 && breadMeal4Slices < 3) {
          breadMeal4Slices += 1;
        } else if (gap >= 55 && breadMeal2Slices < 3) {
          breadMeal2Slices += 1;
        } else if (oatsG + 10 <= maxOats) {
          oatsG += 10;
        } else if (cholaGrams + 10 <= 150) {
          cholaGrams += 10;
        } else {
          break;
        }
      } else {
        if (riceDinnerG >= riceLunchG && riceDinnerG - 25 >= minRice) {
          riceDinnerG -= 25;
        } else if (riceLunchG - 25 >= minRice) {
          riceLunchG -= 25;
        } else if (potatoG - 25 >= minPotato) {
          potatoG -= 25;
        } else if (oatsG - 10 >= minOats) {
          oatsG -= 10;
        } else if (breadMeal4Slices > 1) {
          breadMeal4Slices -= 1;
        } else if (breadMeal2Slices > 1) {
          breadMeal2Slices -= 1;
        } else if (cholaGrams - 10 >= 20) {
          cholaGrams -= 10;
        } else if (tokDoiMeal3Grams - 10 >= 30) {
          tokDoiMeal3Grams -= 10;
        } else {
          break;
        }
      }
    }
  }

  // Final micro-polish for Protein within [pMin, pMax] and Calories within +/- 50 kcal
  let finalCheck = calcTotals();
  if (finalCheck.protein < pMin - 1) {
    while (calcTotals().protein < pMin && chickenLunchG + 10 <= maxMeat) {
      chickenLunchG += 10;
      if (calcTotals().protein >= pMin) break;
      if (tilapiaG + 10 <= maxMeat) tilapiaG += 10;
      if (calcTotals().protein >= pMin) break;
      if (chickenPostG + 10 <= maxMeat) chickenPostG += 10;
    }
    while (calcTotals().calories - safeCalories > 35) {
      if (riceDinnerG - 25 >= minRice) riceDinnerG -= 25;
      else if (riceLunchG - 25 >= minRice) riceLunchG -= 25;
      else if (potatoG - 25 >= minPotato) potatoG -= 25;
      else if (oatsG - 10 >= minOats) oatsG -= 10;
      else break;
    }
  } else if (finalCheck.protein > pMax + 1) {
    while (calcTotals().protein > pMax && tilapiaG - 10 >= minMeat) {
      tilapiaG -= 10;
      if (calcTotals().protein <= pMax) break;
      if (chickenPostG - 10 >= minMeat) chickenPostG -= 10;
      if (calcTotals().protein <= pMax) break;
      if (chickenLunchG - 10 >= minMeat) chickenLunchG -= 10;
    }
    while (safeCalories - calcTotals().calories > 35) {
      if (riceLunchG + 25 <= maxRice) riceLunchG += 25;
      else if (riceDinnerG + 25 <= maxRice) riceDinnerG += 25;
      else if (potatoG + 25 <= maxPotato) potatoG += 25;
      else break;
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
        buildItem("bread", breadMeal2Slices),
        useTokDoiInMeal2
          ? buildItem("tok_doi", tokDoiMeal2Grams, {
              displayName: "Plain Yogurt / Tok Doi",
              note: "Leaner high-protein choice in place of butter",
            })
          : buildItem("butter", butterTbsp),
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
        buildItem("tok_doi", tokDoiMeal3Grams),
      ],
    },
    {
      id: "meal-4",
      title: "Meal-4",
      subtitle: "Afternoon / Pre-Workout",
      timing: "Pre-Workout · Sustained Energy",
      items: [
        buildItem("bread", breadMeal4Slices),
        buildItem("peanut_butter", pbTbsp),
        buildItem("boiled_chola", cholaGrams),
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
        buildItem("chicken_breast", chickenPostG),
      ],
    },
    {
      id: "meal-6",
      title: "Meal-6",
      subtitle: "Dinner & Bedtime",
      timing: "Evening · Slow-Digesting Recovery",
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
      proteinMid: Math.round(targetProteinMid * 10) / 10,
      goal: normalizedGoal,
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
