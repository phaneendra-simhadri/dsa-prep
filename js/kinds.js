/*
 * The kinds of input a dry run can take. Each kind can read what somebody typed (or say what is wrong with it),
 * write a value back as text, write it as Python, and make a random one.
 */
globalThis.DR = globalThis.DR || {};
(function (DR) {
  'use strict';
  const bad = msg => { throw new Error(msg); };
  const split = t => t.replace(/[\[\]()]/g, ' ').split(/[\s,;]+/).filter(Boolean);
  const whole = t => /^[+-]?\d{1,9}$/.test(t) ? parseInt(t, 10) : bad(`"${t.slice(0, 20)}" is not a whole number.`);
  const inside = (x, l) => { const lo = l.min === undefined ? -99 : l.min, hi = l.max === undefined ? 99 : l.max; if (x < lo || x > hi) bad(`Use numbers from ${lo} to ${hi}.`); return x; };
  const sized = (v, l, what) => { const most = l.len || 12, least = l.least === undefined ? 1 : l.least; if (v.length > most) bad(`At most ${most} ${what}, so that it still fits on the screen.`); if (v.length < least) bad(least === 1 ? `Enter at least one ${what.replace(/s$/, '')}.` : `Enter at least ${least} ${what}.`); return v; };
  const pick = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1)), many = (r, l, f) => Array.from({ length: pick(r, l.least === undefined ? 1 : l.least, Math.min(l.len || 12, 9)) }, f);
  const small = (r, l) => pick(r, Math.max(l.min === undefined ? -9 : l.min, -9), Math.min(l.max === undefined ? 15 : l.max, 15));
  const py = DR.python = v => v === null ? 'None' : v === true ? 'True' : v === false ? 'False' : v === Infinity ? 'inf' : v === -Infinity ? '-inf' : typeof v === 'string' ? "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'" : Array.isArray(v) ? '[' + v.map(py).join(', ') + ']' : typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => (/^-?\d+$/.test(k) ? k : py(k)) + ': ' + py(x)).join(', ') + '}' : String(v);
  const list = v => v.join(', ');
  const ints = { parse: (t, l) => sized(split(t).map(x => inside(whole(x), l)), l, 'numbers'), show: list, rand: (r, l) => many(r, l, () => small(r, l)) };
  const pairs = (t, l, sep, words) => sized(split(t.replace(/\s*(-|>|:)\s*/g, '$1')).map(x => { const m = sep.exec(x); return m ? m.slice(1).filter(y => y !== undefined).map(Number) : bad(`Write ${words}, not "${x.slice(0, 20)}".`); }), l, 'pairs');
  const node = (v, l) => { const n = l.n || 8; for (const e of v) if (e[0] >= n || e[1] >= n) bad(`Use node numbers from 0 to ${n - 1}.`); else if (e[0] === e[1]) bad(`${e[0]}-${e[1]} connects a node to itself.`); return v; };
  const distinct = (v, directed) => { const s = new Set(); return v.filter(e => { const k = directed || e[0] < e[1] ? e[0] + ',' + e[1] : e[1] + ',' + e[0]; return !s.has(k) && s.add(k); }); };
  const randPairs = (r, l, f) => { const n = l.n || 8, v = []; for (let i = pick(r, 1, Math.min(l.len || 10, 9)); i--;) { const a = pick(r, 0, n - 1), b = pick(r, 0, n - 1); if (a !== b) v.push(f(a, b)); } return v.length ? v : [f(0, 1)]; };
  DR.kinds = {
    ints, list: { ...ints, parse: (t, l) => ints.parse(t, { least: 0, ...l }), rand: (r, l) => ints.rand(r, { least: 0, ...l }), py: v => `linked(${py(v)})` },
    sorted: { ...ints, parse: (t, l) => ints.parse(t, l).sort((a, b) => a - b), rand: (r, l) => ints.rand(r, l).sort((a, b) => a - b) },
    set: { ...ints, parse: (t, l) => [...new Set(ints.parse(t, l))], rand: (r, l) => [...new Set(ints.rand(r, l))] },
    int: { parse: (t, l) => inside(whole(t.trim() || bad('Enter a number.')), l), show: String, rand: (r, l) => pick(r, Math.max(l.min === undefined ? -99 : l.min, -20), Math.min(l.max === undefined ? 99 : l.max, 30)) },
    word: { parse: (t, l) => { t = t.trim().toLowerCase(); if (!/^[a-z]*$/.test(t)) bad('Use the letters a to z.'); return sized(t, l, 'letters'); }, show: v => v, rand: (r, l) => many(r, l, () => 'abc'[pick(r, 0, 2)]).join('') },
    words: { parse: (t, l) => { const v = split(t.toLowerCase()); if (!v.every(x => /^[a-z]{1,7}$/.test(x))) bad('Use words of 1 to 7 letters, with commas between them.'); return sized([...new Set(v)], l, 'words'); }, show: list, rand: (r, l) => [...new Set(many(r, l, () => Array.from({ length: pick(r, 1, 4) }, () => 'abc'[pick(r, 0, 2)]).join('')))] },
    brackets: { parse: (t, l) => { t = t.replace(/\s/g, ''); if (!/^[()[\]{}]*$/.test(t)) bad('Use only ( ) [ ] { }.'); return sized(t, l, 'brackets'); }, show: v => v, rand: (r, l) => many(r, l, () => '()[]{}'[pick(r, 0, 5)]).join('') },
    tree: {
      parse: (t, l) => { const v = split(t).map(x => /^(null|none|#|x)$/i.test(x) ? null : inside(whole(x), l)); if (!v.length || v[0] === null) bad('The first number is the root, so it can not be empty.'); const T = DR.treeOf(v); if (T.nodes.length > (l.len || 15)) bad(`At most ${l.len || 15} nodes.`); if (Math.max(...T.nodes.map(n => n.d)) > 6) bad('At most 7 levels.'); return v; },
      show: v => v.map(x => x === null ? 'null' : x).join(', '), py: v => `tree(${py(v)})`,
      rand: (r, l) => { const v = [small(r, l)]; let open = 2, d = 1; while (open && d < 5) { let next = 0; for (let i = 0; i < open; i++) if (v.filter(x => x !== null).length < (l.len || 15) && r() < 0.6) { v.push(small(r, l)); next += 2; } else v.push(null); open = next; d++; } return v; }
    },
    edges: { parse: (t, l) => node(distinct(pairs(t, l, /^(\d+)[->](\d+)$/, 'pairs such as 0-1')), l), show: v => v.map(e => e.join('-')).join(', '), rand: (r, l) => distinct(randPairs(r, l, (a, b) => [a, b])) },
    arrows: { parse: (t, l) => node(distinct(pairs(t, l, /^(\d+)[->](\d+)$/, 'pairs such as 0>1'), true), l), show: v => v.map(e => e.join('>')).join(', '), rand: (r, l) => distinct(randPairs(r, l, (a, b) => r() < 0.8 ? [Math.min(a, b), Math.max(a, b)] : [a, b]), true) },
    roads: { parse: (t, l) => node(distinct(pairs(t, l, /^(\d+)-(\d+):(\d{1,2})$/, 'roads such as 0-1:4 (from, to, length)')), l), show: v => v.map(e => e[0] + '-' + e[1] + ':' + e[2]).join(', '), rand: (r, l) => distinct(randPairs(r, l, (a, b) => [a, b, pick(r, 1, 9)])) },
    spans: { parse: (t, l) => pairs(t, l, /^(\d{1,2})-(\d{1,2})$/, 'ranges such as 2-5').map(e => { if (e[1] < e[0]) bad(`${e[0]}-${e[1]} ends before it starts.`); inside(e[1], l); return e; }), show: v => v.map(e => e.join('-')).join(', '), rand: (r, l) => many(r, { len: Math.min(l.len || 8, 7) }, () => { const a = pick(r, 0, 16); return [a, a + pick(r, 0, 6)]; }) },
    ops: {
      parse: (t, l) => sized(t.split(/[,;\n]+/).map(x => x.trim().toLowerCase().split(/\s+/)).filter(x => x[0]).map(x => x[0] === 'put' && x.length === 3 ? ['put', inside(whole(x[1]), { min: 0 }), inside(whole(x[2]), { min: 0 })] : x[0] === 'get' && x.length === 2 ? ['get', inside(whole(x[1]), { min: 0 })] : bad('Write "put 1 10" or "get 1", with commas between them.')), l, 'operations'),
      show: v => v.map(o => o.join(' ')).join(', '), rand: (r, l) => many(r, l, () => r() < 0.55 ? ['put', pick(r, 1, 4), pick(r, 1, 99)] : ['get', pick(r, 1, 4)])
    },
    matrix: {
      parse: (t, l) => { const v = t.trim().split(/\s*[\/;\n]+\s*/).filter(Boolean).map(r => split(r).map(x => inside(whole(x), l))); if (!v.length || !v[0].length || v.some(r => r.length !== v[0].length)) bad('Write rows of the same length with a / between them, such as 1 3 / 2 5.'); if (v.length > (l.rows || 5) || v[0].length > (l.cols || 6)) bad(`At most ${l.rows || 5} rows and ${l.cols || 6} columns.`); return v; },
      show: v => v.map(r => r.join(' ')).join(' / '), rand: (r, l) => { const m = pick(r, 1, l.rows || 5), n = pick(r, 1, l.cols || 6); return Array.from({ length: m }, () => Array.from({ length: n }, () => small(r, l))); }
    },
    floor: {
      parse: (t, l) => { const v = t.trim().split(/[\s,/]+/); if (!v.every(x => /^[.#]+$/.test(x) && x.length === v[0].length)) bad('Use rows of the same length made of . and #.'); if (v.length > (l.rows || 6) || v[0].length > (l.cols || 9)) bad(`At most ${l.rows || 6} rows and ${l.cols || 9} columns.`); return v; },
      show: v => v.join(' '), rand: (r, l) => { const m = pick(r, 1, l.rows || 5), n = pick(r, 1, l.cols || 7); return Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => (i || j) && r() < 0.3 ? '#' : '.').join('')); }
    }
  };
  for (const k in DR.kinds) DR.kinds[k].py = DR.kinds[k].py || py;
})(globalThis.DR);
