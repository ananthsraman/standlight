// Face-gesture page turns (opt-in, Settings › Page Turning › Face gestures). The front camera's frames go to an
// on-device face model (TensorFlow.js + MediaPipe Face Mesh, in app/vendor/tfjs and app/models/face, loaded only
// when this is turned on). Frames are never stored or sent anywhere, and are shown only as the mirrored preview in
// Settings › Try face gestures. The camera runs only while a score is open, or that panel is showing, and the app is
// in front; a chip shows when it is on.
import { state } from './db.js';
import { h, toast, sheet, reduceMotion } from './util.js';
import { features, createGestureDetector, LIMITS } from './facegesture.js';

const SCRIPTS = ['tf-core.min.js', 'tf-backend-webgl.min.js', 'tf-converter.min.js', 'face-detection.min.js', 'face-landmarks-detection.min.js'].map(f => 'vendor/tfjs/' + f);
const FRAME_MS = 80; // about 12 checks a second
let run = null, detectorPromise = null, hooks = {};

function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('download'));
    document.head.append(s);
  });
}
// The face model, loaded once per app session
async function realEngine() {
  if (!detectorPromise) detectorPromise = (async () => {
    for (const s of SCRIPTS) await loadScript(s);
    await tf.setBackend('webgl'); await tf.ready();
    return faceLandmarksDetection.createDetector(faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh, {
      runtime: 'tfjs', refineLandmarks: false, maxFaces: 1,
      detectorModelUrl: 'models/face/face_detection_short/model.json', landmarkModelUrl: 'models/face/face_mesh/model.json' });
  })().catch(e => { detectorPromise = null; throw e; });
  const det = await detectorPromise;
  // At a music stand the face is small in a wide front-camera frame, and the face detector works on a 128-pt copy of
  // whatever it is given. So the model gets a square around the face seen last (or, while none is, the middle of the
  // frame every other check), scaled to 256 pt; points are mapped back to the full frame.
  const cv = document.createElement('canvas'), cx = cv.getContext('2d');
  let box = null, miss = 0;
  const eng = {
    faceSize: null,
    async estimate(video) {
      const W = video.videoWidth, H = video.videoHeight; if (!W || !H) return null;
      const r = cropRect(box, W, H, miss);
      let kp = null;
      if (r) {
        const S = 256; cv.width = cv.height = S;
        cx.drawImage(video, r.x, r.y, r.s, r.s, 0, 0, S, S);
        const f = await det.estimateFaces(cv, { staticImageMode: true });
        kp = f[0]?.keypoints?.map(p => ({ x: r.x + p.x * r.s / S, y: r.y + p.y * r.s / S })) || null;
      } else { const f = await det.estimateFaces(video); kp = f[0]?.keypoints || null; }
      if (kp) {
        let x1 = 1e9, x2 = -1e9, y1 = 1e9, y2 = -1e9; for (const p of kp) { x1 = Math.min(x1, p.x); x2 = Math.max(x2, p.x); y1 = Math.min(y1, p.y); y2 = Math.max(y2, p.y); }
        box = { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, w: Math.max(x2 - x1, y2 - y1) }; miss = 0; eng.faceSize = box.w / W;
      } else { box = null; miss++; eng.faceSize = null; }
      return kp;
    },
  };
  return eng;
}
// The square handed to the face model: around the last face (2.4× its size), else every other frame the middle 60%
// of the frame, else null (the whole frame). Kept inside the frame.
export function cropRect(box, W, H, miss = 0) {
  let s, cx, cy;
  if (box) { s = Math.max(160, box.w * 2.4); cx = box.cx; cy = box.cy; }
  else if (miss % 2) { s = Math.min(W, H) * 0.6; cx = W / 2; cy = H / 2; }
  else return null;
  s = Math.min(s, W, H);
  return { x: Math.max(0, Math.min(W - s, cx - s / 2)), y: Math.max(0, Math.min(H - s, cy - s / 2)), s };
}
async function realCamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('nocam'), { name: 'NotSupportedError' });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  // iPadOS only delivers frames to a video element that is in the page; it is 1px and invisible
  const video = h('video', { class: 'face-video', playsinline: '', muted: '', autoplay: '' });
  video.muted = true; video.srcObject = stream; document.body.append(video);
  await video.play().catch(() => { });
  if (!video.videoWidth) await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }));
  // TensorFlow.js reads a video at its width/height attributes, so they must match the camera's own size
  video.width = video.videoWidth; video.height = video.videoHeight;
  return { video, stop() { stream.getTracks().forEach(t => t.stop()); video.remove(); } };
}

const LABEL = { loading: 'Camera: loading face model', calibrating: 'Camera: looking for your face', watching: 'Camera: watching for gestures', noface: 'Camera: no face in view' };
// A face narrower than this share of the frame is far from the camera (60–90 cm at a stand is about 0.12–0.18)
const SMALL = 0.1;
function setChip(status, small = run?.small) {
  if (!run) return;
  run.status = status; run.small = small;
  run.chip.textContent = (LABEL[status] || status) + (small && status !== 'loading' ? ' · face small in the frame (far from the camera)' : '');
  run.chip.dataset.status = status;
}
function explain(e) {
  if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return 'Face gestures are off: camera access was not allowed. The browser’s settings for this site control camera access.';
  if (e?.name === 'NotFoundError' || e?.name === 'NotSupportedError' || e?.name === 'OverconstrainedError') return 'Face gestures are off: no front camera was found.';
  if (e?.message === 'download') return navigator.onLine ? 'Face gestures are off: the face model didn’t download.' : 'Face gestures are off: the face model downloads the first time it is used, and this device is offline.';
  return 'Face gestures are off: the face model couldn’t start on this device.';
}

