import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import {
  FOOD_CATALOG,
  FOOD_CATEGORIES,
  MEAL_SLOTS,
  buildDefaultTodayMeals,
  calculateFoodCalories,
  getDailyMealStorageKey,
  getDefaultSampleMeals,
  isUnmodifiedDefaultMeals,
} from "../data/foodCatalog.js";
import "../styles/daily-meal.css";

// Today's date as YYYY-MM-DD in the user's local timezone
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  const isToday = dateStr === today();
  const options = { weekday: "short", month: "short", day: "numeric" };
  const formatted = d.toLocaleDateString(undefined, options);
  return isToday ? `${formatted} (Today)` : formatted;
}

export default function DailyMeal() {
  const [selectedDate, setSelectedDate] = useState(today());
  const [meals, setMeals] = useState(() => {
    try {
      const saved = localStorage.getItem(getDailyMealStorageKey(today()));
      if (saved) return JSON.parse(saved);
    } catch {
      /* ignore */
    }
    return getDefaultSampleMeals();
  });

  // Food addition form state
  const [targetMealId, setTargetMealId] = useState("meal-1");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [foodSearch, setFoodSearch] = useState("");
  const [selectedFoodId, setSelectedFoodId] = useState(FOOD_CATALOG[0].id);
  const [amountInput, setAmountInput] = useState(String(FOOD_CATALOG[0].defaultAmount));

  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [calorieTarget, setCalorieTarget] = useState(2200);
  const [proteinTarget, setProteinTarget] = useState({ min: 105, max: 140 });
  const [targetsLoaded, setTargetsLoaded] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [nutritionPlan, setNutritionPlan] = useState(null);

  // Load nutrition plan and user profile targets (and refresh on focus)
  useEffect(() => {
    let cancelled = false;
    const loadTargets = () => {
      Promise.all([
        api.getNutritionPlan().catch(() => null),
        api.getProfile().catch(() => null),
      ]).then(([plan, profile]) => {
        if (cancelled) return;
        setUserProfile(profile || null);
        setNutritionPlan(plan || null);
        if (plan?.daily_calorie_target) {
          setCalorieTarget(Number(plan.daily_calorie_target));
        } else {
          setCalorieTarget(2200);
        }
        if (plan?.protein_min_g !== undefined && plan?.protein_max_g !== undefined) {
          setProteinTarget({
            min: Number(plan.protein_min_g),
            max: Number(plan.protein_max_g),
          });
        } else if (profile?.weight) {
          const w = Number(profile.weight);
          const exercises = profile.activity !== "sedentary";
          setProteinTarget({
            min: Math.round(w * (exercises ? 1.5 : 1)),
            max: Math.round(w * (exercises ? 2 : 1)),
          });
        } else {
          setProteinTarget({ min: 105, max: 140 });
        }
        setTargetsLoaded(true);
      });
    };
    loadTargets();
    window.addEventListener("focus", loadTargets);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", loadTargets);
    };
  }, []);

  // Load meals when selectedDate or nutrition targets change
  useEffect(() => {
    const todayStr = today();
    const storageKey = getDailyMealStorageKey(selectedDate);
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          targetsLoaded &&
          selectedDate === todayStr &&
          isUnmodifiedDefaultMeals(parsed)
        ) {
          const generated = buildDefaultTodayMeals(userProfile, nutritionPlan);
          setMeals(generated);
          try {
            localStorage.setItem(storageKey, JSON.stringify(generated));
          } catch {
            /* ignore */
          }
          return;
        }
        setMeals(parsed);
        return;
      }
    } catch {
      /* ignore */
    }
    if (selectedDate === todayStr) {
      setMeals(
        targetsLoaded
          ? buildDefaultTodayMeals(userProfile, nutritionPlan)
          : getDefaultSampleMeals()
      );
    } else {
      const emptyMeals = {};
      MEAL_SLOTS.forEach((slot) => {
        emptyMeals[slot.id] = [];
      });
      setMeals(emptyMeals);
    }
  }, [selectedDate, calorieTarget, proteinTarget, userProfile, nutritionPlan, targetsLoaded]);

  // Save meals to localStorage whenever meals or date changes
  const persistMeals = (updatedMeals) => {
    setMeals(updatedMeals);
    try {
      localStorage.setItem(getDailyMealStorageKey(selectedDate), JSON.stringify(updatedMeals));
    } catch {
      /* ignore */
    }
  };

  // Filtered food catalog for dropdown
  const filteredCatalog = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return FOOD_CATALOG.filter((item) => {
      const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.servingSize.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, foodSearch]);

  // Find currently selected food object from catalog
  const selectedFoodObj = useMemo(() => {
    return FOOD_CATALOG.find((f) => f.id === selectedFoodId) || filteredCatalog[0] || FOOD_CATALOG[0];
  }, [selectedFoodId, filteredCatalog]);

  const handleCategoryChange = (nextCat) => {
    setCategoryFilter(nextCat);
    setFormError("");
    const q = foodSearch.trim().toLowerCase();
    const nextList = FOOD_CATALOG.filter((item) => {
      const matchesCategory = nextCat === "All" || item.category === nextCat;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.servingSize.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
    if (nextList.length > 0 && !nextList.some((f) => f.id === selectedFoodId)) {
      setSelectedFoodId(nextList[0].id);
      setAmountInput(String(nextList[0].defaultAmount));
    }
  };

  const handleSearchChange = (value) => {
    setFoodSearch(value);
    setFormError("");
    const q = value.trim().toLowerCase();
    const nextList = FOOD_CATALOG.filter((item) => {
      const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.servingSize.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
    if (nextList.length > 0 && !nextList.some((f) => f.id === selectedFoodId)) {
      setSelectedFoodId(nextList[0].id);
      setAmountInput(String(nextList[0].defaultAmount));
    }
  };

  // When food selection changes, update default amount
  const handleSelectFood = (foodId) => {
    setSelectedFoodId(foodId);
    setFormError("");
    const found = FOOD_CATALOG.find((f) => f.id === foodId);
    if (found) {
      setAmountInput(String(found.defaultAmount));
    }
  };

  // Calculate live preview calories & protein for current form input
  const livePreview = useMemo(() => {
    const qty = Number(amountInput) || 0;
    return calculateFoodCalories(selectedFoodObj, qty);
  }, [selectedFoodObj, amountInput]);

  // Meal totals & grand daily total
  const mealCalculations = useMemo(() => {
    const perMeal = {};
    let totalCals = 0;
    let totalProt = 0;
    let totalItems = 0;
    let activeMeals = 0;

    MEAL_SLOTS.forEach((slot) => {
      const items = meals[slot.id] || [];
      let cals = 0;
      let p = 0;

      items.forEach((item) => {
        cals += Number(item.calories) || 0;
        p += Number(item.protein) || 0;
        totalItems += 1;
      });

      if (items.length > 0) activeMeals += 1;

      perMeal[slot.id] = {
        calories: Math.round(cals),
        protein: Math.round(p * 10) / 10,
        count: items.length,
      };

      totalCals += cals;
      totalProt += p;
    });

    return {
      perMeal,
      totalCalories: Math.round(totalCals),
      totalProtein: Math.round(totalProt * 10) / 10,
      totalItems,
      activeMeals,
    };
  }, [meals]);

  // Add food item to targeted meal
  const handleAddFood = (e) => {
    e.preventDefault();
    setFormError("");
    setSuccessMsg("");

    if (filteredCatalog.length === 0) {
      setFormError("No matching food selected. Clear search or choose another category.");
      return;
    }

    const qty = Number(amountInput);
    if (!qty || qty <= 0) {
      setFormError("Please enter a valid quantity greater than 0.");
      return;
    }

    const calculated = calculateFoodCalories(selectedFoodObj, qty);
    const newItem = {
      id: "item-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      foodId: selectedFoodObj.id,
      name: selectedFoodObj.name,
      amount: qty,
      unit: selectedFoodObj.unit,
      calories: calculated.calories,
      protein: calculated.protein,
    };

    const targetList = meals[targetMealId] || [];
    const updatedMeals = {
      ...meals,
      [targetMealId]: [...targetList, newItem],
    };

    persistMeals(updatedMeals);
    const targetSlot = MEAL_SLOTS.find((s) => s.id === targetMealId);
    setSuccessMsg(
      `Added ${newItem.name} (${newItem.amount} ${newItem.unit} • ${newItem.protein}g protein • ${newItem.calories} kcal) to ${targetSlot?.name}!`
    );
  };

  // Delete an item from a meal
  const handleDeleteItem = (mealId, itemId) => {
    const list = meals[mealId] || [];
    const updatedMeals = {
      ...meals,
      [mealId]: list.filter((item) => item.id !== itemId),
    };
    persistMeals(updatedMeals);
  };

  // Clear an entire meal
  const handleClearMeal = (mealId) => {
    const updatedMeals = {
      ...meals,
      [mealId]: [],
    };
    persistMeals(updatedMeals);
  };

  // Reset to personalized Diet Plan meals (or scaled sample if profile is incomplete)
  const handleResetSample = async () => {
    let prof = userProfile;
    let planObj = nutritionPlan;

    try {
      const [freshPlan, freshProfile] = await Promise.all([
        api.getNutritionPlan().catch(() => null),
        api.getProfile().catch(() => null),
      ]);
      prof = freshProfile || null;
      planObj = freshPlan || null;
      setUserProfile(prof);
      setNutritionPlan(planObj);
      if (freshPlan?.daily_calorie_target) {
        setCalorieTarget(Number(freshPlan.daily_calorie_target));
      }
      if (freshPlan?.protein_min_g !== undefined && freshPlan?.protein_max_g !== undefined) {
        setProteinTarget({ min: Number(freshPlan.protein_min_g), max: Number(freshPlan.protein_max_g) });
      }
    } catch {
      /* keep current targets */
    }

    persistMeals(buildDefaultTodayMeals(prof, planObj));
    setSuccessMsg(
      planObj?.daily_calorie_target
        ? "Reset to your personalized Diet Plan meals for today."
        : "Reset to sample meal plan for today."
    );
  };

  // Clear all meals for this day
  const handleClearAll = () => {
    const emptyMeals = {};
    MEAL_SLOTS.forEach((slot) => {
      emptyMeals[slot.id] = [];
    });
    persistMeals(emptyMeals);
    setSuccessMsg("Cleared all meals for this date.");
  };

  // Date step helper
  const stepDate = (days) => {
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() + days);
    const nextStr = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    setSelectedDate(nextStr);
  };

  const calDifference = calorieTarget - mealCalculations.totalCalories;
  const proteinTargetText =
    proteinTarget.min === proteinTarget.max
      ? `${proteinTarget.min}`
      : `${proteinTarget.min}–${proteinTarget.max}`;
  const proteinMinDiff = Math.round((proteinTarget.min - mealCalculations.totalProtein) * 10) / 10;
  const proteinMaxDiff = Math.round((proteinTarget.max - mealCalculations.totalProtein) * 10) / 10;

  return (
    <div className="dm-page">
      {/* Header Banner */}
      <div className="dm-header">
        <div>
          <h1>Daily Meal</h1>
          <p>Log your meals (Meal 1 to 6), track protein (gm), and calculate your total daily calories.</p>
        </div>

        {/* Date Navigator */}
        <div className="dm-date-nav">
          <button
            type="button"
            className="dm-date-btn"
            onClick={() => stepDate(-1)}
            title="Previous Day"
          >
            ← Prev
          </button>
          <input
            type="date"
            className="dm-date-input"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <button
            type="button"
            className="dm-date-btn"
            onClick={() => stepDate(1)}
            title="Next Day"
          >
            Next →
          </button>
          {selectedDate !== today() && (
            <button
              type="button"
              className="dm-date-btn"
              onClick={() => setSelectedDate(today())}
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Profile sync notice when profile is incomplete */}
      {targetsLoaded && !nutritionPlan && (
        <p className="notice" style={{ margin: 0 }}>
          Showing placeholder targets ({calorieTarget} kcal).{" "}
          <Link to="/profile"><strong>Complete your Profile</strong></Link> to sync your exact Dashboard targets and personalized 6-meal Diet Plan.
        </p>
      )}

      {/* Top Calorie & Protein Overview Cards */}
      <div className="dm-overview-grid">
        {/* Total Calories Card */}
        <div className="dm-stat-card primary">
          <span className="dm-stat-title">Total Daily Calories</span>
          <div className="dm-stat-value">
            {mealCalculations.totalCalories.toLocaleString()}
            <span>kcal</span>
          </div>
          <span className="dm-stat-sub">
            {formatDateDisplay(selectedDate)}
          </span>
        </div>

        {/* Total Protein Card */}
        <div className="dm-stat-card primary">
          <span className="dm-stat-title">Total Daily Protein</span>
          <div className="dm-stat-value">
            {mealCalculations.totalProtein}
            <span>gm</span>
          </div>
          <span className="dm-stat-sub">
            {mealCalculations.activeMeals} / 6 meals • {mealCalculations.totalItems} food item{mealCalculations.totalItems === 1 ? "" : "s"}
          </span>
        </div>

        {/* Daily Target & Status Card */}
        <div className="dm-stat-card">
          <span className="dm-stat-title">Daily Calorie Target</span>
          <div className="dm-stat-value">
            {calorieTarget.toLocaleString()}
            <span>kcal</span>
          </div>
          <span className="dm-stat-sub">
            {calDifference > 0 ? (
              <strong style={{ color: "var(--blue)" }}>{calDifference.toLocaleString()} kcal remaining</strong>
            ) : calDifference === 0 ? (
              <strong style={{ color: "#16a34a" }}>Goal met exactly!</strong>
            ) : (
              <strong style={{ color: "#d97706" }}>+{Math.abs(calDifference).toLocaleString()} kcal over target</strong>
            )}
          </span>
        </div>

        {/* Daily Protein Target Card (Based on User Profile) */}
        <div className="dm-stat-card">
          <span className="dm-stat-title">Daily Protein Target</span>
          <div className="dm-stat-value">
            {proteinTargetText}
            <span>gm</span>
          </div>
          <span className="dm-stat-sub">
            {proteinMinDiff > 0 ? (
              <strong style={{ color: "var(--blue)" }}>
                {proteinMinDiff} gm {proteinTarget.min === proteinTarget.max ? "remaining" : "to min goal"}
              </strong>
            ) : proteinMaxDiff >= 0 ? (
              <strong style={{ color: "#16a34a" }}>
                {proteinTarget.min === proteinTarget.max
                  ? "Protein goal met!"
                  : `In target range (${proteinMaxDiff} gm to max)`}
              </strong>
            ) : (
              <strong style={{ color: "#d97706" }}>+{Math.abs(proteinMaxDiff)} gm over max</strong>
            )}
          </span>
        </div>
      </div>

      {/* Quick Add Food to Meal Card */}
      <div className="dm-card">
        <div className="dm-card-head">
          <h2>+ Add Food to Meal</h2>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="dm-portion-chip"
              onClick={handleResetSample}
              title={nutritionPlan?.daily_calorie_target ? "Reset to your personalized 6-meal Diet Plan" : "Fill with sample meal plan"}
            >
              {nutritionPlan?.daily_calorie_target ? "Reset to Diet Plan" : "Reset Sample Meals"}
            </button>
            <button
              type="button"
              className="dm-portion-chip"
              onClick={handleClearAll}
              title="Clear all meals for this date"
            >
              Clear Day
            </button>
          </div>
        </div>

        {/* Step 1: Select Meal Slot (Meal 1 to 6) */}
        <div>
          <span className="dm-stat-title" style={{ display: "block", marginBottom: "8px" }}>
            1. Select Meal Slot
          </span>
          <div className="dm-meal-tabs">
            {MEAL_SLOTS.map((slot) => {
              const count = mealCalculations.perMeal[slot.id]?.count || 0;
              const cals = mealCalculations.perMeal[slot.id]?.calories || 0;
              return (
                <button
                  key={slot.id}
                  type="button"
                  className={`dm-meal-tab-btn ${targetMealId === slot.id ? "active" : ""}`}
                  onClick={() => {
                    setTargetMealId(slot.id);
                    setSuccessMsg("");
                  }}
                >
                  {slot.name} {count > 0 ? `(${cals} kcal)` : ""}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Choose Food Item */}
        <form onSubmit={handleAddFood}>
          <div className="dm-form-grid">
            {/* Category Filter */}
            <div className="dm-form-group">
              <label htmlFor="dm-category-select">Food Category</label>
              <select
                id="dm-category-select"
                className="dm-select"
                value={categoryFilter}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Food Selector */}
            <div className="dm-form-group" style={{ gridColumn: "span 2" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <label htmlFor="dm-food-select">Select Food ({filteredCatalog.length} / {FOOD_CATALOG.length})</label>
                <input
                  type="text"
                  placeholder="Search food (e.g. oats, tilapia, egg)..."
                  className="dm-input"
                  style={{ width: "240px", padding: "4px 8px", fontSize: "12px", height: "30px" }}
                  value={foodSearch}
                  onChange={(e) => handleSearchChange(e.target.value)}
                />
              </div>
              <select
                id="dm-food-select"
                className="dm-select"
                value={selectedFoodId}
                onChange={(e) => handleSelectFood(e.target.value)}
              >
                {filteredCatalog.length === 0 ? (
                  <option value="" disabled>
                    No matching foods found
                  </option>
                ) : (
                  filteredCatalog.map((food) => (
                    <option key={food.id} value={food.id}>
                      {food.name} • {food.servingSize} • {food.baseProtein}g protein • {food.baseCalories} kcal
                    </option>
                  ))
                )}
              </select>
              <span style={{ fontSize: "12px", color: "var(--muted)", fontWeight: "600" }}>
                Serving Reference: <strong style={{ color: "var(--blue-dark)" }}>{selectedFoodObj.servingSize}</strong> ={" "}
                <strong style={{ color: "var(--blue)" }}>{selectedFoodObj.baseProtein}g protein</strong>,{" "}
                <strong style={{ color: "var(--blue)" }}>{selectedFoodObj.baseCalories} kcal</strong>
              </span>
            </div>

            {/* Quantity / Amount Input */}
            <div className="dm-form-group">
              <label htmlFor="dm-amount-input">
                Quantity in {selectedFoodObj.unitLabel || selectedFoodObj.unit}
              </label>
              <input
                id="dm-amount-input"
                type="number"
                min="0.1"
                step="any"
                className="dm-input"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Enter amount"
                required
              />

              {/* Quick Portion Chips */}
              {selectedFoodObj.quickAmounts && (
                <div className="dm-quick-amounts">
                  <span style={{ fontSize: "11px", color: "var(--muted)", fontWeight: "600" }}>Quick:</span>
                  {selectedFoodObj.quickAmounts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="dm-portion-chip"
                      onClick={() => setAmountInput(String(q))}
                    >
                      {q} {selectedFoodObj.unit}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Live Protein & Calorie Preview & Add Button */}
          <div className="dm-preview-box">
            <div className="dm-preview-info" style={{ flexWrap: "wrap" }}>
              <span className="dm-preview-label">
                Calculated for {amountInput || 0} {selectedFoodObj.unit}:
              </span>
              <span className="dm-preview-cals">{livePreview.calories} kcal</span>
              <span className="dm-macro-pill protein" style={{ marginLeft: "6px" }}>
                Protein: {livePreview.protein} gm
              </span>
            </div>

            <button type="submit" className="dm-btn" disabled={filteredCatalog.length === 0}>
              + Add to {MEAL_SLOTS.find((s) => s.id === targetMealId)?.name}
            </button>
          </div>
        </form>

        {formError && <p className="error" style={{ marginTop: "10px" }}>{formError}</p>}
        {successMsg && (
          <p style={{ marginTop: "10px", color: "var(--blue)", fontWeight: "700", fontSize: "13.5px" }}>
            ✓ {successMsg}
          </p>
        )}
      </div>

      {/* Meals Grid (Meal 1, 2, 3, 4, 5, 6) */}
      <div>
        <h2 style={{ fontSize: "19px", color: "var(--blue-dark)", marginBottom: "14px" }}>
          Daily Meals Breakdown (Meal 1 to 6)
        </h2>

        <div className="dm-meals-grid">
          {MEAL_SLOTS.map((slot) => {
            const items = meals[slot.id] || [];
            const stats = mealCalculations.perMeal[slot.id] || { calories: 0, protein: 0 };

            return (
              <div key={slot.id} className="dm-meal-card">
                {/* Meal Header */}
                <div className="dm-meal-head">
                  <div className="dm-meal-title-wrap">
                    <h3 className="dm-meal-title">{slot.name}</h3>
                    <span className="dm-meal-time">• {slot.timeLabel}</span>
                  </div>
                  <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                    <span className="dm-macro-pill protein">{stats.protein}g protein</span>
                    <span className="dm-meal-cals-badge">{stats.calories} kcal</span>
                  </div>
                </div>

                {/* Items in this Meal */}
                <div className="dm-items-list">
                  {items.length === 0 ? (
                    <div className="dm-meal-empty">
                      No foods logged for {slot.name} yet.
                    </div>
                  ) : (
                    items.map((item) => (
                      <div key={item.id} className="dm-item-row">
                        <div className="dm-item-info">
                          <span className="dm-item-name">{item.name}</span>
                          <span className="dm-item-meta">
                            {item.amount} {item.unit} • Protein: <strong>{item.protein} gm</strong>
                          </span>
                        </div>

                        <div className="dm-item-cals-group">
                          <span className="dm-item-cals">{item.calories} kcal</span>
                          <button
                            type="button"
                            className="dm-item-del-btn"
                            onClick={() => handleDeleteItem(slot.id, item.id)}
                            title="Remove food item"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Meal Card Footer */}
                <div className="dm-meal-footer">
                  <span style={{ fontSize: "12px", color: "var(--muted)", fontWeight: "600" }}>
                    Subtotal: <strong>{stats.calories} kcal</strong> • Protein: <strong>{stats.protein} gm</strong>
                  </span>

                  <div style={{ display: "flex", gap: "10px" }}>
                    {items.length > 0 && (
                      <button
                        type="button"
                        className="dm-quick-add-link"
                        style={{ color: "var(--muted)" }}
                        onClick={() => handleClearMeal(slot.id)}
                      >
                        Clear
                      </button>
                    )}
                    <button
                      type="button"
                      className="dm-quick-add-link"
                      onClick={() => {
                        setTargetMealId(slot.id);
                        window.scrollTo({ top: 320, behavior: "smooth" });
                      }}
                    >
                      + Add to {slot.name}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grand Total Daily Meal Summary Footer Card */}
      <div className="dm-summary-card">
        <div className="dm-summary-content">
          <div className="dm-summary-main">
            <h3>Daily Meal Grand Total</h3>
            <p>
              Sum of all 6 meals for {formatDateDisplay(selectedDate)}: {mealCalculations.activeMeals} active meals,{" "}
              {mealCalculations.totalItems} food items logged.
            </p>
            <div className="dm-macros-row" style={{ marginTop: "10px" }}>
              <span className="dm-macro-pill protein">
                Total Protein: <strong>{mealCalculations.totalProtein} gm</strong>
              </span>
              <span className="dm-macro-pill">
                Protein Target: <strong>{proteinTargetText} gm</strong>
                {userProfile?.weight ? ` (${userProfile.weight} kg profile)` : ""}
              </span>
              <span className="dm-macro-pill">
                Calorie Target: <strong>{calorieTarget.toLocaleString()} kcal</strong>
              </span>
            </div>
          </div>

          <div className="dm-summary-total-box">
            <span className="dm-summary-total-num">
              {mealCalculations.totalCalories.toLocaleString()}
            </span>
            <span className="dm-summary-total-lbl">TOTAL KCAL</span>
          </div>
        </div>
      </div>
    </div>
  );
}
