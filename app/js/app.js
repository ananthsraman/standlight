// Standlight — app bootstrap, shell, sidebar and router.
import { state, loadState, onChange, setSetting, requestPersistence, db, recallPlace, rememberPlace } from './db.js';
import { h, icon, btn, menu, toast, updateChecker, announceUpdate, $, closeTopSheet, closeMenus, debounce,  hashColor, LABEL_COLORS, cleanPath, baseName, isUnder, promptDlg } from './util.js';
import { childFolders, liveScores, scoresIn, categoryValues, trashedScores, createFolder, liveBookmarks, allFolderPaths } from './model.js';
import * as Lib from './library.js';
import { itemsFromDataTransfer, importItems } from './importer.js';

export const app = { route: { name: 'home' }, history: [] };
const expanded = new Set(JSON.parse(localStorage.getItem('fs.expanded') || '[]'));

export function storageGoneBanner() {
  if (document.querySelector('.storage-gone')) return;
  document.body.append(h('div', { class: 'banner storage-gone', role: 'alert' }, icon('info'),
    h('div', { class: 'grow' }, h('b', {}, 'Standlight’s storage on this device was deleted while it was open. '), 'What is on screen is no longer stored, and nothing new can be saved until Standlight reloads.'),
    btn('Reload', () => location.reload(), { class: 'primary sm' })));
}
async function boot() {
  addEventListener('sl-storage-gone', storageGoneBanner);
  await loadState();
  applyTheme();
  document.getElementById('app').replaceChildren(buildShell());
  const narrow = matchMedia('(max-width: 900px)');
  if (narrow.matches) toggleSidebar(false);
  narrow.addEventListener('change', e => toggleSidebar(!e.matches)); // rotate: landscape shows sidebar, portrait hides it
  renderSidebar();
  const place = recallPlace();
  const last = (() => { try { return JSON.parse(sessionStorage.getItem('fs.route')); } catch { return null; } })();
  go(stillThere(last || place.route), { replace: true });
  import('./importer.js').then(I => { const r = I.interruptedImport(); if (r) toast(I.interruptedNotice(r), 10000); }).catch(() => {});
  // Reopen the score you had open, on the same page and setlist position (not when a link asked for something else)
  if (place.reader && !location.hash && !/[?&](code|error)=/.test(location.search)) restorePlace({ reader: place.reader }).catch(e => console.warn('resume', e));
  onChange(debounce(what => { renderSidebar(); if (!app.suppressRender) Lib.rerender(); if (what === 'settings') applyTheme(); }, 60));
  setupDrop();
  setupKeys();
  if (state.settings.midiTurns) startMidi().catch(e => console.warn('MIDI', e));
  if (state.settings.pencilLog) import('./pencillog.js').then(m => m.setPencilLog(true)).catch(() => { });
  requestPersistence();
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !globalThis.SL_DB_NAME) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw && nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) announceUpdate(); });
      });
      // Coming back to the app (or back online) also looks for a new version, at most every 30 minutes
      const check = updateChecker(reg);
      document.addEventListener('visibilitychange', check); addEventListener('online', check);
    }).catch(e => console.warn('SW', e));
  }
  // Returning from a Dropbox/OneDrive sign-in: finish it, then carry on with what the user was doing
  if (/[?&](code|error)=/.test(location.search)) import('./cloudhubs.js').then(C => C.handleRedirect()).then(async p => {
    if (!p) return; const H = await import('./hubs.js');
    if (p.resume?.action === 'subscribe') H.subscribeTo(p.resume.url);
    else if (p.resume?.action === 'sync') { const hb = state.hubs.get(p.resume.hubId); hb && H.syncHub(hb, true); }
  }).catch(e => toast(e.message, 6000));
  if (location.hash === '#tour') import('./tour.js');
  // Shared hubs: background refresh on launch
  setTimeout(async () => { try { const { autoSyncHubs } = await import('./hubs.js'); autoSyncHubs(); } catch (e) { console.warn(e); } }, 2500);
  // Daily safety snapshot of organization (metadata, setlists, bookmarks, annotations)
  setTimeout(async () => { try { const { autoSnapshot } = await import('./backup.js'); autoSnapshot(); } catch (e) { console.warn(e); } }, 6000);
  setTimeout(async () => { try { const P = await import('./pdf.js'), D = await import('./db.js'); await P.upgradeThumbs(D.state, D.saveScore); } catch (e) { console.warn(e); } }, 9000);
  setTimeout(async () => { try { (await import('./demo.js')).retireOldDemo(); } catch (e) { console.warn(e); } }, 4000);
  // The Add to Home Screen tip is a banner on Home (library.js installBanner), not a pop-up
  window.addEventListener('popstate', () => { if (!closeTopSheet() && app.history.length) { go(app.history.pop(), { back: true }); } });
}

