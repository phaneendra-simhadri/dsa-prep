/*
 * The empty outline of a code template, for writing it from memory: names and parameters stay, everything else goes.
 * `used` is the text of the calls. Functions that nobody calls are helpers, and finding those is part of the task.
 */
(function (DR) {
  'use strict';
  const NOTE = /\s{2,}(#.*)$/;
  /** A class that only stores its values, such as a tree node, stays as it is. */
  const plain = body => { const defs = body.filter(l => /^\s+def /.test(l)); return defs.length === 1 && /__init__/.test(defs[0]); };
  DR.outline = (py, used) => {
    const lines = py.split('\n'), out = [];
    for (let i = 0; i < lines.length; i++) {
      const m = /^(def|class) (\w+)/.exec(lines[i]); if (!m) continue; let j = i + 1; while (j < lines.length && (!lines[j].trim() || /^\s/.test(lines[j]))) j++;
      const body = lines.slice(i + 1, j), head = l => { const note = NOTE.exec(l), code = l.replace(NOTE, ''), one = /^(\s*def .*?\).*?:)\s+\S/.exec(code); return (one ? one[1] : code) + (note ? '  ' + note[1] : ''); };
      if (m[1] === 'def') { if (new RegExp('\\b' + m[2] + '\\(').test(used)) out.push(head(lines[i]) + '\n    pass'); }
      else if (plain(body)) out.push([lines[i], ...body].join('\n').trimEnd());
      else out.push(lines[i] + '\n' + body.filter(l => /^ {4}def (__init__|[a-z])/.test(l)).map(l => head(l) + '\n        pass').join('\n\n'));
      i = j - 1;
    }
    return out.join('\n\n') + '\n';
  };
})(globalThis.DR = globalThis.DR || {});
