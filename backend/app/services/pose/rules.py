"""Exercise threshold loading, side selection, and form scoring rules."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Sequence

from .angles import LANDMARK_INDICES, joint_angle

BACKEND_DIR = Path(__file__).resolve().parents[3]
DEFAULT_THRESHOLDS_PATH = BACKEND_DIR / "data" / "thresholds.json"

# PLACEHOLDER constants, to be confirmed by the trainer.
VISIBILITY_THRESHOLD = 0.5
PENALTY_PER_ISSUE = 15
DISCLAIMER_TEXT = "General guidance from one photo, not medical advice."


class InsufficientVisibilityError(Exception):
    """Raised when every configured joint check lacks required landmark visibility."""


class UnsupportedExerciseError(Exception):
    """Raised when no threshold rules exist for the requested exercise."""


def load_thresholds(path: Path | str | None = None) -> dict[str, Any]:
    """Load form-check angle thresholds from JSON."""
    target = Path(path) if path else DEFAULT_THRESHOLDS_PATH
    with target.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _landmark_visibility(landmark: Any) -> float:
    """Read landmark visibility safely, defaulting to 0.0 when missing."""
    if hasattr(landmark, "visibility"):
        val = landmark.visibility
        return float(val) if val is not None else 0.0
    if isinstance(landmark, dict):
        return float(landmark.get("visibility", 0.0) or 0.0)
    return 0.0


def _pick_side(world_landmarks: Sequence[Any], joint_names: list[str]) -> tuple[str, list[Any]]:
    """Select 'left' or 'right' based on higher summed visibility across the check's 3 joints."""
    left_lms = [world_landmarks[LANDMARK_INDICES["left"][name]] for name in joint_names]
    right_lms = [world_landmarks[LANDMARK_INDICES["right"][name]] for name in joint_names]
    left_vis = sum(_landmark_visibility(lm) for lm in left_lms)
    right_vis = sum(_landmark_visibility(lm) for lm in right_lms)
    if left_vis >= right_vis:
        return "left", left_lms
    return "right", right_lms


def _resolve_exercise_config(exercise_id: str, exercises: dict[str, Any]) -> dict[str, Any] | None:
    """Find specific exercise check config or map to the most similar biomechanical movement."""
    if exercise_id in exercises:
        return exercises[exercise_id]
    
    # Squats, leg presses, calf raises, leg curls
    if any(k in exercise_id for k in ["squat", "leg-press", "adductor", "leg-curl", "calf-raise"]):
        return exercises.get("bodyweight-squat")
    
    # Presses, push-ups, dips, flyes
    if any(k in exercise_id for k in ["press", "push", "dip", "fly"]):
        return exercises.get("push-up")

    # Curls, rows, pull-ups, pulldowns
    if any(k in exercise_id for k in ["curl", "row", "pull"]):
        return exercises.get("push-up")
    
    # Core, planks, stability
    return exercises.get("plank") or exercises.get("push-up")