export function applyTheme() {
  const t = state.settings.theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
}

function buildShell() {
  return h('div', { id: 'shell', onclick: e => { if (e.target.id === 'shell') toggleSidebar(false); } }, // tap the dimmed scrim to close the overlay sidebar
    h('aside', { id: 'sidebar', 'aria-label': 'Library' },
      h('div', { class: 'sb-head' },
        h('div', { class: 'logo' }, 'Stand', h('b', {}, 'light')),
        btn('Import', () => Lib.importSheet(currentFolder()), { icon: 'import', iconOnly: true, class: 'ghost' }),
        btn('Settings', () => go({ name: 'settings' }), { icon: 'settings', iconOnly: true, class: 'ghost' })),
      h('div', { class: 'sb-scroll', id: 'sb' })),
    h('main', { id: 'main' },
      h('div', { class: 'topbar', id: 'topbar' }),
      h('div', { id: 'content' })));
}

export function toggleSidebar(force) {
  const sh = $('#shell'), sb = $('#sidebar');
  const closed = sh.classList.toggle('no-sidebar', force === undefined ? !sh.classList.contains('no-sidebar') : !force);
  if (!sb) return;
  // A closed sidebar is only moved off-screen; inert keeps Tab and VoiceOver out of it
  const hadFocus = sb.contains(document.activeElement);
  sb.inert = closed;
  if (closed && hadFocus) { const to = document.querySelector('.topbar [aria-label="Sidebar"]'); if (to) to.focus(); else document.activeElement.blur(); }
}

// A remembered page whose folder, setlist or hub is gone since (deleted, or storage cleared) opens Home instead of an empty page
export function stillThere(route) {
  if (!route) return { name: 'home' };
  const gone = route.name === 'folder' ? !!route.path && !allFolderPaths().has(cleanPath(route.path))
    : route.name === 'setlist' ? !state.setlists.has(route.id)
    : route.name === 'hub' ? !state.hubs.has(route.id) : false;
  return gone ? { name: 'home' } : route;
}
export function currentFolder() { return app.route.name === 'folder' ? app.route.path || '' : ''; }

export function go(route, opts = {}) {
  if (route.name === 'openscore') return Lib.openScore(route.id);
  if (route.name === 'openbookmark') { const b = state.bookmarks.get(route.id); return b && Lib.openScore(b.scoreId, { bookmark: b.id }); }
  if (!opts.replace && !opts.back) { app.history.push(app.route); history.pushState({}, ''); }
  app.route = route;
  try { sessionStorage.setItem('fs.route', JSON.stringify(route)); } catch { }
  rememberPlace({ route });
  if (matchMedia('(max-width: 900px)').matches) toggleSidebar(false);
  Lib.renderRoute(route);
  renderSidebar();
}
export function back() { if (app.history.length) history.back(); }

