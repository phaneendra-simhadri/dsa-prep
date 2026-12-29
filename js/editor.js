/*
 * A small code editor for Python. The typing happens in a normal text field, so the browser's own undo, selection and
 * dictation work; a coloured copy of the text lies underneath it.
 *
 *   const ed = DR.editor(element, { text, label, input(text), run(), check() })
 *   ed.text()  ed.set(text)  ed.focus()  ed.mark('bad' | 'at', line)  marks a line and brings it into view; without a line the mark goes
 */
(function (DR) {
  'use strict';
  const U = DR.ui, { html } = U, STEP = 4, PAIR = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" }, SHUT = ')]}"\'';
  /** Coloured lines. A text over several lines is closed and opened again at each line end. */
  const lines = DR.pyLines = code => { let open = ''; return U.flat(U.python(code)).split('\n').map(l => { const s = open + l, a = s.lastIndexOf('<i class="'); open = a > s.lastIndexOf('</i>') ? s.slice(a, s.indexOf('>', a) + 1) : ''; return open ? s + '</i>' : s; }); };
  const spaces = s => /^ */.exec(s)[0], tidy = s => s.replace(/\r\n?/g, '\n').replace(/\t/g, ' '.repeat(STEP)).replace(/\u00a0/g, ' ');

  /* ---------- what a key does: (text, from, to) → [from, to, new text, caret, end of selection] or null for the usual thing ---------- */
  const K = DR.edits = {
    enter(v, a, b) {
      const from = v.lastIndexOf('\n', a - 1) + 1, line = v.slice(from, a), pad = spaces(line), code = line.replace(/#.*$/, '').trimEnd(), open = /[([{]$/.test(code), inside = open && a === from + line.trimEnd().length && PAIR[code.slice(-1)] === v[b];
      const next = open || code.endsWith(':') ? pad + ' '.repeat(STEP) : /^\s*(return|pass|break|continue|raise)\b/.test(code) && pad.length >= STEP ? pad.slice(STEP) : pad;
      return [a, b, '\n' + next + (inside ? '\n' + pad : ''), a + 1 + next.length];
    },
    /** Changes whole lines: every line that the selection touches. */
    rows(v, a, b, f) {
      const from = v.lastIndexOf('\n', a - 1) + 1, last = b > a && v[b - 1] === '\n' ? b - 1 : b, e = v.indexOf('\n', last), to = e < 0 ? v.length : e, old = v.slice(from, to).split('\n'), neu = f(old), text = neu.join('\n'); if (text === old.join('\n')) return [a, a, '', a, b];
      const first = neu[0].length - old[0].length, start = Math.max(from, a + first); return a === b ? [from, to, text, start] : [from, to, text, start, Math.max(start, b + text.length - (to - from))];
    },
    tab(v, a, b) { if (v.slice(a, b).includes('\n')) return K.rows(v, a, b, r => r.map(l => l.trim() ? ' '.repeat(STEP) + l : l)); const col = a - v.lastIndexOf('\n', a - 1) - 1, n = STEP - col % STEP; return [a, b, ' '.repeat(n), a + n]; },
    untab: (v, a, b) => K.rows(v, a, b, r => r.map(l => l.slice(Math.min(STEP, spaces(l).length)))),
    comment: (v, a, b) => K.rows(v, a, b, r => { const real = r.filter(l => l.trim()), off = real.length && real.every(l => /^\s*#/.test(l)), col = Math.min(...real.map(l => spaces(l).length)); return r.map(l => !l.trim() ? l : off ? l.replace(/^(\s*)# ?/, '$1') : l.slice(0, col) + '# ' + l.slice(col)); }),
    back(v, a, b) {
      if (a !== b || !a) return null; const from = v.lastIndexOf('\n', a - 1) + 1, before = v.slice(from, a); if (PAIR[v[a - 1]] && PAIR[v[a - 1]] === v[a]) return [a - 1, a + 1, '', a - 1];
      if (!before || before.trim()) return null; const n = (before.length - 1) % STEP + 1; return [a - n, a, '', a - n];
    },
    /** Moves the touched lines up or down. */
    move(v, a, b, by) {
      const all = v.split('\n'), row = i => v.slice(0, i).split('\n').length - 1, i = row(a), j = Math.max(i, row(b > a && v[b - 1] === '\n' ? b - 1 : b)); if (by < 0 ? !i : j === all.length - 1) return [a, a, '', a, b];
      const block = all.splice(i, j - i + 1), other = all[by < 0 ? i - 1 : i], d = by * (other.length + 1); all.splice(i + by, 0, ...block); return [0, v.length, all.join('\n'), a + d, b + d];
    },
    letter(v, a, b, c) {
      const next = v[b], prev = v[a - 1]; if (a !== b) return PAIR[c] ? [a, b, c + v.slice(a, b) + PAIR[c], a + 1, b + 1] : null;
      if (SHUT.includes(c) && next === c) return [a, a, '', a + 1];
      if (!PAIR[c] || (next && !/[\s)\]}:,]/.test(next)) || (PAIR[c] === c && prev && /[\w"']/.test(prev))) return null; return [a, a, c + PAIR[c], a + 1];
    }
  };

  let count = 0;
  DR.editor = (root, o) => {
    const id = 'ed-help-' + ++count, marks = {};
    U.morph(root, html`<div class="ed-scroll"><div class="ed-nums" aria-hidden="true"></div><div class="ed-in"><pre class="ed-show" aria-hidden="true"></pre><textarea class="ed-text" wrap="off" rows="1" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-label="${o.label || 'Your Python code'}" aria-describedby="${id}"></textarea></div></div><p class="sr" id="${id}">Tab indents. To leave the editor with the keyboard, press Escape and then Tab.</p>`);
    const [box, nums, show, area] = ['.ed-scroll', '.ed-nums', '.ed-show', '.ed-text'].map(s => root.querySelector(s)); let free = false, drawn = null, rows = 0;
    const cls = i => 'ln' + (marks.bad === i ? ' wrong' : '') + (marks.at === i ? ' at' : '');
    const paint = () => {
      const v = area.value; if (v !== drawn) { drawn = v; const all = lines(v); show.innerHTML = all.map((l, i) => '<span class="' + cls(i + 1) + '">' + (l || ' ') + '</span>').join(''); if (all.length !== rows) { rows = all.length; nums.textContent = all.map((_, i) => i + 1).join('\n'); } }
      else [...show.children].forEach((el, i) => { const c = cls(i + 1); if (el.className !== c) el.className = c; });
    };
    /** Brings a line into view, together with some lines around it. */
    const reveal = n => { const el = show.children[n - 1]; if (!el) return; const y = el.offsetTop, h = el.offsetHeight; if (y - h * 2 < box.scrollTop) box.scrollTop = Math.max(0, y - h * 3); else if (y + h * 3 > box.scrollTop + box.clientHeight) box.scrollTop = y + h * 4 - box.clientHeight; };
    const put = r => {   // through the browser's own typing, so that Ctrl+Z takes it back
      const [a, b, text, s, e] = r; if (a !== b || text) { area.setSelectionRange(a, b); let ok = false; try { ok = text ? document.execCommand('insertText', false, text) : document.execCommand('delete'); } catch (x) { ok = false; } if (!ok) { area.setRangeText(text, a, b, 'end'); area.dispatchEvent(new Event('input', { bubbles: true })); } }
      area.setSelectionRange(s, e === undefined ? s : e);
    };
    area.value = tidy(o.text || ''); paint();
    area.addEventListener('input', () => { if (/[\t\r\u00a0]/.test(area.value)) { const at = tidy(area.value.slice(0, area.selectionStart)).length; area.value = tidy(area.value); area.setSelectionRange(at, at); } marks.bad = marks.at = 0; paint(); if (o.input) o.input(area.value); });
    area.addEventListener('keydown', e => {
      if (e.isComposing) return; const v = area.value, a = area.selectionStart, b = area.selectionEnd, mod = e.ctrlKey || e.metaKey, k = e.key, leave = free; if (k === 'Escape') { free = true; return; } if (k !== 'Shift') free = false; let r = null;
      if (mod && !e.altKey) { if (k === 'Enter') { e.preventDefault(); if (!e.repeat && o.check) o.check(); return; } if (k === "'" || k === 'ä') { e.preventDefault(); if (!e.repeat && o.run) o.run(); return; } if (k === '/') r = K.comment(v, a, b); }
      else if (e.altKey && !mod) { if (k === 'ArrowUp' || k === 'ArrowDown') r = K.move(v, a, b, k === 'ArrowUp' ? -1 : 1); }
      else if (e.altKey) return;                                           // AltGr writes brackets on many keyboards
      else if (k === 'Tab') { if (leave) return; r = e.shiftKey ? K.untab(v, a, b) : K.tab(v, a, b); } else if (k === 'Enter') r = K.enter(v, a, b); else if (k === 'Backspace') r = K.back(v, a, b); else if (k.length === 1) r = K.letter(v, a, b, k);
      if (r) { e.preventDefault(); put(r); }
    });
    if (o.focus) area.addEventListener('focus', o.focus);
    return root._ed = { text: () => area.value, set(text) { area.value = tidy(text); marks.bad = marks.at = 0; paint(); box.scrollTop = 0; }, focus(end) { area.focus({ preventScroll: true }); if (end !== undefined) area.setSelectionRange(end, end); }, mark(kind, n) { if ((marks[kind] || 0) !== (n || 0)) { marks[kind] = n || 0; paint(); } if (n) reveal(n); }, put, area };
  };
})(globalThis.DR = globalThis.DR || {});
