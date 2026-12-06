// DEMO MODE ONLY. No backend needed. Everything is stored in this browser.
import { ACTIVITY_LEVELS } from "../constants.js";
import { buildDailyMealTips, getLast7DaysNutrition } from "../data/foodCatalog.js";
import { detectInjuries, getExerciseContraindication } from "../utils/injuryRules.js";

const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

function currentEmail() {
  const token = localStorage.getItem("token") || "";
  return token.startsWith("mock:") ? token.slice(5) : null;
}

// TEAM DECISION placeholders: the trainer's notes give ranges (lose 300-500, gain 200-500).
const GOAL_ADJUST = { lose: -400, maintain: 0, gain: 350 };

// TRAINER DECISION NEEDED: lowest safe daily calories. Left empty on purpose (do not guess).
// Example of the problem: a 60 kg sedentary woman who chooses "lose" gets about 1147 kcal.
// When the trainer gives a number, set it here (and in the backend).
const MIN_DAILY_CALORIES = null;

// Same formula as the trainer's notes (Mifflin-St Jeor).
export function computePlan(p) {
  const age = Number(p.age), w = Number(p.weight), h = Number(p.height);
  const bmr = 10 * w + 6.25 * h - 5 * age + (p.sex === "male" ? 5 : -161);
  const factor = ACTIVITY_LEVELS.find((a) => a.value === p.activity)?.factor ?? 1.2;
  const tdee = bmr * factor;
  const exercises = p.activity !== "sedentary";
  const bmi = w / (h / 100) ** 2;
  let bmi_category = "Normal";
  if (bmi < 18.5) bmi_category = "Underweight";
  else if (bmi >= 30) bmi_category = "Obese";
  else if (bmi >= 25) bmi_category = "Overweight";
  let target = tdee + GOAL_ADJUST[p.goal];
  if (MIN_DAILY_CALORIES !== null) target = Math.max(MIN_DAILY_CALORIES, target);
  return {
    bmi: Math.round(bmi * 10) / 10,
    bmi_category,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    daily_calorie_target: Math.round(target),
    protein_min_g: Math.round(w * (exercises ? 1.5 : 1)),
    protein_max_g: Math.round(w * (exercises ? 2 : 1)),
    goal: p.goal,
  };
}

