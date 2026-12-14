# Security review, December 2026

A focused review of Standlight as it stood after #154, following the OWASP approach for a client-only, offline web app. There is no server: the questions are what files and links from other people can do, what reaches other services, and what can lose data.

## Findings

| # | Severity | Area | Finding | Status |
|---|---|---|---|---|
| 1 | Medium (needs a malicious hub owner) | Shared Hubs | A hub listing item named `__proto__` replaced the prototype of the hub's item map. After that, every new item looked like an existing one, and its PDF overwrote an existing hub score in place. | Fixed in #155: such names are ignored, lookups use `Object.hasOwn`, and a test reproduces the original problem. |
| 2 | Low | Sign-in / offline cache | The service worker cached pages under their full address. The Dropbox and OneDrive return address (`?code=…&state=…`) was stored in Cache Storage. The code is single-use and PKCE-bound, so it could not be redeemed later, but it should not persist. | Fixed in #155: pages are cached without their query. |
| 3 | Low | Shared Hubs | Hub setlists were not type-checked. A setlist title or item that was not text broke the sync or stored odd values. | Fixed in #155: text titles and entries only, with size limits. |
| 4 | Low (data safety) | Backup restore | *Merge* and *Replace* overwrite records in the library (as their descriptions say), but unlike *Sync* they saved no restore point first. | Fixed in this PR: a restore point is saved before either. Settings › Backups lists it. |

No finding allowed script execution.

## What was checked and held up

**Script injection (XSS).**
- The Content Security Policy allows scripts only from Standlight itself, plus Google's sign-in script for Drive. It sets `object-src 'none'`, `base-uri 'self'` and `form-action 'none'`, and has no `unsafe-inline` for scripts. Injected markup could not run code.
- All text from files, hubs and backups goes through the `h()` helper as text nodes. The only `innerHTML` use is the goal ring in the dashboard, built from numbers.

**Link opener.** `safeOpen` allows only `https:`, `http:`, `mailto:` and `tel:`, and opens with `noopener,noreferrer`. `<meta name="referrer" content="no-referrer">` is set app-wide.

**Dropbox and OneDrive sign-in.**
- It uses PKCE (S256). The `state` value is checked, and the pending sign-in expires after 15 minutes. The verifier is kept in sessionStorage and removed on return.
- The code is removed from the address bar before anything else happens.
- Access tokens live in memory only and are dropped on 401.

**Imported files.**
- PDFs render through PDF.js, and MusicXML is parsed with DOMParser as XML; neither runs scripts.
- Zip and folder paths are cleaned into library folder names, which are labels, not filesystem paths.
- forScore backups: the 4SBV02 reader checks record sizes against the file, accepts only `%PDF-` for PDFs and PNG headers for pen layers, and turns dates into text.
- Pen-layer pictures are drawn with `createImageBitmap`; a file that is not an image draws nothing.

**Shared Hubs.**
- hub.json text fields are length-limited, and arrays are filtered to strings.
- Items a hub drops go to Trash (recoverable), not permanent deletion.

**Face gestures.**
- The model and its scripts are served from Standlight's own folder (cached by the service worker).
- Camera frames stay on the device. The preview appears only in *Try face gestures*.

## Accepted risks (not changed)

- **Hub list size:** since #157, a hub.json over 5 MB is not read and at most 5000 items are taken.
- **Very large files** chosen by the user can exhaust the iPad's memory during import. Since #158, a zip is checked against its own directory first: more than 2 GB unpacked or 20,000 files is refused, and single files over 1 GB are left out. A zip whose directory understates its sizes is still read. There is no data loss: the import fails and the library is untouched.
- **Hub owners are trusted with their own scores.** An update replaces the PDF of a score from that hub. If the page count changes, markings on the old pages no longer line up.
- **A Standlight backup is trusted like the library it came from.** *Merge* and *Replace* take its records and settings as they are (now with a restore point first). Backups from other people should be opened with *Sync* or not at all.
