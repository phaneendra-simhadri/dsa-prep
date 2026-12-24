/* Runs every snippet of the Reference page in Python and compares it with the result the page shows. */
import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
const D = createRequire(import.meta.url)('./load.cjs')(['reference']), s = D.sheet, jobs = [];
for (const g of s.snippets) for (const [what, code, want] of g.rows) jobs.push([`${g.name}: ${what}`, code, want]);
for (const [t, bad, badOut, good, goodOut] of s.gotchas) jobs.push([`${t} (wrong)`, bad, badOut], [`${t} (right)`, good, goodOut]);
const py = `
import ast, json, sys
prelude, jobs = json.load(sys.stdin)
def run(code):
    env = {}; exec(prelude, env); sys.setrecursionlimit(1000)
    tree = ast.parse(code); last = tree.body.pop() if isinstance(tree.body[-1], ast.Expr) else None
    try:
        exec(compile(tree, '<s>', 'exec'), env)
        return repr(eval(compile(ast.Expression(last.value), '<s>', 'eval'), env)) if last else 'nothing'
    except Exception as e: return type(e).__name__
print(json.dumps([run(c) for _, c, _ in jobs]))`;
const r = spawnSync('python', ['-X', 'utf8', '-I', '-c', py], { input: JSON.stringify([s.prelude, jobs]), encoding: 'utf8' });
if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
let bad = 0; JSON.parse(r.stdout).forEach((got, i) => { if (got !== jobs[i][2]) { bad++; console.log(`${jobs[i][0]}\n  page:   ${jobs[i][2]}\n  python: ${got}`); } });
console.log(`${jobs.length} snippets, ${bad} different`); process.exit(bad ? 1 : 0);
