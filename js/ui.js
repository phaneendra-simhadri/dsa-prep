/*
 * Small rendering core. Views return markup built with html`...`, which escapes every value that goes into it,
 * and morph() turns the page into that markup by changing only what differs, so focus, scrolling and typing survive.
 */
(function (DR) {
  'use strict';
  const U = DR.ui = {}, ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
  const esc = U.esc = s => String(s).replace(/[&<>"']/g, c => ESC[c]), raw = U.raw = s => new Raw(s);
  const flat = v => v === null || v === undefined || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(flat).join('') : esc(v);
  const html = U.html = (parts, ...values) => { let o = parts[0]; for (let i = 0; i < values.length; i++) o += flat(values[i]) + parts[i + 1]; return raw(o); };
  U.flat = flat;
  /** Inline text with `code` and **bold**. */
  const rich = U.rich = s => raw(esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'));

  /* ---------- morph ---------- */
  const keyOf = n => n.nodeType === 1 ? n.id || n.getAttribute('data-key') : null;
  const alike = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeName !== 'INPUT' || a.type === b.type);
  const patch = (a, b) => {
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    const own = a.hasAttribute('data-keep');
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(name === 'open' && a.nodeName === 'DETAILS')) a.removeAttribute(name);
    if (own && b.hasAttribute('data-keep')) return;                     // this subtree looks after itself
    const tag = a.nodeName;
    if (tag === 'INPUT') { if (a.type === 'checkbox' || a.type === 'radio') { if (a.checked !== b.checked) a.checked = b.checked; } else if (a !== document.activeElement && a.type !== 'file' && a.value !== b.value) a.value = b.value; }
    else if (tag === 'TEXTAREA') { if (a !== document.activeElement && a.value !== b.value) a.value = b.value; return; }
    children(a, b);
    if (tag === 'SELECT' && a !== document.activeElement && a.value !== b.value) a.value = b.value;
  };
  const children = (a, b) => {
    const keyed = new Map(); for (let c = a.firstChild; c; c = c.nextSibling) { const k = keyOf(c); if (k) keyed.set(k, c); }
    let cur = a.firstChild;
    for (let n = b.firstChild, after; n; n = after) {
      after = n.nextSibling; const k = keyOf(n); let hit = k ? keyed.get(k) : cur && !keyOf(cur) ? cur : null;
      if (hit && !alike(hit, n)) hit = null;
      if (hit) { if (hit === cur) cur = cur.nextSibling; else a.insertBefore(hit, cur); if (k) keyed.delete(k); patch(hit, n); }
      else a.insertBefore(n, cur);
    }
    while (cur) { const gone = cur; cur = cur.nextSibling; a.removeChild(gone); }
  };
  U.morph = (root, markup) => { const t = document.createElement('template'); t.innerHTML = flat(markup); children(root, t.content); };

  /* ---------- icons: 24 px grid, drawn with a 1.8 px line ---------- */
  const I = {
    today: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.500 10.500z"/>', calendar: '<rect x="3.500" y="5" width="17" height="15.500" rx="2.500"/><path d="M3.500 10h17M8 2.800v4M16 2.800v4"/>',
    path: '<circle cx="6" cy="18.500" r="2.500"/><circle cx="18" cy="5.500" r="2.500"/><path d="M8.500 18.500H15a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h6.500" transform="translate(0 .500)"/>', practice: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".800" fill="currentColor"/>',
    problems: '<path d="M9 6h11.500M9 12h11.500M9 18h11.500"/><path d="M3.500 6l1.200 1.200L7 4.900M3.500 12l1.200 1.200L7 10.900M3.500 18l1.200 1.200L7 16.900"/>', progress: '<path d="M4 20.500V13M9.300 20.500V8.500M14.700 20.500v-6M20 20.500V4"/>', plan: '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.500"/><circle cx="9" cy="17" r="2.500"/>',
    reference: '<path d="M4 5.500A2.500 2.500 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500z"/><path d="M4 20.500A2.500 2.500 0 0 1 6.500 18M20 18v3H6.500A2.500 2.500 0 0 1 4 20.500M8.500 7.500h7"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', more: '<circle cx="5" cy="12" r="1.300" fill="currentColor"/><circle cx="12" cy="12" r="1.300" fill="currentColor"/><circle cx="19" cy="12" r="1.300" fill="currentColor"/>',
    ready: '<path d="M4 5h12.500v8.500H10L6.500 17v-3.500H4z"/><path d="M19.500 9v8.500h-2.500V20.500l-3.500-3H11"/>',
    code: '<path d="M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5"/>', out: '<path d="M8 5.500h10.500V16M18 6L6 18"/>', play: '<path d="M7.500 4.800l11.500 7.200-11.500 7.200z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>', back: '<path d="M20 12H4.500M11 5.500L4.500 12l6.500 6.500"/>', forward: '<path d="M4 12h15.500M13 5.500l6.500 6.500-6.500 6.500"/>', next: '<path d="M9 5l7 7-7 7"/>', prev: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M5 9l7 7 7-7"/>', restart: '<path d="M4.500 12a7.500 7.500 0 1 0 2.300-5.400L4.500 8.800"/><path d="M4.500 4v4.800h4.800"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.300l3.500 2"/>', check: '<path d="M4.500 12.500l5 5 10-11"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', copy: '<rect x="8.500" y="8.500" width="12" height="12" rx="2.500"/><path d="M15.500 8.500V6A2.500 2.500 0 0 0 13 3.500H6A2.500 2.500 0 0 0 3.500 6v7A2.500 2.500 0 0 0 6 15.500h2.500"/>', eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>', video: '<rect x="2.500" y="5.500" width="19" height="13" rx="3.500"/><path d="M10 9.200l5 2.800-5 2.800z" fill="currentColor"/>',
    bulb: '<path d="M9 17.500h6M10 20.500h4M8.700 14.800A6 6 0 1 1 15.300 14.800c-.500.500-.800 1.200-.800 1.700h-5c0-.500-.300-1.200-.800-1.700z"/>', bug: '<rect x="7.500" y="8" width="9" height="12" rx="4.500"/><path d="M9 8a3 3 0 0 1 6 0M12 12v8M3.500 13.500h4M16.500 13.500h4M4.500 7.500l3.300 2.300M19.500 7.500l-3.300 2.300M4.500 20l3.300-2.500M19.500 20l-3.300-2.500"/>', talk: '<path d="M4 5.500h16v11H11l-4.500 4v-4H4z"/>', save: '<path d="M12 3.500v11M7.500 10.500L12 15l4.500-4.500M4 19.500h16"/>', load: '<path d="M12 15V4M7.500 8L12 3.500 16.500 8M4 19.500h16"/>',
    spark: '<path d="M12 3l1.900 5.600L19.500 10.500l-5.600 1.900L12 18l-1.900-5.600L4.500 10.500l5.600-1.900z"/><path d="M19 16.500v4M17 18.500h4"/>', skip: '<path d="M5 5.500l8 6.500-8 6.500zM18.500 5.500v13" /><path d="M5 5.500l8 6.500-8 6.500z" fill="currentColor"/>', bolt: '<path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z"/>'
  };
  const icon = U.icon = (name, size) => raw('<svg class="icon" viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" aria-hidden="true">' + I[name].replace(/(\.\d)00\b/g, '$1') + '</svg>');
  /** Difficulty as one, two or three bars next to its name. */
  U.DIFF = [null, 'Easy', 'Medium', 'Hard'];
  U.level = d => html`<span class="diff"><svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true">${[1, 2, 3].map(k => html`<rect x="${(k - 1) * 5}" y="${9 - k * 3}" width="4" height="${3 + k * 3}" rx="1" class="${k <= d ? 'on' : ''}"/>`)}</svg>${U.DIFF[d]}</span>`;

  /* ---------- words and numbers ---------- */
  U.plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
  U.time = m => { m = Math.round(m); if (m < 60) return m + ' min'; const h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); };
  const local = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  U.date = (s, o) => local(s).toLocaleDateString('en-GB', o || { day: 'numeric', month: 'long' });
  U.long = s => U.date(s, { weekday: 'long', day: 'numeric', month: 'long' });
  U.short = s => U.date(s, { day: 'numeric', month: 'short' });
  U.full = s => U.date(s, { day: 'numeric', month: 'long', year: 'numeric' });
  U.near = (s, today) => { const k = DR.engine.diff(today, s); return k === 0 ? 'today' : k === 1 ? 'tomorrow' : k === -1 ? 'yesterday' : k > 1 && k < 7 ? 'on ' + U.date(s, { weekday: 'long' }) : k < 0 && k > -31 ? -k + ' days ago' : U.short(s) + (s.slice(0, 4) !== today.slice(0, 4) ? ' ' + s.slice(0, 4) : ''); };
  U.gap = k => k === 1 ? 'tomorrow' : k < 14 ? 'in ' + k + ' days' : k < 60 ? 'in ' + Math.round(k / 7) + ' weeks' : 'in ' + Math.round(k / 30) + ' months';
  /** `2^n * n` with a real superscript and a middle dot. */
  U.pow = s => raw(esc(s).replace(/\^(\w+)/g, '<sup>$1</sup>').replace(/ \* /g, ' · '));
  /** "log n per pick" -> O(log n) per pick; "n push, 1 pop" -> O(n) push, O(1) pop. */
  U.cost = c => {
    if (/^(output|Catalan|exponential)$/.test(c)) return { output: 'size of the output', Catalan: 'the Catalan numbers', exponential: 'exponential' }[c];
    const both = /^(\S+) push, (\S+) pop$/.exec(c); if (both) return 'O(' + both[1] + ') push, O(' + both[2] + ') pop';
    const [, a, b] = /^(.*?)( per \w+| amortised| expected| average)?$/.exec(c); return U.pow('O(' + a + ')' + (b || ''));
  };

  /* ---------- short messages at the bottom of the screen ---------- */
  let toastTimer = 0;
  U.toast = (text, o) => {
    const box = document.getElementById('toast'); if (!box) return; const opt = o || {};
    U.morph(box, html`<div class="toast" data-key="${Date.now()}">${opt.art || ''}<p>${text}</p>${opt.label ? html`<button type="button" data-do="toast-action">${opt.label}</button>` : ''}<button type="button" class="quiet" data-do="toast-close" aria-label="Close this message">${icon('x', 18)}</button></div>`);
    U.toastAction = opt.action || null; clearTimeout(toastTimer); toastTimer = setTimeout(U.untoast, opt.ms || (opt.label ? 9000 : 5000));
  };
  U.untoast = () => { clearTimeout(toastTimer); const box = document.getElementById('toast'); if (box) U.morph(box, ''); U.toastAction = null; };
  U.reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  U.copy = text => navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).catch(() => old(text)) : old(text);
  const old = text => new Promise((ok, fail) => { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); const done = document.execCommand && document.execCommand('copy'); t.remove(); done ? ok() : fail(new Error('copy')); });

  /* ---------- Python colouring: a tiny tokenizer, good enough for the templates ---------- */
  const PY = /("""[\s\S]*?"""|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(#.*)|\b(def|class|return|if|elif|else|for|while|in|not|and|or|is|break|continue|pass|import|from|as|lambda|nonlocal|global|yield|None|True|False)\b|\b(\d[\d_]*(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()/g;
  U.python = code => { let o = '', at = 0; for (const m of code.matchAll(PY)) { o += esc(code.slice(at, m.index)); const k = m[1] ? 's' : m[2] ? 'c' : m[3] ? 'k' : m[4] ? 'n' : 'f'; o += '<i class="' + k + '">' + esc(m[0]) + '</i>'; at = m.index + m[0].length; } return raw(o + esc(code.slice(at))); };
  /** Code as numbered lines. `mark(i)` may return a class for line i. */
  U.code = (code, mark) => html`<pre class="code"><code>${flat(U.python(code)).split('\n').map((l, i) => raw('<span class="ln ' + (mark ? mark(i) || '' : '') + '">' + (l || ' ') + '</span>'))}</code></pre>`;
})(globalThis.DR = globalThis.DR || {});
