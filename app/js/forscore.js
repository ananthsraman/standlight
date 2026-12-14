// forScore migration: best-effort reader for .4sb (backup/archive), .4sc (score container),
// .4ss (setlist, incl. the open XML format), plus metadata plists (XML or binary, incl. NSKeyedArchiver).
// forScore's formats are proprietary and undocumented, so every step is heuristic and defensive:
//   1. If the file is a zip → unpack every PDF (keeping folders) and read any plist/xml/csv inside for metadata.
//   2. If it's a plist → mine it for {filename → metadata} records and setlists, apply to the library.
//   3. Otherwise → carve embedded PDFs straight out of the bytes.
import { state, saveScore, newScore, saveBookmark, uid, setSetting, putFile, getAnnotations, putAnnotations, db } from './db.js';
import { ensurePages } from './pdf.js';
import { addPdf, unzip, parseCSV, importCsvMetadata } from './importer.js';
import { cleanPath, joinPath, titleFromFilename, toast } from './util.js';
import { newSetlist, addToSetlist } from './model.js';

const td = new TextDecoder();
const isZip = b => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
const isBplist = b => td.decode(b.slice(0, 8)) === 'bplist00';
const isXml = b => /^\s*<(\?xml|!DOCTYPE|plist|forScore)/i.test(td.decode(b.slice(0, 200)));

export async function importForScoreFile(file, destPath = '', ui = null) {
  const base = titleFromFilename(file.name);
  const result = { added: 0, scores: [], meta: 0 };
  const log = (m, c) => ui && ui.log(m, c);

  // forScore backups and archives are read record by record from the file: an archive can be several hundred MB
  if (BACKUP_MAGIC.test(td.decode(await readRange(file, 0, 12)))) return importBackupV2(file, file.name, log, result, ui);
  const bytes = new Uint8Array(await file.arrayBuffer());

  if (isZip(bytes)) {
    const files = await unzip(bytes);
    const pdfs = [], metas = [];
    for (const [name, data] of Object.entries(files)) {
      if (name.endsWith('/')) continue;
      if (/\.pdf$/i.test(name)) pdfs.push([name, data]);
      else if (/\.(plist|xml|4ss|csv|tsv|json)$/i.test(name) || isBplist(data) || isXml(data)) metas.push([name, data]);
      else if (/\.4sc$/i.test(name)) { const r = await importForScoreFile(new File([data], name.split('/').pop()), destPath, ui); result.added += r.added; result.scores.push(...r.scores); }
    }
    const records = [];
    const setlists = [];
    for (const [name, data] of metas) {
      try {
        if (/\.(csv|tsv)$/i.test(name)) { await importCsvMetadata(td.decode(data)); continue; }
        if (/\.json$/i.test(name)) { mine(JSON.parse(td.decode(data)), records, setlists); continue; }
        const obj = parseAnyPlist(data);
        if (obj && obj.__forScoreSetlist) setlists.push(obj.__forScoreSetlist);
        else if (obj) mine(obj, records, setlists);
      } catch (e) { log(`${name}: metadata not readable (${e.message})`, 'muted'); }
    }
    const recByFile = indexRecords(records);
    let i = 0;
    for (const [name, data] of pdfs) {
      i++; ui && ui.set(i, pdfs.length, `forScore: ${name.split('/').pop()}`);
      const parts = name.split('/'); const fname = parts.pop();
      // forScore keeps files flat in Documents; drop generic container dirs
      const rel = parts.filter(p => !/^(documents|forscore|files|scores|data|contents?)$/i.test(p)).join('/');
      const rec = recByFile.get(fname.toLowerCase());
      try {
        const r = await addPdf(data, { name: fname, path: joinPath(destPath, rel), meta: rec ? toMeta(rec) : {} });
        if (!r.duplicate) { result.added++; result.scores.push(r.score); }
        if (rec) result.meta++;
        if (rec?.bookmarks?.length && !r.duplicate) for (const b of rec.bookmarks) await saveBookmark({ id: uid('b_'), scoreId: r.score.id, title: b.title, start: Math.min(b.start, r.score.pageCount), end: Math.min(b.end, r.score.pageCount), createdAt: Date.now() });
      } catch (e) { log(`${fname}: ${e.message}`, 'err'); }
    }
    await applySetlists(setlists, log);
    log(`forScore: ${result.added} scores, metadata matched for ${result.meta}, ${setlists.length} setlists`);
    return result;
  }

  if (isXml(bytes) || isBplist(bytes)) {
    const obj = parseAnyPlist(bytes);
    if (obj && obj.__forScoreSetlist) { await applySetlists([obj.__forScoreSetlist], log); return result; }
    const records = [], setlists = [];
    mine(obj, records, setlists);
    const n = applyRecordsToLibrary(records);
    await applySetlists(setlists, log);
    // Metadata only: it applies to PDFs already in the library
    log(`forScore metadata: updated ${n} existing scores, ${setlists.length} setlists.` + (n === 0 ? ' None of these scores are in the library yet; once their PDFs are imported, importing this file again applies it.' : ''));
    // Also carve any embedded PDFs (4sc containers)
  }

  const carved = carvePdfs(bytes);
  let i = 0;
  for (const pdf of carved) {
    i++;
    try {
      const r = await addPdf(pdf, { name: carved.length === 1 ? base + '.pdf' : `${base} ${i}.pdf`, path: destPath });
      if (!r.duplicate) { result.added++; result.scores.push(r.score); }
    } catch (e) { log(`${file.name} part ${i}: ${e.message}`, 'err'); }
  }
  if (!carved.length && !isXml(bytes) && !isBplist(bytes)) log(`${file.name}: no music found inside. forScore shares scores as PDFs: select them, then Share › Save to Files.`, 'err');
  return result;
}