// Starts watching. onTurn('next' | 'prev') turns the page. Safe to call again while running.
export async function startFaceTurns(onTurn, parent, opts = {}) {
  const mode = state.settings.faceTurns;
  if (run || !mode || mode === 'off') return;
  const chip = h('div', { class: 'face-chip', role: 'status', 'aria-live': 'polite' });
  (parent || document.body).append(chip);
  const me = run = { chip, stopped: false, cam: null, timer: 0, status: '', small: false };
  setChip('loading');
  try {
    const engine = await (hooks.engine ? hooks.engine() : realEngine());
    if (me.stopped) return;
    me.cam = await (hooks.camera ? hooks.camera() : realCamera());
    if (me.stopped) { me.cam.stop(); return; }
    if (opts.preview && me.cam.video) { me.cam.video.classList.add('face-preview'); opts.preview.append(me.cam.video); }
    const det = createGestureDetector(mode, { sensitivity: state.settings.faceSensitivity, ...hooks.detectorOpts });
    setChip('calibrating');
    const tick = async () => {
      if (me.stopped) return;
      if (!document.hidden) {
        let kp = null;
        try { kp = await engine.estimate(me.cam.video); } catch { }
        if (me.stopped) return;
        const g = det.feed(features(kp), performance.now());
        const small = engine.faceSize != null && engine.faceSize < SMALL;
        if (det.status !== me.status || small !== !!me.small) setChip(det.status, small);
        opts.onFrame?.(det.readout, det.status);
        if (g) onTurn(g);
      }
      me.timer = setTimeout(tick, hooks.frameMs ?? FRAME_MS);
    };
    tick();
  } catch (e) {
    if (me.stopped) return;
    stopFaceTurns();
    toast(explain(e), 6000);
  }
}
export function stopFaceTurns() {
  if (!run) return;
  run.stopped = true; clearTimeout(run.timer);
  run.cam?.stop(); run.chip.remove(); run = null;
}
// Settings › Try face gestures: the same camera and model, but each gesture is shown instead of turning a page
export function tryFaceGestures() {
  const mode = state.settings.faceTurns;
  if (!mode || mode === 'off') { toast('Face gestures are set to Off. The choices are in the row above.'); return; }
  stopFaceTurns();
  const n = { next: 0, prev: 0 };
  const big = h('div', { class: 'face-try-big', 'aria-live': 'polite' }, '·');
  const counts = h('div', { class: 'small muted face-try-count' });
  const draw = () => { counts.textContent = `Forward ${n.next} · Back ${n.prev}`; };
  draw();
  // What the camera sees (mirrored, like a mirror) and what the model reads from it, frame by frame
  const preview = h('div', { class: 'face-preview-box', 'aria-hidden': 'true' });
  const meter = (label, mark) => { const fill = h('i'), row = h('div', { class: 'face-meter' }, h('span', {}, label), h('b', {}, fill, h('s', { style: { left: mark + '%' } }))); return { row, fill }; };
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const { wink: WINK, turn: TURN } = LIMITS[state.settings.faceSensitivity] || LIMITS.standard;
  let meters, onFrame;
  if (mode === 'wink') {
    const R = meter('Right eye', WINK / 1.2 * 100), L = meter('Left eye', WINK / 1.2 * 100);
    meters = [R.row, L.row];
    onFrame = ro => { if (!ro) return; R.fill.style.width = clamp01(ro.right / 1.2) * 100 + '%'; L.fill.style.width = clamp01(ro.left / 1.2) * 100 + '%'; };
  } else {
    const T = meter('Head turn', 50); T.fill.classList.add('dot'); T.row.querySelector('b').append(h('s', { style: { left: 50 - TURN / 0.5 * 50 + '%' } }), h('s', { style: { left: 50 + TURN / 0.5 * 50 + '%' } }));
    meters = [T.row];
    // the musician's right is the preview's right (it is mirrored); turning right makes turn negative
    onFrame = ro => { if (ro) T.fill.style.left = `calc(${clamp01(0.5 - ro.turn)} * (100% - 10px))`; };
  }
  const box = h('div', { class: 'face-try' }, preview, h('div', { class: 'face-meters' }, ...meters), big, counts);
  const how = mode === 'wink'
    ? 'Forward: right eye closed firmly for a moment while the left stays open. Back: the same with the left eye. Each bar shows one eye; a wink counts when its bar drops past the line and stays well below the other. Both eyes closing together is a blink and shows nothing.'
    : 'Forward: head turned to the right and held for a moment. Back: turned to the left. The dot shows the turn; it counts past either outer line, and the head has to come back to the middle before the next one.';
  // Leaving the app (Home, app switcher, lock) closes the sheet and turns the camera off, as closing a score does
  const onHide = () => { if (document.hidden) sh.close(); };
  const sh = sheet('Try Face Gestures', h('div', {}, h('p', { class: 'small muted' }, how + ' The preview and label show when the face is in view, at about eye level. Pages don’t turn here.'), box),
    { onClose: () => { document.removeEventListener('visibilitychange', onHide); stopFaceTurns(); } });
  document.addEventListener('visibilitychange', onHide);
  startFaceTurns(g => {
    n[g]++; draw(); big.textContent = g === 'next' ? 'Forward →' : '← Back';
    if (!reduceMotion()) big.animate([{ transform: 'scale(1.2)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  }, box, { preview, onFrame });
}
export const faceTurnsRunning = () => !!run;
export const faceTurnsStatus = () => run?.status || 'off';
// Tests drive the detector with recorded landmarks instead of a camera and the model
export function __setFaceHooks(hk) { hooks = hk || {}; }
