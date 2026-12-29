/*
 * Python in the page. It runs in a worker, so an endless loop never freezes the page: whatever takes too long is stopped by
 * ending the worker and starting a new one. There are two Pythons:
 *   full    Pyodide, the real CPython for the browser. It fetches its parts from a CDN (about 6 MB, the browser keeps them).
 *   small   Brython, which consists of scripts only. It is about four times slower and takes over where a page may not fetch
 *           anything from other sites, such as the copy on claude.ai.
 *
 *   DR.py.warm()                       start loading
 *   DR.py.ask({ do, spec, args })      → { ... } what js/judge.js answers, or { late: {case, big} } or { down: true } or { stopped: true }
 *   DR.py.state                        'off' | 'loading' | 'ready' | 'busy' | 'down'
 */
(function (DR) {
  'use strict';
  const FULL = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/', SMALL = 'https://cdn.jsdelivr.net/npm/brython@3.12.4/', P = DR.py = { state: 'off', small: !!window.claude }, STEP = 6000, START = 60000;
  const LITTLE = `
    const send = m => postMessage(m);
    onmessage = e => {
      const m = e.data;
      if (m.base) {
        try {
          self.window = self; importScripts(m.base + 'brython.min.js', m.base + 'brython_stdlib.js'); const B = self.__BRYTHON__; if (!B.curdir) B.curdir = '/';
          const D = B.builtins.dict, was = D.setdefault, set = function (d, k, v) { if (!D.$contains(d, k)) D.$setitem(d, k, v === undefined ? B.builtins.None : v); return D.$getitem(d, k); };   // its own one turns numbers into text
          set.$infos = was.$infos; set.$type = was.$type; D.setdefault = set;
          B.runPythonSource(m.harness + '\\nimport javascript\\njavascript.this().skyline = api\\ndef say(s): javascript.this().tell(s)\\n', 'harness'); send({ ready: '3.12' });
        } catch (x) { send({ down: String(x && x.message || x).slice(0, 300) }); }
        return;
      }
      if (/^\\s*(from|import)\\s+sortedcontainers/m.test(JSON.parse(m.text).args.join('\\n'))) return send({ id: m.id, out: JSON.stringify({ stop: { err: 'ImportError', msg: 'sortedcontainers is not available in this copy of the app. Use bisect.insort on a list instead.', line: null } }) });
      self.tell = s => send({ id: m.id, tell: s });
      try { send({ id: m.id, out: self.skyline(m.text) }); } catch (x) { let s = ''; try { s = self.__BRYTHON__.error_trace(x); } catch (y) {} send({ id: m.id, broken: String(s || x && x.message || x).slice(-400) }); }
    };`;
  const CODE = `
    let py = null, extra = false; const send = m => postMessage(m);
    const start = async ({ base, harness }) => {
      importScripts(base + 'pyodide.js');
      py = await loadPyodide({ indexURL: base, stdout: () => {}, stderr: () => {} });
      py.runPython(harness); send({ ready: py.runPython('sys.version.split()[0]') });
    };
    onmessage = async e => {
      const m = e.data;
      if (m.base) { try { await start(m); } catch (x) { send({ down: String(x && x.message || x).slice(0, 300) }); } return; }
      try {
        if (!extra && m.text.includes('sortedcontainers')) { await py.loadPackage('sortedcontainers', { messageCallback: () => {} }); extra = true; }
        py.globals.set('say', s => send({ id: m.id, tell: s }));
        send({ id: m.id, out: py.globals.get('api')(m.text) });
      } catch (x) { send({ id: m.id, broken: String(x && x.message || x).slice(-400) }); }
    };`;
  let worker = null, job = null, waiting = [], timer = 0, ids = 0; const listeners = new Set();
  P.watch = f => { listeners.add(f); return () => listeners.delete(f); };
  const be = s => { if (P.state !== s) { P.state = s; for (const f of [...listeners]) f(s); } };
  const end = () => { clearTimeout(timer); if (worker) { worker.onmessage = worker.onerror = null; worker.terminate(); worker = null; } };
  const finish = r => { clearTimeout(timer); const j = job; job = null; if (j) j.done(r); };
  const wait = (ms, f) => { clearTimeout(timer); timer = setTimeout(f, ms); };
  const late = () => { const j = job; end(); be('off'); finish({ late: j && j.at || {} }); P.warm(); };
  const next = () => {
    if (job || P.state !== 'ready' || !waiting.length) return;
    job = waiting.shift(); be('busy'); worker.postMessage({ id: job.id, text: job.text }); wait(STEP + 4000, late);
  };
  const down = why => {
    P.why = why; end(); if (!P.small) { P.small = true; be('off'); return P.warm(); }                      // the full one cannot load here: try the small one
    P.small = !!window.claude; be('down'); const v = waiting; waiting = []; finish({ down: true }); v.forEach(j => j.done({ down: true }));
  };
  P.warm = () => {
    if (worker) return; be('loading');
    try { const url = URL.createObjectURL(new Blob([P.small ? LITTLE : CODE], { type: 'text/javascript' })); worker = new Worker(url); setTimeout(() => URL.revokeObjectURL(url), 20000); } catch (e) { return down(String(e)); }
    worker.onerror = e => { if (e.preventDefault) e.preventDefault(); if (P.state === 'loading') down(e.message || 'worker'); };
    worker.onmessage = ({ data: m }) => {
      if (m.ready) { P.version = m.ready; clearTimeout(timer); be('ready'); next(); return; }
      if (m.down) return down(m.down);
      if (!job || m.id !== job.id) return;
      if (m.tell) { const t = JSON.parse(m.tell); job.at = Object.assign({}, job.at, { case: undefined, big: undefined, prep: undefined }, t); wait(t.big ? 2500 + 8 * (t.good || 0) : t.prep ? 25000 : STEP, late); if (job.tell) job.tell(job.at); return; }
      if (m.broken !== undefined) { const deep = /call stack|recursion|RangeError/i.test(m.broken); end(); be('off'); finish(deep ? { deep: job.at || {} } : { stop: { err: 'Error', msg: m.broken, line: null } }); P.warm(); return; }
      be('ready'); finish(JSON.parse(m.out)); next();
    };
    wait(START, () => down('time'));
    worker.postMessage({ base: P.small ? SMALL : FULL, harness: DR.harness });
  };
  P.ask = (q, tell) => new Promise(done => {
    if (P.state === 'down') be('off');                                 // try again: perhaps the connection is back
    waiting.push({ id: ++ids, text: JSON.stringify(q), done, tell }); P.warm(); next();
  });
  P.stop = () => { if (!job && !waiting.length) return; const v = waiting; waiting = []; if (P.state === 'busy') { end(); be('off'); } finish({ stopped: true }); v.forEach(j => j.done({ stopped: true })); if (P.state === 'off') P.warm(); };
})(globalThis.DR = globalThis.DR || {});
