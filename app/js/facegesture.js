// Face-gesture page turns: the decision logic, kept apart from the camera and the face model so it can be
// tested with recorded landmarks. Input: the 468 face-mesh points of one camera frame (image coordinates,
// not mirrored). "Right" and "left" are the musician's own: point 33 is their right eye's outer corner.

const R_EYE = [33, 160, 158, 133, 153, 144];   // outer corner, upper lid ×2, inner corner, lower lid ×2
const L_EYE = [263, 387, 385, 362, 380, 373];
const NOSE = 1;
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pt = p => Array.isArray(p) ? p : [p.x, p.y];

// Eye openness: lid gap divided by eye width (about 0.25–0.35 open, under 0.15 closed)
function eyeRatio(k, [o, u1, u2, i, l2, l1]) {
  const w = d(pt(k[o]), pt(k[i]));
  return w ? (d(pt(k[u1]), pt(k[l1])) + d(pt(k[u2]), pt(k[l2]))) / (2 * w) : 0;
}

// One frame's measurements: each eye's openness, and yaw (nose offset from between the eyes, in eye-widths).
// Turning the head to the musician's right moves the nose toward the image's left, so yaw goes down.
export function features(k) {
  if (!k || k.length < 400) return null;
  const ro = pt(k[33]), lo = pt(k[263]), n = pt(k[NOSE]);
  const iod = d(ro, lo); if (!iod) return null;
  return { right: eyeRatio(k, R_EYE), left: eyeRatio(k, L_EYE), yaw: (n[0] - (ro[0] + lo[0]) / 2) / iod };
}

const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

// mode: 'wink' (a right wink turns forward, a left wink back) or 'head' (turn right forward, left back).
// feed(frame, ms) takes features() output (null when no face is seen) and returns 'next', 'prev' or null.
// A gesture has to be held for HOLD ms; after a turn the face has to return to neutral before the next one,
// and nothing turns within COOLDOWN ms of the last turn.
// Thresholds, shared with the Try panel's meters: a closed eye is under WINK of its resting openness and at least
// GAP below the other eye; a head turn moves the nose TURN eye-widths from where it rested.
export const WINK = 0.6, GAP = 0.3, TURN = 0.22;
// "More sensitive" (Settings): a little less distance needed; the hold, cooldown and return-to-middle guards stay
export const LIMITS = { standard: { wink: WINK, gap: GAP, turn: TURN }, high: { wink: 0.68, gap: 0.24, turn: 0.17 } };
export function createGestureDetector(mode, opts = {}) {
  const lim = LIMITS[opts.sensitivity] || LIMITS.standard;
  const CAL = opts.calibrationFrames ?? 15, HOLD = opts.holdMs ?? 150, COOLDOWN = opts.cooldownMs ?? 700, LOST = opts.lostMs ?? 1000;
  const cal = [];
  let base = null, cand = null, armed = true, lastTurn = -1e9, lastSeen = -1e9;
  const api = {
    status: 'calibrating', readout: null,
    reset() { cal.length = 0; base = null; cand = null; armed = true; api.status = 'calibrating'; },
    feed(f, t) {
      if (!f) { if (t - lastSeen > LOST) { cand = null; api.status = base ? 'noface' : 'calibrating'; } return null; }
      lastSeen = t;
      if (!base) {
        cal.push(f);
        if (cal.length >= CAL) { base = { right: median(cal.map(c => c.right)), left: median(cal.map(c => c.left)), yaw: median(cal.map(c => c.yaw)) }; api.status = 'watching'; }
        return null;
      }
      api.status = 'watching';
      // Each eye's openness relative to its resting value (1 = as open as at calibration), and head turn
      const r = base.right ? f.right / base.right : 1, l = base.left ? f.left / base.left : 1, dy = f.yaw - base.yaw;
      api.readout = { right: r, left: l, turn: dy, limits: lim };
      let g = null, neutral;
      if (mode === 'head') {
        if (dy < -lim.turn) g = 'next'; else if (dy > lim.turn) g = 'prev';
        neutral = Math.abs(dy) < 0.1;
        // The resting position follows the player slowly while the head is near the middle, so settling a little
        // to one side during a long piece doesn't eat into the turn or stop the next turn from being armed
        if (neutral) base.yaw += 0.03 * (f.yaw - base.yaw);
      } else {
        // A real wink also squints the open eye, so the other eye only has to stay clearly more open.
        // Both eyes closed together is a blink: nothing.
        if (r < lim.wink && l - r > lim.gap) g = 'next'; else if (l < lim.wink && r - l > lim.gap) g = 'prev';
        neutral = r > 0.75 && l > 0.75;
      }
      if (neutral) armed = true;
      if (!g || !armed) { cand = null; return null; }
      if (!cand || cand.g !== g) { cand = { g, since: t }; return null; }
      if (t - cand.since < HOLD || t - lastTurn < COOLDOWN) return null;
      cand = null; armed = false; lastTurn = t;
      return g;
    },
  };
  return api;
}
