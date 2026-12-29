/* Claude as a tutor and as an interviewer. Only where the page may ask Claude; elsewhere it prepares a question to paste. */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, A = DR.app, { html, icon, rich } = U;
  const MODES = {
    t: { title: 'Ask Claude', starters: ['Explain it to me like I have never coded', 'Give me a small example to do by hand', 'Quiz me with one question at a time', 'When would this be the wrong choice?'] },
    p: { title: 'Ask Claude', starters: ['Give me a tiny hint, not the answer', 'I have an idea. Is it right?', 'Check my code', 'Explain the solution step by step'] },
    m: { title: 'Your interviewer', starters: ['I am ready. Give me the problem', 'I have a question about the input', 'Here is my plan', 'Here is my code'] }
  };
  const PY = 'The student writes Python only. Use Python for all code. Use short paragraphs, plain words and at most about 150 words unless they ask for more. Write O(n) costs in plain text. No tables, no LaTeX, no headings.';
  /** The code in the editor and the last test result, so that nobody has to paste anything. */
  const bench = id => A.desk() ? A.benchBrief(id) : '';
  /** What Claude needs to know about the page the student is on. */
  const brief = key => {
    const kind = key[0], id = key.slice(2);
    if (kind === 't') { const L = E.lesson(id); return `You are a patient tutor for data structures and algorithms. ${PY} The student is reading the lesson "${L.name}". Its key line: ${L.line} Steps: ${L.steps.join(' ')} Teach by asking and by small examples.`; }
    const p = E.problem(id), L = E.lesson(p.k), c = A.state.p[id], facts = `LeetCode ${p.n}, "${p.t}" (${U.DIFF[p.d]}). In short: ${p.g}`;
    if (kind === 'm') return `You are a friendly but strict software engineering interviewer running a mock coding interview. ${PY} The problem: ${facts} For you only: a good solution is: ${p.a} It costs time ${p.c[0]}, extra space ${p.c[1]}. State the problem with one small example, then wait. Ask about the plan and its cost before any code. Never give the solution away. If the candidate is stuck for long, give one small nudge. When they show code, look for bugs and ask them to test it by hand. When they say they are finished, score understanding, approach, code and testing from 1 to 4 with one sentence each, and name the one thing to practise next.${bench(id)}`;
    return `You are a patient tutor for data structures and algorithms. ${PY} The student works on ${facts} The topic is ${L.name}. For you: a good approach is: ${p.a} It costs time ${p.c[0]}, extra space ${p.c[1]}.${c && c.S ? ' They have solved it before and are revising it.' : ' They have not solved it yet, so do not give the full solution unless they ask for it directly.'} Prefer the smallest hint that gets them moving. If you see their code, find the first real mistake and show an input that breaks it.${bench(id)}`;
  };
  A.tutor = key => {
    const m = MODES[key[0]];
    if (A.cap.sample) return html`<h2>${m.title}</h2><div class="chat" data-keep data-chat="${key}" data-key="chat-${key}"></div>`;
    return html`<h2>${key[0] === 'm' ? 'Practise it with Claude' : 'Stuck? Ask Claude'}</h2><p class="mute">Copies a question about ${key[0] === 't' ? 'this topic' : 'this problem'} that you can paste into claude.ai${key[0] === 'm' ? ', where Claude plays the interviewer' : ''}.</p><button type="button" class="btn quiet copy-ask" data-do="copy-ask" data-id="${key}">${icon('copy', 18)}Copy the question</button>`;
  };
  A.acts['copy-ask'] = el => { const key = el.dataset.id, end = key[0] === 'm' ? '\n\nLet us start the interview.' : key[0] === 't' ? '\n\nMy question: ' : '\n\nHere is where I am stuck: '; U.copy(brief(key) + end).then(() => U.toast('Copied. Paste it into a new chat at claude.ai.'), () => U.toast('Copying is blocked in this browser.')); };

  /** Text from Claude: paragraphs, lists and code. Every character goes through the escaping templates. */
  const show = text => {
    const out = [], parts = text.split(/```/);
    parts.forEach((part, i) => {
      if (i % 2) { const code = part.replace(/^[a-zA-Z0-9+#]*\n/, '').replace(/\n$/, ''); if (code.trim()) out.push(html`<div class="chat-code"><button type="button" class="tool" data-copy aria-label="Copy this code">${icon('copy', 17)}</button>${U.code(code)}</div>`); return; }
      for (const block of part.split(/\n\s*\n/)) {
        const lines = block.split('\n').filter(l => l.trim()); if (!lines.length) continue; let buf = [], items = [], tag = '';
        const para = () => { if (buf.length) { out.push(html`<p>${buf.map((l, j) => html`${j ? ' ' : ''}${rich(l)}`)}</p>`); buf = []; } }, end = () => { if (items.length) { out.push(tag === 'ol' ? html`<ol class="num">${items.map(x => html`<li>${rich(x)}</li>`)}</ol>` : html`<ul class="bul">${items.map(x => html`<li>${rich(x)}</li>`)}</ul>`); items = []; } };
        for (const l of lines) { const b = /^\s*[-*•]\s+(.*)/.exec(l), n = /^\s*\d+[.)]\s+(.*)/.exec(l); if (b || n) { para(); const t = n ? 'ol' : 'ul'; if (tag !== t) end(); tag = t; items.push((b || n)[1]); } else { end(); buf.push(l.replace(/^#+\s*/, '')); } } para(); end();
      }
    });
    return out;
  };
  A.showText = show;

  /** Messages as Claude gets them: the last ones only, the student first, never two of one side in a row, with the briefing on top. */
  A.chatInput = (key, log) => {
    const recent = log.slice(-16), out = []; while (recent.length && recent[0].role !== 'user') recent.shift();
    for (const x of recent) { const last = out[out.length - 1]; if (last && last.role === x.role) last.content += '\n\n' + x.content; else out.push({ role: x.role, content: x.content }); }
    if (out.length) out[0].content = brief(key) + '\n\nThe student says:\n' + out[0].content; return out;
  };

  const GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];   // Claude cannot be asked on this visit
  const TROUBLE = {
    usage_limit: 'You have reached your Claude limit for now. Send it again later.', rate_limited: 'That was a lot of questions in a short time. Wait a minute, then send it again.', refused: 'Claude did not want to answer that. Ask it in another way.',
    session_expired: 'You are signed out of Claude. Sign in again, then send it once more.', prompt_too_large: 'This chat has become too long for Claude. Press "Start over" and paste only the part you are asking about.'
  };
  const chats = {};   // what is going on in each chat; it outlives the page, so an answer is not lost when the student looks at something else
  DR.mountChat = (root, key) => {
    if (root._chat === key) return; root._chat = key; const m = MODES[key[0]], log = () => A.ui.chat[key] = A.ui.chat[key] || [], C = chats[key] = chats[key] || { live: '', busy: null, note: '', draft: '' };
    C.draw = () => {
      const v = log(); U.morph(root, html`<div class="msgs" aria-live="polite" aria-busy="${String(!!C.busy)}">${v.map((x, i) => html`<div class="msg ${x.role === 'user' ? 'me' : 'claude'}" data-key="m${i}">${x.role === 'user' ? x.content.split('\n').length > 3 || /^\s{2,}/m.test(x.content) ? U.code(x.content) : html`<p>${x.content}</p>` : show(x.content)}</div>`)}${C.busy ? html`<div class="msg claude" data-key="m${v.length}">${C.live ? show(C.live) : html`<p class="thinking"><i></i><i></i><i></i><span class="sr">Claude is answering</span></p>`}</div>` : ''}</div>
      ${C.note ? html`<p class="err" role="alert">${C.note}</p>` : ''}${!v.length ? html`<div class="pills">${m.starters.map(s => html`<button type="button" class="pill" data-say="${s}">${s}</button>`)}</div>` : ''}
      <form class="ask"><label><span class="sr">Your message</span><textarea rows="2" placeholder="${key[0] === 't' ? 'Ask anything about this topic' : 'Write, or paste your code'}">${C.draft}</textarea></label>${C.busy ? html`<button type="button" class="btn quiet" data-stop>Stop</button>` : html`<button type="submit" class="btn">Send</button>`}</form>${v.length && !C.busy ? html`<button type="button" class="text-btn" data-new>Start over</button>` : ''}`);
    };
    const send = text => {
      text = text.trim(); if (!text || C.busy || !A.cap.sample) return; const v = log(), mine = C.busy = new AbortController(); v.push({ role: 'user', content: text.slice(0, 12000) }); C.draft = C.note = C.live = ''; const area = root.querySelector('textarea'); if (area) area.value = ''; C.draw();
      const done = (answer, note) => { if (C.busy !== mine) return; C.busy = null; C.live = ''; C.note = note || ''; if (answer && answer.trim()) v.push({ role: 'assistant', content: answer }); C.draw(); };
      A.cap.sample(A.chatInput(key, v), { cache: false, modelTier: 'default', signal: mine.signal, onText: ({ text: all }) => { if (C.busy === mine) { C.live = all; C.draw(); } } }).then(r => done(r.text, r.truncated ? 'The answer was cut short. Write "go on" for the rest.' : ''), err => {
        if (C.busy !== mine) return; const code = err && err.code, kept = code === 'refused' ? '' : err && err.text || C.live;   // a refused answer is withdrawn
        if (mine.signal.aborted) return done(kept); if (GONE.includes(code)) { v.pop(); C.busy = null; A.cap.sample = null; A.render(); return; }
        if (!kept) { v.pop(); C.draft = text; } done(kept, TROUBLE[err && err.reason] || TROUBLE[code] || 'Claude could not answer just now. Send it again in a moment.');
      });
    };
    root.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); send(root.querySelector('textarea').value); });
    root.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA') C.draft = e.target.value; });
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.tagName === 'TEXTAREA' && !e.target.value.includes('\n')) { e.preventDefault(); send(e.target.value); } });
    root.addEventListener('click', e => {
      const say = e.target.closest('[data-say]'), copy = e.target.closest('[data-copy]'); if (say) { const t = say.dataset.say; if (/^(Check my code|Here is my code)$/.test(t) && A.desk() && A.touched(key.slice(2))) send(t + '. It is in the editor.'); else if (/^(I have an idea|Check my code|Here is|I have a question)/.test(t)) { const a = root.querySelector('textarea'); a.value = C.draft = t.replace(/\. Is it right\?$/, ': ').replace(/^(Check my code|Here is my (plan|code))$/, '$1:\n'); a.focus(); a.setSelectionRange(a.value.length, a.value.length); } else send(t); }
      else if (copy) U.copy(copy.nextElementSibling.textContent).then(() => U.toast('Copied.'), () => U.toast('Copying is blocked here.')); else if (e.target.closest('[data-stop]')) { C.busy && C.busy.abort(); } else if (e.target.closest('[data-new]')) { A.ui.chat[key] = []; C.note = ''; C.draw(); }
    });
    C.draw();
  };
})(globalThis.DR);
