/*
 * The judge: which problems can be solved inside Skyline, and the Python that checks an answer.
 *
 * js/judge-1.js and the files after it describe the problems in a short notation, read by DR.judge():
 *   ## two-sum                                        the problem
 *   @ twoSum(nums: List[int], target: int) -> List[int]     its function, or  @ class MinStack  (with & and $: a class that is called once)
 *   > text                                            what exactly is asked
 *   * [2, 7, 11], 9 => [0, 1]                         an example: arguments => answer
 *   % ints(1, 8, -9, 9), ri(-9, 9)                    Python that makes small random arguments (the last line is their value)
 *   ! 100000: list(range(n)), 1                       a large input for the speed check, with n
 *   ~ any order                                       how answers are compared: "any order", "any order deep", or Python with got, want and a
 *   & head, pos                                       what an input consists of, where it is not the same as the parameters
 *   $ S.f(lst(a[0]))                                  how the function is called, where the types alone do not say it
 *   + def isBad(n): ...                               helpers that the solution may use
 *   everything else is the body of a good solution, which also gives the right answer for every other input
 */
(function (DR) {
  'use strict';
  const J = DR.judges = new Map(), indent = (s, by) => s.split('\n').map(l => l ? by + l : l).join('\n');
  DR.judge = text => {
    for (const part of text.split(/^## /m).slice(1)) {
      const lines = part.replace(/\s+$/, '').split('\n'), x = { s: lines[0].trim(), text: [], examples: [], gen: [], setup: [], body: [], big: null, cmp: '', call: '' };
      for (const l of lines.slice(1)) {
        const k = l[1] === ' ' ? l[0] : '', v = l.slice(2);
        if (k === '@') x.sig = v.trim(); else if (k === '>') x.text.push(v.trim()); else if (k === '*') { const i = v.lastIndexOf(' => '); x.examples.push([v.slice(0, i).trim(), v.slice(i + 4).trim()]); }
        else if (k === '%') x.gen.push(v); else if (k === '!') { const i = v.indexOf(':'); x.big = [+v.slice(0, i), v.slice(i + 1).trim()]; } else if (k === '~') x.cmp = v.trim(); else if (k === '$') x.call = v.trim(); else if (k === '&') x.names = v.trim(); else if (k === '+') x.setup.push(v); else x.body.push(l);
      }
      const body = x.body.join('\n').replace(/^\n+/, ''), cls = /^class (\w+)/.exec(x.sig || ''); x.text = x.text.join(' '); x.gen = x.gen.join('\n'); x.setup = x.setup.join('\n');
      if (cls) { x.klass = cls[1]; x.name = cls[1]; x.params = x.names ? x.names.split(', ').map(n => [n, '']) : []; x.ret = ''; x.solution = body; }
      else {
        const m = /^(\w+)\((.*)\) -> (.+)$/.exec(x.sig), params = []; let depth = 0, cur = '';
        for (const c of m[2] + ',') { if (c === '[') depth++; if (c === ']') depth--; if (c === ',' && !depth) { if (cur.trim()) { const i = cur.indexOf(':'); params.push([cur.slice(0, i).trim(), cur.slice(i + 1).trim()]); } cur = ''; } else cur += c; }
        x.name = m[1]; x.params = x.names ? x.names.split(', ').map(n => [n, '']) : params; x.ret = m[3].trim(); x.head = `class Solution:\n    def ${x.name}(self${params.map(p => `, ${p[0]}: ${p[1]}`).join('')}) -> ${x.ret}:\n`; x.solution = x.head + indent(body, '        ');
      }
      delete x.body; J.set(x.s, x);
    }
  };
  /** What stands in the editor at the beginning: the signatures without their bodies. */
  DR.starter = x => {
    if (!x.klass) return x.head + '        ';
    const out = []; let mine = false;
    for (const l of x.solution.split('\n')) { if (/^class /.test(l)) { mine = l.startsWith('class ' + x.name); if (mine) out.push(l); } else if (mine && /^    def (?!_[^_])/.test(l)) out.push((out.length > 1 ? '\n' : '') + l, '        pass'); }
    return out.join('\n') + '\n';
  };
  /** The names shown above the examples of a problem. */
  DR.spec = x => ({ name: x.name, params: x.params, ret: x.ret, klass: x.params.length ? '' : x.klass || '', examples: x.examples, gen: x.gen, big: x.big, cmp: x.cmp, call: x.call, setup: x.setup, solution: x.solution, seed: x.s });

  /* ---------- the Python side: runs in a worker in the browser, and in tests/judge.mjs ---------- */
  DR.harness = String.raw`
import sys, io, json, copy, random, time, traceback, ast, contextlib, functools
from collections import deque
SMALL = sys.implementation.name.lower() == 'brython'                       # see js/python.js
sys.setrecursionlimit(1500 if SMALL else 12000)
FILE = 'solution.py'
PRELUDE = '''
from typing import *
import collections, heapq, bisect, math, itertools, functools, string, random, re, operator
from collections import Counter, defaultdict, deque, OrderedDict, namedtuple
from heapq import heappush, heappop, heapify, heapreplace, heappushpop, nlargest, nsmallest
from bisect import bisect_left, bisect_right, insort, insort_left
from math import inf, gcd, lcm, ceil, floor, sqrt, isqrt, comb, log, log2
from itertools import accumulate, permutations, combinations, product, chain, groupby, pairwise, zip_longest, count
from functools import lru_cache, cache, reduce, cmp_to_key
from random import randint, randrange, choice, shuffle
'''

# Python's own cache is written in C and overflows the small stack of a browser after a few hundred calls. This one does not.
def cache(f):
    memo = {}
    @functools.wraps(f)
    def call(*a, **k):
        key = (a, tuple(sorted(k.items()))) if k else a
        if key in memo: return memo[key]
        r = memo[key] = f(*a, **k)
        return r
    call.cache_clear = memo.clear
    return call
def lru_cache(maxsize=128, typed=False): return cache(maxsize) if callable(maxsize) else cache
functools.cache, functools.lru_cache = cache, lru_cache
import itertools
if not hasattr(itertools, 'pairwise'):                              # for the smaller Python, see js/python.js
    def pairwise(v): v = list(v); return zip(v, v[1:])
    itertools.pairwise = pairwise
import collections
if not hasattr(collections.deque, 'insert'):
    def _insert(q, i, x): v = list(q); v.insert(i, x); q.clear(); q.extend(v)
    def _index(q, x, *at): return list(q).index(x, *at)
    collections.deque.insert, collections.deque.index, collections.deque.copy = _insert, _index, lambda q: collections.deque(q, q.maxlen)
try: itertools.accumulate([], initial=0)
except TypeError:
    _sums = itertools.accumulate
    def accumulate(v, func=lambda a, b: a + b, *, initial=None): return _sums(v, func) if initial is None else _sums(itertools.chain([initial], v), func)
    itertools.accumulate = accumulate
COMMON = {}
exec(PRELUDE, COMMON)

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
    def __repr__(self):
        out, n = [], self
        while n and len(out) < 9:
            out.append(str(n.val)); n = n.next
        return 'node ' + ' -> '.join(out) + (' -> ...' if n else '')

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
    def __repr__(self):
        return 'node ' + str(self.val)

def lst(v):
    head = None
    for x in reversed(v or []): head = ListNode(x, head)
    return head
def unlst(n):
    out = []
    while n:
        out.append(n.val); n = n.next
        if len(out) > 200000: raise ValueError('The list you return has a loop: following next never ends.')
    return out
def tree(v):
    if not v or v[0] is None: return None
    root = TreeNode(v[0]); q = deque([root]); i = 1
    while q and i < len(v):
        n = q.popleft()
        if v[i] is not None: n.left = TreeNode(v[i]); q.append(n.left)
        i += 1
        if i < len(v) and v[i] is not None: n.right = TreeNode(v[i]); q.append(n.right)
        i += 1
    return root
def untree(root):
    out, q = [], deque([root])
    while q:
        n = q.popleft()
        if n is None: out.append(None); continue
        out.append(n.val); q.append(n.left); q.append(n.right)
        if len(out) > 400000: raise ValueError('The tree you return has a loop: following left and right never ends.')
    while out and out[-1] is None: out.pop()
    return out
def loop(v, pos):
    'a linked list whose last node points back to position pos (-1: no loop)'
    nodes = [ListNode(x) for x in v]
    for x, y in zip(nodes, nodes[1:]): x.next = y
    if nodes and pos >= 0: nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None
def at(head, node):
    'the position of exactly this node, or -1'
    seen, i = set(), 0
    while head and id(head) not in seen:
        if head is node: return i
        seen.add(id(head)); head = head.next; i += 1
    return -1
def find(root, val):
    st = [root]
    while st:
        n = st.pop()
        if n:
            if n.val == val: return n
            st += [n.right, n.left]
def val(n): return n.val if n else None
def inorder(v):
    out, st, n = [], [], tree(v)
    while st or n:
        while n: st.append(n); n = n.left
        n = st.pop(); out.append(n.val); n = n.right
    return out
def balanced(v):
    def h(n):
        if not n: return 0
        x, y = h(n.left), h(n.right); return -1 if x < 0 or y < 0 or abs(x - y) > 1 else max(x, y) + 1
    return h(tree(v)) >= 0

# ---- random inputs ----
class Again(Exception): pass
R = random.Random(1)
def need(ok):
    if not ok: raise Again()
def ri(a, b): return R.randint(a, b)
def pick(v): return R.choice(v)
def chance(p): return R.random() < p
def ints(a, b, lo, hi): return [R.randint(lo, hi) for _ in range(ri(a, b))]
def some(a, b, lo, hi): return R.sample(range(lo, hi + 1), min(ri(a, b), hi - lo + 1))
def word(a, b, s='abc'): return ''.join(R.choice(s) for _ in range(ri(a, b)))
def words(a, b, c, d, s='abc'): return [word(c, d, s) for _ in range(ri(a, b))]
def mixed(v): v = list(v); R.shuffle(v); return v
def grid(a, b, c, d, vals):
    rows, cols = ri(a, b), ri(c, d); return [[R.choice(vals) for _ in range(cols)] for _ in range(rows)]
def spans(a, b, lo, hi, least=0):
    out = []
    for _ in range(ri(a, b)):
        x = ri(lo, hi - least); out.append([x, ri(x + least, hi)])
    return out
def rtree(a, b, lo=0, hi=9, distinct=False):
    n = ri(a, b)
    if not n: return []
    vals = R.sample(range(lo, hi + 1), n) if distinct else [ri(lo, hi) for _ in range(n)]
    root = TreeNode(vals[0]); free = [(root, 'left'), (root, 'right')]
    for x in vals[1:]:
        p, side = free.pop(R.randrange(len(free))); c = TreeNode(x); setattr(p, side, c); free += [(c, 'left'), (c, 'right')]
    return untree(root)
def rbst(a, b, lo=0, hi=20):
    root = None
    for x in some(a, b, lo, hi):
        if not root: root = TreeNode(x); continue
        n = root
        while True:
            side = 'left' if x < n.val else 'right'
            if getattr(n, side): n = getattr(n, side)
            else: setattr(n, side, TreeNode(x)); break
    return untree(root) if root else []
def edges(n, m, directed=False):
    out = set()
    for _ in range(m):
        x, y = ri(0, n - 1), ri(0, n - 1)
        if x != y and (directed or (y, x) not in out): out.add((x, y))
    return [list(e) for e in out]
def full(n, f=lambda i: i):
    'a balanced tree with n nodes, as a list'
    return [f(i) for i in range(n)]
KIT = {k: v for k, v in globals().items() if k in 'ListNode TreeNode lst unlst tree untree loop at find val inorder balanced need ri pick chance ints some word words mixed grid spans rtree rbst edges full R'.split()}

# ---- one call ----
class Out(io.StringIO):
    def write(self, s):
        if self.tell() < 4000: super().write(s[:4000])
        return len(s)
def plain(v):
    if isinstance(v, ListNode): return unlst(v)
    if isinstance(v, TreeNode): return untree(v)
    if isinstance(v, (list, tuple, deque)): return [plain(x) for x in v]
    if isinstance(v, (set, frozenset)): return sorted((plain(x) for x in v), key=repr)
    if isinstance(v, dict) or v is None or isinstance(v, (bool, int, float, str)): return v
    return repr(v)
def into(v, t):
    if t == 'Optional[ListNode]': return lst(v)
    if t == 'Optional[TreeNode]': return tree(v)
    if t == 'List[Optional[ListNode]]': return [lst(x) for x in v]
    return v
def outof(v, t):
    if t in ('Optional[ListNode]', 'Optional[TreeNode]') and v is None: return []
    return plain(v)
def space(code, spec, file):
    ns = dict(COMMON, __name__='solution', ListNode=ListNode, TreeNode=TreeNode)
    if spec.get('setup'):
        exec(spec['setup'], ns)
    exec(compile(code, file, 'exec'), ns)
    return ns
def call(ns, spec, args):
    a = copy.deepcopy(args)
    if spec['klass']:
        cls = ns.get(spec['klass'])
        if cls is None: raise NameError('There is no class called ' + spec['klass'] + ' in your code.')
        obj, out = None, []
        for f, p in zip(a[0], a[1]):
            if f == spec['klass']: obj = cls(*(eval(spec['call'], dict(KIT, p=p)) if spec['call'] else p)); out.append(None)
            else: out.append(plain(getattr(obj, f)(*p)))
        return out
    S = ns['Solution']() if 'Solution' in ns else type('Loose', (), {k: staticmethod(v) for k, v in ns.items() if callable(v) and getattr(v, '__module__', '') == 'solution'})()
    if not hasattr(S, spec['name']): raise NameError('There is no function called ' + spec['name'] + ' in your code.')
    if spec['call']: return plain(eval(spec['call'], dict(ns, **dict(KIT, S=S, a=a))))
    vals = [into(v, p[1]) for v, p in zip(a, spec['params'])]
    r = getattr(S, spec['name'])(*vals)
    return outof(vals[0], spec['params'][0][1]) if spec['ret'] == 'None' else outof(r, spec['ret'])
def same(x, y):
    if isinstance(y, float): return isinstance(x, (int, float)) and abs(x - y) <= 1e-5 * max(1, abs(y))
    if isinstance(y, list): return isinstance(x, list) and len(x) == len(y) and all(map(same, x, y))
    if isinstance(x, float) and isinstance(y, int): return False
    return x == y
def alike(spec, got, want, args, ns={}):
    c = spec['cmp']
    if not c: return same(got, want)
    if c.startswith('any order'):
        if not isinstance(got, list) or len(got) != len(want): return False
        key = (lambda v: repr(sorted(v, key=repr)) if isinstance(v, list) else repr(v)) if c.endswith('deep') else repr
        return sorted(map(key, got)) == sorted(map(key, want))
    try: return bool(eval(c, dict(ns, **dict(KIT, got=got, want=want, a=copy.deepcopy(args), same=same))))
    except Exception: return False
def cut(s, n=400): return s if len(s) <= n else s[:n] + ' ...'
def show(spec, args):
    if spec['klass']: return cut('  '.join(f + '(' + ', '.join(map(repr, p)) + ')' for f, p in zip(args[0], args[1])), 700)
    return cut(', '.join(p[0] + ' = ' + repr(v) for p, v in zip(spec['params'], args)), 700)
def trouble(e):
    if isinstance(e, SyntaxError): return {'err': type(e).__name__, 'msg': str(e.msg), 'line': e.lineno if e.filename == FILE else None}
    line = None
    for f in traceback.extract_tb(e.__traceback__):
        if f.filename == FILE: line = f.lineno
    return {'err': type(e).__name__, 'msg': cut(str(e), 300), 'line': line}
def attempt(ns, spec, args):
    out = Out(); t = time.perf_counter()
    try:
        with contextlib.redirect_stdout(out): got = call(ns, spec, args)
        row = {'got': got}
    except (Exception, SystemExit) as e: row = trouble(e)
    row['ms'] = (time.perf_counter() - t) * 1000; row['out'] = out.getvalue()
    return row
def judge_one(user, good, spec, args, want=None):
    if want is None: want = call(good, spec, args)
    row = attempt(user, spec, args); row['ok'] = 'got' in row and alike(spec, row['got'], want, args, good)
    row['args'] = show(spec, args); raw = ', '.join(map(repr, args)); row['raw'] = raw if len(raw) < 1500 else ''; row['want'] = cut(repr(want)); row['none'] = row.get('got', 0) is None and want is not None
    row['real'] = 'got' in row and isinstance(row['got'], float) and isinstance(want, int) and not isinstance(want, bool)
    if 'got' in row: row['got'] = cut(repr(row['got']))
    return row
def read(text, spec):
    v = ast.literal_eval('(' + text + ',)')
    if len(v) != (2 if spec['klass'] else len(spec['params'])): raise ValueError('This needs ' + str(len(spec['params'])) + ' values, separated by commas.')
    return list(v)
def make(spec, seed):
    R.seed(spec['seed'] + str(seed)); lines = spec['gen'].split('\n'); ns = dict(KIT)
    for k in range(400):
        try:
            if len(lines) > 1: exec('\n'.join(lines[:-1]), ns)
            v = eval(lines[-1], ns)
            return [v] if not spec['klass'] and len(spec['params']) == 1 else list(v)
        except Again: continue
    raise RuntimeError('no input fits')
def size_of(spec): n = spec['big'][0]; return n if not SMALL or n < 2000 or n > 1000000 else n // 4 if n < 20000 else n // 10
def large(spec):
    R.seed(7); n = size_of(spec); v = eval(spec['big'][1], dict(KIT, n=n)); return [v] if not spec['klass'] and len(spec['params']) == 1 else list(v)

# ---- what the page asks for ----
say = lambda s: None
def tell(**k): say(json.dumps(k))
def do_run(spec, code, own):
    good = space(spec['solution'], spec, 'good.py'); rows = []; todo = []
    for t, w in spec['examples']: todo.append((read(t, spec), ast.literal_eval(w), 0))
    for t in own:
        try: todo.append((read(t, spec), None, 1))
        except Exception as e: rows.append({'ok': False, 'own': 1, 'args': t, 'bad': 'This input cannot be read. ' + (str(e) if isinstance(e, ValueError) and str(e).startswith('This') else 'Write it like the examples.')})
    try: user = space(code, spec, FILE)
    except (Exception, SystemExit) as e: return {'stop': trouble(e)}
    done = []
    for i, (args, want, mine) in enumerate(todo):
        tell(case=show(spec, args))
        try: row = judge_one(user, good, spec, args, want)
        except Exception as e: row = {'ok': False, 'args': show(spec, args), 'bad': 'The right answer cannot be worked out for this input. Does it follow the rules of the problem?'}
        row['own'] = mine; done.append(row)
    return {'rows': done + rows}
def do_check(spec, code, count=120):
    good = space(spec['solution'], spec, 'good.py')
    try: user = space(code, spec, FILE)
    except (Exception, SystemExit) as e: return {'stop': trouble(e)}
    n = 0
    for t, w in spec['examples']:
        args = read(t, spec); tell(case=show(spec, args)); row = judge_one(user, good, spec, args, ast.literal_eval(w)); n += 1
        if not row['ok']: return {'fail': row, 'n': n, 'example': 1}
    worst, size, end = None, 0, None
    for k in range(count if spec['gen'] else 0):
        args = make(spec, k); tell(case=show(spec, args), n=n); row = judge_one(user, good, spec, args); n += 1
        if not row['ok'] and (worst is None or len(repr(args)) < size): worst, size = row, len(repr(args)); end = end or time.perf_counter() + 1.5
        if end and time.perf_counter() > end: break
    if worst:                                                       # look a little longer for a smaller input that also breaks it
        k = count; end = time.perf_counter() + 1
        while time.perf_counter() < end and k < count + 600:
            args = make(spec, k); k += 1
            if len(repr(args)) >= size: continue
            tell(case=show(spec, args)); row = judge_one(user, good, spec, args)
            if not row['ok']: worst, size = row, len(repr(args))
        return {'fail': worst, 'n': n}
    out = {'n': n}
    if spec['big']:
        tell(prep=1); args = large(spec); t = time.perf_counter()
        try: want = call(good, spec, args)
        except RecursionError: return out                              # too deep for the smaller Python
        mine = (time.perf_counter() - t) * 1000
        tell(big=size_of(spec), good=mine); row = judge_one(user, good, spec, args, want); out['big'] = {'n': size_of(spec), 'ms': row['ms'], 'good': mine}
        if not row['ok']: return {'fail': row, 'n': n, 'big': out['big']}
    return out
class Enough(Exception): pass
def brief(v, n=90):
    try: return cut(repr(v), n)
    except Exception: return type(v).__name__
def do_trace(spec, code, text, limit=900):
    try: user = space(code, spec, FILE) if spec else None; args = read(text, spec) if spec else None
    except (Exception, SystemExit) as e: return {'stop': trouble(e)}
    steps = []; depth = [0]; out = Out()
    def tr(frame, event, arg):
        if frame.f_code.co_filename != FILE or frame.f_code.co_name.startswith('<') and frame.f_code.co_name != '<module>': return None
        if event == 'call': depth[0] += 1; return tr
        if len(steps) >= limit: raise Enough()
        names = {k: brief(v) for k, v in frame.f_locals.items() if not k.startswith('__') and not callable(v) and type(v).__name__ not in ('module', 'Solution')}
        steps.append({'line': frame.f_lineno, 'fn': frame.f_code.co_name, 'd': depth[0], 'v': names, 'o': out.tell(), **({'ret': brief(arg)} if event == 'return' else {})})
        if event == 'return': depth[0] -= 1
        return tr
    end = {}
    try:
        with contextlib.redirect_stdout(out):
            sys.settrace(tr)
            try:
                if spec: end['got'] = cut(repr(call(user, spec, args)))
                else: exec(compile(code, FILE, 'exec'), loose())
            finally: sys.settrace(None)
    except Enough: end['cut'] = limit
    except (Exception, SystemExit) as e: end.update(trouble(e))
    return dict(end, steps=steps, out=out.getvalue(), args=show(spec, args) if spec else '')
def loose():
    return dict(COMMON, __name__='__main__', ListNode=ListNode, TreeNode=TreeNode)
def do_free(spec, code):
    out = Out(); t = time.perf_counter(); r = {}
    try:
        parts, lines, ns = ast.parse(code, FILE).body, code.split('\n'), loose(); at_ = parts[-1].lineno - 1 if parts and isinstance(parts[-1], ast.Expr) else None
        if at_ is not None and (len(parts) > 1 and parts[-2].end_lineno > at_ or not lines[at_][:1].strip()): at_ = None
        with contextlib.redirect_stdout(out):
            exec(compile('\n'.join(lines[:at_]) + '\n', FILE, 'exec'), ns)
            if at_ is not None:                                         # the value of the last line, as in a Python console
                v = eval(compile('\n' * at_ + '(' + '\n'.join(lines[at_:]) + '\n)', FILE, 'eval'), ns)
                if v is not None: r['value'] = cut(repr(v), 2000)
    except (Exception, SystemExit) as e: r = trouble(e)
    return dict(r, out=out.getvalue(), ms=(time.perf_counter() - t) * 1000)
def api(text):
    q = json.loads(text); return json.dumps({'run': do_run, 'check': do_check, 'trace': do_trace, 'free': do_free}[q['do']](q.get('spec'), *q['args']))
`;
})(globalThis.DR = globalThis.DR || {});
