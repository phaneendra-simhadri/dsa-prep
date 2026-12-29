/* The Interview page: how far each skill is that an interview tests, topic by topic, and how the 45 minutes go. */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, C = DR.city, A = DR.app, { html, icon, rich } = U;
  const known = () => C.order().filter(t => A.state.t[t] && A.state.t[t].S), pct = x => Math.round(x * 100) + '%';

  /**
   * The six skills. Each has a value and a goal between 0 and 1, and `enough` says whether there is enough to judge it at all.
   * The goals are what interviewers usually look for, not a promise.
   */
  A.skills = () => A.memo('skills', () => {
    const topics = known(), wrote = A.wrote(), said = A.said(), sum = (v, k) => v.reduce((a, x) => a + (x[k] || 0), 0);
    const rounds = A.extras('drill', 'patterns').slice(0, 3), mocks = A.extras('mock').slice(0, 3), codes = topics.flatMap(t => E.lesson(t).code.map((_, i) => t + '/' + i)), talk = topics.flatMap(t => DR.depth[t].talk.map((_, i) => t + '/' + i)), r = A.ready4();
    const log = []; for (const s in A.state.p) { const p = E.problem(s), c = A.state.p[s]; if (p && p.d > 1 && c.S) for (const l of c.log || []) log.push(l); } const last = log.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0).slice(0, 20), alone = last.filter(l => l.g > 2).length, written = codes.filter(k => wrote[k]).length, had = talk.filter(k => said[k] === 3).length;
    const next = A.toWrite(codes, wrote), rate = sum(rounds, 'ok') / Math.max(1, sum(rounds, 'n')), score = sum(mocks, 'ok') / Math.max(1, sum(mocks, 'n'));
    return [
      { k: 'see', t: 'See the pattern', d: 'You read a problem and know which technique fits.', v: rate, goal: 0.8, enough: rounds.length > 2, note: rounds.length ? `${pct(rate)} right in your last ${rounds.length > 1 ? rounds.length + ' rounds' : 'round'}` : 'No round yet', go: 'Name eight patterns', to: '#patterns' },
      { k: 'alone', t: 'Solve it alone', d: 'Medium and hard problems, without a hint.', v: alone / Math.max(1, last.length), goal: 0.7, enough: last.length > 9, note: last.length ? `${alone} of your last ${last.length} without help` : 'No medium problem yet', go: 'Practise', to: '#practice' },
      { k: 'write', t: 'Write it from memory', d: 'The code of every pattern you have learned.', v: written / Math.max(1, codes.length), goal: 0.6, enough: codes.length > 9, note: codes.length ? `${written} of ${codes.length} templates` : 'No lesson yet', go: next ? `Write “${E.lesson(next.split('/')[0]).code[+next.split('/')[1]].name}”` : 'All written', to: next ? '#t-' + next.split('/')[0] : '', write: next },
      { k: 'talk', t: 'Explain it', d: 'Why it works, what it costs, what you would change.', v: had / Math.max(1, talk.length), goal: 0.6, enough: talk.length > 11, note: talk.length ? `${had} of ${talk.length} questions answered well` : 'No lesson yet', go: 'Answer six questions', to: '#questions' },
      { k: 'clock', t: 'Work against the clock', d: 'An unknown problem, talking while you type.', v: score, goal: 0.75, enough: mocks.length > 2, note: mocks.length ? `${(score * 16).toFixed(1).replace('.0', '')} of 16 in your last ${mocks.length > 1 ? mocks.length + ' interviews' : 'interview'}` : 'No mock interview yet', go: 'Start a mock interview', mock: true },
      { k: 'keep', t: 'Remember it', d: 'What you solved weeks ago still works today.', v: r.recall, goal: 0.85, enough: r.solved > 19, note: r.solved ? `You could solve ${Math.round(r.sum)} of ${r.solved} again today` : 'Nothing solved yet', go: 'See what is fading', to: '#progress' }
    ].map(x => Object.assign(x, { ok: x.enough && x.v >= x.goal }));
  });
  /** What to work on first: the skill that is furthest from its goal. Without enough to judge, it counts as half way. */
  const first = v => v.filter(x => !x.ok).sort((a, b) => (a.enough ? a.v / a.goal : a.v / a.goal / 2) - (b.enough ? b.v / b.goal : b.v / b.goal / 2))[0];
  const button = (x, main) => { const cls = main ? 'btn small' : 'btn small quiet'; return x.mock ? html`<button type="button" class="${cls}" data-do="mock-start">${x.go}</button>` : !x.to ? html`<span class="mute">${x.go}</span>` : x.write ? html`<a class="${cls}" ${A.weekLink({ h: x.to, write: x.write })}>${x.go}</a>` : html`<a class="${cls}" href="${x.to}">${x.go}</a>`; };

  const table = () => {
    const S = A.stats(), wrote = A.wrote(), said = A.said(), all = [...S.values()].filter(x => !x.skip || x.solved), seen = all.filter(x => x.solved || (A.state.t[x.topic] && A.state.t[x.topic].S)), more = A.ui.more.ready, v = more ? all : seen;
    const cell = (n, of, ok) => html`<td class="${ok ? 'ok' : ''}">${ok ? icon('check', 15) : ''}<span>${n}${of !== null ? ` of ${of}` : ''}</span></td>`;
    return html`<div class="scroll"><table class="plain-table topic-table"><thead><tr><th>Topic</th><th>Lesson</th><th>From memory</th><th>Solved</th><th>Without help</th><th>Questions</th><th>Remembered</th></tr></thead><tbody>${v.map(x => {
      const L = E.lesson(x.topic), c = A.state.t[x.topic], w = L.code.filter((_, i) => wrote[x.topic + '/' + i]).length, q = [0, 1, 2].filter(i => said[x.topic + '/' + i] === 3).length, m = x.solved ? x.recall / x.solved : -1, clean = x.tries ? x.clean / x.tries : 0;
      return html`<tr data-key="${x.topic}"><th><a href="#t-${x.topic}">${L.name}</a></th>${c && c.S ? html`<td class="ok">${icon('check', 15)}<span>Done</span></td>` : html`<td><span>Open</span></td>`}${cell(w, L.code.length, w === L.code.length)}${cell(x.solved, x.total, x.solved === x.total)}<td class="${x.tries && clean >= 0.7 ? 'ok' : ''}">${x.tries && clean >= 0.7 ? icon('check', 15) : ''}<span>${x.tries ? pct(clean) : '–'}</span></td>${cell(q, 3, q === 3)}<td class="${m >= 0.85 ? 'ok' : ''}">${m < 0 ? html`<span>–</span>` : html`${m >= 0.85 ? icon('check', 15) : ''}<span>${pct(m)}</span>`}</td></tr>`;
    })}</tbody></table></div>${all.length > seen.length ? html`<button type="button" class="text-btn" data-do="toggle" data-k="ready">${more ? 'Only the topics I have started' : `Show all ${all.length} topics`}</button>` : ''}`;
  };

  const MINUTES = [
    ['0 to 5', 'Understand', 'Say the problem back in your own words and do one example by hand. Then ask about the input.', 'So I get a list and a target, and I return two positions. Can the list be empty? Can a value appear twice?'],
    ['5 to 15', 'Plan', 'Name the slow way and its cost first. Say which work it repeats, and how you avoid that. Do not type before they agree.', 'Checking every pair is O(n²). It searches the same values again and again, so a dictionary brings it down to O(n). Shall I write that?'],
    ['15 to 33', 'Code', 'Write the main path first and details after it. Say what each block is for, not what each line says.', 'I write the main loop now. The empty case comes after that.'],
    ['33 to 41', 'Test', 'Test before they ask. Go through a small example line by line and say the values. Then try the empty input, one value, and all values equal.', 'Let me go through [3, 3] with target 6 by hand.'],
    ['41 to 45', 'Close', 'Give the cost of what you really wrote, and one thing you would change.', 'This takes O(n) time and O(n) space. If memory were tight, I would sort and use two pointers.']
  ];
  const ASK = [['A list of numbers', 'Is it sorted? Can values repeat, or be negative? Can it be empty? Do you want the values or their positions?'], ['A text', 'Which characters can appear? Do upper and lower case count as the same? What about spaces?'], ['A tree', 'Is it a search tree? Can it be empty, or one long chain? Are the values different?'], ['A graph', 'Do the edges have a direction, or a weight? Can there be a cycle? Is every node reachable?'], ['A grid', 'Do diagonal neighbours count? May I change the grid, or do I need a copy?'], ['Several answers', 'Do you want one of them, all of them, or only how many? Does the order matter?']];
  const STUCK = ['Say it out loud: “I am looking for a way to get rid of the inner loop.” Silence is worse than a wrong idea.', 'Take a tiny example and solve it by hand. Watch what you do: that is often the algorithm.', 'Ask what the slow way does again and again. A dictionary, a sorted order or a running total usually removes it.', 'Look at the largest n. 20 allows trying everything, 5,000 allows two loops, 100,000 needs `O(n log n)` or better.', 'Solve an easier version first: sorted input, only positive numbers, only the length instead of the list.', 'Take the hint. It is an offer, and using it well counts in your favour.'];
  const COSTS = ['Typing before there is a plan', 'Being silent for minutes', 'Saying “done” without a test', 'Not knowing what your own code costs', 'Defending an idea after a hint against it', 'A solution learned by heart that you cannot explain'];
  const WEEK = [['7 to 4 days before', 'A mock interview every second day. No new topics any more.'], ['3 and 2 days before', 'Your revisions, and the templates you still cannot write from memory.'], ['The day before', 'One easy problem, then stop. Check the camera, the link and the editor, and put paper next to you.'], ['On the day', 'One easy problem to warm up. In the interview, read the task twice before you say anything.']];
  const STORIES = ['Something difficult that you finished', 'A mistake, and what you do differently since then', 'A disagreement in a team, and how it ended', 'Why this company, and why this job'];

  A.views.ready = {
    title: 'Interview',
    draw() {
      const v = A.skills(), good = v.filter(x => x.ok).length, next = first(v), k = known().length, cfg = A.cfg, days = cfg.target ? E.diff(A.day, cfg.target) : -1, L = good ? html`<b>${good} of 6</b> skills ${good > 1 ? 'are where interviewers want them' : 'is where interviewers want it'}.` : 'None of the six skills is where interviewers want it yet.';
      return html`<div class="wrap ready"><div class="page-head"><h1>Interview</h1><p>${!k ? 'An interview tests six skills. They fill up while you learn, solve and practise. Start with the first lesson of your path.' : !good && !v.some(x => x.enough) ? html`An interview tests six skills. It is too early to judge yours, so start with this one: <b>${next.t.toLowerCase()}</b>.` : good === 6 ? html`All six skills are where interviewers want them. Keep them there: one mock interview a week, and your daily revisions.` : html`${L} ${next.enough ? html`<b>${next.t}</b> needs the most work now.` : html`Next, find out about this one: <b>${next.t.toLowerCase()}</b>.`}`}${days >= 0 ? ` Your date is ${U.near(cfg.target, A.day).replace(/^\d/, 'on $&')}${days > 6 ? `, in ${days} days` : ''}.` : ''}</p></div>
      <ul class="skills">${v.map(x => html`<li data-key="sk-${x.k}" class="${x.ok ? 'ok' : x.enough ? '' : 'early'}"><div class="skill-top"><h2>${x.t}</h2>${x.ok ? html`<span class="skill-ok">${icon('check', 16)}There</span>` : ''}</div><p>${x.d}</p><div class="meter" role="img" aria-label="${pct(x.v)}, the goal is ${pct(x.goal)}"><i style="width:${pct(Math.min(1, x.v))}"></i><b style="left:${pct(x.goal)}"></b></div><p class="mute">${x.note}${x.enough || !k ? '' : '. Too early to judge'}</p>${button(x, x === next && k)}</li>`)}</ul><p class="mute skills-key">The mark on each bar is the goal. It is what interviewers usually look for, not a promise.</p>
      ${k ? html`<section><h2>Topic by topic</h2>${table()}</section>` : ''}
      <section><h2>How the 45 minutes go</h2><ol class="minutes">${MINUTES.map(([t, n, d, s]) => html`<li><span class="min-at">${t}</span><div><h3>${n}</h3><p>${d}</p></div><p class="say-it">“${s}”</p></li>`)}</ol></section>
      <section><h2>Ask before you code</h2><dl class="ask-first">${ASK.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></section>
      <section class="split"><div><h2>When you are stuck</h2><ol class="num">${STUCK.map(x => html`<li>${rich(x)}</li>`)}</ol></div><div><h2>What costs people the offer</h2><ul class="bul">${COSTS.map(x => html`<li>${x}</li>`)}</ul></div></section>
      <section class="split"><div><h2>The last week</h2><dl class="last-week">${WEEK.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></div><div><h2>They also ask about you</h2><p>Have four short stories ready. Two minutes each: what the situation was, what you did, and what came out of it.</p><ul class="bul">${STORIES.map(x => html`<li>${x}</li>`)}</ul></div></section></div>`;
    }
  };
})(globalThis.DR);
