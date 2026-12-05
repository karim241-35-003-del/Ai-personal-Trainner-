import React from "react";

// Standard MediaPipe Pose connections (subset for clean full-body skeleton)
const POSE_CONNECTIONS = [
  [11, 12], // shoulders
  [11, 13], [13, 15], // left arm
  [12, 14], [14, 16], // right arm
  [11, 23], [12, 24], // torso sides
  [23, 24], // hips
  [23, 25], [25, 27], // left leg
  [24, 26], [26, 28], // right leg
];

// Map check_id / body_part + side to MediaPipe 2D landmark triplet (A, vertex B, C)
function getJointTriplet(measurement) {
  const id = (measurement.check_id || "").toLowerCase();
  const part = (measurement.body_part || "").toLowerCase();
  const isRight = measurement.side === "right";

  if (id.includes("elbow") || part.includes("elbow")) {
    return isRight ? [12, 14, 16] : [11, 13, 15];
  }
  if (id.includes("shoulder") || part.includes("shoulder")) {
    return isRight ? [24, 12, 14] : [23, 11, 13];
  }
  if (id.includes("knee") || part.includes("knee")) {
    return isRight ? [24, 26, 28] : [23, 25, 27];
  }
  return isRight ? [12, 24, 26] : [11, 23, 25];
}

function getJointIndex(measurement) {
  return getJointTriplet(measurement)[1];
}

