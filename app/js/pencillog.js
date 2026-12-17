// Pencil log (Settings › Annotation): while it is on, the touch and pointer events the browser sends are noted
// (kind, pointer type, what they landed on, timing), so the real sequence an Apple Pencil sends on a device
// can be copied and shared. It is kept in this browser's storage only, and switching it off clears it.
const KEY = 'sl-pencil-log', MAX = 400, KINDS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel'];
let buf = [], on = false, t0 = 0, saveT = 0;
const moves = new Map(); // moves per pointer since its last noted event, so a stroke's moves take a line, not hundreds

const name = el => {
  if (!(el instanceof Element)) return el === window ? 'window' : el === document ? 'document' : String(el?.nodeName || el);
  const cls = [...el.classList].slice(0, 2).join('.');
  return el.tagName.toLowerCase() + (cls ? '.' + cls : '') + (el.isConnected ? '' : ' (removed)');
};
const r = n => Math.round(n);
function note(e) {
  const t = r(performance.now() - t0);
  let line;
  if (e.type.startsWith('touch')) {
    const ts = [...e.changedTouches].map(x => x.touchType || '?').join('+');
    line = `${t} ${e.type} ${ts} touches=${e.touches.length} ${name(e.target)}${e.cancelable ? '' : ' not-cancelable'}`;
  } else {
    if (e.type === 'pointermove') {
      const m = moves.get(e.pointerId);
      if (m) { m.n++; m.last = t; return; }
      moves.set(e.pointerId, { n: 1, first: t, last: t });
    } else {
      const m = moves.get(e.pointerId); moves.delete(e.pointerId);
      if (m && m.n > 1) push(`${m.last} …${m.n - 1} more pointermove id=${e.pointerId} since ${m.first}`);
    }
    line = `${t} ${e.type} ${e.pointerType || '?'} id=${e.pointerId} buttons=${e.buttons} p=${(e.pressure || 0).toFixed(2)} x=${r(e.clientX)} y=${r(e.clientY)} ${name(e.target)}`;
  }
  push(line + (document.querySelector('.anno-input') ? ' [drawing]' : ''));
}
function push(line) {
  buf.push(line); if (buf.length > MAX) buf.splice(0, buf.length - MAX);
  clearTimeout(saveT); saveT = setTimeout(save, 1000);
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(buf)); } catch { } }

export function setPencilLog(want) {
  if (want === on) return;
  on = want;
  for (const k of KINDS) (on ? addEventListener : removeEventListener)(k, note, { capture: true, passive: true });
  if (on) {
    try { buf = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { buf = []; }
    t0 = performance.now();
    push(`— log started ${new Date().toISOString()} · ${navigator.userAgent} · ${navigator.maxTouchPoints} touch points`);
    addEventListener('pagehide', save);
  } else {
    clearTimeout(saveT); buf = []; moves.clear(); removeEventListener('pagehide', save);
    try { localStorage.removeItem(KEY); } catch { }
  }
}
export const pencilLogText = () => buf.join('\n');
export function clearPencilLog() { buf = []; moves.clear(); save(); }
