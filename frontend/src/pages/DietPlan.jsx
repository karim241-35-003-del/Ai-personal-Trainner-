import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { GOALS } from "../constants.js";
import {
  FOOD_CATEGORIES,
  FOOD_ITEMS,
  createFoodFallbackSvg,
} from "../data/foodNutrition.js";
import { generatePersonalizedDiet } from "../utils/dietGenerator.js";
import "../styles/diet-plan.css";

const GOAL_SHORT_LABEL = {
  lose: "Weight Loss",
  maintain: "Weight Maintain",
  gain: "Weight Gain",
};

const MEAL_SUPPLEMENT_NOTES = {
  "meal-3": "Optional: 1 Cod Liver Oil tablet with lunch",
  "meal-4": "Optional: 1 serving Pre-Workout supplement",
  "meal-6": "Optional: 1 Zinc (20mg) tablet after dinner",
};

function FoodImage({ src, alt, emoji, bg, className }) {
  const fallbackSrc = useMemo(
    () => createFoodFallbackSvg(emoji, bg, alt),
    [emoji, bg, alt]
  );
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);

  useEffect(() => {
    setImgSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => {
        if (imgSrc !== fallbackSrc) setImgSrc(fallbackSrc);
      }}
    />
  );
}

export default function DietPlan() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Two-state toggle: false = State A (Food Nutrition Guide), true = State B (6-Meal Diet Plan)
  const [showDietPlan, setShowDietPlan] = useState(false);

  // State A filters
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const loadTargets = async () => {
    const [p, n] = await Promise.all([api.getProfile(), api.getNutritionPlan()]);
    setProfile(p);
    setPlan(n);
    return { p, n };
  };

  useEffect(() => {
    loadTargets()
      .catch((err) => setError(err.message || "Failed to load nutrition profile."))
      .finally(() => setLoading(false));
  }, []);

  const handleGenerateDietPlan = async () => {
    try {
      await loadTargets();
    } catch {
      // Keep current targets if refresh transiently fails
    }
    setShowDietPlan(true);
  };

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FOOD_ITEMS.filter((item) => {
      const catOk =
        selectedCategory === "All" || item.category === selectedCategory;
      const searchOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [selectedCategory, searchQuery]);

  const isProfileComplete = Boolean(
    profile &&
      profile.weight &&
      profile.height &&
      profile.age &&
      plan &&
      plan.daily_calorie_target
  );

  // Dynamically generate 6-meal diet plan from live Profile/Dashboard targets
  const generatedDiet = useMemo(() => {
    if (!isProfileComplete) return null;
    const goalKey = profile.goal || plan.goal || "maintain";
    return generatePersonalizedDiet(
      plan.daily_calorie_target,
      { min: plan.protein_min_g, max: plan.protein_max_g },
      goalKey,
      { activity: profile.activity, location: profile.location }
    );
  }, [isProfileComplete, profile, plan]);

  if (loading) {
    return (
      <div className="diet-plan-page">
        <p style={{ textAlign: "center", padding: "40px 0", color: "#64748b" }}>
          Loading your personalized nutrition targets...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="diet-plan-page">
        <p className="error">{error}</p>
      </div>
    );
  }

  if (!isProfileComplete) {
    return (
      <div className="diet-plan-page">
        <div className="diet-incomplete-card">
          <div style={{ fontSize: 40, marginBottom: 10 }}>🥗</div>
          <h2>Complete Your Profile First</h2>
          <p>
            To generate a personalized daily diet plan calibrated to your exact
            calories and protein targets, please fill in your age, height,
            weight, activity level, and goal.
          </p>
          <Link className="diet-cta-primary" to="/profile">
            Complete My Profile
          </Link>
        </div>
      </div>
    );
  }

  const userName = user?.name || profile?.name || "Athlete";
  const goalKey = profile.goal || plan.goal || "maintain";
  const goalLabel = GOAL_SHORT_LABEL[goalKey] || GOALS.find((g) => g.value === goalKey)?.label || goalKey;
  const proteinRangeText =
    plan.protein_min_g === plan.protein_max_g
      ? `${plan.protein_min_g} g`
      : `${plan.protein_min_g}–${plan.protein_max_g} g`;

  const calPercent = generatedDiet
    ? Math.min(100, Math.round((generatedDiet.totals.calories / plan.daily_calorie_target) * 100))
    : 0;
  const proMid = (plan.protein_min_g + plan.protein_max_g) / 2 || 1;
  const proPercent = generatedDiet
    ? Math.min(100, Math.round((generatedDiet.totals.protein / proMid) * 100))
    : 0;

  return (
    <div className="diet-plan-page">
      <div className="diet-page-header">
        <div>
          <h1 className="diet-page-title">Personalized Diet Plan</h1>
          <p className="diet-page-subtitle">
            Dynamic meal portions calculated directly from your Profile &amp; Dashboard targets.
          </p>
        </div>
      </div>

      {/* Top Profile Summary Banner */}
      <section className="diet-profile-banner" aria-label="User Nutrition Profile Summary">
        <div className="diet-banner-top">
          <div className="diet-user-greeting">
            <div className="diet-user-name">
              <span>👋 {userName}&apos;s Nutrition Targets</span>
              <span className="diet-goal-tag">{goalLabel}</span>
            </div>
            <div className="diet-user-meta">
              Synced live with your Dashboard ·{" "}
              <Link to="/profile">Update stats in Profile</Link>
            </div>
          </div>

          <div className="diet-banner-actions">
            {!showDietPlan ? (
              <button
                type="button"
                className="diet-cta-primary"
                onClick={handleGenerateDietPlan}
              >
                <span>✨</span> Generate My Diet Plan
              </button>
            ) : (
              <button
                type="button"
                className="diet-cta-secondary"
                onClick={() => setShowDietPlan(false)}
              >
                <span>←</span> Food Nutrition Guide
              </button>
            )}
          </div>
        </div>

        <div className="diet-stat-strip">
          <div className="diet-stat-pill">
            <span className="diet-stat-label">Name</span>
            <span className="diet-stat-val">{userName}</span>
          </div>
          <div className="diet-stat-pill">
            <span className="diet-stat-label">Weight</span>
            <span className="diet-stat-val">{profile.weight} kg</span>
          </div>
          <div className="diet-stat-pill">
            <span className="diet-stat-label">Height</span>
            <span className="diet-stat-val">{profile.height} cm</span>
          </div>
          <div className="diet-stat-pill">
            <span className="diet-stat-label">Goal</span>
            <span className="diet-stat-val">{goalLabel}</span>
          </div>
          <div className="diet-stat-pill highlight-cal">
            <span className="diet-stat-label">Daily Calorie Target</span>
            <span className="diet-stat-val">{plan.daily_calorie_target} kcal</span>
          </div>
          <div className="diet-stat-pill highlight-pro">
            <span className="diet-stat-label">Protein Target</span>
            <span className="diet-stat-val">{proteinRangeText}</span>
          </div>
        </div>
      </section>

      {/* STATE A: Default View — Food Nutrition Guide */}
      {!showDietPlan && (
        <section aria-label="Food Nutrition Guide">
          <div className="diet-guide-header">
            <div>
              <h2 className="diet-section-heading">Food Nutrition Guide</h2>
              <p className="diet-section-sub">
                Browse verified macros per serving, then click &ldquo;Generate My Diet Plan&rdquo; above for your exact daily meal portions.
              </p>
            </div>
          </div>

          <div className="diet-controls-bar">
            <div className="diet-category-tabs" role="tablist" aria-label="Food category filter">
              {FOOD_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  className={`diet-cat-btn ${selectedCategory === cat ? "active" : ""}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="diet-search-wrap">
              <span className="diet-search-icon" aria-hidden="true">🔍</span>
              <input
                type="search"
                className="diet-search-input"
                placeholder="Search foods (e.g., Chicken, Chola, Tok Doi)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search food nutrition guide"
              />
            </div>
          </div>

          {filteredFoods.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "32px 20px" }}>
              <p className="muted" style={{ margin: 0 }}>
                No foods match &ldquo;{searchQuery}&rdquo; in {selectedCategory}.
              </p>
            </div>
          ) : (
            <div className="food-guide-grid">
              {filteredFoods.map((food) => (
                <article key={food.id} className="food-guide-card">
                  <div className="food-card-img-wrap">
                    <FoodImage
                      src={food.image}
                      alt={food.name}
                      emoji={food.fallbackEmoji}
                      bg={food.fallbackBg}
                      className="food-card-img"
                    />
                    <span className="food-card-cat-badge">{food.category}</span>
                  </div>
                  <div className="food-card-body">
                    <h3 className="food-card-title">{food.name}</h3>
                    <span className="food-card-serving">{food.displayServing}</span>
                    <div className="food-card-macros">
                      <span className="macro-pill protein">
                        Protein: {food.protein}g
                      </span>
                      <span className="macro-pill calories">
                        {food.calories} kcal
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* STATE B: Generated Dynamic 6-Meal Diet Plan */}
      {showDietPlan && generatedDiet && (
        <section aria-label="Generated 6-Meal Diet Plan">
          <div className="diet-plan-topbar">
            <div>
              <h2 className="diet-section-heading">
                Your Personalized 6-Meal Plan ({goalLabel})
              </h2>
              <p className="diet-section-sub">
                Quantities dynamically scaled for {plan.daily_calorie_target} kcal and {proteinRangeText} protein.
              </p>
            </div>
            <button
              type="button"
              className="diet-cta-secondary"
              onClick={() => setShowDietPlan(false)}
            >
              ← Back to Food Nutrition Guide
            </button>
          </div>

          <div className="meal-cards-grid">
            {generatedDiet.meals.map((meal) => (
              <article key={meal.id} className="meal-card">
                <div className="meal-card-header">
                  <div className="meal-title-group">
                    <h3 className="meal-title">
                      {meal.title} · {meal.subtitle}
                    </h3>
                    <span className="meal-timing">{meal.timing}</span>
                  </div>
                  <div className="meal-subtotal-badges">
                    <span className="macro-pill protein">
                      {meal.subtotalProtein}g Protein
                    </span>
                    <span className="macro-pill calories">
                      {meal.subtotalCalories} kcal
                    </span>
                  </div>
                </div>

                <div className="meal-items-list">
                  {meal.items.map((item, idx) => (
                    <div key={`${meal.id}-${item.foodId}-${idx}`} className="meal-item-row">
                      <div className="meal-item-left">
                        <FoodImage
                          src={item.image}
                          alt={item.name}
                          emoji={item.fallbackEmoji}
                          bg={item.fallbackBg}
                          className="meal-item-thumb"
                        />
                        <div className="meal-item-info">
                          <span className="meal-item-name">{item.name}</span>
                          <span className="meal-item-qty">{item.quantity}</span>
                          {item.note && (
                            <span className="meal-item-note">{item.note}</span>
                          )}
                        </div>
                      </div>
                      <div className="meal-item-right">
                        <span className="macro-pill protein">{item.protein}g P</span>
                        <span className="macro-pill calories">{item.calories} kcal</span>
                      </div>
                    </div>
                  ))}
                  {(meal.supplementNote || MEAL_SUPPLEMENT_NOTES[meal.id]) && (
                    <div className="meal-item-row" style={{ paddingTop: 8, paddingBottom: 4 }}>
                      <span className="meal-item-note">
                        {meal.supplementNote || MEAL_SUPPLEMENT_NOTES[meal.id]}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Highlighted Daily Nutrition Summary Card */}
          <div className="daily-summary-card">
            <div className="daily-summary-head">
              <h2>Daily Nutrition Summary</h2>
              <span className="daily-status-chip">
                ✓ Calibrated to {plan.daily_calorie_target} kcal target
              </span>
            </div>

            <div className="daily-summary-grid">
              <div className="summary-metric-box">
                <div className="summary-metric-row">
                  <span className="summary-metric-label">Total Protein</span>
                  <span className="summary-metric-target">
                    Target: {proteinRangeText}
                  </span>
                </div>
                <div className="summary-metric-values">
                  {generatedDiet.totals.protein} g planned
                </div>
                <div className="summary-progress-track">
                  <div
                    className="summary-progress-fill"
                    style={{ width: `${proPercent}%` }}
                  />
                </div>
              </div>

              <div className="summary-metric-box">
                <div className="summary-metric-row">
                  <span className="summary-metric-label">Total Calories</span>
                  <span className="summary-metric-target">
                    Target: {plan.daily_calorie_target} kcal
                  </span>
                </div>
                <div className="summary-metric-values">
                  {generatedDiet.totals.calories} kcal planned
                </div>
                <div className="summary-progress-track">
                  <div
                    className="summary-progress-fill cal"
                    style={{ width: `${calPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <footer className="diet-footer-note">
        <div style={{ fontWeight: 700, color: "#1f3864", marginBottom: 4 }}>
          References &amp; Scientific Standards
        </div>
        <div>
          <strong>USDA FoodData Central</strong> (verified food macro values) ·{" "}
          <strong>Mifflin-St Jeor Equation</strong> (<em>Am J Clin Nutr, 1990</em> — calorie calculation) ·{" "}
          <strong>International Society of Sports Nutrition (ISSN) Position Stand</strong> (protein range guidelines)
        </div>
      </footer>
    </div>
  );
}