// Build SVG sector + arc path for the interior angle at vertex B between BA and BC
function buildAngleArcPaths(ax, ay, bx, by, cx, cy, radius = 6.5) {
  const angA = Math.atan2(ay - by, ax - bx);
  const angC = Math.atan2(cy - by, cx - bx);
  let diff = angC - angA;
  while (diff <= -Math.PI) diff += 2 * Math.PI;
  while (diff > Math.PI) diff -= 2 * Math.PI;

  const sweepFlag = diff >= 0 ? 1 : 0;
  const x1 = bx + radius * Math.cos(angA);
  const y1 = by + radius * Math.sin(angA);
  const x2 = bx + radius * Math.cos(angA + diff);
  const y2 = by + radius * Math.sin(angA + diff);

  const arcPath = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 ${sweepFlag} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  const sectorPath = `M ${bx.toFixed(2)} ${by.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 ${sweepFlag} ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
  return { arcPath, sectorPath };
}

function statusColor(status) {
  if (status === "ok") return "#22c55e";
  if (status === "low" || status === "high") return "#ef4444";
  return "#38bdf8";
}

function statusLabel(status) {
  if (status === "ok") return "Good";
  if (status === "low") return "Too Low";
  if (status === "high") return "Too High";
  return status;
}

function TargetSkeletonSVG({ exerciseId, measurements = [] }) {
  const id = (exerciseId || "").toLowerCase();
  const isSquat = id.includes("squat") || id.includes("lunge") || id.includes("deadlift");
  const isPlank = id.includes("plank") || id.includes("push-up") || id.includes("push_up") || id.includes("bridge");

  return (
    <svg viewBox="0 0 260 180" className="pose-target-svg" role="img" aria-label="Target form with ideal body angles">
      <rect x="0" y="0" width="260" height="180" rx="10" fill="#0f172a" />
      <line x1="16" y1="156" x2="244" y2="156" stroke="#334155" strokeWidth="2" />

      {isSquat ? (
        <g>
          {/* Ideal Squat side profile */}
          <circle cx="145" cy="46" r="10" fill="#22c55e" />
          <line x1="142" y1="56" x2="112" y2="104" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" />
          <line x1="112" y1="104" x2="152" y2="112" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" />
          <line x1="152" y1="112" x2="140" y2="154" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" />
          <line x1="142" y1="64" x2="174" y2="76" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="112" cy="104" r="5" fill="#fff" />
          <circle cx="152" cy="112" r="5" fill="#fff" />
        </g>
      ) : isPlank ? (
        <g>
          {/* Ideal Push-up / Plank side profile */}
          <circle cx="206" cy="78" r="10" fill="#22c55e" />
          <line x1="196" y1="84" x2="128" y2="106" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" />
          <line x1="128" y1="106" x2="54" y2="132" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" />
          <line x1="186" y1="88" x2="188" y2="122" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <line x1="188" y1="122" x2="196" y2="154" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="188" cy="122" r="5" fill="#fff" />
          <circle cx="128" cy="106" r="5" fill="#fff" />
        </g>
      ) : (
        <g>
          {/* Ideal Upright / Curl / Press profile */}
          <circle cx="130" cy="34" r="10" fill="#22c55e" />
          <line x1="130" y1="44" x2="130" y2="102" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" />
          <line x1="130" y1="102" x2="122" y2="154" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" />
          <line x1="130" y1="54" x2="154" y2="86" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <line x1="154" y1="86" x2="176" y2="62" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="154" cy="86" r="5" fill="#fff" />
          <circle cx="130" cy="102" r="5" fill="#fff" />
        </g>
      )}

      {/* Target angle pills */}
      {measurements.slice(0, 3).map((m, idx) => (
        <g key={m.check_id || idx} transform={`translate(12, ${14 + idx * 24})`}>
          <rect x="0" y="0" width="128" height="19" rx="4" fill="rgba(15, 23, 42, 0.85)" stroke="#22c55e" strokeWidth="1" />
          <text x="6" y="13" fill="#e2e8f0" fontSize="9.5" fontWeight="700">
            {(m.body_part || m.check_id)}: {m.range[0]}°–{m.range[1]}°
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function PoseComparisonView({ preview, result }) {
  const landmarks = result?.landmarks_2d || [];
  const measurements = result?.measurements || [];
  const needsWork = measurements.filter((m) => m.status !== "ok");

  // Map landmark index -> status color for highlighted joints
  const jointStatusMap = new Map();
  for (const m of measurements) {
    jointStatusMap.set(getJointIndex(m), m);
  }

  return (
    <div className="pose-comparison-section">
      <h2 style={{ marginTop: 18, marginBottom: 10 }}>MediaPipe Body Angle Comparison</h2>
      <div className="pose-comparison-grid">
        {/* Graphical Output 1: Current Form with MediaPipe Skeleton & Angle Measurement */}
        <div className="pose-panel current-panel">
          <div className="pose-panel-header">
            <span className="pose-badge current">1. Current Form (Your Photo)</span>
            <span className="muted" style={{ fontSize: 12 }}>Real-time MediaPipe angles</span>
          </div>

          <div className="pose-canvas-wrap">
            {preview ? (
              <img src={preview} alt="Your uploaded posture" className="pose-photo-bg" />
            ) : (
              <div className="pose-photo-placeholder">No photo preview</div>
            )}

            {landmarks.length > 0 && (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pose-overlay-svg">
                {POSE_CONNECTIONS.map(([a, b], idx) => {
                  const lmA = landmarks[a];
                  const lmB = landmarks[b];
                  if (!lmA || !lmB || lmA.visibility < 0.3 || lmB.visibility < 0.3) return null;
                  const mA = jointStatusMap.get(a);
                  const mB = jointStatusMap.get(b);
                  const bad = (mA && mA.status !== "ok") || (mB && mB.status !== "ok");
                  return (
                    <line
                      key={idx}
                      x1={lmA.x * 100}
                      y1={lmA.y * 100}
                      x2={lmB.x * 100}
                      y2={lmB.y * 100}
                      stroke={bad ? "#f97316" : "#38bdf8"}
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  );
                })}

                {measurements.map((m, idx) => {
                  const [iA, iB, iC] = getJointTriplet(m);
                  const lmA = landmarks[iA];
                  const lmB = landmarks[iB];
                  const lmC = landmarks[iC];
                  if (!lmB || lmB.visibility < 0.25) return null;
                  const bx = lmB.x * 100;
                  const by = lmB.y * 100;
                  const cx = Math.min(86, Math.max(14, bx));
                  const cy = Math.min(90, Math.max(10, by));
                  const color = statusColor(m.status);
                  const hasArc = lmA && lmC && lmA.visibility >= 0.2 && lmC.visibility >= 0.2;
                  const paths = hasArc
                    ? buildAngleArcPaths(lmA.x * 100, lmA.y * 100, bx, by, lmC.x * 100, lmC.y * 100)
                    : null;
                  return (
                    <g key={m.check_id || idx}>
                      {paths && (
                        <>
                          <path d={paths.sectorPath} fill={color} fillOpacity="0.28" />
                          <path d={paths.arcPath} fill="none" stroke={color} strokeWidth="0.9" />
                        </>
                      )}
                      <circle cx={bx} cy={by} r="2.2" fill={color} stroke="#ffffff" strokeWidth="0.6" />
                      <rect x={cx - 10} y={cy - 7.5} width="20" height="6.2" rx="1.5" fill="rgba(15, 23, 42, 0.88)" stroke={color} strokeWidth="0.5" />
                      <text x={cx} y={cy - 3.2} textAnchor="middle" fill="#ffffff" fontSize="3.6" fontWeight="700">
                        {m.angle_deg}°
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        {/* Graphical Output 2: Target Form & What Needs to Improve */}
        <div className="pose-panel target-panel">
          <div className="pose-panel-header">
            <span className="pose-badge target">2. Target Form (What to Improve)</span>
            <span className="muted" style={{ fontSize: 12 }}>Ideal joint angles</span>
          </div>

          <TargetSkeletonSVG exerciseId={result?.exercise_id} measurements={measurements} />

          <div className="pose-improve-list">
            {needsWork.length > 0 ? (
              needsWork.map((m) => (
                <div key={m.check_id} className="pose-improve-item">
                  <strong>{m.body_part || m.check_id}:</strong>{" "}
                  <span className="angle-bad">{m.angle_deg}°</span>
                  {" → "}
                  <span className="angle-good">{m.range[0]}°–{m.range[1]}°</span>
                  <span className="muted"> ({statusLabel(m.status)})</span>
                </div>
              ))
            ) : (
              <div className="pose-improve-ok">
                All measured angles are within the target range.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MediaPipe Output Table */}
      {measurements.length > 0 && (
        <div className="mediapipe-output-box">
          <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>MediaPipe Angle Measurements</h3>
          <div className="table-wrap">
            <table className="log">
              <thead>
                <tr>
                  <th>Joint</th>
                  <th>Side</th>
                  <th>Measured Angle</th>
                  <th>Target Range</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {measurements.map((m) => (
                  <tr key={m.check_id}>
                    <td><strong>{m.body_part || m.check_id}</strong></td>
                    <td style={{ textTransform: "capitalize" }}>{m.side}</td>
                    <td><strong>{m.angle_deg}°</strong></td>
                    <td>{m.range[0]}° – {m.range[1]}°</td>
                    <td>
                      <span className={`mp-status-pill ${m.status}`}>
                        {statusLabel(m.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