def evaluate_pose(
    world_landmarks: Sequence[Any],
    exercise_id: str,
    exercise_name: str | None = None,
    thresholds: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Evaluate 3D world landmarks against exercise range rules and return the API payload."""
    cfg = thresholds if thresholds is not None else load_thresholds()
    exercises = cfg.get("exercises", {})
    ex_cfg = _resolve_exercise_config(exercise_id, exercises)
    if not ex_cfg:
        raise UnsupportedExerciseError(
            f"Form check is not configured for '{exercise_id}'. Supported exercises: {', '.join(exercises)}."
        )

    resolved_name = exercise_name or ex_cfg.get("name", exercise_id.replace("-", " ").title())
    visibility_min = float(cfg.get("visibility_threshold", VISIBILITY_THRESHOLD))
    penalty = int(cfg.get("penalty_per_issue", PENALTY_PER_ISSUE))

    good_points: list[str] = []
    issues: list[dict[str, str]] = []
    measurements: list[dict[str, Any]] = []
    skipped: list[dict[str, str]] = []

    checks = ex_cfg.get("checks", [])
    total_diff = 0.0
    closeness_scores = []

    # Orientation check: prevent horizontal exercises (push-up/plank) from passing upright exercises (curl/squat) and vice versa
    ex_key = (exercise_id or "").lower()
    is_horizontal_ex = any(k in ex_key for k in ("push-up", "push_up", "plank", "glute-bridge", "floor-press", "bench-press"))
    is_upright_ex = any(k in ex_key for k in ("curl", "squat", "deadlift", "shoulder-press", "side-raise", "lateral-raise", "calf-raise"))
    if (is_horizontal_ex or is_upright_ex) and len(world_landmarks) > 28:
        sh = world_landmarks[11] if _landmark_visibility(world_landmarks[11]) >= _landmark_visibility(world_landmarks[12]) else world_landmarks[12]
        ak = world_landmarks[27] if _landmark_visibility(world_landmarks[27]) >= _landmark_visibility(world_landmarks[28]) else world_landmarks[28]
        if _landmark_visibility(sh) >= 0.4 and _landmark_visibility(ak) >= 0.4:
            dy = abs(float(sh.y) - float(ak.y))
            dx = abs(float(sh.x) - float(ak.x))
            if is_upright_ex and dx > dy * 1.35:
                issues.append({"body_part": "Body Orientation", "message": "Wrong exercise posture: expected an upright/standing position, but your body is horizontal."})
                total_diff += 60.0
            elif is_horizontal_ex and dy > dx * 1.35:
                issues.append({"body_part": "Body Orientation", "message": "Wrong exercise posture: expected a horizontal/floor position, but your body is upright."})
                total_diff += 60.0
    for check in checks:
        joint_names = check["joints"]
        body_part = check["body_part"]
        side, selected_lms = _pick_side(world_landmarks, joint_names)

        # Never score a joint that is not clearly visible.
        if any(_landmark_visibility(lm) < visibility_min for lm in selected_lms):
            skipped.append({"body_part": body_part, "reason": "Could not see this joint clearly."})
            continue

        angle = joint_angle(selected_lms[0], selected_lms[1], selected_lms[2])
        if angle is None:
            skipped.append({"body_part": body_part, "reason": "Could not measure this joint angle."})
            continue

        low_bound, high_bound = check["range"]
        messages = check["messages"]
        if angle < low_bound:
            status = "low"
            total_diff += (low_bound - angle)
            issues.append({"body_part": body_part, "message": messages["low"]})
        elif angle > high_bound:
            status = "high"
            total_diff += (angle - high_bound)
            issues.append({"body_part": body_part, "message": messages["high"]})
        else:
            status = "ok"
            mid = (low_bound + high_bound) / 2.0
            half_width = max(1.0, (high_bound - low_bound) / 2.0)
            closeness = max(0.0, 1.0 - abs(angle - mid) / half_width)
            closeness_scores.append(closeness)
            good_points.append(messages["ok"])

        measurements.append(
            {
                "check_id": check["id"],
                "body_part": body_part,
                "angle_deg": round(angle, 1),
                "range": [low_bound, high_bound],
                "status": status,
                "side": side,
            }
        )

    if checks and len(skipped) == len(checks):
        raise InsufficientVisibilityError(
            "Could not see enough of your body to check your form. Try a clearer, full-body side photo."
        )

    if issues:
        score = max(15, min(48, 48 - round(total_diff * 0.6)))
    elif closeness_scores:
        avg_closeness = sum(closeness_scores) / len(closeness_scores)
        score = max(80, min(99, round(80 + 19 * avg_closeness)))
        if skipped:
            score = min(score, 65)
    else:
        score = 45
    return {
        "exercise_id": exercise_id,
        "exercise_name": resolved_name,
        "score": score,
        "good_points": good_points,
        "issues": issues,
        "measurements": measurements,
        "skipped": skipped,
        "disclaimer": DISCLAIMER_TEXT,
    }