// ---------- Sidebar ----------
function sbItem(label, ic, route, extra = {}) {
  const active = sameRoute(route, app.route);
  // the highlighted item also says so to VoiceOver ('current page'), not only by colour
  const el = h('div', { class: 'sb-item' + (active ? ' active' : ''), 'aria-current': active ? 'page' : null, onclick: () => go(route) },
    extra.tw || null,
    typeof ic === 'string' ? icon(ic, 20) : ic,
    h('span', { class: 'grow ellipsis' }, label),
    extra.count != null ? h('span', { class: 'count' }, extra.count) : null);
  if (extra.menu) el.addEventListener('contextmenu', e => { e.preventDefault(); extra.menu(el); });
  if (extra.drop) Lib.makeDropTarget(el, extra.drop);
  longPress(el, () => extra.menu && extra.menu(el));
  return el;
}
function sameRoute(a, b) { return a && b && a.name === b.name && (a.path ?? a.id ?? a.value ?? '') === (b.path ?? b.id ?? b.value ?? '') && (a.field || '') === (b.field || ''); }

export function longPress(el, fn, ms = 520) {
  let t = null, sx = 0, sy = 0, fired = false;
  el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; fired = false; sx = e.clientX; sy = e.clientY; t = setTimeout(() => { fired = true; fn(e); }, ms); });
  el.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { clearTimeout(t); t = null; } });
  const end = () => { clearTimeout(t); t = null; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', e => { if (fired) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
}

// Open a folder and its parents in the sidebar tree (used by the demo tour).
export function revealFolder(path) {
  const parts = path.split('/'); for (let i = 1; i <= parts.length; i++) expanded.add(parts.slice(0, i).join('/'));
  localStorage.setItem('fs.expanded', JSON.stringify([...expanded])); renderSidebar();
}

function folderTree(path, depth = 0) {
  const out = [];
  for (const f of childFolders(path)) {
    const kids = childFolders(f);
    const open = expanded.has(f);
    const tw = h('span', { class: 'tw' }, kids.length ? icon(open ? 'down' : 'fwd', 14) : null);
    tw.addEventListener('click', e => { e.stopPropagation(); open ? expanded.delete(f) : expanded.add(f); localStorage.setItem('fs.expanded', JSON.stringify([...expanded])); renderSidebar(); });
    const col = state.folders.get(f)?.color;
    const fi = icon('folder', 20); if (col) fi.style.color = col;
    out.push(sbItem(baseName(f), fi, { name: 'folder', path: f }, { tw, count: scoresIn(f, true).length || '', menu: el => Lib.folderMenu(el, f), drop: { folder: f } }));
    if (open && kids.length) out.push(h('div', { class: 'tree-children' }, folderTree(f, depth + 1)));
  }
  return out;
}

