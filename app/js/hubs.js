// Shared Hubs: subscribe to a library someone else maintains (a teacher, section leader, band
// librarian). One person updates the hub; everyone's Standlight picks up new/changed/removed parts
// automatically. Your own annotations on hub scores are kept across updates.
//
// A hub is either:
//   • a URL to a hub.json manifest (GitHub, GitHub Pages, Netlify, any static host with CORS), or
//   • a public Google Drive folder link (subfolders become folders).
// hub.json: { "name", "notes", "items": [{ "path": "Etudes/Kreutzer", "title", "composers": [], "file": "Etudes/Kreutzer/No2.pdf", "version": "sha-or-date", "tags": [] }],
//             "setlists": [{ "title", "items": ["Etudes/Kreutzer/No2.pdf", …] }] }
import { state, saveHub, saveScore, saveSetlist, putFile, db, uid, notify } from './db.js';
import { h, icon, btn, sheet, toast, promptDlg, confirmDlg, fmtAgo, cleanPath, joinPath, saveFile, menu, baseName, count, titleFromFilename } from './util.js';
import { addPdf, progressUI } from './importer.js';
import { defaultPages, loadDocFromData, inspectPdf, makeThumb, forgetDoc } from './pdf.js';
import { scoresIn, sortScores } from './model.js';

const HUB_ROOT = 'Hubs';

export async function renderHubs(content, top) {
  const L = await import('./library.js');
  L.topbar(top, { title: 'Shared Hubs', actions: [btn('Join', () => subscribeFlow(), { icon: 'plus', class: 'sm primary' })] });
  const hubs = Array.from(state.hubs.values());
  content.replaceChildren(
    h('div', { class: 'banner' }, icon('hub', 28), h('div', {}, h('b', {}, 'One library, kept in sync for everyone. '),
      'A teacher, section leader or band librarian keeps a hub up to date; everyone who joins gets new parts, corrections and setlists automatically — no more emailing PDFs. Your own markings stay on your copy.')),
    hubs.length ? h('div', { class: 'list' }, hubs.map(hb => h('div', { class: 'lrow', onclick: () => import('./app.js').then(a => a.go({ name: 'hub', id: hb.id })) },
      icon('hub', 22), h('div', { class: 'grow' }, h('div', { class: 'ttl' }, hb.name), h('div', { class: 'sub' }, `${count(scoresIn(hubFolder(hb), true).length, 'score')} · synced ${fmtAgo(hb.lastSync)}` + (hb.error ? ' · ⚠︎ ' + hb.error : ''))),
      btn('Sync', e => { e.stopPropagation(); syncHub(hb, true); }, { class: 'sm', icon: 'sync' })))) : null,
    h('div', { class: 'section-h' }, 'Join a hub'),
    h('p', { class: 'small muted' }, 'Someone sent you a hub link: paste it here.'),
    h('div', { class: 'row gap wrap' }, btn('Join with a Link', () => subscribeFlow(), { icon: 'link', class: 'primary' })),
    h('div', { class: 'section-h' }, 'Share your own folder'),
    h('p', { class: 'small muted' }, 'Pick a folder; Standlight puts it in your Google Drive and gives you a link to send. Scores you add or change later reach everyone who joined. (Also on any folder: long-press › Share Folder.)'),
    btn('Share a Folder…', () => L.pickFolder('Folder to share', f => hubSetup(f)), { icon: 'export' }),
    h('p', { class: 'small muted' }, 'Already keep your PDFs in a shared Google Drive, Dropbox or OneDrive folder? Its folder link works as a hub link too. Dropbox and OneDrive need a one-time free key: Settings › Advanced › Dropbox & OneDrive.'));}

// Names that are object internals in JavaScript; a hub item or setlist entry with one of these is ignored
const RESERVED = /^(__proto__|constructor|prototype)$/;
const HUB_JSON_MAX = 5e6, HUB_ITEMS_MAX = 5000;
function hubFolder(hb) { return joinPath(HUB_ROOT, hb.folderName || hb.name); }