// forScore's own backup (Tools › Backup; automatic backups too): "<--4SBV02-->" or "<--4SBV03-->", then records of
// [16-byte decimal name length][16-byte decimal size][name][payload], to the end of the file. The first record is the
// library: gzip of a plist keyed "<file>|<field>", "<file>|<page>|<field>" and "&SET;<setlist>" (items {FilePath,
// Title}). The others are pen layers named "<file>|<page>.png". An archive (V03 seen) also holds the PDFs, named
// "{%DOCUMENTS_DIR%}/<file>.pdf", gzipped.
const BACKUP_MAGIC = /^<--4SBV0\d-->$/;
const readRange = async (file, a, b) => new Uint8Array(await file.slice(a, b).arrayBuffer());
// The record list of a backup file: names and where each payload sits, without reading the payloads
export async function list4sb(file) {
  const recs = [], n = file.size; let i = 12;
  while (i + 32 <= n) {
    const h = await readRange(file, i, i + 32);
    const nl = parseInt(td.decode(h.subarray(0, 16)).trim(), 10), sz = parseInt(td.decode(h.subarray(16, 32)).trim(), 10);
    if (!(nl >= 0 && nl < 4096 && sz >= 0)) break;
    const start = i + 32 + nl; if (start + sz > n) break;
    // Archives name files "{%DOCUMENTS_DIR%}/<file>.pdf" (pen layers too); the library refers to them as "<file>.pdf"
    recs.push({ name: td.decode(await readRange(file, i + 32, start)).replace(/^\{%[A-Z_]+%\}\//, ''), start, size: sz }); i = start + sz;
  }
  return recs;
}
export function read4sbV2(bytes) {
  const num = (a, b) => parseInt(td.decode(bytes.slice(a, b)).trim(), 10);
  const recs = []; let i = 12;
  while (i + 32 <= bytes.length) {
    const nl = num(i, i + 16), sz = num(i + 16, i + 32); if (!(nl >= 0 && sz >= 0)) break;
    const start = i + 32 + nl; if (start + sz > bytes.length) break;
    recs.push({ name: td.decode(bytes.slice(i + 32, start)), data: bytes.subarray(start, start + sz) }); i = start + sz;
  }
  return recs;
}
// Names as forScore and Files may spell them: case, accents, punctuation, ".pdf", and the " 2" / "(1)" / " copy"
// that Save to Files adds when a name is taken
export function normName(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/\.pdf$/, '').replace(/(\s*\(\d+\)|\s+copy(\s+\d+)?|\s+\d)$/, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
async function importBackupV2(file, fname, log, result, ui = null) {
  const recs = await list4sb(file);
  // One payload at a time, ungzipped (forScore gzips some twice); null if it isn't gzip data
  const payload = async r => { let d = await readRange(file, r.start, r.start + r.size); try { while (d[0] === 0x1f && d[1] === 0x8b) d = window.fflate.gunzipSync(d); } catch { return null; } return d; };
  let lib;
  try { if (!recs.length) throw new Error('no records'); lib = parseAnyPlist(window.fflate.gunzipSync(await readRange(file, recs[0].start, recs[0].start + recs[0].size))) || {}; }
  catch (e) { log(`${fname}: the library inside this forScore backup is not readable (${e.message}).`, 'err'); return result; }
  const files = {}, setlists = [];
  for (const [k, v] of Object.entries(lib)) {
    if (k.startsWith('&SET;')) { setlists.push({ title: k.slice(5), items: (Array.isArray(v) ? v : []).map(it => ({ kind: 'score', path: String(it?.FilePath || ''), title: String(it?.Title || '') })) }); continue; }
    const parts = k.split('|'); if (parts.length !== 2 || !/\.pdf$/i.test(parts[0])) continue;
    const r = files[parts[0]] || (files[parts[0]] = { file: parts[0] });
    if (parts[1] === 'bookmarks') r.bookmarks = (Array.isArray(v) ? v : []).map(b => ({ title: String(b?.Title || 'Bookmark'), page: Math.max(1, parseInt(b?.['First Page']) || 1) }));
    else if (['title', 'bpm', 'composer', 'composers', 'genre', 'genres', 'tags', 'key', 'rating', 'difficulty'].includes(parts[1])) r[parts[1].replace(/^(composer|genre)$/, '$1s')] = v instanceof Date ? v.toISOString() : v;
  }
  // An archive (Tools › Backup › + › Archive) also carries the PDFs themselves
  // A file already in Standlight under the same name was imported before (re-importing an archive adds nothing new).
  // Identical PDFs under different names stay separate scores, as they were in forScore, each with its own details.
  let added = 0, already = 0;
  const have = new Set([...state.scores.values()].filter(s => !s.deletedAt && s.filename).map(s => s.filename.toLowerCase()));
  const pdfRecs = recs.slice(1).filter(r => /\.pdf$/i.test(r.name) && !r.name.includes('|'));
  for (const [k, r] of pdfRecs.entries()) {
    if (ui?.cancelled) break;
    ui && ui.set(k + 1, pdfRecs.length, `forScore archive: PDF ${k + 1} of ${pdfRecs.length}`);
    const d = await payload(r); if (!d) continue;
    if (td.decode(d.slice(0, 5)) !== '%PDF-') continue;
    const name = r.name.split('/').pop(); if (have.has(name.toLowerCase())) { already++; continue; }
    try { const a = await addPdf(d, { name, path: 'forScore', dedupe: false }); if (!a.duplicate) { added++; result.added++; result.scores.push(a.score); } }
    catch (e) { log(`${r.name}: ${e.message}`, 'err'); }
  }
  // Pen layers: "<file>|<page>.png", gzipped (twice in the backups seen), page counted from 1
  const pens = {}; let penCount = 0;
  for (const r of recs.slice(1)) {
    const m = /^(.*\.pdf)\|(\d+)\.png$/i.exec(r.name); if (!m) continue;
    const d = await payload(r); if (!d || d[0] !== 0x89 || d[1] !== 0x50) continue;
    (pens[m[1]] ||= []).push({ page: parseInt(m[2]), f: await putFile(new Blob([d], { type: 'image/png' }), `${m[1]} p${m[2]} markings.png`) }); penCount++;
  }
  const total = Object.keys(files).length;
  // Kept until every score has arrived, so PDFs imported later (in any order) still get their details
  for (const [f, list] of Object.entries(pens)) if (files[f]) files[f].pens = list;
  await setSetting('forScorePending', { name: fname, at: Date.now(), files, setlists, setlistsDone: false });
  const r = await applyForScorePending();
  const s = [`forScore backup: ${total} scores and ${setlists.length} setlists listed`];
  if (added) s.push(`${added} PDFs added from the archive`);
  if (already) s.push(`${already} PDFs from it already in Standlight`);
  s.push(`details applied to ${r.matched} scores` + (r.bookmarks ? ` (${r.bookmarks} bookmarks)` : '') + (r.pens ? `, pen markings on ${r.pens} pages` : ''));
  if (r.setlists) s.push(`${r.setlists} setlists added`);
  if (r.left) s.push(`${r.left} of its scores not in Standlight yet; their details apply when those PDFs are imported`);
  if (penCount > r.pens && r.left) s.push(`pen markings on ${penCount - r.pens} pages kept for them`);
  result.meta = r.matched; result.summary = s.join(' · ');
  log(result.summary, r.matched ? '' : 'err');
  return result;
}

// forScore's pen layer for a page becomes a picture over that page, in a "forScore markings" layer that can be
// hidden or deleted like any other (the strokes themselves are not editable)
async function layPens(s, pens) {
  if (!pens.length) return 0;
  ensurePages(s);
  s.layers = s.layers?.length ? s.layers : [{ id: 'L1', name: 'Markings', visible: true }];
  if (!s.layers.some(l => l.id === 'forScore')) s.layers.push({ id: 'forScore', name: 'forScore markings', visible: true });
  let n = 0;
  for (const p of pens) {
    const e = s.pages.find(x => x.src === p.page - 1); if (!e) continue;
    const rec = await getAnnotations(s.id, e.uid);
    // A page that already has its forScore layer (the same backup imported again) keeps it; the new copy isn't needed
    if (rec.items.some(it => it.t === 'img' && it.l === 'forScore' && it.f !== p.f)) { await db.del('files', p.f); continue; }
    if (!rec.items.some(it => it.t === 'img' && it.f === p.f)) { rec.items.unshift({ t: 'img', f: p.f, x1: 0, y1: 0, x2: 1, y2: 1, l: 'forScore' }); await putAnnotations(rec); }
    (s.markingFiles ||= []).includes(p.f) || s.markingFiles.push(p.f); n++;
  }
  await saveScore(s);
  return n;
}

// Apply a kept forScore backup to scores in the library (all, or the ones just imported)
export async function applyForScorePending(scores = null) {
  const pend = state.settings.forScorePending;
  const out = { matched: 0, bookmarks: 0, setlists: 0, left: 0, pens: 0 };
  if (!pend || !pend.files) return out;
  const byFile = new Map(), byNorm = new Map();
  for (const r of Object.values(pend.files)) {
    byFile.set(r.file.toLowerCase(), r);
    for (const n of [normName(r.file), normName(r.title)]) if (n && !byNorm.has(n)) byNorm.set(n, r);
  }
  const used = new Set();
  for (const s of scores || [...state.scores.values()]) {
    if (s.deletedAt) continue;
    const fn = (s.filename || '').split('/').pop();
    const r = byFile.get(fn.toLowerCase()) || byNorm.get(normName(fn)) || byNorm.get(normName(s.title));
    if (!r || used.has(r.file)) continue;
    used.add(r.file);
    Object.assign(s, toMeta(r)); await saveScore(s); out.matched++;
    const have = new Set([...state.bookmarks.values()].filter(b => b.scoreId === s.id).map(b => b.title));
    for (const b of r.bookmarks || []) if (!have.has(b.title)) { const p = Math.min(b.page, s.pageCount || b.page); await saveBookmark({ id: uid('b_'), scoreId: s.id, title: b.title, start: p, end: p }); out.bookmarks++; }
    out.pens += await layPens(s, r.pens || []);
    delete pend.files[r.file];
  }
  // Setlists once some of their scores are here; earlier they'd be all placeholders
  if (out.matched && !pend.setlistsDone) {
    const findMatch = it => { const n = normName(it.path.split('/').pop()) || normName(it.title); return [...state.scores.values()].find(s => !s.deletedAt && (normName((s.filename || '').split('/').pop()) === n || normName(s.title) === n)); };
    for (const sl of pend.setlists) for (const it of sl.items) { const m = findMatch(it); if (m) { it.path = m.filename || it.path; it.title = m.title; } }
    out.setlists = await applySetlists(pend.setlists, null); pend.setlistsDone = true;
  }
  out.left = Object.keys(pend.files).length;
  await setSetting('forScorePending', out.left ? pend : null);
  return out;
}

// Find embedded PDF byte ranges
export function carvePdfs(b) {
  const starts = [], out = [];
  const find = (pat, from) => { outer: for (let i = from; i <= b.length - pat.length; i++) { for (let j = 0; j < pat.length; j++) if (b[i + j] !== pat[j]) continue outer; return i; } return -1; };
  const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d], EOF = [0x25, 0x25, 0x45, 0x4f, 0x46];
  let p = 0;
  while ((p = find(PDF, p)) >= 0) { starts.push(p); p += 5; if (starts.length > 2000) break; }
  for (let k = 0; k < starts.length; k++) {
    const s = starts[k], limit = k + 1 < starts.length ? starts[k + 1] : b.length;
    let e = -1, q = s;
    while (true) { const f = find(EOF, q); if (f < 0 || f >= limit) break; e = f; q = f + 5; }
    if (e > s) { let end = e + 5; while (end < limit && (b[end] === 0x0a || b[end] === 0x0d)) end++; out.push(b.slice(s, end)); }
  }
  return out;
}

// ---------- plist parsing ----------
export function parseAnyPlist(bytes) {
  if (isBplist(bytes)) return unarchive(parseBplist(bytes));
  const text = td.decode(bytes);
  if (/<forScore[^>]*kind="setlist"/i.test(text)) return { __forScoreSetlist: parse4ssXml(text) };
  return unarchive(parseXmlPlist(text));
}

export function parseXmlPlist(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const root = doc.querySelector('plist > *') || doc.documentElement;
  const conv = el => {
    switch (el.tagName) {
      case 'dict': { const o = {}; const kids = Array.from(el.children); for (let i = 0; i < kids.length; i += 2) o[kids[i].textContent] = kids[i + 1] ? conv(kids[i + 1]) : null; return o; }
      case 'array': return Array.from(el.children).map(conv);
      case 'string': return el.textContent;
      case 'integer': return parseInt(el.textContent, 10);
      case 'real': return parseFloat(el.textContent);
      case 'true': return true; case 'false': return false;
      case 'date': return el.textContent;
      case 'data': return { __data: el.textContent.trim().slice(0, 64) };
      default: return el.textContent;
    }
  };
  return conv(root);
}

export function parseBplist(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const T = b.length - 32;
  const offSize = b[T + 6], refSize = b[T + 7];
  const num = Number(dv.getBigUint64(T + 8)), top = Number(dv.getBigUint64(T + 16)), tableOff = Number(dv.getBigUint64(T + 24));
  const readN = (pos, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + b[pos + i]; return v; };
  const offsets = []; for (let i = 0; i < num; i++) offsets.push(readN(tableOff + i * offSize, offSize));
  const memo = new Map();
  const obj = (ref, depth = 0) => {
    if (depth > 200) return null;
    if (memo.has(ref)) return memo.get(ref);
    let pos = offsets[ref]; const m = b[pos]; const hi = m >> 4, lo = m & 15; pos++;
    const len = () => { if (lo !== 15) return lo; const im = b[pos] & 15; const n = 1 << im; const v = readN(pos + 1, n); pos += 1 + n; return v; };
    let v = null;
    switch (hi) {
      case 0: v = lo === 8 ? false : lo === 9 ? true : null; break;
      case 1: { const n = 1 << lo; v = n === 8 ? Number(dv.getBigInt64(pos)) : readN(pos, n); break; }
      case 2: v = lo === 2 ? dv.getFloat32(pos) : dv.getFloat64(pos); break;
      case 3: v = new Date((978307200 + dv.getFloat64(pos)) * 1000).toISOString(); break;
      case 4: { const n = len(); v = { __data: n, __bytes: b.slice(pos, pos + Math.min(n, 4e6)) }; break; }
      case 5: { const n = len(); v = String.fromCharCode(...b.slice(pos, pos + n)); break; }
      case 6: { const n = len(); let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(dv.getUint16(pos + i * 2)); v = s; break; }
      case 8: v = { __uid: readN(pos, lo + 1) }; break;
      case 10: case 12: { const n = len(); v = []; memo.set(ref, v); for (let i = 0; i < n; i++) v.push(obj(readN(pos + i * refSize, refSize), depth + 1)); return v; }
      case 13: { const n = len(); v = {}; memo.set(ref, v); for (let i = 0; i < n; i++) { const k = obj(readN(pos + i * refSize, refSize), depth + 1); v[String(k)] = obj(readN(pos + (n + i) * refSize, refSize), depth + 1); } return v; }
      default: v = null;
    }
    memo.set(ref, v);
    return v;
  };
  return obj(top);
}

// Resolve NSKeyedArchiver graphs into plain objects
export function unarchive(o) {
  if (!o || typeof o !== 'object' || !o.$objects || !o.$top) return o;
  const objs = o.$objects; const memo = new Map();
  const res = (x, d = 0) => {
    if (d > 60) return null;
    if (x && typeof x === 'object' && '__uid' in x) {
      const id = x.__uid; if (memo.has(id)) return memo.get(id);
      const raw = objs[id];
      if (raw === '$null') return null;
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        if (raw['NS.keys'] && raw['NS.objects']) { const out = {}; memo.set(id, out); raw['NS.keys'].forEach((k, i) => out[String(res(k, d + 1))] = res(raw['NS.objects'][i], d + 1)); return out; }
        if (raw['NS.objects']) { const out = []; memo.set(id, out); raw['NS.objects'].forEach(v => out.push(res(v, d + 1))); return out; }
        if ('NS.string' in raw) return raw['NS.string'];
        if ('NS.time' in raw) return new Date((978307200 + raw['NS.time']) * 1000).toISOString();
        if ('NS.relative' in raw) return res(raw['NS.relative'], d + 1);
        const out = {}; memo.set(id, out);
        for (const [k, v] of Object.entries(raw)) if (k !== '$class') out[k] = res(v, d + 1);
        return out;
      }
      return raw;
    }
    if (Array.isArray(x)) return x.map(v => res(v, d + 1));
    return x;
  };
  const top = {}; for (const [k, v] of Object.entries(o.$top)) top[k] = res(v);
  return top;
}

// The open .4ss XML setlist format
export function parse4ssXml(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const root = doc.documentElement;
  return {
    title: root.getAttribute('title') || 'Imported Setlist',
    items: Array.from(root.children).map(el => ({ kind: el.tagName.toLowerCase(), title: el.getAttribute('title') || '', path: el.getAttribute('path') || '', data: el.getAttribute('data') || '' })),
  };
}

// ---------- Heuristic mining ----------
const KEYMAP = [
  [/^(file|filename|path|documentpath|relativepath|url|name)$/i, 'file'],
  [/title/i, 'title'], [/composer|artist|author/i, 'composers'], [/genre/i, 'genres'], [/^tags?$|keywords/i, 'tags'],
  [/label/i, 'labels'], [/rating/i, 'rating'], [/difficulty/i, 'difficulty'], [/^key$|keysig|musicalkey/i, 'key'],
  [/bpm|tempo/i, 'bpm'], [/duration|length/i, 'duration'], [/reference/i, 'reference'], [/library|libraries/i, 'folder'],
];
function mine(o, records, setlists, depth = 0, parentKey = '') {
  if (!o || typeof o !== 'object' || depth > 40) return;
  if (Array.isArray(o)) {
    if (/setlist/i.test(parentKey) && o.length) { /* list of setlists */ }
    o.forEach(x => mine(x, records, setlists, depth + 1, parentKey)); return;
  }
  const keys = Object.keys(o);
  const rec = {};
  for (const k of keys) {
    const v = o[k];
    for (const [re, f] of KEYMAP) if (re.test(k) && (typeof v === 'string' || typeof v === 'number' || (Array.isArray(v) && v.every(x => typeof x === 'string')))) { if (!(f in rec)) rec[f] = v; break; }
  }
  let file = typeof rec.file === 'string' ? rec.file : null;
  if (!file) for (const k of keys) if (typeof o[k] === 'string' && /\.pdf$/i.test(o[k])) { file = o[k]; break; }
  // bookmarks: any array of dicts with a title and a start page
  const bms = [];
  for (const k of keys) if (/bookmark/i.test(k) && Array.isArray(o[k])) for (const b of o[k]) {
    if (!b || typeof b !== 'object') continue;
    const t = b.title || b.name || b.Title;
    const st = parseInt(b.startPage ?? b.start ?? b.firstPage ?? b.page ?? b.StartPage);
    if (t && st > 0) bms.push({ title: String(t), start: st, end: Math.max(st, parseInt(b.endPage ?? b.end ?? b.lastPage ?? b.EndPage) || st) });
  }
  if (file && /\.pdf$/i.test(file) && (rec.title || rec.composers || rec.genres || rec.tags || rec.rating != null || bms.length)) records.push({ ...rec, file, bookmarks: bms });
  // setlist-looking dict: has a title and an array of pdf references
  const title = o.title || o.name || o.Title || o.Name;
  for (const k of keys) {
    const v = o[k];
    if (Array.isArray(v) && typeof title === 'string' && (/setlist/i.test(parentKey + k) || /items|scores|contents/i.test(k))) {
      const files = v.map(x => typeof x === 'string' ? x : (x && typeof x === 'object' ? (Object.values(x).find(y => typeof y === 'string' && /\.pdf$/i.test(y))) : null)).filter(x => typeof x === 'string' && /\.pdf$/i.test(x));
      if (files.length) setlists.push({ title, items: files.map(f => ({ kind: 'score', path: f })) });
    }
  }
  for (const k of keys) mine(o[k], records, setlists, depth + 1, k);
}
function indexRecords(records) {
  const m = new Map();
  for (const r of records) m.set(String(r.file).split('/').pop().toLowerCase(), r);
  return m;
}
const arr = v => Array.isArray(v) ? v.map(String) : (v ? String(v).split(/[,;\n]/).map(s => s.trim()).filter(Boolean) : []);
function toMeta(r) {
  const m = {};
  if (r.title) m.title = String(r.title);
  if (r.composers) m.composers = arr(r.composers);
  if (r.genres) m.genres = arr(r.genres);
  if (r.tags) m.tags = arr(r.tags);
  if (r.labels) m.labels = arr(r.labels);
  if (r.rating != null) m.rating = Math.max(0, Math.min(5, parseInt(r.rating) || 0));
  if (r.difficulty != null) m.difficulty = Math.max(0, Math.min(3, parseInt(r.difficulty) || 0));
  if (r.key) m.key = String(r.key);
  if (r.bpm) m.bpm = parseInt(r.bpm) || 0;
  if (r.duration) m.duration = parseInt(r.duration) || 0;
  if (r.reference) m.reference = String(r.reference);
  if (r.folder && typeof r.folder === 'string') m.path = cleanPath('forScore/' + r.folder);
  return m;
}
function applyRecordsToLibrary(records) {
  const idx = indexRecords(records); let n = 0;
  for (const s of state.scores.values()) {
    const r = s.filename && idx.get(s.filename.toLowerCase());
    if (r) { Object.assign(s, toMeta(r)); saveScore(s); n++; }
  }
  return n;
}
async function applySetlists(setlists, log) {
  const findScore = (p, title) => {
    const fn = (p || '').split('/').pop().toLowerCase();
    const tl = (title || '').toLowerCase();
    const live = Array.from(state.scores.values()).filter(s => !s.deletedAt);
    return live.find(s => (s.filename || '').toLowerCase() === fn) ||
      live.find(s => (s.filename || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') === fn.normalize('NFD').replace(/[̀-ͯ]/g, '')) ||
      (tl && live.find(s => s.title.toLowerCase() === tl)) ||
      live.find(s => s.title.toLowerCase() === titleFromFilename(fn));
  };
  let made = 0;
  for (const sl of setlists) {
    // Already here from an earlier import of the same backup
    if ([...state.setlists.values()].some(x => !x.deletedAt && x.folder === 'forScore' && x.title === (sl.title || 'forScore Setlist'))) continue;
    const nsl = await newSetlist(sl.title || 'forScore Setlist', 'forScore'); made++;
    const items = [];
    for (const it of sl.items) {
      if (it.kind === 'placeholder') { items.push({ type: 'placeholder', title: it.title }); continue; }
      let s = findScore(it.path, it.kind === 'score' ? it.title : '');
      if (!s && it.data) {
        try {
          const bin = Uint8Array.from(atob(it.data), c => c.charCodeAt(0));
          s = (await addPdf(bin, { name: it.path || (it.title + '.pdf'), path: 'forScore' })).score;
        } catch { }
      }
      if (s) items.push({ type: 'score', id: s.id });
      else items.push({ type: 'placeholder', title: (it.title || it.path) + ' (missing)' });
    }
    await addToSetlist(nsl, items);
    log && log(`Setlist “${nsl.title}”: ${items.length} items`);
  }
  return made;
}
