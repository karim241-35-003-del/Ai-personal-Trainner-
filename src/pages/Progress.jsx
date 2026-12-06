import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { GOALS, WEIGHT_LIMITS } from "../constants.js";
import { buildDefaultTodayMeals, getLast7DaysNutrition } from "../data/foodCatalog.js";
import "../styles/progress-pages.css";

const GOAL_SHORT = {
  lose: "Weight loss",
  maintain: "Weight maintain",
  gain: "Weight gain",
};

// Today's date as YYYY-MM-DD in the user's own timezone (not UTC).
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Saturday of the week that contains the given YYYY-MM-DD date (week runs Saturday to Friday).
function weekStart(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function computeBMI(weightKg, heightCm) {
  const w = Number(weightKg);
  const h = Number(heightCm);
  if (!w || !h || w <= 0 || h <= 0) return null;
  const val = w / ((h / 100) ** 2);
  const rounded = Math.round(val * 10) / 10;
  let category = "Normal";
  let cls = "normal";
  if (rounded < 18.5) {
    category = "Underweight";
    cls = "under";
  } else if (rounded >= 30) {
    category = "Obese";
    cls = "obese";
  } else if (rounded >= 25) {
    category = "Overweight";
    cls = "over";
  }
  return { value: rounded, category, cls };
}

function WeightChart({ points, height, hoveredId, onHover }) {
  const W = 620, H = 236, P = { l: 48, r: 22, t: 24, b: 32 };
  const ws = points.map((p) => p.weight_kg);
  let lo = Math.min(...ws), hi = Math.max(...ws);
  if (hi - lo < 2) { lo -= 1; hi += 1; }
  const mid = (lo + hi) / 2;

  const x = (i) => P.l + (points.length === 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (points.length - 1));
  const y = (v) => P.t + ((hi - v) / (hi - lo)) * (H - P.t - P.b);

  const linePath = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.weight_kg)}`).join(" ");
  const areaPath = points.length >= 2
    ? `${linePath} L${x(points.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`
    : "";

  const activeIdx = points.findIndex((p) => p.id === hoveredId);
  const activePoint = activeIdx >= 0 ? points[activeIdx] : null;
  const activeBMI = activePoint ? computeBMI(activePoint.weight_kg, height) : null;

  const tipW = 152;
  const tipH = 46;
  let tipX = 0;
  let tipY = 0;
  if (activePoint) {
    const cx = x(activeIdx);
    const cy = y(activePoint.weight_kg);
    tipX = cx + 12 + tipW > W - 10 ? cx - 12 - tipW : cx + 12;
    tipY = Math.max(8, Math.min(H - tipH - 8, cy - tipH / 2));
  }

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Body weight over time">
      <defs>
        <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#162b4d" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#162b4d" stopOpacity="0.02" />
        </linearGradient>
        <filter id="weightLineShadow" x="-10%" y="-15%" width="120%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#10203a" floodOpacity="0.32" />
        </filter>
        <filter id="weightTooltipShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#10203a" floodOpacity="0.28" />
        </filter>
      </defs>

      {/* Horizontal grid lines */}
      <line className="grid-line" x1={P.l} y1={y(hi)} x2={W - P.r} y2={y(hi)} />
      <line className="grid-line" x1={P.l} y1={y(mid)} x2={W - P.r} y2={y(mid)} />

      {/* Axes */}
      <line className="axis" x1={P.l} y1={H - P.b} x2={W - P.r} y2={H - P.b} />
      <line className="axis" x1={P.l} y1={P.t} x2={P.l} y2={H - P.b} />

      {/* Y-axis labels */}
      <text x={P.l - 8} y={y(hi) + 4} textAnchor="end">{hi.toFixed(1)}</text>
      <text x={P.l - 8} y={y(mid) + 4} textAnchor="end">{mid.toFixed(1)}</text>
      <text x={P.l - 8} y={H - P.b + 4} textAnchor="end">{lo.toFixed(1)}</text>

      {/* X-axis date labels */}
      {points.length === 1 ? (
        <text x={x(0)} y={H - 9} textAnchor="middle">{points[0].date}</text>
      ) : (
        <>
          <text x={P.l} y={H - 9}>{points[0].date}</text>
          <text x={W - P.r} y={H - 9} textAnchor="end">{points[points.length - 1].date}</text>
        </>
      )}

      {/* Shaded area under curve */}
      {areaPath && <path d={areaPath} fill="url(#weightAreaGrad)" />}

      {/* Line with drop shadow */}
      {points.length >= 2 && (
        <path className="line" d={linePath} filter="url(#weightLineShadow)" />
      )}

      {/* Data points */}
      {points.map((p, i) => {
        const cx = x(i);
        const cy = y(p.weight_kg);
        const isActive = hoveredId === p.id;
        const ptBMI = computeBMI(p.weight_kg, height);
        return (
          <g
            key={p.id}
            onMouseEnter={() => onHover(p)}
            onMouseLeave={() => onHover(null)}
          >
            {points.length <= 8 && !isActive && (
              <text className="pt-label" x={cx} y={cy - 10} textAnchor="middle">
                {p.weight_kg}
              </text>
            )}
            {isActive && (
              <circle
                cx={cx}
                cy={cy}
                r={9}
                fill="none"
                stroke="#162b4d"
                strokeWidth="2"
                strokeOpacity="0.65"
              />
            )}
            <circle
              className={`dot ${isActive ? "active" : ""}`}
              cx={cx}
              cy={cy}
              r={isActive ? 6.5 : 4.5}
              filter="url(#weightLineShadow)"
            >
              <title>{`${p.date}: ${p.weight_kg} kg${ptBMI ? ` • BMI ${ptBMI.value} (${ptBMI.category})` : ""}`}</title>
            </circle>
            {/* Wider transparent hit target for easy mouse hover */}
            <circle
              cx={cx}
              cy={cy}
              r={14}
              fill="transparent"
              style={{ cursor: "pointer" }}
            />
          </g>
        );
      })}

      {/* Floating tooltip beside hovered point */}
      {activePoint && (() => {
        const cx = x(activeIdx);
        const cy = y(activePoint.weight_kg);
        const onRight = tipX > cx;
        return (
          <g className="chart-tooltip" pointerEvents="none">
            {/* Subtle connector dashed line */}
            <line
              x1={onRight ? cx + 7 : cx - 7}
              y1={cy}
              x2={onRight ? tipX : tipX + tipW}
              y2={cy}
              stroke="#162b4d"
              strokeWidth="1.5"
              strokeDasharray="2 2"
              strokeOpacity="0.75"
            />
            {/* Card background */}
            <rect
              x={tipX}
              y={tipY}
              width={tipW}
              height={tipH}
              rx={8}
              fill="#ffffff"
              stroke="#162b4d"
              strokeWidth="2"
              filter="url(#weightTooltipShadow)"
            />
            {/* Weight and date */}
            <text
              x={tipX + 10}
              y={tipY + 18}
              style={{ fontSize: "12px", fontWeight: "700", fill: "#10203a" }}
            >
              {activePoint.weight_kg} kg
              <tspan style={{ fill: "#556278", fontSize: "10px", fontWeight: "500" }}> • {activePoint.date}</tspan>
            </text>
            {/* BMI value and category */}
            {activeBMI ? (
              <text
                x={tipX + 10}
                y={tipY + 34}
                style={{ fontSize: "11px", fontWeight: "600", fill: "#162b4d" }}
              >
                BMI: <tspan style={{ fontWeight: "700", fill: "#10203a" }}>{activeBMI.value}</tspan>
                <tspan
                  style={{
                    fill:
                      activeBMI.cls === "normal"
                        ? "#15803d"
                        : activeBMI.cls === "over"
                        ? "#b45309"
                        : activeBMI.cls === "obese"
                        ? "#b91c1c"
                        : "#0284c7",
                    fontWeight: "700",
                  }}
                >
                  {" "}• {activeBMI.category}
                </tspan>
              </text>
            ) : (
              <text
                x={tipX + 10}
                y={tipY + 34}
                style={{ fontSize: "10px", fill: "#5f6673", fontWeight: "500" }}
              >
                Add height for BMI
              </text>
            )}
          </g>
        );
      })()}
    </svg>
  );
}

export default function Progress() {
  const [weights, setWeights] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [profile, setProfile] = useState(null);
  const [plan, setPlan] = useState(null);
  const [nutritionTick, setNutritionTick] = useState(0);
  const [hoveredNutDate, setHoveredNutDate] = useState(null);
  const [date, setDate] = useState(today());
  const [kg, setKg] = useState("");
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadAll = (initial = false) => {
      Promise.all([
        api.listWeights(),
        api.listWorkouts(),
        api.getProfile(),
        api.getNutritionPlan().catch(() => null),
      ])
        .then(([w, logs, p, n]) => {
          if (cancelled) return;
          setWeights(w);
          setWorkouts(logs);
          setProfile(p);
          setPlan(n);
        })
        .catch((err) => {
          if (!cancelled) setError(err.message);
        })
        .finally(() => {
          if (!cancelled && initial) setLoading(false);
        });
    };

    loadAll(true);
    const syncOnFocus = () => {
      loadAll(false);
      setNutritionTick((t) => t + 1);
    };
    const syncStorage = () => setNutritionTick((t) => t + 1);
    window.addEventListener("focus", syncOnFocus);
    window.addEventListener("storage", syncStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", syncOnFocus);
      window.removeEventListener("storage", syncStorage);
    };
  }, []);

  const defaultTodayMeals = useMemo(
    () => buildDefaultTodayMeals(profile, plan),
    [profile, plan]
  );

  const nutrition7Days = useMemo(
    () => getLast7DaysNutrition(today(), defaultTodayMeals),
    [defaultTodayMeals, nutritionTick]
  );

  const byDate = useMemo(() => [...weights].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)), [weights]);

  // Sessions per week for the last 6 weeks (a "session" = one day with at least one entry).
  const weeks = useMemo(() => {
    const start = weekStart(today());
    const list = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(start + "T00:00:00");
      d.setDate(d.getDate() - i * 7);
      list.push(new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10));
    }
    return list.map((s) => ({
      start: s,
      count: new Set(workouts.filter((w) => weekStart(w.date) === s).map((w) => w.date)).size,
    }));
  }, [workouts]);
  const targetDaysPerWeek = profile?.days_per_week ? Number(profile.days_per_week) : null;
  const thisWeekDays = weeks[weeks.length - 1]?.count ?? 0;
  const maxCount = Math.max(1, targetDaysPerWeek || 0, ...weeks.map((w) => w.count));

  const totalVolume = workouts.reduce((sum, w) => sum + w.sets * w.reps * w.weight_kg, 0);
  const activeDays = new Set(workouts.map((w) => w.date)).size;

  const profileWeight = profile?.weight != null ? Number(profile.weight) : null;
  const latestWeight = byDate.length ? byDate[byDate.length - 1].weight_kg : profileWeight;
  const startingWeight = profileWeight ?? (byDate.length ? byDate[0].weight_kg : null);
  const baselineWeight = byDate.length >= 2
    ? byDate[0].weight_kg
    : (byDate.length === 1 && profileWeight !== null ? profileWeight : null);
  const change = baselineWeight !== null && latestWeight !== null ? latestWeight - baselineWeight : null;

  const currentBMI = latestWeight !== null ? computeBMI(latestWeight, profile?.height) : null;
  const startingBMI = startingWeight !== null ? computeBMI(startingWeight, profile?.height) : null;
  const baselineBMI = baselineWeight !== null ? computeBMI(baselineWeight, profile?.height) : null;
  const bmiChange = (currentBMI && baselineBMI && change !== null)
    ? Math.round((currentBMI.value - baselineBMI.value) * 10) / 10
    : null;

  const previewBMI = kg && !Number.isNaN(Number(kg)) && Number(kg) > 0
    ? computeBMI(kg, profile?.height)
    : null;

  const nutritionStats = useMemo(() => {
    const logged = nutrition7Days.filter((d) => d.isLogged);
    const totalCal = logged.reduce((s, d) => s + d.calories, 0);
    const totalProt = logged.reduce((s, d) => s + d.protein, 0);
    const count = logged.length;
    const avgCal = count ? Math.round(totalCal / count) : 0;
    const avgProt = count ? Math.round((totalProt / count) * 10) / 10 : 0;
    const calTarget = plan?.daily_calorie_target || 2200;
    const active = profile?.activity !== "sedentary";
    const protTargetMax = plan?.protein_max_g || (profile?.weight ? Math.round(Number(profile.weight) * (active ? 2 : 1)) : 140);
    const protTargetMin = plan?.protein_min_g || (profile?.weight ? Math.round(Number(profile.weight) * (active ? 1.5 : 1)) : 105);
    const maxCal = Math.max(calTarget, ...nutrition7Days.map((d) => d.calories), 100);
    const maxProt = Math.max(protTargetMax, ...nutrition7Days.map((d) => d.protein), 10);
    const activeDay =
      nutrition7Days.find((d) => d.date === hoveredNutDate) ||
      nutrition7Days[nutrition7Days.length - 1];
    return {
      loggedCount: count,
      avgCal,
      avgProt,
      calTarget,
      protTargetMin,
      protTargetMax,
      maxCal,
      maxProt,
      activeDay,
    };
  }, [nutrition7Days, hoveredNutDate, plan, profile]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const v = Number(kg);
    if (!date) { setFieldError("Choose a date."); return; }
    if (kg === "" || Number.isNaN(v) || v < WEIGHT_LIMITS.min || v > WEIGHT_LIMITS.max) {
      setFieldError(`Weight must be between ${WEIGHT_LIMITS.min} and ${WEIGHT_LIMITS.max} kg.`);
      return;
    }
    setFieldError("");
    setBusy(true);
    try {
      const entry = await api.addWeight({ date, weight_kg: v });
      setWeights((list) => [entry, ...list]);
      setKg("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm("Delete this weight entry?")) return;
    setError("");
    try {
      await api.deleteWeight(id);
      setWeights((list) => list.filter((w) => w.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p>Loading your progress...</p>;

  return (
    <div className="pg-page">
      <div className="pg-header">
        <div>
          <h1>Your progress</h1>
          <p className="muted">Track your body weight, BMI trend, and see how consistent your training is over time.</p>
        </div>
        {profile?.height ? (
          <span className="muted" style={{ fontSize: "13px" }}>
            Height: <strong>{profile.height} cm</strong> (<Link to="/profile">Edit</Link>)
          </span>
        ) : (
          <Link className="pg-btn" to="/profile" style={{ textDecoration: "none", fontSize: "13px", padding: "6px 14px" }}>
            Add height in Profile for BMI
          </Link>
        )}
      </div>

      <div className="pg-stats">
        <div className="pg-stat">
          <span className="stat-title">Current weight</span>
          <span className="stat-value">{latestWeight !== null ? latestWeight : "-"}</span>
          <span className="stat-unit">
            {latestWeight === null
              ? "Add weight in Profile or below"
              : byDate.length === 0
                ? `kg (from Profile)${currentBMI ? ` • BMI ${currentBMI.value}` : ""}`
                : currentBMI
                  ? `kg • BMI ${currentBMI.value} (${currentBMI.category})`
                  : "kg"}
          </span>
        </div>

        <div className="pg-stat">
          <span className="stat-title">Current BMI</span>
          <span className="stat-value">{currentBMI ? currentBMI.value : "-"}</span>
          <span className="stat-unit">
            {currentBMI ? (
              <span className={`pg-bmi-pill ${currentBMI.cls}`}>{currentBMI.category}</span>
            ) : profile?.height ? (
              "Log weight to see BMI"
            ) : (
              <Link to="/profile">Add height in Profile</Link>
            )}
          </span>
        </div>

        <div className="pg-stat">
          <span className="stat-title">Weight &amp; BMI change</span>
          <span className="stat-value">{change === null ? "-" : `${change > 0 ? "+" : ""}${change.toFixed(1)}`}</span>
          <span className="stat-unit">
            {change === null
              ? startingWeight !== null
                ? `Starting: ${startingWeight} kg`
                : "Need 2+ entries"
              : bmiChange !== null
                ? `kg (${bmiChange > 0 ? "+" : ""}${bmiChange.toFixed(1)} BMI${byDate.length === 1 ? " vs Profile" : ""})`
                : `kg ${byDate.length === 1 ? "vs Profile starting weight" : "since first entry"}`}
          </span>
        </div>

        <div className="pg-stat">
          <span className="stat-title">Workout consistency</span>
          <span className="stat-value">
            {targetDaysPerWeek ? `${thisWeekDays} / ${targetDaysPerWeek}` : activeDays}
          </span>
          <span className="stat-unit">
            {targetDaysPerWeek
              ? `days this week · ${activeDays} total (${Math.round(totalVolume)} kg)`
              : `${Math.round(totalVolume)} kg total lifted`}
          </span>
        </div>
      </div>

      {/* Synced Profile & Dashboard Targets Strip */}
      <div className="pg-card" style={{ padding: "16px 22px" }}>
        <div className="pg-card-head" style={{ marginBottom: 12, paddingBottom: 10 }}>
          <h2 style={{ fontSize: 16 }}>Synced Profile &amp; Target Goals</h2>
          <Link className="rc-action-link" to="/profile">Edit Profile →</Link>
        </div>
        {profile ? (
          <div className="pg-nutrition-summary" style={{ marginBottom: 0 }}>
            <div className="pg-nut-stat">
              <span className="pg-nut-lbl">Starting Weight (Profile)</span>
              <span className="pg-nut-val">
                {startingWeight !== null ? `${startingWeight} kg` : "-"}
                {startingBMI ? ` • BMI ${startingBMI.value}` : ""}
              </span>
            </div>
            <div className="pg-nut-stat">
              <span className="pg-nut-lbl">Target Goal</span>
              <span className="pg-nut-val">
                {GOAL_SHORT[profile.goal] || GOALS.find((g) => g.value === profile.goal)?.label || profile.goal}
              </span>
            </div>
            <div className="pg-nut-stat">
              <span className="pg-nut-lbl">Dashboard Daily Targets</span>
              <span className="pg-nut-val">
                {plan ? `${plan.daily_calorie_target} kcal • ${plan.protein_min_g === plan.protein_max_g ? `${plan.protein_min_g}g` : `${plan.protein_min_g}–${plan.protein_max_g}g`} P` : "-"}
              </span>
            </div>
            <div className="pg-nut-stat">
              <span className="pg-nut-lbl">Weekly Workout Goal</span>
              <span className="pg-nut-val">
                {targetDaysPerWeek ? `${thisWeekDays} / ${targetDaysPerWeek} days this week` : `${activeDays} active days`}
              </span>
            </div>
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            <Link to="/profile">Complete your Profile</Link> to sync starting weight, BMI, target goals, and weekly workout consistency.
          </p>
        )}
      </div>

      <form className="pg-card" onSubmit={onSubmit} noValidate>
        <div className="pg-card-head">
          <h2>Add today's weight</h2>
        </div>
        <div className="grid">
          <label>Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label>Weight (kg)
            <input type="number" step="0.1" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="For example: 70.5" />
            {previewBMI && (
              <div className="pg-bmi-preview">
                <span>BMI: <strong>{previewBMI.value}</strong></span>
                <span className={`pg-bmi-pill ${previewBMI.cls}`}>{previewBMI.category}</span>
                <span className="muted">({profile.height} cm height)</span>
              </div>
            )}
          </label>
        </div>
        {fieldError && <span className="error">{fieldError}</span>}
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="pg-btn" disabled={busy}>{busy ? "Saving..." : "Add weight"}</button>
        </div>
      </form>

      <div className="pg-card">
        <div className="pg-card-head">
          <h2>Weight &amp; BMI over time</h2>
        </div>

        {byDate.length === 0 ? (
          <p className="empty">No weight entries yet. Add your first one above.</p>
        ) : (
          <>
            <div className="pg-chart-box">
              <WeightChart
                points={byDate}
                height={profile?.height}
                hoveredId={hoveredPoint?.id ?? null}
                onHover={setHoveredPoint}
              />
            </div>

            <div className="pg-table-wrap">
              <table className="pg-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Weight</th>
                    <th>BMI</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {[...byDate].reverse().map((w) => {
                    const rowBMI = computeBMI(w.weight_kg, profile?.height);
                    return (
                      <tr key={w.id}>
                        <td>{w.date}</td>
                        <td><span className="pg-weight-pill">{w.weight_kg} kg</span></td>
                        <td>
                          {rowBMI ? (
                            <span className={`pg-bmi-pill ${rowBMI.cls}`}>
                              {rowBMI.value} • {rowBMI.category}
                            </span>
                          ) : (
                            <span className="muted">-</span>
                          )}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button className="pg-delete-btn" onClick={() => onDelete(w.id)}>Delete</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="pg-card">
        <div className="pg-card-head">
          <h2>Training days per week (last 6 weeks)</h2>
          {targetDaysPerWeek && (
            <span className="pg-hover-pill">
              Weekly Target: {targetDaysPerWeek} day{targetDaysPerWeek === 1 ? "" : "s"}/week (This week: {thisWeekDays}/{targetDaysPerWeek})
            </span>
          )}
        </div>

        {workouts.length === 0 ? (
          <p className="empty">Log workouts in the Workout log to see this chart.</p>
        ) : (
          <div className="pg-bars-box">
            <div className="week-bars" role="img" aria-label="Training days per week">
              {weeks.map((w) => {
                const barHeight = w.count === 0 ? 5 : Math.max(14, Math.round((w.count / maxCount) * 120));
                return (
                  <div className="week-bar-col" key={w.start} title={`Week of ${w.start}: ${w.count} day(s)`}>
                    <span className={`count ${w.count === 0 ? "zero" : ""}`}>{w.count}</span>
                    <div className="bar-area">
                      <div
                        className={`bar ${w.count === 0 ? "empty-bar" : ""}`}
                        style={{ height: `${barHeight}px` }}
                      />
                    </div>
                    <span className="week-date">{w.start.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <p className="muted" style={{ marginBottom: 0 }}>Bars show the week starting on that date (month-day).</p>
      </div>

      {/* Bottom Chart: Last 7 Days Calories & Protein from Daily Meal */}
      <div className="pg-card">
        <div className="pg-card-head">
          <h2>Daily meal nutrition (last 7 days)</h2>
          <Link className="rc-action-link" to="/daily-meal">Open Daily Meal →</Link>
        </div>

        <div className="pg-nutrition-summary">
          <div className="pg-nut-stat">
            <span className="pg-nut-lbl">Days Logged (7d)</span>
            <span className="pg-nut-val">{nutritionStats.loggedCount} / 7 days</span>
          </div>
          <div className="pg-nut-stat">
            <span className="pg-nut-lbl">Avg Calories / Day</span>
            <span className="pg-nut-val">{nutritionStats.avgCal.toLocaleString()} kcal</span>
          </div>
          <div className="pg-nut-stat">
            <span className="pg-nut-lbl">Avg Protein / Day</span>
            <span className="pg-nut-val">{nutritionStats.avgProt} gm</span>
          </div>
          <div className="pg-nut-stat">
            <span className="pg-nut-lbl">Profile Target</span>
            <span className="pg-nut-val">
              {nutritionStats.calTarget.toLocaleString()} kcal •{" "}
              {nutritionStats.protTargetMin === nutritionStats.protTargetMax
                ? `${nutritionStats.protTargetMin}g`
                : `${nutritionStats.protTargetMin}–${nutritionStats.protTargetMax}g`}
            </span>
          </div>
        </div>

        <div className="pg-bars-box">
          <div className="pg-legend-row">
            <div className="pg-legend">
              <span className="pg-legend-item">
                <span className="pg-legend-swatch cal" />
                Calories (kcal)
              </span>
              <span className="pg-legend-item">
                <span className="pg-legend-swatch prot" />
                Protein (gm)
              </span>
            </div>

            {nutritionStats.activeDay && (
              <span className="pg-hover-pill">
                {nutritionStats.activeDay.weekday} ({nutritionStats.activeDay.shortDate}):{" "}
                {nutritionStats.activeDay.calories.toLocaleString()} kcal • {nutritionStats.activeDay.protein} gm protein
              </span>
            )}
          </div>

          <div className="nutrition-bars" role="img" aria-label="Last 7 days calories and protein intake from Daily Meal">
            {nutrition7Days.map((day) => {
              const calHeight = day.calories === 0
                ? 5
                : Math.max(14, Math.round((day.calories / nutritionStats.maxCal) * 124));
              const protHeight = day.protein === 0
                ? 5
                : Math.max(14, Math.round((day.protein / nutritionStats.maxProt) * 124));
              const isSelected = hoveredNutDate === day.date;

              return (
                <div
                  key={day.date}
                  className={`nutrition-bar-col${day.isToday ? " is-today" : ""}${isSelected ? " active" : ""}`}
                  onMouseEnter={() => setHoveredNutDate(day.date)}
                  onMouseLeave={() => setHoveredNutDate(null)}
                  onClick={() => setHoveredNutDate(day.date)}
                  title={`${day.date}: ${day.calories} kcal, ${day.protein}g protein (${day.activeMeals} meals)`}
                >
                  <div className="nutrition-vals">
                    {day.calories > 0 || day.protein > 0 ? (
                      <>
                        <span className="nutrition-val-cal">{day.calories}</span>
                        <span className="nutrition-val-prot">{day.protein}g</span>
                      </>
                    ) : (
                      <span className="nutrition-val-zero">0</span>
                    )}
                  </div>

                  <div className="nutrition-bar-area">
                    <div
                      className={`nutrition-bar cal${day.calories === 0 ? " empty-bar" : ""}`}
                      style={{ height: `${calHeight}px` }}
                    />
                    <div
                      className={`nutrition-bar prot${day.protein === 0 ? " empty-bar" : ""}`}
                      style={{ height: `${protHeight}px` }}
                    />
                  </div>

                  <div className="nutrition-day-lbl">
                    <span className="nutrition-weekday">{day.isToday ? "Today" : day.weekday}</span>
                    <span className="nutrition-date">{day.shortDate}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="muted" style={{ marginBottom: 0 }}>
          Paired bars show daily Calories (left, navy) and Protein in gm (right, steel blue) recorded in Daily Meal over the last 7 days.
        </p>
      </div>
    </div>
  );
}