export async function renderHub(content, top, r) {
  const hb = state.hubs.get(r.id);
  const L = await import('./library.js');
  if (!hb) return import('./app.js').then(a => a.go({ name: 'hubs' }, { replace: true }));
  L.topbar(top, { title: hb.name, actions: [btn('Sync now', () => syncHub(hb, true), { icon: 'sync', class: 'sm primary' }), btn('More', e => menu(e.currentTarget, [
    { label: 'Pin to Sidebar', icon: 'pin', fn: () => L.pin({ type: 'hub', ref: hb.id, title: hb.name }) },
    { label: 'Open Folder', icon: 'folder', fn: () => import('./app.js').then(a => a.go({ name: 'folder', path: hubFolder(hb) })) },
    { label: hb.auto === false ? 'Turn On Auto-sync' : 'Turn Off Auto-sync', icon: 'clock', fn: async () => { hb.auto = hb.auto === false; await saveHub(hb); } },
    { label: 'Copy Link', icon: 'link', fn: () => navigator.clipboard.writeText(hb.url).then(() => toast('Link copied')) },
    { label: 'Leave Hub…', icon: 'trash', danger: true, fn: () => leaveHub(hb) },
  ]), { icon: 'more', iconOnly: true, class: 'ghost' })] });
  const scores = sortScores(scoresIn(hubFolder(hb), true), 'title');
  const setlists = Array.from(state.setlists.values()).filter(s => s.hubId === hb.id);
  content.replaceChildren(
    hb.notes ? h('div', { class: 'banner' }, icon('info'), h('div', { style: { whiteSpace: 'pre-wrap' } }, hb.notes)) : null,
    h('div', { class: 'small muted' }, `${({ drive: 'Google Drive folder', dropbox: 'Dropbox folder', onedrive: 'OneDrive folder' })[hb.kind] || 'Web hub'} · last synced ${fmtAgo(hb.lastSync)}` + (hb.lastChanges ? ` · ${hb.lastChanges}` : '') + (hb.error ? ` · ⚠︎ ${hb.error}` : '')),
    setlists.length ? [h('div', { class: 'section-h' }, 'Setlists from this hub'), h('div', { class: 'list' }, setlists.map(sl => h('div', { class: 'lrow', onclick: () => L.playSetlist(sl) }, icon('setlist', 20), h('div', { class: 'grow ttl' }, sl.title), icon('play', 16))))] : null,
    h('div', { class: 'section-h' }, 'Scores'),
    L.collection(scores, { showPath: true }) || h('p', { class: 'muted' }, 'Nothing synced yet.'));
}

export async function subscribeFlow() {
  // a link that isn't one stays in the box with the reason under it, so a small typo doesn't mean pasting it again
  const url = await promptDlg('Paste the link you were sent', { placeholder: 'A Google Drive, Dropbox or OneDrive folder link, or a hub.json address', ok: 'Join', autocapitalize: 'off', check: linkProblem });
  if (!url) return;
  return subscribeTo(url.trim());
}
const NOT_A_LINK = 'That doesn’t look like a folder link. Paste a Google Drive, Dropbox or OneDrive shared-folder link, or a hub.json address.';
export async function linkProblem(url) {
  if (!url) return 'No link entered';
  const C = await import('./cloudhubs.js');
  return /drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|open\?id=)[\w-]+/.test(url) || C.detectLink(url) || /^https:\/\/\S+$/i.test(url) ? '' : NOT_A_LINK;
}
export async function subscribeTo(url) {
  const drive = url.match(/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|open\?id=)([\w-]+)/);
  const C = await import('./cloudhubs.js'); const cloud = C.detectLink(url);
  if (!drive && !cloud && !/^https:\/\//i.test(url)) return toast(NOT_A_LINK, 6000);
  const hb = { id: uid('h_'), url, kind: drive ? 'drive' : cloud || 'url', driveId: drive?.[1], name: 'New Hub', items: {}, lastSync: 0, auto: true, createdAt: Date.now() };
  if (cloud && !C.hasToken(cloud)) return C.startSignIn(cloud, { action: 'subscribe', url }).catch(e => toast(e.message, 6000));
  try {
    const r = await syncHub(hb, true, true);
    toast(r?.added ? `Added ${count(r.added, 'score')} to “${hb.name}”` : `Joined “${hb.name}”. It has no scores yet; new ones arrive when it’s updated.`, 6000);
    import('./app.js').then(a => a.go({ name: 'hub', id: hb.id }));
  } catch { /* the progress sheet says why, in plain words */ }
}

