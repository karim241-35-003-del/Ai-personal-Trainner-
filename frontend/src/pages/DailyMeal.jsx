import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";
import {
  FOOD_CATALOG,
  FOOD_CATEGORIES,
  MEAL_SLOTS,
  calculateFoodCalories,
  getDefaultSampleMeals,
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

const STORAGE_KEY_PREFIX = "ai_trainer_daily_meals_";

export default function DailyMeal() {
  const [selectedDate, setSelectedDate] = useState(today());
  const [meals, setMeals] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PREFIX + today());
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
  const [selectedFoodId, setSelectedFoodId] = useState("eggs-whole");
  const [amountInput, setAmountInput] = useState("2");

  // Custom food fields (when selectedFoodId === "custom")
  const [customName, setCustomName] = useState("");
  const [customUnit, setCustomUnit] = useState("gm");
  const [customCalories, setCustomCalories] = useState("");
  const [customProtein, setCustomProtein] = useState("");
  const [customCarbs, setCustomCarbs] = useState("");
  const [customFat, setCustomFat] = useState("");

  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [calorieTarget, setCalorieTarget] = useState(2200);

  // Load nutrition plan target if available
  useEffect(() => {
    api.getNutritionPlan()
      .then((plan) => {
        if (plan && plan.daily_calorie_target) {
          setCalorieTarget(plan.daily_calorie_target);
        }
      })
      .catch(() => {
        /* fallback default remains 2200 */
      });
  }, []);

  // Load meals when selectedDate changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PREFIX + selectedDate);
      if (saved) {
        setMeals(JSON.parse(saved));
        return;
      }
    } catch {
      /* ignore */
    }
    // If it's today and nothing saved, use default sample; otherwise empty slots
    if (selectedDate === today()) {
      setMeals(getDefaultSampleMeals());
    } else {
      const emptyMeals = {};
      MEAL_SLOTS.forEach((slot) => {
        emptyMeals[slot.id] = [];
      });
      setMeals(emptyMeals);
    }
  }, [selectedDate]);

  // Save meals to localStorage whenever meals or date changes
  const persistMeals = (updatedMeals) => {
    setMeals(updatedMeals);
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + selectedDate, JSON.stringify(updatedMeals));
    } catch {
      /* ignore */
    }
  };

  // Find currently selected food object from catalog
  const selectedFoodObj = useMemo(() => {
    if (selectedFoodId === "custom") {
      return {
        id: "custom",
        name: customName || "Custom Food",
        unit: customUnit,
        unitLabel: customUnit,
        isCustom: true,
        calories: Number(customCalories) || 0,
        protein: Number(customProtein) || 0,
        carbs: Number(customCarbs) || 0,
        fat: Number(customFat) || 0,
      };
    }
    return FOOD_CATALOG.find((f) => f.id === selectedFoodId) || FOOD_CATALOG[0];
  }, [selectedFoodId, customName, customUnit, customCalories, customProtein, customCarbs, customFat]);

  // When food selection changes, update default amount
  const handleSelectFood = (foodId) => {
    setSelectedFoodId(foodId);
    setFormError("");
    if (foodId !== "custom") {
      const found = FOOD_CATALOG.find((f) => f.id === foodId);
      if (found) {
        setAmountInput(String(found.defaultAmount || 100));
      }
    }
  };

  // Filtered food catalog for dropdown
  const filteredCatalog = useMemo(() => {
    return FOOD_CATALOG.filter((item) => {
      const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
      const q = foodSearch.trim().toLowerCase();
      const matchesSearch = !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, foodSearch]);

  // Calculate live preview calories for current form input
  const livePreview = useMemo(() => {
    const qty = Number(amountInput) || 0;
    return calculateFoodCalories(selectedFoodObj, qty);
  }, [selectedFoodObj, amountInput]);

  // Meal totals & grand daily total
  const mealCalculations = useMemo(() => {
    const perMeal = {};
    let totalCals = 0;
    let totalProt = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    let totalItems = 0;
    let activeMeals = 0;

    MEAL_SLOTS.forEach((slot) => {
      const items = meals[slot.id] || [];
      let cals = 0;
      let p = 0;
      let c = 0;
      let f = 0;

      items.forEach((item) => {
        cals += Number(item.calories) || 0;
        p += Number(item.protein) || 0;
        c += Number(item.carbs) || 0;
        f += Number(item.fat) || 0;
        totalItems += 1;
      });

      if (items.length > 0) activeMeals += 1;

      perMeal[slot.id] = {
        calories: Math.round(cals),
        protein: Math.round(p * 10) / 10,
        carbs: Math.round(c * 10) / 10,
        fat: Math.round(f * 10) / 10,
        count: items.length,
      };

      totalCals += cals;
      totalProt += p;
      totalCarbs += c;
      totalFat += f;
    });

    return {
      perMeal,
      totalCalories: Math.round(totalCals),
      totalProtein: Math.round(totalProt * 10) / 10,
      totalCarbs: Math.round(totalCarbs * 10) / 10,
      totalFat: Math.round(totalFat * 10) / 10,
      totalItems,
      activeMeals,
    };
  }, [meals]);

  // Add food item to targeted meal
  const handleAddFood = (e) => {
    e.preventDefault();
    setFormError("");
    setSuccessMsg("");

    const qty = Number(amountInput);
    if (!qty || qty <= 0) {
      setFormError("Please enter a valid amount greater than 0.");
      return;
    }

    if (selectedFoodId === "custom") {
      if (!customName.trim()) {
        setFormError("Please enter a custom food name.");
        return;
      }
      if (!customCalories || Number(customCalories) < 0) {
        setFormError("Please enter valid calories for the custom food.");
        return;
      }
    }

    const calculated = calculateFoodCalories(selectedFoodObj, qty);
    const newItem = {
      id: "item-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      foodId: selectedFoodId,
      name: selectedFoodId === "custom" ? customName.trim() : selectedFoodObj.name,
      amount: qty,
      unit: selectedFoodId === "custom" ? customUnit : selectedFoodObj.unit,
      calories: calculated.calories,
      protein: calculated.protein,
      carbs: calculated.carbs,
      fat: calculated.fat,
      isCustom: selectedFoodId === "custom",
    };

    const targetList = meals[targetMealId] || [];
    const updatedMeals = {
      ...meals,
      [targetMealId]: [...targetList, newItem],
    };

    persistMeals(updatedMeals);
    const targetSlot = MEAL_SLOTS.find((s) => s.id === targetMealId);
    setSuccessMsg(`Added ${newItem.name} (${newItem.amount} ${newItem.unit} • ${newItem.calories} kcal) to ${targetSlot?.name}!`);

    // Reset custom fields if custom was added
    if (selectedFoodId === "custom") {
      setCustomName("");
      setCustomCalories("");
      setCustomProtein("");
      setCustomCarbs("");
      setCustomFat("");
    }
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

  // Reset to default sample meals
  const handleResetSample = () => {
    persistMeals(getDefaultSampleMeals());
    setSuccessMsg("Reset to standard sample meal plan for today.");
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

  return (
    <div className="dm-page">
      {/* Header Banner */}
      <div className="dm-header">
        <div>
          <h1>Daily Meal</h1>
          <p>Log your meals (Meal 1 to 6), track food portions, and calculate your total daily calories.</p>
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

      {/* Top Calorie Overview Cards */}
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
          <div className="dm-macros-row">
            <span className="dm-macro-pill protein" title="Total Protein">
              P: {mealCalculations.totalProtein}g
            </span>
            <span className="dm-macro-pill carbs" title="Total Carbohydrates">
              C: {mealCalculations.totalCarbs}g
            </span>
            <span className="dm-macro-pill fat" title="Total Healthy Fats">
              F: {mealCalculations.totalFat}g
            </span>
          </div>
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

        {/* Meals Logged Summary Card */}
        <div className="dm-stat-card">
          <span className="dm-stat-title">Meals Logged</span>
          <div className="dm-stat-value">
            {mealCalculations.activeMeals} / 6
            <span>meals</span>
          </div>
          <span className="dm-stat-sub">
            {mealCalculations.totalItems} food item{mealCalculations.totalItems === 1 ? "" : "s"} tracked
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
              title="Fill with standard healthy meal plan"
            >
              Reset Sample Meals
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
                onChange={(e) => setCategoryFilter(e.target.value)}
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
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label htmlFor="dm-food-select">Select Food Item</label>
                <input
                  type="text"
                  placeholder="Search food (e.g. egg, rice, chicken)..."
                  className="dm-input"
                  style={{ width: "240px", padding: "4px 8px", fontSize: "12px", height: "30px" }}
                  value={foodSearch}
                  onChange={(e) => setFoodSearch(e.target.value)}
                />
              </div>
              <select
                id="dm-food-select"
                className="dm-select"
                value={selectedFoodId}
                onChange={(e) => handleSelectFood(e.target.value)}
              >
                <optgroup label="Popular Fitness Foods (Eggs, Rice, Oats, Chicken, etc.)">
                  {filteredCatalog.map((food) => (
                    <option key={food.id} value={food.id}>
                      {food.name} •{" "}
                      {food.caloriesPerUnit !== undefined
                        ? `${food.caloriesPerUnit} kcal / ${food.unit}`
                        : `${food.caloriesPer100} kcal / 100${food.unit}`}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Custom Item">
                  <option value="custom">+ Custom Food (Enter your own)...</option>
                </optgroup>
              </select>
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

          {/* Custom Food Extra Fields */}
          {selectedFoodId === "custom" && (
            <div
              className="dm-form-grid"
              style={{ marginTop: "14px", padding: "12px", border: "1.5px dashed var(--blue)", borderRadius: "8px" }}
            >
              <div className="dm-form-group">
                <label>Custom Food Name</label>
                <input
                  type="text"
                  className="dm-input"
                  placeholder="e.g. Protein Pancake"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  required
                />
              </div>
              <div className="dm-form-group">
                <label>Unit</label>
                <select
                  className="dm-select"
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                >
                  <option value="gm">gm</option>
                  <option value="piece">piece</option>
                  <option value="ml">ml</option>
                  <option value="slice">slice</option>
                  <option value="scoop">scoop</option>
                  <option value="bowl">bowl</option>
                </select>
              </div>
              <div className="dm-form-group">
                <label>Total Calories (kcal)</label>
                <input
                  type="number"
                  min="0"
                  className="dm-input"
                  placeholder="e.g. 250"
                  value={customCalories}
                  onChange={(e) => setCustomCalories(e.target.value)}
                  required
                />
              </div>
              <div className="dm-form-group">
                <label>Protein (g) (optional)</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className="dm-input"
                  placeholder="e.g. 15"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Live Calorie Preview & Add Button */}
          <div className="dm-preview-box">
            <div className="dm-preview-info">
              <span className="dm-preview-label">Calculated for {amountInput || 0} {selectedFoodObj.unit}:</span>
              <span className="dm-preview-cals">{livePreview.calories} kcal</span>
              <span style={{ fontSize: "12px", color: "var(--muted)", fontWeight: "600", marginLeft: "6px" }}>
                ({livePreview.protein}g Protein • {livePreview.carbs}g Carbs • {livePreview.fat}g Fat)
              </span>
            </div>

            <button type="submit" className="dm-btn">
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
            const stats = mealCalculations.perMeal[slot.id] || { calories: 0, protein: 0, carbs: 0, fat: 0 };

            return (
              <div key={slot.id} className="dm-meal-card">
                {/* Meal Header */}
                <div className="dm-meal-head">
                  <div className="dm-meal-title-wrap">
                    <h3 className="dm-meal-title">{slot.name}</h3>
                    <span className="dm-meal-time">• {slot.timeLabel}</span>
                  </div>
                  <span className="dm-meal-cals-badge">
                    {stats.calories} kcal
                  </span>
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
                            {item.amount} {item.unit} • P: {item.protein}g | C: {item.carbs}g | F: {item.fat}g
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
                    Subtotal: <strong>{stats.calories} kcal</strong>
                    {stats.calories > 0 && ` (P: ${stats.protein}g | C: ${stats.carbs}g | F: ${stats.fat}g)`}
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
                Protein: <strong>{mealCalculations.totalProtein}g</strong>
              </span>
              <span className="dm-macro-pill carbs">
                Carbs: <strong>{mealCalculations.totalCarbs}g</strong>
              </span>
              <span className="dm-macro-pill fat">
                Fats: <strong>{mealCalculations.totalFat}g</strong>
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