export function renderSidebar() {
  const sb = $('#sb'); if (!sb) return;
  const pins = state.settings.pins || [];
  const hubs = Array.from(state.hubs.values());
  const setlists = Array.from(state.setlists.values());
  const trash = trashedScores().length;
  const labels = categoryValues('labels');
  sb.replaceChildren(
    h('div', {},
      sbItem('Home', 'home', { name: 'home' }),
      sbItem('Search', 'search', { name: 'search', q: '' }),
      sbItem('Recent', 'clock', { name: 'recent' })),
    pins.length ? h('div', { class: 'sb-section' },
      h('div', { class: 'sb-title' }, 'Pinned'),
      pins.map((p, i) => sbItem(p.title, pinIcon(p), Lib.pinRoute(p), { menu: el => menu(el, [{ label: 'Unpin', icon: 'pin', fn: () => Lib.unpin(i) }]) }))) : null,
    h('div', { class: 'sb-section' },
      h('div', { class: 'sb-title' }, 'Library', h('button', { onclick: async () => { const n = await promptDlg('New folder', { placeholder: 'e.g. Violin/Etudes' }); if (n) { await createFolder(n); go({ name: 'folder', path: cleanPath(n) }); } }, title: 'New folder' }, icon('plus', 16))),
      sbItem('All Scores', 'library', { name: 'all' }, { count: liveScores().length }),
      sbItem('Files', 'folder', { name: 'folder', path: '' }, { drop: { folder: '' } }),
      folderTree('')),
    h('div', { class: 'sb-section' },
      h('div', { class: 'sb-title' }, 'Setlists', h('button', { onclick: () => Lib.createSetlistFlow(), title: 'New setlist' }, icon('plus', 16))),
      sbItem('All Setlists', 'setlist', { name: 'setlists' }, { count: setlists.length || '' }),
      setlists.filter(s => s.pinnedSidebar).map(s => sbItem(s.title, s.smart ? 'smart' : 'setlist', { name: 'setlist', id: s.id }))),
    h('div', { class: 'sb-section' },
      h('div', { class: 'sb-title' }, 'Browse'),
      sbItem('Bookmarks', 'bookmark', { name: 'bookmarks' }, { count: liveBookmarks().length || '' }),
      sbItem('Favorites', 'star', { name: 'favorites' }),
      sbItem('Flagged Pages', 'flag', { name: 'flags' }),
      labels.map(([l, n]) => sbItem(l, h('span', { class: 'dot', style: { background: LABEL_COLORS[l] || hashColor(l), margin: '0 5px' } }), { name: 'cat', field: 'labels', value: l }, { count: n })),
      browseMore()),
    h('div', { class: 'sb-section' },
      h('div', { class: 'sb-title' }, 'Shared Hubs', h('button', { onclick: () => go({ name: 'hubs' }), title: 'Add hub' }, icon('plus', 16))),
      hubs.length ? hubs.map(hb => sbItem(hb.name, 'hub', { name: 'hub', id: hb.id }, { count: hb.error ? '⚠︎' : '' })) : sbItem('Join a Shared Hub', 'hub', { name: 'hubs' })),
    h('div', { class: 'sb-section' },
      h('div', { class: 'sb-title' }, 'Practice'),
      sbItem('Tools', 'metronome', { name: 'tools' }),
      sbItem('Dashboard', 'chart', { name: 'dashboard' }),
      sbItem('Journal', 'book', { name: 'journal' })),
    h('div', { class: 'sb-section' },
      h('div', { class: 'sb-title' }, 'Get Music'),
      sbItem('Import', 'import', { name: 'import' }),
      sbItem('Find Music', 'globe', { name: 'imslp' }),
      sbItem('Web', 'globe', { name: 'web' }),
      sbItem('Google Drive', 'drive', { name: 'drive' })),
    h('div', { class: 'sb-section' },
      h('div', { class: 'sb-title' }, 'Data'),
      sbItem('Backup & Restore', 'cloud', { name: 'backup' }, { count: backupDue() ? '!' : '' }),
      sbItem('Recently Deleted', 'trash', { name: 'trash' }, { count: trash || '' }),
      sbItem('Settings', 'settings', { name: 'settings' })),
  );
}
// Composers, Genres, Tags, Keys and Status sit under one fold that stays as it was left, and opens by itself when one of them is the current page
const BROWSE_MORE = [['Composers', 'music', 'composers'], ['Genres', 'tag', 'genres'], ['Tags', 'tag', 'tags'], ['Keys', 'music', 'key'], ['Status', 'target', 'status']];
function browseMore() {
  const here = app.route?.name === 'category' && BROWSE_MORE.some(b => b[2] === app.route.field);
  let open = here; try { open = here || localStorage.getItem('fs.sbMore') === '1'; } catch { }
  const d = h('details', { class: 'sb-more', open: open || null },
    h('summary', { class: 'sb-item', tabindex: '0' }, icon('more', 20), h('span', { class: 'grow ellipsis' }, 'Composers, Genres, Tags…')),
    BROWSE_MORE.map(([l, ic, f]) => sbItem(l, ic, { name: 'category', field: f })));
  d.addEventListener('toggle', () => { try { localStorage.setItem('fs.sbMore', d.open ? '1' : '0'); } catch { } });
  return d;
}
export function backupDue() {
  const days = state.settings.backupReminderDays || 0;
  return days && liveScores().length > 0 && Date.now() - (state.settings.lastBackup || 0) > days * 864e5;
}
function pinIcon(p) {
  const i = icon({ folder: 'folder', setlist: 'setlist', smart: 'smart', score: 'music', bookmark: 'bookmark', hub: 'hub', category: 'tag', search: 'search' }[p.type] || 'pin', 20);
  if (p.color) i.style.color = p.color;
  return i;
}