/** Why joining didn't work, in plain words. A Drive folder that isn't shared by link answers 'not found'. */
export const DRIVE_NOT_SHARED = 'Google Drive didn’t open that folder. Standlight can open a Drive folder only when it’s shared as “Anyone with the link”; the person who sent it sets that in Google Drive (Share › General access). School and work accounts often don’t allow it.';
export function joinProblem(hb, e) {
  const msg = e?.message || String(e);
  if (hb.kind === 'drive' && /not found|HTTP 40[34]|permission|insufficient/i.test(msg)) return DRIVE_NOT_SHARED;
  return 'Couldn’t join: ' + hubProblem(e);
}
// Fetch remote listing → [{key, path, title, version, fetch(): Promise<ArrayBuffer>, meta}]
async function remoteListing(hb, interactive = false) {
  if (hb.kind === 'dropbox' || hb.kind === 'onedrive') {
    const C = await import('./cloudhubs.js');
    const r = await C.cloudListing(hb, interactive);
    hb.name = hb.name === 'New Hub' ? r.name : hb.name;
    return { items: r.items };
  }
  if (hb.kind === 'drive') {
    const D = await import('./drive.js');
    const { name, files } = await D.listPublicTree(hb.driveId);
    hb.name = hb.name === 'New Hub' ? name : hb.name;
    return { items: files.filter(f => /pdf$/i.test(f.mimeType) || /\.pdf$/i.test(f.name)).map(f => ({ key: f.id, path: f.path, title: titleFromFilename(f.name), file: f.name, version: f.md5Checksum || f.modifiedTime, fetch: () => D.downloadPublic(f.id) })), setlists: [], notes: '' };
  }
  const res = await fetch(hb.url, { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  // hub.json is someone else's: a listing over 5 MB is not read, and at most 5000 items are taken
  const text = await res.text();
  if (text.length > HUB_JSON_MAX) throw new Error(`The hub's list file is ${Math.round(text.length / 1e6)} MB; Standlight reads hub lists up to 5 MB.`);
  let m; try { m = JSON.parse(text); } catch { throw new Error('The hub\u2019s list file isn\u2019t valid JSON.'); }
  if (!m || typeof m !== 'object') throw new Error('The hub\u2019s list file isn\u2019t valid JSON.');
  hb.name = (typeof m.name === 'string' && m.name.trim().slice(0, 80)) || hb.name;
  const base = new URL(hb.url, location.href);
  return {
    notes: typeof m.notes === 'string' ? m.notes.slice(0, 2000) : '',
    setlists: Array.isArray(m.setlists) ? m.setlists.filter(x => x && typeof x === 'object' && typeof x.title === 'string' && x.title.trim()).slice(0, 200)
      .map(x => ({ title: x.title.slice(0, 200), items: (Array.isArray(x.items) ? x.items : []).filter(r => typeof r === 'string' && !RESERVED.test(r)).slice(0, 2000) })) : [],
    items: (Array.isArray(m.items) ? m.items.slice(0, HUB_ITEMS_MAX) : []).filter(it => it && typeof it.file === 'string' && it.file.length < 500 && !RESERVED.test(it.file)).map(it => ({ key: it.file, path: cleanPath(it.path ?? it.file.split('/').slice(0, -1).join('/')), title: it.title, file: it.file, version: it.version || it.sha || it.updated || '', meta: it, fetch: async () => { const r = await fetch(new URL(it.url || encodeURI(it.file), base), { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + it.file); return r.arrayBuffer(); } })),
  };
}

// The browser's own network error ('Failed to fetch', Safari's 'Load failed') says nothing useful: say what happened instead
export function hubProblem(e) {
  const msg = e?.message || String(e);
  if (e?.name !== 'TypeError' || !/fetch|load failed|network/i.test(msg)) return msg;
  return navigator.onLine === false ? 'This device is offline, so the hub couldn’t be checked.'
    : 'The hub link couldn’t be reached: the site didn’t answer, or it doesn’t let other sites read its files.';
}
export async function syncHub(hb, verbose = false, isNew = false) {
  const ui = verbose ? progressUI(isNew ? 'Joining the hub' : 'Syncing ' + hb.name) : null;
  try {
    const remote = await remoteListing(hb, verbose);
    hb.folderName = hb.folderName || hb.name.replace(/\//g, '-');
    hb.notes = remote.notes;
    hb.items = hb.items || {};
    const own = k => Object.hasOwn(hb.items, k) ? hb.items[k] : undefined;
    const seen = new Set();
    let added = 0, updated = 0, removed = 0, i = 0;
    for (const it of remote.items) {
      i++; ui && ui.set(i, remote.items.length, it.title || it.file);
      seen.add(it.key);
      const local = own(it.key);
      const score = local && state.scores.get(local.scoreId);
      const path = joinPath(hubFolder(hb), it.path);
      // hub.json comes from someone else: only accept plain text / numbers of sane length
      const S = v => typeof v === 'string' ? v.slice(0, 200) : '', A = v => Array.isArray(v) ? v.filter(x => typeof x === 'string').map(x => x.slice(0, 100)).slice(0, 30) : null, m = it.meta || {};
      const meta = { title: S(it.title) || titleFromFilename(baseName(it.file)), ...(A(m.composers) ? { composers: A(m.composers) } : {}), ...(A(m.tags) ? { tags: A(m.tags) } : {}), ...(A(m.genres) ? { genres: A(m.genres) } : {}), ...(S(m.key) ? { key: S(m.key) } : {}), ...(Number.isFinite(+m.bpm) && +m.bpm > 0 && +m.bpm < 1000 ? { bpm: +m.bpm } : {}) };
      if (score && local.version === it.version && it.version) {
        if (score.path !== path) { score.path = path; await saveScore(score); }
        if (score.deletedAt) { /* user deleted it locally — respect that */ }
        continue;
      }
      const buf = await it.fetch();
      if (score) {
        // update file in place; keep score id so annotations/bookmarks/setlists survive
        const doc = await loadDocFromData(new Uint8Array(buf.slice(0)));
        const info = await inspectPdf(doc); doc.destroy();
        const oldFile = score.fileId;
        score.fileId = await putFile(new Blob([buf], { type: 'application/pdf' }), it.file);
        forgetDoc(oldFile); await db.del('files', oldFile);
        if (info.pageCount !== score.pageCount) { score.pageCount = info.pageCount; score.pages = defaultPages(info.pageCount); }
        Object.assign(score, meta, { path });
        score.thumb = await makeThumb(score, score.pages[0]);
        score.hub = { hubId: hb.id, remote: it.key, updatedAt: Date.now() };
        await saveScore(score); updated++;
        hb.items[it.key] = { scoreId: score.id, version: it.version };
      } else {
        const r = await addPdf(buf, { name: baseName(it.file) || 'score.pdf', path, meta, dedupe: false, source: hb.url });
        r.score.hub = { hubId: hb.id, remote: it.key, updatedAt: Date.now() };
        await saveScore(r.score); added++;
        hb.items[it.key] = { scoreId: r.score.id, version: it.version };
      }
    }
    for (const [key, local] of Object.entries(hb.items)) {
      if (seen.has(key)) continue;
      const s = state.scores.get(local.scoreId);
      if (s && !s.deletedAt) { s.deletedAt = Date.now(); await saveScore(s); removed++; }
      delete hb.items[key];
    }
    // setlists
    for (const rs of remote.setlists || []) {
      let sl = Array.from(state.setlists.values()).find(s => s.hubId === hb.id && s.hubTitle === rs.title);
      if (!sl) sl = { id: uid('l_'), title: rs.title, folder: joinPath(HUB_ROOT, hb.folderName), hubId: hb.id, hubTitle: rs.title, items: [], createdAt: Date.now() };
      sl.items = (rs.items || []).map(ref => { const loc = own(ref); return loc ? { type: 'score', id: loc.scoreId } : { type: 'placeholder', title: baseName(ref).replace(/\.pdf$/i, '') }; });
      await saveSetlist(sl);
    }
    hb.lastSync = Date.now(); hb.error = '';
    hb.lastChanges = (added || updated || removed) ? `${added} new, ${updated} updated, ${removed} removed` : 'up to date';
    await saveHub(hb);
    ui && ui.done(isNew ? (added ? `Added ${count(added, 'score')} to “${hb.name}”` : 'Joined: no scores in it yet') : hb.lastChanges);
    if (!verbose && (added || updated || removed)) toast(`Hub “${hb.name}”: ${hb.lastChanges}`, 6000, { label: 'View', fn: () => import('./app.js').then(a => a.go({ name: 'hub', id: hb.id })) });
    return { added, updated, removed };
  } catch (e) {
    if (e.name !== 'NeedSignIn') console.error(e);
    hb.error = hubProblem(e);
    if (!isNew) await saveHub(hb);
    ui && (ui.log(isNew ? joinProblem(hb, e) : hb.error, 'err'), ui.done(isNew ? 'Couldn’t join' : 'Sync failed', null, { failed: true }));
    if (isNew) throw e;
  }
}

export async function autoSyncHubs() {
  if (!navigator.onLine) return;
  for (const hb of state.hubs.values()) if (hb.auto !== false && Date.now() - (hb.lastSync || 0) > 3600e3) {
    // syncHub reports what changed itself. A check that fails is shown on the hub's page, not repeated at every launch
    // with the result of the last check that worked.
    try {
      await syncHub(hb, false);
    } catch (e) { if (!/sign in/i.test(e.message)) console.warn('hub sync', e); }
  }
}

async function leaveHub(hb) {
  const n = scoresIn(hubFolder(hb), true).length;
  const choice = await new Promise(res => menu(null, [
    { label: `Leave and delete its ${count(n, 'score')}`, icon: 'trash', danger: true, fn: () => res('delete') },
    { label: 'Leave but keep the scores as my own', icon: 'folder', fn: () => res('keep') },
    { label: 'Cancel', fn: () => res(null) },
  ], { title: 'Leave ' + hb.name + '?' }));
  if (!choice) return;
  for (const s of state.scores.values()) if (s.hub?.hubId === hb.id) { if (choice === 'delete') s.deletedAt = Date.now(); s.hub = null; await saveScore(s); }
  for (const sl of Array.from(state.setlists.values())) if (sl.hubId === hb.id) { delete sl.hubId; await saveSetlist(sl); }
  state.hubs.delete(hb.id); await db.del('hubs', hb.id); notify('hubs');
  import('./app.js').then(a => a.go({ name: 'hubs' }, { replace: true }));
}

// ---------- Sharing a folder ----------
const fk = (el, k, disabled = false) => { el.dataset.fk = k; el.disabled = disabled; return el; };
// One entry point, one question: keep people updated (a hub) or send a one-time copy.
export function shareFolderFlow(folder) {
  const scores = scoresIn(folder, true);
  if (!scores.length) return toast('That folder is empty');
  const name = baseName(folder) || 'Library';
  const choice = (ic, title, sub, fn, fk) => h('button', { type: 'button', class: 'gi click share-choice', 'data-fk': fk, onclick: fn }, icon(ic, 28), h('div', { class: 'grow' }, h('b', {}, title), h('div', { class: 'small muted' }, sub)), icon('fwd', 16));
  const sh = sheet(`Share “${name}”`, h('div', { class: 'dlg' },
    h('p', {}, `${count(scores.length, 'score')}. How should the other people get ${scores.length === 1 ? 'it' : 'them'}?`),
    h('div', { class: 'group' },
      choice('hub', 'Keep them updated', 'A shared hub. They join once with a link; scores you add or change here reach them.', () => { sh.close(); hubSetup(folder); }, 'hub'),
      choice('share', 'Send a one-time copy', 'One file for AirDrop, Messages or Mail. Changes after that don’t reach them.', () => { sh.close(); import('./export.js').then(m => m.sendFolder(folder)); }, 'copy'))), { size: 'small' });
  return sh;
}
/** Settings, scrolled to the Google Drive part (the Client ID box), so it isn't a hunt down the page. */
export async function openDriveSetup() {
  (await import('./app.js')).go({ name: 'settings' });
  for (let i = 0; i < 40; i++) { const el = document.querySelector('input[placeholder$=".apps.googleusercontent.com"]'); if (el) { const d = el.closest('details'); if (d) d.open = true; return el.closest('section')?.scrollIntoView({ block: 'start' }); } await new Promise(r => setTimeout(r, 50)); }
}
// Kept for links from older menus
export const publishHubFlow = folder => hubSetup(folder);

/** The hub step: name, markings and an optional message on one screen, then Publish (or what publishing needs). */
export function hubSetup(folder) {
  const scores = scoresIn(folder, true);
  if (!scores.length) return toast('That folder is empty');
  const driveReady = !!state.settings.driveClientId;
  const nameIn = h('input', { type: 'text', value: baseName(folder) || 'Hub', 'aria-label': 'Hub name', 'data-fk': 'name' });
  const annIn = h('input', { type: 'checkbox', 'data-fk': 'ann' });
  const notesIn = h('textarea', { rows: 3, 'data-fk': 'notes', placeholder: 'e.g. Concert Dec 14: bring the Brahms. New bowings in mvt 2.' });
  const opts = () => ({ name: nameIn.value.trim() || baseName(folder) || 'Hub', notes: notesIn.value.trim(), ann: annIn.checked });
  const sh = sheet('Keep them updated', h('div', { class: 'dlg hub-setup' },
    h('label', { class: 'field' }, 'Hub name', nameIn),
    h('label', { class: 'row gap' }, annIn, h('span', {}, 'Include my markings', h('div', { class: 'small muted' }, 'Drawn into the PDFs, so members see your bowings, cuts and fingerings.'))),
    h('details', {}, h('summary', {}, 'Add a message for members (optional)'), notesIn),
    driveReady
      ? h('p', { class: 'small muted' }, `The ${count(scores.length, 'score')} go into a folder in your Google Drive that anyone with the link can view. You get the link to send.`)
      : h('div', { class: 'banner warn' }, icon('drive'), h('div', {},
          h('b', {}, 'Google Drive isn’t connected to Standlight yet. '),
          'A hub is published to a folder in your Google Drive. Connecting Drive is a one-time setup: a free Client ID from Google Cloud, about 5 minutes, in Settings › Advanced › Google Drive.',
          h('div', { class: 'row gap', style: { marginTop: '8px' } }, fk(btn('Open Google Drive Setup', () => { sh.close(); openDriveSetup(); }, { class: 'sm' }), 'setup')))),
    h('div', { class: 'row end gap' }, btn('Cancel', () => sh.close()),
      fk(btn('Publish to Google Drive', async () => { const o = opts(); sh.close(); const files = await buildHubFiles(folder, o); if (files) publishToDrive(o.name, files); }, { class: 'primary', icon: 'drive' }), 'publish', !driveReady)),
    h('details', { class: 'small' }, h('summary', {}, 'Advanced: host it somewhere else'),
      h('p', { class: 'small muted' }, 'Save a hub package (.zip) with a hub.json, for GitHub, Netlify or any website that lets other sites read its files. Members join with the hub.json address.'),
      fk(btn('Save Hub Package (.zip)', async () => { const o = opts(); sh.close(); const files = await buildHubFiles(folder, o); if (files) saveFile(new Blob([window.fflate.zipSync(files)], { type: 'application/zip' }), o.name + ' (hub).zip'); }, { class: 'sm', icon: 'zip' }), 'zip'))), { size: 'small' });
  return sh;
}

/** The hub's files: each score's PDF (with markings if asked), hub.json and a README. Null if it was stopped. */
export async function buildHubFiles(folder, { name, notes = '', ann = false }) {
  const scores = scoresIn(folder, true);
  const { buildPdf } = await import('./export.js');
  const ui = progressUI('Packaging ' + name);
  const files = {}; const items = [];
  const setlists = Array.from(state.setlists.values()).filter(sl => (sl.items || []).some(it => it.type === 'score' && scores.some(s => s.id === it.id)));
  let i = 0;
  const fileFor = new Map();
  for (const s of scores) {
    if (ui.cancelled) { ui.close(); return null; }
    i++; ui.set(i, scores.length, s.title);
    const rel = cleanPath(s.path).slice(cleanPath(folder).length).replace(/^\//, '');
    let file = joinPath(rel, s.title.replace(/[\\/:*?"<>|]+/g, '-') + '.pdf');
    while (files[file]) file = file.replace(/\.pdf$/, '-2.pdf');
    const bytes = ann ? await buildPdf(s, { annotations: true }) : new Uint8Array(await (await (await import('./db.js')).getFileBlob(s.fileId)).arrayBuffer());
    files[file] = [bytes, { level: 0 }];
    const ver = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', bytes))).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
    items.push({ path: rel, file, title: s.title, composers: s.composers, genres: s.genres, tags: s.tags, key: s.key, bpm: s.bpm || undefined, version: ver });
    fileFor.set(s.id, file);
  }
  const manifest = { name, notes: notes || '', updated: new Date().toISOString(), generator: 'Standlight', items, setlists: setlists.map(sl => ({ title: sl.title, items: sl.items.filter(it => it.type === 'score' && fileFor.has(it.id)).map(it => fileFor.get(it.id)) })) };
  files['hub.json'] = [window.fflate.strToU8(JSON.stringify(manifest, null, 2)), { level: 6 }];
  files['README.txt'] = [window.fflate.strToU8(`Standlight Hub: ${name}\n\nPublish the CONTENTS of this folder to any website that allows cross-origin requests, e.g.:\n • GitHub: create a public repo, upload everything, then share https://raw.githubusercontent.com/<you>/<repo>/main/hub.json\n • Netlify Drop (app.netlify.com/drop): drag the folder, share https://<site>.netlify.app/hub.json\n\nOr upload the PDFs (keeping subfolders) to a Google Drive folder shared as “Anyone with the link” and share that folder link.\n\nMembers: Standlight › Shared Hubs › Join with a Link, and paste the link.\nTo update: change the folder in Standlight, share it again, and re-upload. Everyone syncs automatically.\n`), { level: 6 }];
  ui.close();
  return files;
}

// What to say when Google didn't make the folder viewable by link
export const PUBLIC_BLOCKED = 'Google didn’t allow this folder to be opened by anyone with the link, so members can’t join yet. School and work Google accounts often block that kind of sharing. A personal Google account allows it; or, in Google Drive, set the folder’s General access to “Anyone with the link”.';
async function publishToDrive(name, files) {
  let r;
  try { r = await (await import('./drive.js')).publishFolderToDrive(name, files); }
  catch (e) { return toast(e.message || String(e), 8000); }
  if (r) publishedSheet(name, r);
}
/** After publishing: the link with one big Copy / Share, and one line on what the other person does. */
export function publishedSheet(name, { link, isPublic, error = '', note = '' }) {
  const copy = () => navigator.clipboard.writeText(link).then(() => toast('Link copied')).catch(() => toast('The link couldn’t be copied here; select it above and copy it.'));
  return sheet(isPublic ? `“${name}” is shared` : `“${name}” is in your Drive, not shared yet`, h('div', { class: 'dlg hub-published' },
    isPublic ? null : h('div', { class: 'banner warn' }, icon('info'), h('div', {}, PUBLIC_BLOCKED, error ? h('div', { class: 'tiny muted' }, 'Google said: ' + error) : null)),
    h('div', { class: 'code', style: { userSelect: 'all' } }, link),
    h('div', { class: 'row gap wrap' },
      fk(btn('Copy Link', copy, { class: 'primary big', icon: 'link' }), 'copy'),
      navigator.share ? btn('Share…', () => navigator.share({ url: link, title: name }).catch(() => { }), { class: 'big', icon: 'share' }) : null),
    h('p', {}, (isPublic ? 'They open' : 'Once the folder can be opened by link, they open') + ' Standlight › Shared Hubs › Join with a Link, and paste it. When you add or change scores in this folder, share it again and everyone gets the changes.'),
    note ? h('p', { class: 'small muted' }, note) : null), { size: 'small' });
}
