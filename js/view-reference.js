/* The page to keep open while solving: limits, patterns, Python costs, snippets and common mistakes. */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, C = DR.city, A = DR.app, { html, raw, icon, rich } = U;
  const WORDS = ['sorted', 'subarray', 'k-th', 'shortest', 'every', 'connected', 'minimum', 'palindrome', 'overlap', 'pairs', 'prefix', 'in how many ways'];
  const find = q => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); return C.order().map(t => { const L = E.lesson(t), hits = L.cues.filter(c => w.every(x => c.toLowerCase().includes(x))), title = w.every(x => (L.name + ' ' + L.line).toLowerCase().includes(x)); return { t, L, hits: hits.length ? hits : title ? L.cues.slice(0, 2) : [], n: hits.length * 2 + (title ? 1 : 0) }; }).filter(x => x.n).sort((a, b) => b.n - a.n); };
  const out = r => html`<code class="res">${r}</code>`;
  A.views.reference = {
    title: 'Reference',
    draw() {
      const s = DR.sheet, q = A.ui.refq || '', hits = q.trim() ? find(q) : null, topic = A.ui.reft || 'hashing', L = E.lesson(topic);
      return html`<nav class="jumps top" aria-label="Parts of this page"><div>${[['limits', 'Input limits'], ['cues', 'Pattern finder'], ['costs', 'Python costs'], ['snips', 'Python snippets'], ['oops', 'Common mistakes'], ['tpl', 'Templates']].map(([k, t]) => html`<button type="button" class="pill" data-do="jump" data-to="${k}">${t}</button>`)}</div></nav>
      <div class="wrap reference"><div class="page-head"><h1>Reference</h1></div>
      <section id="s-limits"><h2>What the input limit allows</h2><p class="mute">Read the largest n in the constraints first. These are safe values for Python.</p><div class="scroll"><table class="plain-table lined"><thead><tr><th>n up to</th><th>Slowest cost that passes</th><th>What it usually means</th></tr></thead><tbody>${s.limits.map(([n, c, w]) => html`<tr><th>${U.pow(n)}</th><td class="nw">${U.pow(c)}</td><td>${w}</td></tr>`)}</tbody></table></div></section>
      <section id="s-cues"><h2>Pattern finder</h2><p class="mute">Type a word from the problem statement.</p><div class="filters"><label class="grow"><span class="sr">Word from the problem</span><input type="search" data-input="refq" value="${q}" placeholder="sorted, subarray, k-th, shortest" autocomplete="off"></label></div><div class="pills">${WORDS.map(w => html`<button type="button" class="pill${w === q ? ' on' : ''}" data-do="refq" data-k="${w}">${w}</button>`)}</div>
        ${hits ? hits.length ? html`<ul class="cue-list">${hits.slice(0, 10).map(x => html`<li data-key="${x.t}"><a href="#t-${x.t}"><b>${x.L.name}</b></a><ul>${x.hits.map(c => html`<li>${rich(c)}</li>`)}</ul></li>`)}</ul>` : html`<p class="nothing">No cue has that word. Try a shorter one.</p>` : ''}</section>
      <section id="s-costs"><h2>What Python operations cost</h2><div class="cost-cols">${s.costs.map(g => html`<div><h3>${g.name}</h3><dl class="costs">${g.rows.map(([a, b]) => html`<div><dt>${/^[\w[\]().,=&' :+-]+$/.test(a) && !/ (the|as|or|in the) /.test(a) ? html`<code>${a}</code>` : a}</dt><dd>${U.pow(b)}</dd></div>`)}</dl></div>`)}</div><p class="mute">Appending, dictionary and set costs are averages. <code>SortedList</code> comes from <code>sortedcontainers</code>, which LeetCode has installed.</p></section>
      <section id="s-snips"><h2>Python snippets</h2><p class="mute">LeetCode already imports the common modules for you. Anywhere else, start with these lines.</p><details><summary>Show the imports</summary>${U.code(s.prelude)}</details>${s.snippets.map(g => html`<h3>${g.name}</h3><ul class="snips">${g.rows.map(([w, c, r]) => html`<li><span>${w}</span><div>${U.code(c)}${out(r)}</div></li>`)}</ul>`)}</section>
      <section id="s-oops"><h2>Mistakes everyone makes once</h2><ul class="oops">${s.gotchas.map(([t, bad, badOut, good, goodOut, why]) => html`<li><h3>${t}</h3><p>${rich(why)}</p><div class="versus"><div><b>${icon('x', 18)}Wrong</b>${U.code(bad)}${out(badOut)}</div><div><b>${icon('check', 18)}Right</b>${U.code(good)}${out(goodOut)}</div></div></li>`)}</ul></section>
      <section id="s-tpl"><h2>Templates</h2><div class="filters"><label><span class="sr">Topic</span><select data-change="reft">${C.order().map(t => html`<option value="${t}" ${t === topic ? raw('selected') : ''}>${E.lesson(t).name}</option>`)}</select></label><a class="quiet-link" href="#t-${topic}">Open the lesson</a></div>${A.templates(L)}</section></div>`;
    }
  };
  A.inputs.refq = el => { A.ui.refq = el.value; A.render(); }; A.inputs.reft = el => { A.ui.reft = el.value; A.render(); };
  A.acts.refq = el => { A.ui.refq = A.ui.refq === el.dataset.k ? '' : el.dataset.k; A.render(); };
})(globalThis.DR);
