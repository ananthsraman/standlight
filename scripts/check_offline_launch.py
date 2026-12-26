#!/usr/bin/env python3
"""Offline cold launch: install Standlight online, import a score, then relaunch with the server gone.

Two kinds of "offline": every request hangs with no answer (Wi-Fi with no internet, a weak signal), and every
request fails at once (airplane mode). Either way the library or the last score must show within 3 seconds and
the score must open, all from the offline cache. Then, back online with a newer version on the server, that
version must arrive (new code on the next launch) with the imported score still there.

    python scripts/check_offline_launch.py         # BROWSER=webkit for Safari's engine
"""
import os, socket, subprocess, sys, time, threading, pathlib, re, http.server, functools
from playwright.sync_api import sync_playwright

APP = pathlib.Path(__file__).resolve().parent.parent / "app"
LIMIT_S = 3
BROWSER = os.environ.get("BROWSER", "chromium")


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0)); return s.getsockname()[1]


def hang_server(port, stop):
    srv = socket.socket(); srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind(("127.0.0.1", port)); srv.listen(64); srv.settimeout(0.2); held = []
    while not stop.is_set():
        try: held.append(srv.accept()[0])  # accept and never answer
        except socket.timeout: pass
    for c in held: c.close()
    srv.close()


class NextVersion(http.server.SimpleHTTPRequestHandler):
    """The same app, presented as the next release: a new cache version in sw.js and a new APP_VERSION."""
    def log_message(self, *a): pass
    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/sw.js", "/js/util.js"):
            body = (APP / path[1:]).read_text()
            body = re.sub(r"'(sl-v\d+)'", r"'\1-next'", body, count=1) if path == "/sw.js" else body.replace("APP_VERSION = '", "APP_VERSION = 'next-", 1)
            data = body.encode(); self.send_response(200)
            self.send_header("Content-Type", "text/javascript"); self.send_header("Cache-Control", "no-cache"); self.send_header("Content-Length", str(len(data)))
            self.end_headers(); self.wfile.write(data)
        else:
            super().do_GET()
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript", ".js": "text/javascript"}


def launch(ctx, url):
    page = ctx.new_page(); t0 = time.time()
    page.goto(url, wait_until="commit", timeout=60000)
    try:
        page.wait_for_selector(".card[data-id], #viewer canvas", timeout=30000); ready = round(time.time() - t0, 1)
    except Exception:
        ready = None
    opened = False
    if ready is not None and page.query_selector("#viewer canvas"): opened = True
    elif ready is not None:
        try: page.click(".card[data-id]", timeout=3000)
        except Exception: pass  # the app may already be reopening the last score over the library
        try: page.wait_for_selector("#viewer canvas", timeout=10000); opened = True
        except Exception: pass
    page.close()
    return ready, opened


port = free_port(); url = f"http://localhost:{port}/"
server = subprocess.Popen([sys.executable, str(APP / "serve.py"), str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
with sync_playwright() as p:
    b = p.webkit.launch() if BROWSER == "webkit" else p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1180, "height": 820})
    page = ctx.new_page(); page.goto(url)
    page.evaluate("""async () => { await navigator.serviceWorker.ready;
      const bytes = new Uint8Array(await (await fetch('demo-kit/clementi-sonatina-op36-1.pdf')).arrayBuffer());
      await (await import('./js/importer.js')).addPdf(bytes, { name: 'Offline test.pdf' }); }""")
    page.reload(); page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=20000)
    page.close()
    results = {"online": launch(ctx, url)}
    server.terminate(); server.wait()
    stop = threading.Event(); th = threading.Thread(target=hang_server, args=(port, stop)); th.start(); time.sleep(0.3)
    results["hanging"] = launch(ctx, url)
    stop.set(); th.join()
    results["failing"] = launch(ctx, url)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(NextVersion, directory=str(APP)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    page = ctx.new_page(); page.goto(url); page.wait_for_selector(".card[data-id], #viewer canvas", timeout=30000)
    try:
        page.evaluate("async () => { await (await navigator.serviceWorker.getRegistration()).update(); }")
        for _ in range(120):  # until the newer version is installed and the old version's cache is gone
            if page.evaluate("""async () => { const ks = await caches.keys();
                return ks.some(k => k.endsWith('-next')) && !ks.some(k => /^sl-v\\d+$/.test(k)); }"""): break
            time.sleep(0.25)
        page.reload(); page.wait_for_selector(".card[data-id], #viewer canvas", timeout=30000)
        updated = page.evaluate("import('./js/util.js').then(m => m.APP_VERSION.startsWith('next-'))")
        kept = page.evaluate("import('./js/db.js').then(m => [...m.state.scores.values()].some(s => s.title === 'Offline test'))")
    except Exception as e:
        print("update phase:", str(e).splitlines()[0]); updated = kept = False
    page.close(); srv.shutdown()
    b.close()
bad = False
for k, (ready, opened) in results.items():
    ok = ready is not None and ready <= LIMIT_S and opened
    bad |= not ok
    print(f"  {'PASS' if ok else 'FAIL'}  {k:<8} shown after {ready if ready is not None else '>30'} s, score opened: {opened}")
print(f"  {'PASS' if updated else 'FAIL'}  update   newer version in use after going back online: {updated}")
print(f"  {'PASS' if kept else 'FAIL'}  data     imported score still in the library after the update: {kept}")
sys.exit(1 if bad or not updated or not kept else 0)
