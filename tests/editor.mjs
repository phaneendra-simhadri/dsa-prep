/* What the keys of the code editor do (js/editor.js).   node tests/editor.mjs
   | is the cursor. Two of them are the ends of a selection. null means: the browser does what it always does. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const js = path.join(path.dirname(fileURLToPath(import.meta.url)), '../js'); globalThis.DR = {}; for (const f of ['ui', 'editor']) vm.runInThisContext(readFileSync(path.join(js, f + '.js'), 'utf8'));
const DR = globalThis.DR;
const press = (key, s, ...more) => {
  const a = s.indexOf('|'), last = s.lastIndexOf('|'), b = last > a ? last - 1 : a, text = s.replaceAll('|', ''), r = DR.edits[key](text, a, b, ...more); if (!r) return null;
  const [from, to, put, c, d] = r, v = text.slice(0, from) + put + text.slice(to); return d === undefined || d === c ? v.slice(0, c) + '|' + v.slice(c) : v.slice(0, c) + '|' + v.slice(c, d) + '|' + v.slice(d);
};
const CASES = [
  /* Enter keeps the depth, goes one deeper after a colon and one back after return */
  ['enter', 'def f():|', 'def f():\n    |'], ['enter', '    if a:  # yes|', '    if a:  # yes\n        |'], ['enter', '    x = 1|', '    x = 1\n    |'], ['enter', '        return x|', '        return x\n    |'], ['enter', 'x = [|]', 'x = [\n    |\n]'], ['enter', 'ab|cd', 'ab\n|cd'], ['enter', 'return|', 'return\n|'],
  ['tab', '|x', '    |x'], ['tab', 'ab|', 'ab  |'], ['tab', '|a\n\nb|\nc', '    |a\n\n    b|\nc'], ['tab', 'a|b|c', 'a   |c'], ['untab', '    a|b', 'a|b'], ['untab', '  |a', '|a'], ['untab', '|    a\n  b\n|c', '|a\nb\n|c'], ['untab', 'a|', 'a|'],
  ['comment', '    a|b', '    # a|b'], ['comment', '    # a|b', '    a|b'], ['comment', '|a\n    b|', '# |a\n#     b|'],
  ['back', '        |x', '    |x'], ['back', '      |', '    |'], ['back', 'a|', null], ['back', '(|)', '|'], ['back', '|', null], ['back', 'x\n|y', null],
  ['move', 'a\nb|\nc', 'b|\na\nc', -1], ['move', 'a\nb|\nc', 'a\nc\nb|', 1], ['move', 'a|\nb', 'a|\nb', -1], ['move', 'x\n|a\nb\n|c', '|a\nb\n|x\nc', -1],
  /* brackets and quotes close themselves, but not in front of a word and not in don't */
  ['letter', '|', '(|)', '('], ['letter', '(|)', '()|', ')'], ['letter', '|x', null, '('], ['letter', 'don|', null, "'"], ['letter', 'a = |', "a = '|'", "'"], ['letter', "'|'", "''|", "'"], ['letter', "''|", null, "'"], ['letter', '|ab|', '(|ab|)', '('], ['letter', 'f(|)', "f('|')", "'"], ['letter', '|', null, 'x']
];
let bad = 0; for (const [key, before, after, x] of CASES) { const got = press(key, before, x); if (got !== after) { bad++; console.log(`${key} in ${JSON.stringify(before)} gives ${JSON.stringify(got)}, not ${JSON.stringify(after)}`); } }
/* A text over several lines keeps its colour in every line, and no letter gets lost. */
const lines = DR.pyLines('"""a\nb"""\nx = "<s>"  # c'), bare = h => String(h).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); assert.deepEqual(lines.map(bare), ['"""a', 'b"""', 'x = "<s>"  # c']); assert.ok(lines.slice(0, 2).every(l => /class/.test(String(l))), 'the colour stops at the end of the line');
console.log(`${CASES.length} edits, ${bad} wrong`); process.exit(bad ? 1 : 0);