// ---------- Global drag & drop import (works with whole folders) ----------
function setupDrop() {
  let overlay = null, depth = 0;
  window.addEventListener('dragenter', e => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    depth++; if (!overlay) { overlay = h('div', { class: 'dropzone-overlay' }, 'Drop files or folders to import'); document.body.append(overlay); }
  });
  window.addEventListener('dragleave', () => { depth--; if (depth <= 0 && overlay) { overlay.remove(); overlay = null; depth = 0; } });
  window.addEventListener('dragover', e => { if (Array.from(e.dataTransfer?.types || []).includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', async e => {
    if (!Array.from(e.dataTransfer?.types || []).includes('Files')) return;
    e.preventDefault(); depth = 0; overlay && overlay.remove(); overlay = null;
    if (e.defaultPrevented && e.__handled) return;
    const items = await itemsFromDataTransfer(e.dataTransfer);
    if (items.length) await importItems(items, e.__folder ?? currentFolder());
  });
}

function setupKeys() {
  window.addEventListener('keydown', e => {
    if (document.getElementById('viewer')) return; // viewer handles its own keys
    // Enter or Space on a focused tile, row or sidebar item opens it, like a button
    const t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t?.getAttribute?.('role') === 'button' && t.tagName !== 'BUTTON' && !e.defaultPrevented && !e.repeat) { e.preventDefault(); t.click(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); go({ name: 'search', q: '' }); }
    if (e.key === 'Escape') {
      // the nearest thing closes first: a menu, then a floating tool panel, then the top sheet
      if (document.querySelector('.popmenu')) closeMenus();
      else if (document.querySelector('.fpanel:not(.min)')) import('./tools.js').then(t => t.closeTopPanel());
      else closeTopSheet();
    }
  });
}

boot().catch(err => {
  console.error(err);
  document.getElementById('app').replaceChildren(h('div', { class: 'empty' }, h('h3', {}, 'Standlight could not start'), h('p', {}, String(err && err.message || err)),
    h('p', { class: 'small' }, 'If you are in Private Browsing, storage is disabled. Open Standlight in a normal Safari tab or from the Home Screen.')));
});

// MIDI pedals (opt-in, see midi.js): turns go through the reader's pedal handler, so the double-turn guard applies
export async function startMidi() {
  const M = await import('./midi.js'); if (!M.supported()) return false;
  M.onTurn(dir => import('./viewer.js').then(v => v.pedalTurn(dir)));
  return M.start();
}

/** Go back to a remembered place: the library page, and the score that was open (page, bookmark, setlist position, list).
 *  Anything that no longer exists is skipped: a deleted score leaves you on the library page. */
export async function restorePlace(place) {
  if (place.route) go(stillThere(place.route), { replace: true });
  const r = place.reader; if (!r) return false;
  const sc = state.scores.get(r.scoreId);
  if (!sc || sc.deletedAt) { rememberPlace({ reader: null }); return false; }
  const ctx = { page: r.page };
  if (r.bookmark && state.bookmarks.get(r.bookmark)) ctx.bookmark = r.bookmark;
  const sl = r.setlist && state.setlists.get(r.setlist);
  if (sl) { ctx.setlist = sl.id; ctx.index = r.index || 0; if (r.perform) ctx.perform = true; }
  else if (r.list?.length) { ctx.list = r.list.filter(id => state.scores.get(id) && !state.scores.get(id).deletedAt); ctx.listTitle = r.listTitle; ctx.browse = !!r.browse; ctx.playAll = !!r.playAll; }
  const V = await import('./viewer.js');
  await V.openScore(sc.id, ctx);
  if (r.half && V.V.open && V.V.mode === 'half') { V.V.half = 1; await V.show(); }
  return true;
}