// DEMO exercise list. The backend reads data/exercises.json instead.
export const EXERCISES = [
  // ==========================================
  // 1. Beginner – At Home (No Equipment) [8 EXERCISES FROM USER PHOTOS]
  // ==========================================
  {
    id: "knee-push-up",
    name: "Knee Push-ups",
    muscle_id: "chest",
    muscle_group: "chest",
    secondary_muscles: ["triceps", "shoulders"],
    equipment: ["bodyweight"],
    level: "beginner",
    location: "home",
    routine_type: "home_bodyweight_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/knee-push-ups.mp4",
    videoUrl: "/video/knee-push-ups.mp4",
    instructions: "Start on your hands and knees with hands positioned shoulder-width apart. Lower your chest smoothly toward the floor while keeping a straight line from your head to your knees. Press through your palms to return to the starting position.",
    form_cues: ["Keep core braced and hips aligned with knees", "Lower until chest is just off the floor", "Do not let lower back sag"]
  },
  {
    id: "home-bodyweight-squat",
    name: "Bodyweight Squat",
    muscle_id: "quads",
    muscle_group: "legs",
    secondary_muscles: ["glutes"],
    equipment: ["bodyweight"],
    level: "beginner",
    location: "home",
    routine_type: "home_bodyweight_beginner",
    sets: 2,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/bw-squat.mp4",
    videoUrl: "/video/bw-squat.mp4",
    instructions: "Stand tall with feet shoulder-width apart, arms extended forward for balance. Hinge back at your hips and bend your knees to squat down until your thighs are parallel to the ground. Drive through your heels to return to standing.",
    form_cues: ["Keep chest proud and spine neutral", "Track knees in line with your toes", "Push through midfoot and squeeze glutes at the top"]
  },
  {
    id: "home-plank",
    name: "Plank",
    muscle_id: "abs",
    muscle_group: "core",
    secondary_muscles: ["shoulders", "glutes"],
    equipment: ["bodyweight"],
    level: "beginner",
    location: "home",
    routine_type: "home_bodyweight_beginner",
    sets: 2,
    reps: "20–30 seconds",
    rest: "60-90 seconds",
    video: "/video/plank.mp4",
    videoUrl: "/video/plank.mp4",
    instructions: "Place forearms on the ground with elbows aligned directly under shoulders. Extend legs straight back with toes tucked. Engage your core, glutes, and quadriceps to form a rigid, flat line from the crown of your head down to your heels. Hold steadily.",
    form_cues: ["Keep hips level with shoulders — do not let hips sag or hike up", "Actively press forearms into floor to dome upper back slightly", "Maintain steady abdominal breathing throughout the hold"]
  },
  {
    id: "home-glute-bridge",
    name: "Glute Bridge",
    muscle_id: "glutes",
    muscle_group: "glutes",
    secondary_muscles: ["hamstrings"],
    equipment: ["bodyweight"],
    level: "beginner",
    location: "home",
    routine_type: "home_bodyweight_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/glute-bridge.mp4",
    videoUrl: "/video/glute-bridge.mp4",
    instructions: "Lie on your back with knees bent and feet flat on the floor hip-width apart. Drive through your heels to lift your hips toward the ceiling until your body forms a straight line from shoulders to knees. Squeeze glutes at the top, then lower slowly.",
    form_cues: ["Squeeze your glutes firmly at peak height", "Avoid overarching your lumbar spine", "Keep feet grounded flat throughout"]
  },
  {
    id: "home-sumo-squat",
    name: "Sumo Squat",
    muscle_id: "inner thighs",
    muscle_group: "legs",
    secondary_muscles: ["glutes", "hamstrings"],
    equipment: ["bodyweight"],
    level: "beginner",
    location: "home",
    routine_type: "home_bodyweight_beginner",
    sets: 2,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/sumo-squat.mp4",
    videoUrl: "/video/sumo-squat.mp4",
    instructions: "Stand with feet wider than shoulder-width apart, toes turned outward at a 45-degree angle. Hinge back at your hips and bend your knees to squat downward until your thighs are parallel to the floor, keeping your torso upright. Drive firmly through your heels to return to standing, squeezing your inner thighs and glutes at the top.",
    form_cues: ["Keep your stance wide with toes angled 45 degrees out", "Ensure knees track outward in line with your toes", "Drive through heels and squeeze inner thighs and glutes at the top"]
  },
  {
    id: "home-standing-calf-raise",
    name: "Standing Calf Raise",
    muscle_id: "calves",
    muscle_group: "calves",
    equipment: ["bodyweight"],
    level: "beginner",
    location: "home",
    routine_type: "home_bodyweight_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/bw-standing-calf-raise.mp4",
    videoUrl: "/video/bw-standing-calf-raise.mp4",
    instructions: "Stand upright with feet hip-width apart on a flat floor. Slowly rise up onto the balls of your feet as high as possible, lifting your heels off the ground. Squeeze your calves at the apex, then lower slowly.",
    form_cues: ["Rise straight up without leaning forward", "Hold the peak contraction for 1 full second", "Lower heels down under control"]
  },
  {
    id: "crunches",
    name: "Crunches",
    muscle_id: "abs",
    muscle_group: "core",
    equipment: ["bodyweight"],
    level: "beginner",
    location: "home",
    routine_type: "home_bodyweight_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/crunches.mp4",
    videoUrl: "/video/crunches.mp4",
    instructions: "Lie on your back with knees bent and feet flat on the floor. Place your fingertips lightly behind your head. Curl your upper spine forward to lift your shoulder blades off the mat, contract your abdominals, then lower with control.",
    form_cues: ["Do not pull on your neck with your hands", "Focus on drawing your ribs toward your pelvis", "Exhale on the way up, inhale on the descent"]
  },

  // ==========================================
  // 2. Beginner – At Home (Dumbbells) [6 EXERCISES]
  // ==========================================
  {
    id: "dumbbell-goblet-squat",
    name: "Dumbbell Goblet Squat",
    muscle_id: "quads",
    muscle_group: "legs",
    secondary_muscles: ["glutes"],
    equipment: ["dumbbell"],
    level: "beginner",
    location: "home",
    routine_type: "home_dumbbell_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/db-goblet-squat.mp4",
    videoUrl: "/video/db-goblet-squat.mp4",
    instructions: "Hold a dumbbell vertically against your chest with both hands cradling the top bell. Stand with feet shoulder-width apart, squat down between your hips until thighs are parallel to the floor, then press through your heels to stand.",
    form_cues: ["Keep dumbbell held close to your sternum", "Chest stays tall and proud throughout", "Knees track outward in line with toes"]
  },
  {
    id: "dumbbell-floor-press",
    name: "Dumbbell Floor Press",
    muscle_id: "chest",
    muscle_group: "chest",
    secondary_muscles: ["triceps", "shoulders"],
    equipment: ["dumbbell"],
    level: "beginner",
    location: "home",
    routine_type: "home_dumbbell_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/db-floor-press.mp4",
    videoUrl: "/video/db-floor-press.mp4",
    instructions: "Lie flat on the floor with knees bent and feet flat. Hold a pair of dumbbells at chest level with upper arms resting on the floor at a 45-degree angle. Press both dumbbells straight up over your chest until arms extend, then lower until triceps touch the floor.",
    form_cues: ["Floor naturally protects shoulders from excessive extension", "Press dumbbells in a slight arc over mid-chest", "Pause briefly as triceps touch floor"]
  },
  {
    id: "dumbbell-one-arm-row",
    name: "Dumbbell One-Arm Row",
    muscle_id: "lats",
    muscle_group: "back",
    secondary_muscles: ["biceps"],
    equipment: ["dumbbell"],
    level: "beginner",
    location: "home",
    routine_type: "home_dumbbell_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/db-one-arm-row.mp4",
    videoUrl: "/video/db-one-arm-row.mp4",
    instructions: "Place one hand on a sturdy chair or bench, hinge forward at hips with a flat back. Hold a dumbbell in the opposite hand hanging down. Pull the dumbbell upward towards your hip pocket, squeezing your lat at the top, then lower smoothly.",
    form_cues: ["Keep your back flat and parallel to the floor", "Pull your elbow straight back toward your hip", "Avoid twisting your shoulders during the row"]
  },
  {
    id: "dumbbell-shoulder-press",
    name: "Dumbbell Shoulder Press",
    muscle_id: "shoulders",
    muscle_group: "shoulders",
    equipment: ["dumbbell"],
    level: "beginner",
    location: "home",
    routine_type: "home_dumbbell_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/db-shoulder-press.mp4",
    videoUrl: "/video/db-shoulder-press.mp4",
    instructions: "Hold a pair of dumbbells at shoulder level with wrists straight. Press the weights overhead in a smooth arc until your arms are extended. Lower slowly back to ear height.",
    form_cues: ["Brace your core to prevent lumbar hyperextension", "Press smoothly without clanking dumbbells together", "Control the lowering phase to shoulder level"]
  },
  {
    id: "dumbbell-bicep-curl",
    name: "Dumbbell Bicep Curl",
    muscle_id: "biceps",
    muscle_group: "arms",
    equipment: ["dumbbell"],
    level: "beginner",
    location: "home",
    routine_type: "home_dumbbell_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/dumbbell-curl.mp4",
    videoUrl: "/video/dumbbell-curl.mp4",
    instructions: "Hold dumbbells at your sides. As you curl the weights upward, rotate your forearms so your palms face your shoulders at the top. Squeeze firmly, then reverse the motion under control.",
    form_cues: ["Supinate your wrists as you curl up for complete bicep contraction", "Keep elbows pinned to your sides", "Avoid swinging or leaning sideways"]
  },
  {
    id: "dumbbell-overhead-tricep-extension",
    name: "Dumbbell Overhead Tricep Extension",
    muscle_id: "triceps",
    muscle_group: "arms",
    equipment: ["dumbbell"],
    level: "beginner",
    location: "home",
    routine_type: "home_dumbbell_beginner",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/db-overhead-tricep-extension.mp4",
    videoUrl: "/video/db-overhead-tricep-extension.mp4",
    instructions: "Hold one dumbbell with both hands overhead, palms supporting the upper plate. Keeping your elbows pointed forward and close to your head, lower the weight behind your head by bending your elbows. Extend your arms to press the weight back overhead.",
    form_cues: ["Keep your elbows pointing forward, not flaring out", "Lower until forearms pass 90 degrees", "Press through your triceps back to the top"]
  },

  // ==========================================
  // 3. Beginner – Gym Initial Routine [6 EXERCISES]
  // ==========================================
  {
    id: "push-up",
    name: "Push-up",
    muscle_id: "chest",
    muscle_group: "chest",
    equipment: ["bodyweight"],
    level: "beginner",
    location: "gym",
    routine_type: "gym_beginner",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/push-up.mp4",
    videoUrl: "/video/push-up.mp4",
    instructions: "Start in a strong plank position with hands slightly wider than shoulder-width. Lower your chest until it is just above the floor, keeping elbows at 45 degrees. Press firmly back up to full extension.",
    form_cues: ["Maintain a straight line from head to heels", "Keep core and glutes tight throughout", "Lower until chest hovers just above the ground"]
  },
  {
    id: "assisted-pull-up",
    name: "Assisted pull-up",
    muscle_id: "lats",
    muscle_group: "back",
    equipment: ["gym_machines"],
    level: "beginner",
    location: "gym",
    routine_type: "gym_beginner",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/assisted-pullup.mp4",
    videoUrl: "/video/assisted-pullup.mp4",
    instructions: "Kneel or stand on the assistance counterweight pad and grip the overhead handles slightly wider than shoulder-width. Pull yourself upward by driving your elbows down toward your hips until your chin clears the bar.",
    form_cues: ["Keep your chest proud and drive elbows straight down", "Do not swing or bounce on the assistance platform", "Lower under full control to full arm hang"]
  },
  {
    id: "gym-dumbbell-shoulder-press",
    name: "Dumbbell shoulder press",
    muscle_id: "shoulders",
    muscle_group: "shoulders",
    equipment: ["dumbbell"],
    level: "beginner",
    location: "gym",
    routine_type: "gym_beginner",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/db-shoulder-press.mp4",
    videoUrl: "/video/db-shoulder-press.mp4",
    instructions: "Hold a pair of dumbbells at shoulder level with wrists straight. Press the weights overhead in a smooth arc until your arms are extended. Lower slowly back to ear height.",
    form_cues: ["Brace your core to prevent lumbar hyperextension", "Press smoothly without clanking dumbbells together", "Control the lowering phase to shoulder level"]
  },
  {
    id: "barbell-curl",
    name: "Barbell curl",
    muscle_id: "biceps",
    muscle_group: "arms",
    equipment: ["barbell"],
    level: "beginner",
    location: "gym",
    routine_type: "gym_beginner",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/barbell-curl.mp4",
    videoUrl: "/video/barbell-curl.mp4",
    instructions: "Stand tall holding a barbell with an underhand shoulder-width grip. Keeping your elbows pinned against your ribcage, curl the bar toward your shoulders. Squeeze hard at the top and lower slowly.",
    form_cues: ["Keep elbows pinned to your sides throughout the curl", "Avoid swinging your hips or torso to generate momentum", "Resist the weight on the way down for maximum bicep tension"]
  },
  {
    id: "tricep-pressdown",
    name: "Tricep pressdown",
    muscle_id: "triceps",
    muscle_group: "arms",
    equipment: ["gym_machines"],
    level: "beginner",
    location: "gym",
    routine_type: "gym_beginner",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/tricep-pressdown.mp4",
    videoUrl: "/video/tricep-pressdown.mp4",
    instructions: "Attach a bar or cable handle to a high pulley. Grasp with an overhand grip and lock your elbows at your ribs. Push downward until elbows are fully locked out, then slowly return to 90 degrees.",
    form_cues: ["Upper arms stay fixed against your torso", "Focus strictly on tricep contraction at bottom lockout", "Do not allow elbows to flare outward or drift forward"]
  },
  {
    id: "bodyweight-squat",
    name: "Bodyweight Squat",
    muscle_id: "quads",
    muscle_group: "legs",
    equipment: ["bodyweight"],
    level: "beginner",
    location: "gym",
    routine_type: "gym_beginner",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/bw-squat.mp4",
    videoUrl: "/video/bw-squat.mp4",
    instructions: "Stand with feet shoulder-width apart, toes turned slightly out. Hinge back at your hips and bend your knees to squat down until your thighs are parallel to the floor. Drive through your heels to stand.",
    form_cues: ["Keep your chest upright and back flat", "Knees track outward in line with your toes", "Push through your heels and squeeze glutes at the top"]
  },

  // ==========================================
  // 4. Intermediate – 3-Day Split (Gym) [21 EXERCISES]
  // ==========================================
  // Day-1 (Chest/Shoulder/Tricep)
  {
    id: "machine-chest-press",
    name: "Machine chest press",
    muscle_id: "chest",
    muscle_group: "chest",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 1",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/machine-chest-press.mp4",
    videoUrl: "/video/machine-chest-press.mp4",
    instructions: "Adjust the seat so the handles align across your mid-chest. Press outward smoothly until your arms are extended without locking elbows harshly. Lower under control until a comfortable chest stretch is reached.",
    form_cues: ["Keep shoulder blades retracted and firmly against the pad", "Drive through the palms using chest contraction", "Avoid flaring elbows up past 90 degrees"]
  },
  {
    id: "pectoral-fly",
    name: "Pectoral fly",
    muscle_id: "chest",
    muscle_group: "chest",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 1",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/pectoral-fly.mp4",
    videoUrl: "/video/pectoral-fly.mp4",
    instructions: "Sit on the pec deck with your spine firmly against the back pad. Grasp the vertical handles with a slight bend in your elbows. Bring the handles together in an arc across your chest and squeeze.",
    form_cues: ["Maintain a constant slight bend in the elbows", "Squeeze your pectorals hard at the center point", "Control the return to prevent over-stretching the shoulders"]
  },
  {
    id: "decline-chest-press",
    name: "Decline chest press",
    muscle_id: "chest",
    muscle_group: "chest",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 1",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/decline-chest-press.mp4",
    videoUrl: "/video/decline-chest-press.mp4",
    instructions: "Secure yourself into the decline chest press station. Grip the handles at lower chest level and press forward and downward in the machine's guided plane until arms extend. Slowly lower back to starting depth.",
    form_cues: ["Targets lower pectoral fibers with reduced anterior shoulder shear", "Keep wrists stacked directly over your forearms", "Smooth cadence without bouncing off stops"]
  },
  {
    id: "machine-shoulder-press",
    name: "Machine shoulder press",
    muscle_id: "shoulders",
    muscle_group: "shoulders",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 1",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/machine-shoulder-press.mp4",
    videoUrl: "/video/machine-shoulder-press.mp4",
    instructions: "Adjust seat height so handles sit at ear level. Grip the handles and press overhead until arms are nearly straight. Lower the weight smoothly back to ear height.",
    form_cues: ["Maintain neutral head position and flat back against the pad", "Do not hyperextend your lower back during the press", "Lower until elbows reach roughly 90 degrees"]
  },
  {
    id: "dumbbell-side-raise",
    name: "Dumbbell side raise",
    muscle_id: "shoulders",
    muscle_group: "shoulders",
    equipment: ["dumbbell"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 1",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/db-side-raise.mp4",
    videoUrl: "/video/db-side-raise.mp4",
    instructions: "Hold dumbbells at your sides with palms facing inward. Keeping a slight bend in the elbows, raise your arms laterally until they reach shoulder height. Pause for a moment and lower smoothly.",
    form_cues: ["Lead with your elbows and keep wrists neutral", "Do not swing or shrug with your traps", "Raise strictly to shoulder height in the scapular plane"]
  },
  {
    id: "rope-press-down",
    name: "Rope press down",
    muscle_id: "triceps",
    muscle_group: "arms",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 1",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/rope-press-down.mp4",
    videoUrl: "/video/rope-press-down.mp4",
    instructions: "Attach a rope to a high pulley. Hold rope ends with palms facing inward and upper arms locked at your ribs. Push down and spread the rope ends apart at the bottom to peak contract the triceps.",
    form_cues: ["Spread the rope apart at full elbow lockout", "Keep upper arms stationary by your sides", "Control the return to roughly chest level"]
  },
  {
    id: "machine-dips",
    name: "Machine dips",
    muscle_id: "triceps",
    muscle_group: "arms",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 1",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/machine-dips.mp4",
    videoUrl: "/video/machine-dips.mp4",
    instructions: "Sit in the dip machine with back against the pad. Grasp the parallel handles and press downward until your arms are fully extended. Hold for a split second, then return smoothly to 90 degrees.",
    form_cues: ["Keep your torso upright to emphasize triceps over chest", "Avoid shrugging shoulders toward your ears", "Lock out with deliberate tricep contraction"]
  },

  // Day-2 (Legs)
  {
    id: "barbell-squat",
    name: "Barbell squat",
    muscle_id: "quads",
    muscle_group: "legs",
    equipment: ["barbell"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 2",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/barbell-squat.mp4",
    videoUrl: "/video/barbell-squat.mp4",
    instructions: "Rest the barbell securely across your upper trapezius. Stand with feet shoulder-width apart, brace your core, and squat down until thighs reach parallel to the floor. Drive up through midfoot to stand.",
    form_cues: ["Keep chest tall and maintain neutral spinal alignment", "Knees track outward in line with your toes", "Squat to parallel depth without knee collapse"]
  },
  {
    id: "leg-press",
    name: "Leg press",
    muscle_id: "quads",
    muscle_group: "legs",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 2",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/leg-press.mp4",
    videoUrl: "/video/leg-press.mp4",
    instructions: "Sit on the 45-degree leg press sled with feet shoulder-width in the platform center. Lower the sled under control until your knees reach 90 degrees, then drive through heels and midfoot back up.",
    form_cues: ["Never lock your knees out forcefully at the top", "Keep lower back and glutes pressed flat against the pad", "Control the sled descent smoothly without jarring"]
  },
  {
    id: "v-squat",
    name: "V-squat",
    muscle_id: "quads",
    muscle_group: "legs",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 2",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/v-squat.mp4",
    videoUrl: "/video/v-squat.mp4",
    instructions: "Step into the V-squat machine with shoulders under the pads and back flush against the backrest. Place feet comfortably on the plate, descend into a deep knee flexion, then press back up.",
    form_cues: ["Keep your entire back against the cushion pad", "Drive through the center of your feet", "Do not hyperextend knees at the top lockout"]
  },
  {
    id: "seated-leg-curl",
    name: "Seated leg curl",
    muscle_id: "hamstrings",
    muscle_group: "legs",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 2",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/seated-leg-curl.mp4",
    videoUrl: "/video/seated-leg-curl.mp4",
    instructions: "Sit with back supported and thigh pad locked down firmly over your thighs. Place the lower roller pad against your achilles. Flex your knees to curl the roller beneath the seat, then return slowly.",
    form_cues: ["Lock down the thigh pad to prevent hips from rising", "Squeeze your hamstrings at the bottom of the curl", "Resist the weight on the eccentric extension"]
  },
  {
    id: "machine-adductor",
    name: "Adductor",
    muscle_id: "glutes",
    muscle_group: "legs",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 2",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/adductor.mp4",
    videoUrl: "/video/adductor.mp4",
    instructions: "Sit with legs apart against the machine inner pads. Squeeze your thighs together toward the center against resistance until pads meet. Pause briefly, then control the return stretch.",
    form_cues: ["Keep your back firmly seated against the support", "Squeeze inner thighs smoothly and pause at center", "Control the opening phase to protect the hip adductors"]
  },
  {
    id: "standing-calf-raise",
    name: "Standing Calf raise",
    muscle_id: "calves",
    muscle_group: "calves",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 2",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/standing-calf-raise.mp4",
    videoUrl: "/video/standing-calf-raise.mp4",
    instructions: "Place shoulder pads over your shoulders and balls of feet on the calf block with heels hanging off. Lower heels deeply to stretch calves, then drive onto your toes for a hard contraction.",
    form_cues: ["Keep knees slightly unlocked but straight", "Pause 1 full second at full stretch and full contraction", "Avoid bouncing off the bottom Achilles stretch"]
  },

  // Day-3 (Back/Biceps)
  {
    id: "machine-high-row",
    name: "High row",
    muscle_id: "lats",
    muscle_group: "back",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 3",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/high-row.mp4",
    videoUrl: "/video/high-row.mp4",
    instructions: "Sit with chest against the pad and reach up to grasp the high handles. Pull downward and back toward your ribs, driving your elbows down and squeezing your lats. Return under control.",
    form_cues: ["Drive elbows down toward your hip pockets", "Keep chest firmly planted against the pad", "Full stretch at top, full contraction at bottom"]
  },
  {
    id: "machine-low-row",
    name: "Low row",
    muscle_id: "lats",
    muscle_group: "back",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 3",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/low-row.mp4",
    videoUrl: "/video/low-row.mp4",
    instructions: "Position yourself on the low row machine with chest against the pad. Grasp the low handles and pull back toward your lower ribs. Pinch your shoulder blades together, then return slowly.",
    form_cues: ["Pull towards your lower abdomen to load lats", "Pinch shoulder blades together without shrugging", "Avoid twisting your torso during the pull"]
  },
  {
    id: "dy-row",
    name: "D.Y row",
    muscle_id: "lats",
    muscle_group: "back",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 3",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/dy-row.mp4",
    videoUrl: "/video/dy-row.mp4",
    instructions: "Seat yourself into the Dorian Yates low-incline row station with chest supported. Pull the handles in an underhand or neutral arc back toward your hips. Squeeze your lats and extend under control.",
    form_cues: ["Follow the guided natural converging arc of the handles", "Keep elbows close to your torso during the pull", "Feel the lat stretch at the forward extension point"]
  },
  {
    id: "seated-cable-row",
    name: "Seated cable row",
    muscle_id: "lats",
    muscle_group: "back",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 3",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/seated-cable-row.mp4",
    videoUrl: "/video/seated-cable-row.mp4",
    instructions: "Sit on the cable bench with feet on footplates and knees softly bent. Grasp the handle and sit upright. Pull the handle directly into your lower abdomen, squeezing shoulder blades together.",
    form_cues: ["Keep torso stationary at roughly 90 degrees; do not swing", "Drive elbows back and retract shoulder blades fully", "Avoid rounding the lower back during the forward reach"]
  },
  {
    id: "cable-face-pull",
    name: "Face pull",
    muscle_id: "traps",
    muscle_group: "back",
    equipment: ["gym_machines"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 3",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/face-pull.mp4",
    videoUrl: "/video/face-pull.mp4",
    instructions: "Attach a rope to a high pulley. Grasp the ends with thumbs pointing back. Pull the center of the rope directly toward your forehead while separating your hands outward. Squeeze rear delts and upper back.",
    form_cues: ["Pull toward eye level while externally rotating shoulders", "Keep elbows flared high and wide", "Hold peak contraction for a full second"]
  },
  {
    id: "intermediate-barbell-curl",
    name: "Barbell curl",
    muscle_id: "biceps",
    muscle_group: "arms",
    equipment: ["barbell"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 3",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/barbell-curl.mp4",
    videoUrl: "/video/barbell-curl.mp4",
    instructions: "Stand tall with an underhand grip on the barbell. Keeping your elbows pinned against your torso, curl the bar up toward your chest with explosive control. Squeeze your biceps at the top and lower slowly.",
    form_cues: ["Lock your elbows in place at your sides", "Do not lean back or use momentum from your hips", "Lower the bar over 2-3 seconds for maximum eccentric overload"]
  },
  {
    id: "dumbbell-curl",
    name: "Dumbbell curl",
    muscle_id: "biceps",
    muscle_group: "arms",
    equipment: ["dumbbell"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 3",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/dumbbell-curl.mp4",
    videoUrl: "/video/dumbbell-curl.mp4",
    instructions: "Hold dumbbells at your sides. As you curl the weights upward, rotate your forearms so your palms face your shoulders at the top. Squeeze firmly, then reverse the motion under control.",
    form_cues: ["Supinate your wrists as you curl up for complete bicep contraction", "Keep elbows pinned to your sides", "Avoid swinging or leaning sideways"]
  },
  {
    id: "hammer-curl",
    name: "Hammer curl",
    muscle_id: "biceps",
    muscle_group: "arms",
    equipment: ["dumbbell"],
    level: "intermediate",
    routine_type: "intermediate_split",
    day: "Day 3",
    sets: 4,
    reps: "8–12 reps",
    video: "/video/hammer-curl.mp4",
    videoUrl: "/video/hammer-curl.mp4",
    instructions: "Hold dumbbells with palms facing each other in a neutral grip. Curl the weights upward while keeping palms facing inward throughout. Squeeze forearms and biceps at the top, then lower slowly.",
    form_cues: ["Maintain a strict neutral grip throughout the entire repetition", "Keep upper arms stationary by your sides", "Control the descent to target the brachialis and brachioradialis"]
  },
  // ==========================================
  // 5. Intermediate – At Home (Dumbbells) [20 EXERCISES FROM USER PHOTOS]
  // ==========================================
  // Day 1 – Chest + Triceps + Shoulders
  {
    id: "home-int-dumbbell-floor-press",
    name: "Dumbbell Floor Press",
    muscle_id: "chest",
    muscle_group: "chest",
    secondary_muscles: ["triceps"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 1",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-floor-press.mp4",
    videoUrl: "/video/db-floor-press.mp4",
    instructions: "Lie flat on the floor with knees bent and feet flat. Hold a pair of dumbbells at chest level with upper arms resting on the floor at a 45-degree angle. Press both dumbbells straight up over your chest until arms extend, then lower under control until triceps touch the floor.",
    form_cues: ["Floor naturally protects shoulders from excessive hyperextension", "Press in a smooth slight inward arc over mid-chest", "Pause for half a second as triceps touch the ground"]
  },
  {
    id: "home-int-dumbbell-squeeze-press",
    name: "Dumbbell Squeeze Press",
    muscle_id: "chest",
    muscle_group: "chest",
    secondary_muscles: ["triceps"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 1",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-squeeze-press.mp4",
    videoUrl: "/video/db-squeeze-press.mp4",
    instructions: "Lie on the floor holding dumbbells with a neutral grip (palms facing each other). Press the dumbbell plates firmly against each other throughout the entire movement. Lower to your sternum while maintaining inward pressure, then press straight up.",
    form_cues: ["Keep dumbbells pressed tightly together for maximum inner pec recruitment", "Maintain inward squeezing tension continuously", "Lower slowly without releasing contact between dumbbells"]
  },
  {
    id: "home-int-dumbbell-floor-fly",
    name: "Dumbbell Floor Fly",
    muscle_id: "chest",
    muscle_group: "chest",
    secondary_muscles: ["shoulders"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 1",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-floor-fly.mp4",
    videoUrl: "/video/db-floor-fly.mp4",
    instructions: "Lie flat on your back on the floor with knees bent and feet flat. Hold dumbbells above your chest with palms facing each other and elbows slightly bent. Slowly lower the weights outward in a wide arc until your upper arms gently touch the floor. Squeeze your chest muscles to bring the dumbbells back to the starting position.",
    form_cues: ["Maintain a fixed slight bend in your elbows throughout the movement", "Allow upper arms to gently touch the floor without slamming", "Squeeze your pecs together at the top of the fly"]
  },
  {
    id: "home-int-dumbbell-shoulder-press",
    name: "Dumbbell Shoulder Press",
    muscle_id: "shoulders",
    muscle_group: "shoulders",
    secondary_muscles: ["triceps"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 1",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-shoulder-press.mp4",
    videoUrl: "/video/db-shoulder-press.mp4",
    instructions: "Stand tall or sit upright with dumbbells at shoulder height, wrists straight. Press the dumbbells overhead in a smooth converging arc until arms are extended overhead. Lower under strict control to ear level.",
    form_cues: ["Brace your abdominals and glutes to prevent lumbar hyperextension", "Do not clank the dumbbells together at lockout", "Lower dumbbells slowly to shoulder depth"]
  },
  {
    id: "home-int-dumbbell-lateral-raise",
    name: "Dumbbell Lateral Raise",
    muscle_id: "shoulders",
    muscle_group: "shoulders",
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 1",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-side-raise.mp4",
    videoUrl: "/video/db-side-raise.mp4",
    instructions: "Stand with dumbbells hanging at your sides with a slight elbow bend. Raise your arms out to the sides in the scapular plane until parallel to the floor. Pause briefly at the top and lower smoothly.",
    form_cues: ["Lead with your elbows rather than wrists", "Keep your shoulders down away from your ears to avoid trap dominance", "Lower under control without swinging your hips"]
  },
  {
    id: "home-int-overhead-triceps-extension",
    name: "Overhead Triceps Extension",
    muscle_id: "triceps",
    muscle_group: "arms",
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 1",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-overhead-tricep-extension.mp4",
    videoUrl: "/video/db-overhead-tricep-extension.mp4",
    instructions: "Hold one dumbbell with both hands overhead, cupping the top dumbbell plate. Keep your upper arms stationary by your ears and bend your elbows to lower the weight behind your head. Extend through your triceps to press back to top extension.",
    form_cues: ["Keep your elbows pointing forward without flaring wide", "Lower until forearms pass 90 degrees for a deep tricep stretch", "Drive through triceps without arching lower back"]
  },
  {
    id: "home-int-dumbbell-triceps-kickback",
    name: "Dumbbell Triceps Kickback",
    muscle_id: "triceps",
    muscle_group: "arms",
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 1",
    sets: 2,
    reps: "8–12 reps",
    video: "/video/db-tricep-kickback.mp4",
    videoUrl: "/video/db-tricep-kickback.mp4",
    instructions: "Hinge forward at the hips with a flat back and knees soft. Bring your upper arms parallel to your torso and pin elbows by your ribs. Extend your forearms backwards until arms are straight, squeeze triceps, and lower slowly.",
    form_cues: ["Lock your upper arms in place; only forearms move", "Hold the peak lockout contraction for a full second", "Avoid swinging or dropping the elbow height"]
  },

  // Day 2 – Legs + Abs
  {
    id: "home-int-goblet-squat",
    name: "Dumbbell Goblet Squat",
    muscle_id: "quads",
    muscle_group: "legs",
    secondary_muscles: ["glutes"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 2",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-goblet-squat.mp4",
    videoUrl: "/video/db-goblet-squat.mp4",
    instructions: "Hold a dumbbell vertically against your sternum with both hands cupping the upper plate. Stand shoulder-width apart, descend into a deep squat between your knees until thighs reach parallel, then drive through midfoot to stand.",
    form_cues: ["Keep chest tall and dumbbell pinned against sternum", "Knees track outward over second toes", "Drive up through heels and squeeze glutes at the top"]
  },
  {
    id: "home-int-dumbbell-romanian-deadlift",
    name: "Dumbbell Romanian Deadlift",
    muscle_id: "hamstrings",
    muscle_group: "legs",
    secondary_muscles: ["glutes", "lowerback"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 2",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-romanian-deadlift.mp4",
    videoUrl: "/video/db-romanian-deadlift.mp4",
    instructions: "Stand tall holding dumbbells against your front thighs. Keeping knees soft, push hips straight back and glide dumbbells along your shins with a flat spine until hamstrings stretch deeply. Drive hips forward to stand.",
    form_cues: ["Push your hips backwards towards the wall", "Keep dumbbells tight against your legs throughout", "Maintain rigid flat back without spinal flexion"]
  },
  {
    id: "home-int-dumbbell-sumo-squat",
    name: "Dumbbell Sumo Squat",
    muscle_id: "inner thighs",
    muscle_group: "legs",
    secondary_muscles: ["glutes", "hamstrings"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 2",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-sumo-squat.mp4",
    videoUrl: "/video/db-sumo-squat.mp4",
    instructions: "Stand with feet wider than shoulder-width apart, toes turned outward at roughly 45 degrees, holding a dumbbell vertically between your hands at arm's length. Squat downward until thighs are parallel to the floor, keeping your chest tall. Drive firmly through your heels to return to standing, squeezing your inner thighs and glutes at the top.",
    form_cues: ["Maintain an upright torso and proud chest throughout", "Ensure knees track outward over your toes without caving in", "Drive through your heels and squeeze inner thighs and glutes at the top"]
  },
  {
    id: "home-int-dumbbell-calf-raise",
    name: "Dumbbell Calf Raise",
    muscle_id: "calves",
    muscle_group: "calves",
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 2",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-standing-calf-raise.mp4",
    videoUrl: "/video/db-standing-calf-raise.mp4",
    instructions: "Stand tall with feet hip-width holding dumbbells at your sides. Press through the balls of your feet to raise your heels as high as possible. Pause and peak squeeze your calves for 1 second, then lower slowly.",
    form_cues: ["Rise straight up without leaning forward", "Hold the peak contraction for 1 full second", "Lower heels under control to full floor contact"]
  },
  {
    id: "home-int-crunches",
    name: "Crunches",
    muscle_id: "abs",
    muscle_group: "core",
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 2",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/crunches.mp4",
    videoUrl: "/video/crunches.mp4",
    instructions: "Lie on your back with knees bent and feet flat on the floor. Place your fingertips lightly behind your ears or head. Flex your abdominal muscles to raise your shoulder blades off the floor, exhale at the apex, then lower under control.",
    form_cues: ["Do not yank your neck or pull with your hands", "Focus on shortening the distance between ribs and hips", "Keep movement slow and deliberate"]
  },
  {
    id: "home-int-reverse-crunch",
    name: "Reverse Crunch",
    muscle_id: "abs",
    muscle_group: "core",
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 2",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/reverse-crunches.mp4",
    videoUrl: "/video/reverse-crunches.mp4",
    instructions: "Lie flat on your back with arms at your sides and legs bent at 90 degrees. Contract your lower abs to curl your hips up off the floor toward your chest. Pause briefly and lower hips slowly.",
    form_cues: ["Initiate movement strictly with lower abdominals", "Avoid using momentum or swinging your legs", "Control the lowering phase without slamming hips down"]
  },
  {
    id: "home-int-plank",
    name: "Plank",
    muscle_id: "abs",
    muscle_group: "core",
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 2",
    sets: 3,
    reps: "30–45 sec",
    video: "/video/plank.mp4",
    videoUrl: "/video/plank.mp4",
    instructions: "Place forearms on the floor with elbows directly under shoulders. Extend your legs straight back onto your toes. Maintain a rigid straight line from your head to your heels while bracing your core.",
    form_cues: ["Squeeze glutes and abdominals as hard as possible", "Do not let lower back sag or hips hike into the air", "Keep neck neutral with gaze directed at the floor"]
  },

  // Day 3 – Back + Biceps
  {
    id: "home-int-bent-over-dumbbell-row",
    name: "Bent-Over Dumbbell Row",
    muscle_id: "lats",
    muscle_group: "back",
    secondary_muscles: ["traps", "biceps"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 3",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-bent-over-row.mp4",
    videoUrl: "/video/db-bent-over-row.mp4",
    instructions: "Stand with feet shoulder-width, hinge at your hips until torso is roughly 45 degrees to the floor. Hold dumbbells with arms extended downward. Row the dumbbells toward your lower ribs, squeezing shoulder blades together.",
    form_cues: ["Keep spine flat and core braced throughout", "Pull elbows straight back toward your hips", "Pause and contract back muscles hard at peak elevation"]
  },
  {
    id: "home-int-single-arm-dumbbell-row",
    name: "Single-Arm Dumbbell Row",
    muscle_id: "lats",
    muscle_group: "back",
    secondary_muscles: ["biceps"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 3",
    sets: 3,
    reps: "8–12 each side",
    video: "/video/db-one-arm-row.mp4",
    videoUrl: "/video/db-one-arm-row.mp4",
    instructions: "Support one hand and knee on a sturdy chair or bench, torso flat and parallel to floor. Hold a dumbbell in opposite hand. Pull dumbbell upward toward your hip crease, squeezing your lat at top, then lower smoothly.",
    form_cues: ["Keep torso stationary without rotating shoulders", "Drive your elbow up and back towards your pocket", "Get a full lat stretch at bottom extension"]
  },
  {
    id: "home-int-dumbbell-rear-delt-fly",
    name: "Dumbbell Rear Delt Fly",
    muscle_id: "rear delts",
    muscle_group: "shoulders",
    secondary_muscles: ["traps", "upper back"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 3",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-rear-delt-fly.mp4",
    videoUrl: "/video/db-rear-delt-fly.mp4",
    instructions: "Hinge forward at the hips with a flat back and a slight bend in your knees. Holding light dumbbells with elbows slightly bent, raise your arms out to the sides in a wide arc until elbows align with shoulders. Squeeze your rear deltoids at peak contraction and lower slowly.",
    form_cues: ["Lead the movement with elbows pulling wide", "Do not shrug shoulders up toward your ears", "Focus strictly on rear deltoids and rhomboid contraction"]
  },
  {
    id: "home-int-dumbbell-shrugs",
    name: "Dumbbell Shrugs",
    muscle_id: "upper traps",
    muscle_group: "back",
    secondary_muscles: ["neck", "forearms"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 3",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/db-shrugs.mp4",
    videoUrl: "/video/db-shrugs.mp4",
    instructions: "Stand tall holding a pair of dumbbells at your sides with arms straight. Elevate your shoulders straight upward toward your ears in a shrugging motion. Squeeze your upper traps firmly at the peak for a full second, then lower under control.",
    form_cues: ["Shrug straight upward without rolling shoulders forward or backward", "Hold the peak contraction at the top for a full second", "Keep arms straight throughout the entire repetition"]
  },
  {
    id: "home-int-dumbbell-biceps-curl",
    name: "Dumbbell Biceps Curl",
    muscle_id: "biceps",
    muscle_group: "arms",
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 3",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/dumbbell-curl.mp4",
    videoUrl: "/video/dumbbell-curl.mp4",
    instructions: "Stand tall with dumbbells hanging at your sides. Curl the dumbbells upward while supinating your forearms so palms face your shoulders at top. Squeeze biceps hard for 1 second, then lower under strict control.",
    form_cues: ["Pin your elbows against your ribs throughout the curl", "Supinate wrists fully at peak height", "Resist the descent over 2-3 seconds"]
  },
  {
    id: "home-int-dumbbell-hammer-curl",
    name: "Dumbbell Hammer Curl",
    muscle_id: "biceps",
    muscle_group: "arms",
    secondary_muscles: ["forearms"],
    equipment: ["dumbbell"],
    level: "intermediate",
    location: "home",
    routine_type: "home_dumbbell_intermediate",
    day: "Day 3",
    sets: 3,
    reps: "8–12 reps",
    video: "/video/hammer-curl.mp4",
    videoUrl: "/video/hammer-curl.mp4",
    instructions: "Stand upright holding dumbbells with a neutral grip (palms facing each other). Keeping upper arms locked at your sides, curl the dumbbells upward to shoulder height. Squeeze brachialis and forearms, then lower smoothly.",
    form_cues: ["Maintain strict neutral palm orientation throughout", "Keep elbows stationary without swinging forward", "Control the eccentric descent for maximum forearm overload"]
  }
,
  // ==========================================
  // 6. At Home + Intermediate (Bodyweight) [12 EXERCISES]
  // ==========================================
  {
    id: "home-int-bw-standard-push-up",
    name: "Standard Push-up",
    muscle_id: "chest",
    muscle_group: "chest",
    secondary_muscles: ["triceps", "shoulders"],
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/standard-push-up.mp4",
    videoUrl: "/video/standard-push-up.mp4",
    instructions: "Set up in a standard high plank with hands slightly wider than shoulder-width and body forming a straight line. Lower chest until it nearly touches the floor, keep elbows at 45 degrees, and press forcefully back up to full extension.",
    form_cues: ["Maintain rigid straight line from head to heels", "Brace core and squeeze glutes", "Lower until chest is an inch off the floor"]
  },
  {
    id: "home-int-bw-pike-push-up",
    name: "Pike Push-up",
    muscle_id: "shoulders",
    muscle_group: "shoulders",
    secondary_muscles: ["triceps"],
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/pike-push-up.mp4",
    videoUrl: "/video/pike-push-up.mp4",
    instructions: "Start in a push-up position, then walk your feet forward and hike hips high into an inverted V (pike) position. Lower the crown of your head diagonally forward toward the floor between your hands, then press back through your shoulders.",
    form_cues: ["Keep hips high and back flat", "Lower head forward of hands in a tripod shape", "Drive up through palms targeting front delts"]
  },
  {
    id: "home-int-bw-close-grip-push-up",
    name: "Close-Grip Push-up",
    muscle_id: "triceps",
    muscle_group: "arms",
    secondary_muscles: ["chest", "shoulders"],
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/close-grip-push-up.mp4",
    videoUrl: "/video/close-grip-push-up.mp4",
    instructions: "Start in a high plank position with your hands placed inside shoulder-width, thumbs and index fingers close together. Keep your elbows tucked tight against your ribs as you lower your chest towards the floor, then push forcefully back up through the palms focusing on tricep extension.",
    form_cues: ["Keep elbows tucked tight against torso, not flared out", "Brace core and glutes to keep hips level", "Push through palms to full elbow extension"]
  },
  {
    id: "home-int-bw-bodyweight-squat",
    name: "Bodyweight Squat",
    muscle_id: "quads",
    muscle_group: "legs",
    secondary_muscles: ["glutes"],
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/bw-squat.mp4",
    videoUrl: "/video/bw-squat.mp4",
    instructions: "Stand tall with feet shoulder-width apart, arms extended forward for balance. Hinge back at your hips and bend your knees to squat down until your thighs are parallel to the ground. Drive through your heels to return to standing.",
    form_cues: ["Keep chest proud and spine neutral", "Track knees in line with your toes", "Push through midfoot and squeeze glutes at the top"]
  },
  {
    id: "home-int-bw-sumo-squat",
    name: "Sumo Squat",
    muscle_id: "inner thighs",
    muscle_group: "legs",
    secondary_muscles: ["glutes", "hamstrings"],
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/sumo-squat.mp4",
    videoUrl: "/video/sumo-squat.mp4",
    instructions: "Stand with feet wider than shoulder-width apart, toes turned outward at roughly 45 degrees. Hinge back at your hips and bend your knees to squat downward until your thighs are parallel to the floor, keeping your torso upright. Drive firmly through your heels to return to standing, squeezing your inner thighs and glutes at the top.",
    form_cues: ["Maintain an upright torso and proud chest throughout", "Ensure knees track outward over your toes without caving in", "Drive through your heels and squeeze inner thighs and glutes at the top"]
  },
  {
    id: "home-int-bw-standing-calf-raise",
    name: "Standing Calf Raise",
    muscle_id: "calves",
    muscle_group: "calves",
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/bw-standing-calf-raise.mp4",
    videoUrl: "/video/bw-standing-calf-raise.mp4",
    instructions: "Stand upright with feet hip-width apart on a flat surface. Press evenly through the balls of your feet to raise your heels as high as possible. Pause and peak squeeze your calves for 1 full second, then lower slowly.",
    form_cues: ["Rise straight up without leaning forward", "Hold the peak contraction for 1 full second", "Lower heels down under control"]
  },
  {
    id: "home-int-bw-crunches",
    name: "Crunches",
    muscle_id: "abs",
    muscle_group: "core",
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/crunches.mp4",
    videoUrl: "/video/crunches.mp4",
    instructions: "Lie on your back with knees bent and feet flat on the mat. Place your fingertips lightly behind your ears or head. Flex your abdominal muscles to raise your shoulder blades off the floor, exhale at the apex, then lower under control.",
    form_cues: ["Do not yank your neck or pull with your hands", "Focus on shortening the distance between ribs and hips", "Keep movement slow and deliberate"]
  },
  {
    id: "home-int-bw-reverse-crunches",
    name: "Reverse Crunches",
    muscle_id: "abs",
    muscle_group: "core",
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/reverse-crunches.mp4",
    videoUrl: "/video/reverse-crunches.mp4",
    instructions: "Lie flat on your back with hands pressed into the floor beside you and knees bent at 90 degrees. Contract your lower abdominals to curl your pelvis off the floor, bringing knees toward your chest. Lower slowly without arching your lower back.",
    form_cues: ["Initiate movement strictly with lower abs", "Avoid swinging legs or using momentum", "Control the descent back to starting position"]
  },
  {
    id: "home-int-bw-plank",
    name: "Plank",
    muscle_id: "abs",
    muscle_group: "core",
    secondary_muscles: ["shoulders", "glutes"],
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "60 seconds",
    rest: "60-90 seconds",
    video: "/video/plank.mp4",
    videoUrl: "/video/plank.mp4",
    instructions: "Place forearms on the ground with elbows aligned directly under shoulders. Extend legs straight back with toes tucked. Engage your core, glutes, and quadriceps to form a rigid, flat line from the crown of your head down to your heels. Hold steadily for 60 seconds.",
    form_cues: ["Keep hips level with shoulders — do not let hips sag or pike up", "Actively press forearms into floor to dome upper back slightly", "Maintain steady abdominal breathing throughout the hold"]
  },
  {
    id: "home-int-bw-hollow-body-hold",
    name: "Hollow Body Hold",
    muscle_id: "abs",
    muscle_group: "core",
    secondary_muscles: ["lowerback"],
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "45–60 seconds",
    rest: "60-90 seconds",
    video: "/video/hollow-body-hold.mp4",
    videoUrl: "/video/hollow-body-hold.mp4",
    instructions: "Lie flat on your back with arms extended overhead and legs straight. Press your lower back completely flat against the mat with no gap. Lift your shoulder blades and legs 2–3 inches off the ground, pointing toes forward to create a shallow banana shape. Hold for 45–60 seconds.",
    form_cues: ["Ensure lower back is firmly glued to the floor with zero arch", "Brace your deep transverse abdominis throughout the hold", "Breathe smoothly while keeping toes and fingers actively pointed"]
  },
  {
    id: "home-int-bw-glute-bridge",
    name: "Glute Bridge",
    muscle_id: "glutes",
    muscle_group: "glutes",
    secondary_muscles: ["hamstrings"],
    equipment: ["bodyweight"],
    level: "intermediate",
    location: "home",
    routine_type: "home_bodyweight_intermediate",
    sets: 3,
    reps: "8–12 reps",
    rest: "60-90 seconds",
    video: "/video/glute-bridge.mp4",
    videoUrl: "/video/glute-bridge.mp4",
    instructions: "Lie on your back with knees bent and feet flat hip-width apart. Drive through your heels to lift your hips toward the ceiling until knees, hips, and shoulders form a straight line. Squeeze glutes firmly at top, then lower smoothly.",
    form_cues: ["Drive directly through heels", "Squeeze glutes at peak height without hyperextending lumbar spine", "Lower under full muscular control"]
  },


  // Additional Form Check & standard exercises
  { id: "barbell-deadlift", name: "Barbell deadlift", muscle_group: "back", equipment: ["barbell"], level: "intermediate",
    instructions: "Bar over mid-foot. Hinge down, grip the bar, and stand up by driving the floor away.",
    form_cues: ["Keep the bar close to your legs", "Keep your back flat", "Lock out with hips and knees together"] },
  { id: "glute-bridge", name: "Glute bridge", muscle_group: "glutes", equipment: ["bodyweight"], level: "beginner",
    instructions: "Lie on your back, knees bent, feet flat. Push through your heels to lift your hips, then lower slowly.",
    form_cues: ["Squeeze the glutes at the top", "Do not arch your lower back", "Ribs stay down"] },
  { id: "goblet-squat", name: "Dumbbell goblet squat", muscle_group: "legs", equipment: ["dumbbell"], level: "beginner",
    instructions: "Hold one dumbbell at your chest. Squat down between your legs, then stand up.",
    form_cues: ["Keep the weight close to your chest", "Keep your heels on the floor", "Chest stays up"] },
  { id: "high-row", name: "Machine High Row", muscle_group: "back", equipment: ["gym_machines"], level: "beginner",
    instructions: "Sit facing machine with chest on pad. Pull handles down and back toward your ribs, squeezing upper back and lats.",
    form_cues: ["Chest stays glued to pad", "Drive elbows down and back", "Control the weight on return"] },
  { id: "rope-pressdown", name: "Cable Rope Tricep Pressdown", muscle_group: "arms", equipment: ["gym_machines"], level: "beginner",
    instructions: "Stand facing cable pulley with rope attachment. Push rope down, flaring ends apart at bottom, lock triceps, and return to 90 degrees.",
    form_cues: ["Pin elbows against ribcage", "Spread rope ends apart at bottom", "Keep upper arms motionless"] },
  { id: "adductor", name: "Adductor Machine", muscle_group: "legs", equipment: ["gym_machines"], level: "beginner",
    instructions: "Sit firmly in the machine with pads against inner thighs. Squeeze legs together smoothly, pause, and return with control.",
    form_cues: ["Keep back flat against pad", "Avoid swinging or momentum", "Control the return phase"] },
  { id: "plank", name: "Plank", muscle_group: "core", equipment: ["bodyweight"], level: "beginner",
    instructions: "Forearms and toes on the floor, body in one straight line. Hold the position.",
    form_cues: ["Do not let your hips sag", "Brace your stomach", "Breathe steadily"] },
  { id: "face-pull", name: "Cable Face Pull", muscle_group: "shoulders", equipment: ["gym_machines"], level: "beginner",
    instructions: "Attach rope to high pulley. Pull rope toward your face while rotating hands back and out, squeezing rear delts and upper back.",
    form_cues: ["Pull rope toward eyes/forehead", "Separate hands at the back", "Keep elbows high"] },
  { id: "lat-pulldown", name: "Lat pulldown", muscle_group: "back", equipment: ["gym_machines"], level: "beginner",
    instructions: "Sit with thighs under the pads. Pull the bar down to your upper chest.",
    form_cues: ["Lean back slightly, do not swing", "Pull the elbows down", "Control the bar on the way up"] },
  { id: "bench-press", name: "Barbell bench press", muscle_group: "chest", equipment: ["barbell"], level: "intermediate",
    instructions: "Lie on the bench, lower the bar to mid-chest, then press up.",
    form_cues: ["Feet flat on the floor", "Shoulder blades pulled back", "Bar path goes slightly toward the face"] },
  { id: "dumbbell-row", name: "Dumbbell row", muscle_group: "back", equipment: ["dumbbell"], level: "beginner",
    instructions: "Hinge forward with one hand and knee on a bench. Pull the dumbbell toward your hip.",
    form_cues: ["Keep your back flat", "Pull the elbow back, not out", "Pause briefly at the top"] },
  { id: "low-row", name: "Machine Low Row", muscle_group: "back", equipment: ["gym_machines"], level: "beginner",
    instructions: "Sit with chest against pad. Grip handles and pull back toward your belly button, retracting shoulder blades.",
    form_cues: ["Pull through elbows", "Squeeze shoulder blades together", "Avoid jerking with lower back"] },
];

export const NAHID_FITNESS_EXERCISES = EXERCISES.map((e) => ({
  rest: "60-90 seconds",
  ...e,
}));

const workoutsKey = () => "mock_workouts_" + currentEmail();
const weightsKey = () => "mock_weights_" + currentEmail();
const LOWER_MUSCLES = new Set(["legs", "glutes", "calves", "hamstrings", "quads"]);

function localDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Live personalized recommendations driven by Profile, Workout Log, Progress, and Daily Meal data.
export function buildRecommendations(profile, plan, workouts = [], weights = [], nutrition7Days = null) {
  const items = [];
  if (!profile || !plan) return { summary: "", items: [] };

  const goalText = {
    lose: "lose weight",
    maintain: "maintain your weight",
    gain: "gain muscle and weight",
  }[profile.goal] || "improve your fitness";

  const proteinText = plan.protein_min_g === plan.protein_max_g
    ? `${plan.protein_min_g} g`
    : `${plan.protein_min_g} to ${plan.protein_max_g} g`;

  const equipmentList = Array.isArray(profile.equipment) && profile.equipment.length > 0
    ? profile.equipment
    : ["bodyweight"];

  const summary =
    `You want to ${goalText} as a ${profile.fitness_level || "beginner"} training ${profile.days_per_week} day(s)/week ` +
    `${profile.location === "gym" ? "at a gym" : "at home"}. ` +
    `Your BMI is ${plan.bmi} (${plan.bmi_category}), so your daily targets are ${plan.daily_calorie_target} kcal ` +
    `and ${proteinText} of protein.`;

  // 1. Daily Meal calorie & protein tips
  const days7 = Array.isArray(nutrition7Days) ? nutrition7Days : getLast7DaysNutrition(localDateStr(0));
  const todayMeal = days7[days7.length - 1] || { calories: 0, protein: 0 };
  items.push(...buildDailyMealTips(todayMeal, days7, plan, profile));

  // 2. Profile injury / limitation adaptations
  const detected = detectInjuries(profile.limitations);
  if (detected.length > 0) {
    const injuryNames = detected.map((i) => i.label).join(", ");
    const hasShoulder = detected.some((i) => i.key === "shoulder");
    const detail = hasShoulder
      ? "You recorded a shoulder injury. Avoid push-ups, dumbbell shoulder presses, and barbell bench presses as they strain the rotator cuff and shoulder joint. Focus on lower body (squats, leg press) and core movements (glute bridges) until cleared by a doctor."
      : `You recorded: "${profile.limitations}". Exercises placing high mechanical stress on your ${injuryNames} are flagged in the Exercise Library with safer alternatives.`;
    items.push({
      id: "injury-adaptation",
      category: "workout",
      title: `Exercise adaptations for your ${injuryNames} injury`,
      detail,
      reason: `Your profile indicates physical limitations: "${profile.limitations}".`,
    });
  }

  // 3. Workout Log consistency (distinct local training days over the last 7 days)
  const cutoffStr = localDateStr(-6);
  const recentLogs = workouts.filter((w) => w.date >= cutoffStr);
  const recentDays = new Set(recentLogs.map((w) => w.date)).size;
  const plannedDays = Number(profile.days_per_week) || 3;

  if (workouts.length === 0) {
    items.push({
      id: "start-logging",
      category: "workout",
      title: "Log your first workout session",
      detail: `Aim for ${plannedDays} training day(s) this week and record your sets and reps in Workout log so tips adapt to your progress.`,
      reason: "No workout sessions have been logged yet.",
    });
  } else if (recentDays < plannedDays) {
    const remaining = plannedDays - recentDays;
    items.push({
      id: "more-sessions",
      category: "workout",
      title: `Schedule ${remaining} more training day(s) this week`,
      detail: `You trained on ${recentDays} distinct day(s) in the last 7 days compared to your ${plannedDays}-day target. Even a short 30-minute session keeps momentum alive.`,
      reason: `Profile target is ${plannedDays} day(s)/week; ${recentDays} logged recently.`,
    });
  } else {
    const totalVolume = recentLogs.reduce((sum, w) => sum + (Number(w.sets) || 0) * (Number(w.reps) || 0) * (Number(w.weight_kg) || 0), 0);
    items.push({
      id: "on-track",
      category: "workout",
      title: "You are hitting your weekly training frequency",
      detail: `Great consistency (${recentDays}/${plannedDays} days in the last 7 days, ${Math.round(totalVolume)} kg total volume). When you complete all target reps cleanly, increase weight by 1–2.5 kg or add 1–2 reps.`,
      reason: `Logged ${recentDays} training day(s) over the past 7 days.`,
    });
  }

  // 4. Upper vs Lower body balance from Workout Log
  if (workouts.length > 0) {
    const byId = new Map(EXERCISES.map((ex) => [ex.id, ex]));
    const isLower = (w) => {
      const ex = byId.get(w.exercise_id);
      if (ex?.body_part) return ex.body_part === "lower";
      return LOWER_MUSCLES.has((ex?.muscle_group || "").toLowerCase());
    };
    const lowerCount = workouts.filter(isLower).length;
    const upperCount = workouts.length - lowerCount;

    if (upperCount > 0 && lowerCount === 0) {
      const legOptions = equipmentList.includes("gym_machines")
        ? "Leg Press, Seated Leg Curl, or V. Squat"
        : equipmentList.includes("dumbbell")
          ? "Dumbbell Goblet Squat and Dumbbell Romanian Deadlift"
          : "Bodyweight Squat and Glute Bridge";
      items.push({
        id: "balance-lower",
        category: "workout",
        title: "Add Lower Body exercises for balanced progress",
        detail: `All ${upperCount} of your logged entries so far are Upper Body. Try adding ${legOptions} to build leg strength and burn more calories.`,
        reason: `Workout log shows ${upperCount} Upper Body vs 0 Lower Body entries.`,
      });
    } else if (lowerCount > 0 && upperCount === 0) {
      const upperOptions = equipmentList.includes("gym_machines")
        ? "Machine Chest Press, Seated Cable Row, or Tricep Pressdown"
        : equipmentList.includes("dumbbell")
          ? "Dumbbell Floor Press, Dumbbell Shoulder Press, and Bent-Over Dumbbell Row"
          : "Push-up and Plank";
      items.push({
        id: "balance-upper",
        category: "workout",
        title: "Add Upper Body exercises for balanced progress",
        detail: `All ${lowerCount} of your logged entries so far are Lower Body. Include ${upperOptions} to develop upper-body strength and posture.`,
        reason: `Workout log shows 0 Upper Body vs ${lowerCount} Lower Body entries.`,
      });
    } else if (upperCount >= lowerCount * 3 && upperCount >= 3) {
      items.push({
        id: "more-lower",
        category: "workout",
        title: "Increase Lower Body volume slightly",
        detail: `Your logs lean heavily toward Upper Body (${upperCount} vs ${lowerCount}). Aim for at least one dedicated Lower Body day each week.`,
        reason: "Balanced upper/lower training lowers injury risk and improves overall conditioning.",
      });
    } else {
      items.push({
        id: "balanced-split",
        category: "workout",
        title: "Good Upper & Lower body training balance",
        detail: `You have logged ${upperCount} Upper Body and ${lowerCount} Lower Body entries. Keep alternating push, pull, and leg movements across the week.`,
        reason: "Based on your logged exercise distribution in Workout log.",
      });
    }
  }

  // 5. Progress weight trend & Profile weight sync
  const sortedWeights = [...weights].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (sortedWeights.length >= 2) {
    const firstKg = sortedWeights[0].weight_kg;
    const latestKg = sortedWeights[sortedWeights.length - 1].weight_kg;
    const change = latestKg - firstKg;
    const dir = change > 0 ? "up" : change < 0 ? "down" : "unchanged";
    const fits =
      (profile.goal === "lose" && change <= -0.2) ||
      (profile.goal === "gain" && change >= 0.2) ||
      (profile.goal === "maintain" && Math.abs(change) <= 1.0);

    let advice = "";
    if (fits) {
      advice = ` Stay consistent with ${plan.daily_calorie_target} kcal and ${proteinText} protein per day.`;
    } else if (profile.goal === "lose") {
      advice = ` Aim for steady portion control around ${plan.daily_calorie_target} kcal in Daily Meal, prioritize ${proteinText} protein to stay full, and add daily walking steps.`;
    } else if (profile.goal === "gain") {
      advice = ` Try adding a protein-rich snack or extra carbs in Daily Meal to consistently hit ${plan.daily_calorie_target} kcal and fuel recovery.`;
    } else {
      advice = ` Adjust daily intake slightly closer to ${plan.tdee} kcal if the shift continues over the next 2 weeks.`;
    }

    items.push({
      id: "weight-trend",
      category: "nutrition",
      title: fits ? "Your weight trend matches your goal" : "Weight trend needs a small nutrition adjustment",
      detail: `Your weight moved ${dir} ${Math.abs(change).toFixed(1)} kg (from ${firstKg} kg to ${latestKg} kg).${advice}`,
      reason: `Goal is "${goalText}" and ${sortedWeights.length} weight entries are logged in Progress.`,
    });

    if (Math.abs(latestKg - Number(profile.weight)) >= 2) {
      items.push({
        id: "sync-profile-weight",
        category: "general",
        title: "Update your weight in Profile",
        detail: `Your latest logged weight (${latestKg} kg) differs from your saved profile weight (${profile.weight} kg). Updating your profile recalculates accurate calorie and protein targets.`,
        reason: "Nutrition targets depend on your current body weight.",
      });
    }
  } else {
    items.push({
      id: "log-weight",
      category: "nutrition",
      title: "Log your body weight weekly in Progress",
      detail: `You currently have ${sortedWeights.length} weight entry. Log 2+ morning weigh-ins over the next couple of weeks to verify whether ${plan.daily_calorie_target} kcal is working for your "${goalText}" goal.`,
      reason: "At least 2 weight entries are needed to measure a trend.",
    });
  }

  // 6. Equipment & experience-tailored safe exercise picks from Profile
  const canDo = (ex) => (ex.equipment || []).every((eq) => eq === "bodyweight" || equipmentList.includes(eq));
  const suitable = EXERCISES.filter(canDo)
    .filter((ex) => profile.fitness_level !== "beginner" || ex.level === "beginner")
    .filter((ex) => !getExerciseContraindication(ex.id, detected).isContraindicated);
  const equipSpecific = suitable.filter((ex) =>
    (ex.equipment || []).some((eq) => eq !== "bodyweight" && equipmentList.includes(eq))
  );
  const uniqueNames = [];
  for (const ex of (equipSpecific.length >= 3 ? equipSpecific : suitable)) {
    if (!uniqueNames.includes(ex.name)) uniqueNames.push(ex.name);
    if (uniqueNames.length === 3) break;
  }
  if (uniqueNames.length > 0) {
    items.push({
      id: "equipment-picks",
      category: "general",
      title: `Recommended moves for your ${profile.location === "gym" ? "gym" : "home"} setup`,
      detail: `Based on your ${profile.fitness_level || "beginner"} level and selected equipment, focus on mastering ${uniqueNames.join(", ")} with 3 sets of ${profile.goal === "lose" ? "12–15" : "8–12"} controlled reps.`,
      reason: `Matched to your profile equipment (${equipmentList.join(", ")}) and fitness level.`,
    });
  }

  // 7. Limitations safety & Form Check guidance
  const lim = (profile.limitations || "").trim();
  if (lim) {
    const lowerLim = lim.toLowerCase();
    let safetyHint = "Warm up gently for 5–10 minutes and stop any movement that triggers sharp pain.";
    if (lowerLim.includes("knee")) {
      safetyHint = "Keep knees tracking over your toes during squats/leg press, control the lowering depth, and prioritize pain-free ranges.";
    } else if (lowerLim.includes("back")) {
      safetyHint = "Brace your core tightly, keep a neutral spine on rows and hinges, and avoid rounding under load.";
    } else if (lowerLim.includes("shoulder")) {
      safetyHint = "Tuck elbows slightly (~45°) on presses, keep shoulder blades stable, and avoid pushing through impingement.";
    }
    items.push({
      id: "limitation-safety",
      category: "form",
      title: `Train safely around: ${lim}`,
      detail: safetyHint,
      reason: "Adapted to the physical limitations listed in your Profile.",
    });
  }

  items.push({
    id: "form-check",
    category: "form",
    title: "Check your form on key compound lifts",
    detail: "Upload a photo in Form check for squats, presses, or rows to verify joint alignment and reduce injury risk.",
    reason: "Clean technique makes every rep safer and more effective.",
  });

  return { summary, items };
}


export const api = {
  async getExercises() {
    await wait(150);
    return EXERCISES.map((e) => ({
      rest: e.rest || "60-90 seconds",
      ...e,
    }));
  },
  // Demo only: the photo is NOT analysed. The result is a fixed sample so the page can be tested.
  async checkForm(form) {
    await wait(900);
    const id = form.get("exercise_id");
    const ex = EXERCISES.find((e) => e.id === id);
    if (!ex) throw new Error("Choose an exercise first.");
    return {
      demo: true,
      exercise_id: ex.id,
      exercise_name: ex.name,
      score: 68,
      good_points: ["Torso stays steady through the movement"],
      issues: [
        { body_part: "Knees", message: "Knees move inward at the bottom. Push them out in line with your toes." },
        { body_part: "Back", message: "Lower back rounds slightly. Brace your core before each rep." },
      ],
    };
  },
  async listWorkouts() {
    await wait(150);
    return read(workoutsKey(), []);
  },
  async addWorkout(d) {
    await wait();
    const ex = EXERCISES.find((e) => e.id === d.exercise_id);
    const entry = {
      id: String(Date.now()) + Math.floor(Math.random() * 1000),
      date: d.date,
      exercise_id: d.exercise_id,
      exercise_name: ex ? ex.name : d.exercise_id,
      sets: Number(d.sets),
      reps: Number(d.reps),
      weight_kg: Number(d.weight_kg),
      notes: d.notes || "",
    };
    write(workoutsKey(), [entry, ...read(workoutsKey(), [])]);
    return entry;
  },
  async deleteWorkout(id) {
    await wait(150);
    write(workoutsKey(), read(workoutsKey(), []).filter((w) => w.id !== id));
    return null;
  },

  async listWeights() {
    await wait(150);
    return read(weightsKey(), []);
  },
  async addWeight(d) {
    await wait();
    const entry = { id: String(Date.now()) + Math.floor(Math.random() * 1000), date: d.date, weight_kg: Number(d.weight_kg) };
    write(weightsKey(), [entry, ...read(weightsKey(), [])]);
    return entry;
  },
  async deleteWeight(id) {
    await wait(150);
    write(weightsKey(), read(weightsKey(), []).filter((w) => w.id !== id));
    return null;
  },
  async getRecommendations() {
    await wait(300);
    const profile = read("mock_profile_" + currentEmail(), null);
    if (!profile) return null;
    const days7 = getLast7DaysNutrition(localDateStr(0));
    return {
      demo: true,
      ...buildRecommendations(profile, computePlan(profile), read(workoutsKey(), []), read(weightsKey(), []), days7),
    };
  },

  async register({ name, email, password }) {
    await wait();
    const users = read("mock_users", {});
    const key = email.toLowerCase();
    if (users[key]) throw new Error("An account with this email already exists.");
    users[key] = { name, password };
    write("mock_users", users);
    return { access_token: "mock:" + key, token_type: "bearer", user: { name, email: key } };
  },
  async login({ email, password }) {
    await wait();
    const key = email.toLowerCase();
    const u = read("mock_users", {})[key];
    if (!u || u.password !== password) throw new Error("Invalid email or password.");
    return { access_token: "mock:" + key, token_type: "bearer", user: { name: u.name, email: key } };
  },
  async getProfile() {
    await wait(150);
    return read("mock_profile_" + currentEmail(), null);
  },
  async saveProfile(data) {
    await wait();
    write("mock_profile_" + currentEmail(), data);
    return data;
  },
  async getNutritionPlan() {
    await wait(150);
    const p = read("mock_profile_" + currentEmail(), null);
    return p ? computePlan(p) : null;
  },
};

// ==========================================
// ESTIMATED WORKOUT DURATIONS
// Calculated realistically based on sets, ~45-60s work,
// 60-90s rest times, and 1-2m exercise transitions.
// ==========================================
export const ROUTINE_DURATIONS = {
  gym_beginner: "About 45–55 min",
  home_bodyweight_beginner: "About 25–35 min",
  home_dumbbell_beginner: "About 25–30 min",
  home_bodyweight_intermediate: "About 55–65 min",
  home_dumbbell_intermediate: {
    "Day 1": "About 40–50 min",
    "Day 2": "About 40–50 min",
    "Day 3": "About 35–45 min",
  },
  gym_intermediate_split: {
    "Day 1": "About 50–60 min",
    "Day 2": "About 45–55 min",
    "Day 3": "About 55–65 min",
  },
};

