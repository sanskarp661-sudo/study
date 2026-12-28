/* Search bar at the top of every page: type a topic, open it at the exact heading.
   Looks in titles first, then inside the notes and exam questions, and lists related topics from other subjects.
   Understands short forms (CLV, 7Ps), other names of a term and small typing mistakes.
   The word lists are built by search_data.py and load when the bar is first used. */
(function () {
  if (window.__search) return; window.__search = true;
  const me = document.currentScript.src, base = me.slice(0, me.lastIndexOf('/') + 1), root = new URL('..', base).href;
  // Versions in the file addresses (filled in by search_data.py), so an old saved list is never mixed with new code
  const V = {"topics": "a18ef68c", "text": "a18ef68c", "css": "dcb977b3"};
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = `${base}search.css?v=${V.css}`; document.head.appendChild(css);
  const wrap = document.querySelector('.wrap'); if (!wrap) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const here = decodeURIComponent(location.href.slice(root.length)).split(/[?#]/)[0].split('/').slice(0, 2).join('/');
  const RECENT = 'search:recent';
  const store = {
    get() { try { return (JSON.parse(localStorage.getItem(RECENT)) || []).filter(r => Array.isArray(r) && r.length === 3); } catch { return []; } },
    add(r) { try { localStorage.setItem(RECENT, JSON.stringify([r, ...store.get().filter(x => x[0] !== r[0])].slice(0, 6))); } catch { /* private browsing */ } }
  };

  /* ---------- words ---------- */
  const STOP = new Set('a an the and or of to in on for is are was were be by with from as at it its this that what which who how why when where do does did can i me my about explain define describe discuss meaning definition concept topic topics notes note short write give between vs versus'.split(' '));
  // One spelling for everything. Every change keeps or shortens the text the same way in the notes and in the question.
  const norm = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’']s\b/g, 's').replace(/[’']/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9%₹]+/g, ' ').replace(/\b(\d+) ?([pacs]) ?s?\b/g, '$1$2')
    .replace(/iz(e|ed|es|er|ers|ing|ation|ations|ational)\b/g, 'is$1').replace(/avior/g, 'aviour').replace(/\bcenter/g, 'centre').replace(/\blabor/g, 'labour').replace(/\bcolor/g, 'colour')
    .replace(/ +/g, ' ').trim();
  const stem = w => w.length > 4 ? w.replace(/(?:ings|ing|ies|ied|ed|es|is|s|e|y)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w;
  const alnum = c => c !== undefined && c !== ' ';

  // how well a word is found in a text: 1 the word itself, less for the start of a longer word, 0 not there
  function find(hay, tok) {
    let q = 0, n = 0, at = -1;
    for (let i = hay.indexOf(tok.s); i >= 0; i = hay.indexOf(tok.s, i + 1)) {
      if (i && alnum(hay[i - 1])) continue;
      let e = i + tok.s.length; while (alnum(hay[e])) e++;
      const rest = e - i - tok.s.length, w = hay.slice(i, e);
      const got = w === tok.w || stem(w) === tok.s ? 1 : tok.w.length <= 3 ? (tok.last ? .3 : 0) : rest <= 3 ? .8 : tok.last ? .6 : .35;
      if (!got) continue;
      if (got >= .8) n++;
      if (got > q) { q = got; at = i; }
      if (n > 7) break;
    }
    return q ? {q, n, at} : null;
  }

  /* ---------- data ---------- */
  let S = [], D = [], A = [], vocab = null; const loading = {};
  function file(name, use) {
    if (!loading[name]) {
      loading[name] = new Promise((ok, bad) => {
        const s = document.createElement('script'); s.src = `${base}search-${name}.js?v=${V[name]}`;
        s.onload = () => { try { use(window.SEARCH[name]); ok(); } catch (e) { bad(e); } }; s.onerror = () => bad(new Error('not loaded'));
        document.head.appendChild(s);
      });
      loading[name].catch(() => { loading[name] = null; });
    }
    return loading[name];
  }
  const KIND = {s: 1.15, u: 1.05, t: 1, p: 1.04, g: .9, e: .7, n: .75, q: .8, r: .55};
  const loadTopics = () => file('topics', t => {
    S = t.S.map(([folder, name, emo, sem]) => ({folder, name, emo, sem, n: norm(name)}));
    const units = {};
    D = t.D.map(([page, hash, title, k, s, u, rel], i) => {
      if (k === 'u') units[s + '/' + u] = norm(title);
      return {i, page, hash, title, k, s, u, rel: rel || [], n: norm(title), x: '', raw: '', lines: []};
    });
    D.forEach(d => { d.words = d.n.split(' ').filter(w => !STOP.has(w)).length || 1; d.ctx = S[d.s].n + ' ' + (d.u ? units[d.s + '/' + d.u] || '' : ''); });
    A = t.A.map(g => g.map(norm)).concat([['hr', 'human resource'], ['hrm', 'human resource management'], ['npd', 'new product development'], ['ds', 'decision science'], ['ed', 'entrepreneurship development'], ['bep', 'break even point'], ['ai', 'artificial intelligence'], ['4p', 'marketing mix'], ['7p', 'extended marketing mix', 'service marketing mix']]);
    vocab = new Map();
    const learn = (s, n) => s.split(' ').forEach(w => { if (w.length > 3 && !/\d/.test(w)) vocab.set(w, (vocab.get(w) || 0) + n); });
    D.forEach(d => learn(d.n, d.k === 'q' ? 1 : 3)); A.forEach(g => g.forEach(n => learn(n, 1)));
  });
  let full = false;
  const loadText = () => loadTopics().then(() => file('text', t => { t.forEach((x, i) => { D[i].raw = x; D[i].lines = x.split('\n').map(l => norm(l.split(/[:·]/)[0])); D[i].x = norm(x); }); full = true; }));

  /* ---------- search ---------- */
  const tokens = (q, open) => {
    const all = q.split(' ').filter(Boolean), use = all.filter(w => !STOP.has(w));
    return (use.length ? use : all).map((w, i, a) => ({w, s: stem(w), last: open && i === a.length - 1}));
  };
  function distance(a, b, max) {   // letters added, missing, changed or swapped
    if (Math.abs(a.length - b.length) > max) return 9;
    let p2 = [], p = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const r = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) {
        r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1);
        low = Math.min(low, r[j]);
      }
      if (low > max) return 9;
      p2 = p; p = r;
    }
    return p[b.length];
  }
  function correct(tok) {
    if (tok.w.length < 4 || /\d/.test(tok.w)) return null;
    for (let i = 3; i < tok.w.length - 2; i++) if (vocab.has(tok.w.slice(0, i)) && vocab.has(tok.w.slice(i))) return tok.w.slice(0, i) + ' ' + tok.w.slice(i);   // breakeven
    const max = tok.w.length < 6 ? 1 : 2; let best = null, score = 9;
    vocab.forEach((n, w) => {
      let d = distance(tok.w, w, max);
      if (tok.last && w.length > tok.w.length + 1) d = Math.min(d, distance(tok.w, w.slice(0, tok.w.length), max) + .5);
      if (d > max) return;
      const s = d + (w[0] === tok.w[0] ? 0 : .6) - Math.min(n, 60) / 200;
      if (s < score) { score = s; best = w; }
    });
    return best;
  }
  const known = tok => D.some(d => find(d.n, tok) || find(d.x, tok) || find(d.ctx, tok));

  function rank(q, toks, any) {
    const hits = [], df = toks.map(() => 0);
    for (const d of D) {
      const t = toks.map(k => find(d.n, k)), x = toks.map(k => d.x ? find(d.x, k) : null), c = toks.map(k => find(d.ctx, k));
      let seen = 0; toks.forEach((k, i) => { if (t[i] || x[i]) { df[i]++; seen++; } });
      const ok = toks.filter((k, i) => t[i] || x[i] || c[i]).length;
      if (seen && (any || ok === toks.length)) hits.push({d, t, x, c});
    }
    const idf = df.map(n => Math.log(1 + D.length / (n + 1))), sum = idf.reduce((a, b) => a + b, 0) || 1;
    for (const h of hits) {
      const {d} = h, part = f => toks.reduce((s, k, i) => s + f(i) * idf[i], 0) / sum;
      const ti = part(i => h.t[i] ? h.t[i].q : 0), tx = part(i => h.x[i] ? h.x[i].q : 0), cx = part(i => h.c[i] ? h.c[i].q : 0);
      const often = part(i => h.x[i] ? Math.min(h.x[i].n, 8) / 8 : 0), at = (' ' + d.n + ' ').indexOf(' ' + q);
      h.title = toks.every((k, i) => h.t[i] || h.c[i]) && ti > 0 && (d.k === 's' || h.t.some(Boolean));
      h.s = 100 * ti + 24 * tx + 22 * often + 18 * cx + 30 * ti * Math.min(1, toks.length / d.words);
      if (at >= 0) h.s += (d.n === q ? 70 : at < 1 ? 34 : 24);
      if (toks.length > 1 && d.x.includes(q)) h.s += 14;
      // a line of the notes that opens with the term explains it, so it counts like a topic: "Perishability: ..."
      if (!any && !h.title && d.k !== 'q' && d.k !== 'r' && d.lines.includes(q)) { h.def = true; h.s += 90; }
      h.s *= KIND[d.k] * (S[d.s].folder === here ? 1.12 : 1) * (S[d.s].sem === 3 ? 1.06 : 1);
      if (any) h.s *= part(i => h.t[i] || h.x[i] ? 1 : 0);
      h.toks = toks;
    }
    return hits;
  }
  function search(raw) {
    let q = norm(raw), fixed = ''; if (!q) return null;
    const open = !/\s$/.test(raw);
    let toks = tokens(q, open);
    if (full) {
      const w2 = toks.map(k => known(k) ? k.w : correct(k) || k.w);
      if (w2.some((w, i) => w !== toks[i].w)) { fixed = q = w2.join(' '); toks = tokens(q, open); }
    }
    q = toks.map(k => k.w).join(' ');
    // the same question with the term's other names: "clv" also looks for "customer lifetime value"
    const ways = [[q, 1]], pad = ` ${q} `;
    for (const g of A) for (const n of g) if (n.length > 1 && pad.includes(` ${n} `)) for (const m of g) if (m !== n && (m.length > 2 || /\d/.test(m)) && ways.length < 7 && !ways.some(w => w[0] === pad.replace(` ${n} `, ` ${m} `).trim())) ways.push([pad.replace(` ${n} `, ` ${m} `).trim(), n === q ? .75 : .7]);
    const best = new Map();
    const take = (hits, f) => hits.forEach(h => { h.s *= f; const b = best.get(h.d); if (!b || b.s < h.s) { if (b) h.title = h.title || b.title; best.set(h.d, h); } else b.title = b.title || h.title; });
    ways.forEach(([w, f]) => take(rank(w, w === q ? toks : tokens(w, false), false), f));
    let close = false;
    if (![...best.keys()].some(d => 'sutpgenq'.includes(d.k)) && toks.length > 1) { close = true; take(rank(q, toks, true), 1); }
    const all = [...best.values()].sort((a, b) => b.s - a.s);
    const isQ = h => h.d.k === 'q' || h.d.k === 'n';
    const out = {fixed, close, top: all.filter(h => !isQ(h) && (h.title || h.def || close)), text: close ? [] : all.filter(h => !isQ(h) && !h.title && !h.def && h.d.k !== 'r'), ask: all.filter(isQ)};
    // related: neighbours of the best matches that the lists above do not show
    const shown = new Set([...out.top.slice(0, 7), ...out.text.slice(0, 4)].map(h => h.d)), score = new Map();
    [...out.top, ...out.text].filter(h => h.d.rel.length).slice(0, 4).forEach((h, a) => h.d.rel.forEach((j, b) => { const d = D[j]; if (!shown.has(d)) score.set(d, (score.get(d) || 0) + 1 / (1 + a) / (2 + b)); }));
    out.rel = [...score].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([d]) => ({d, toks: []}));
    return out;
  }

  /* ---------- showing ---------- */
  const link = d => S[d.s].folder + '/' + d.page + (d.hash ? '#' + d.hash : '');
  const place = d => {
    const s = S[d.s], n = `${s.emo} ${s.name}`;
    return d.k === 's' ? `Semester ${s.sem} · whole subject` : n + ' · ' + (d.k === 'u' ? `Unit ${d.u}, whole unit` : d.k === 't' ? `Unit ${d.u}` : {p: 'Most important topics', g: 'Step-by-step solver', e: 'Exam pack', n: 'Class notebook', r: '30-minute revision', q: d.page === 'pyq.html' ? (s.sem === 3 ? 'Past paper question' : 'Important question') : 'Practice question'}[d.k]);
  };
  function mark(s, toks) {   // highlight the words that matched
    if (!toks.length) return esc(s);
    return s.split(/([A-Za-z0-9’']+)/).map((w, i) => { const n = i % 2 ? norm(w) : ''; return n && toks.some(k => n === k.w || (k.w.length > 3 || k.last ? n.startsWith(k.s) : stem(n) === k.s)) ? `<mark>${esc(w)}</mark>` : esc(w); }).join('');
  }
  function snippet(h) {   // the line of the notes that holds most of the words
    let best = '', top = 0;
    for (const ln of h.d.raw.split('\n')) { const n = norm(ln), c = h.toks.reduce((a, k) => { const f = find(n, k); return a + (f ? f.q : 0); }, 0); if (c > top) { top = c; best = ln; } }
    if (best.length > 150) {
      const parts = best.split(/(?<=\s)/); let i = parts.findIndex(w => h.toks.some(k => norm(w).split(' ').some(x => x.startsWith(k.s)))), from = 0, n = 0;
      for (let j = i; j > 0 && n < 45; j--) { n += parts[j].length; from = j; }
      if (from < 3) from = 0;
      best = (from ? '… ' : '') + parts.slice(from).join('');
      if (best.length > 150) best = best.slice(0, 150).replace(/\s+\S*$/, '') + ' …';
    }
    return best;
  }

  const bar = document.createElement('div'); bar.className = 'srch'; bar.setAttribute('role', 'search');
  bar.innerHTML = `<div class="srbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
    <input type="search" id="srq" role="combobox" aria-expanded="false" aria-controls="srlist" aria-autocomplete="list" aria-label="Search all your notes" placeholder="Search any topic" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="120">
    <button type="button" class="srx" hidden>Clear</button></div><div class="srpan" id="srlist" role="listbox" aria-label="Search results" hidden></div><span class="srsr" aria-live="polite"></span>`;
  wrap.insertBefore(bar, wrap.firstChild);
  const input = bar.querySelector('input'), pan = bar.querySelector('.srpan'), clear = bar.querySelector('.srx'), live = bar.querySelector('.srsr');
  if (innerWidth >= 700) input.placeholder = 'Search any topic, like SERVQUAL, break-even or STP';
  let active = -1, got = null, more = {}, timer = 0, state = '';
  const items = () => [...pan.querySelectorAll('.sri')];

  function row(h, snip) {
    const x = snip ? snippet(h) : '';
    return `<a class="sri" role="option" aria-selected="false" tabindex="-1" id="sri${row.n++}" href="${esc(root + link(h.d))}" data-i="${h.d.i}"><span class="t">${mark(h.d.title, h.toks)}</span><span class="m">${esc(place(h.d))}</span>${x ? `<span class="x">${mark(x, h.toks)}</span>` : ''}</a>`;
  }
  function group(id, title, list, n, snip) {
    if (!list.length) return '';
    const max = more[id] ? 40 : n;
    return `<div class="srh" role="presentation">${title}</div>` + list.slice(0, max).map(h => row(h, snip || (h.def && !h.title))).join('') +
      (list.length > max && !more[id] ? `<button type="button" class="srmore" data-more="${id}" tabindex="-1">Show ${Math.min(list.length, 40) - max} more</button>` : '');
  }
  function fit() {   // stay above the phone keyboard
    const v = window.visualViewport, bottom = v ? v.offsetTop + v.height : innerHeight;
    pan.style.maxHeight = Math.max(180, Math.min(bottom - bar.querySelector('.srbox').getBoundingClientRect().bottom - 14, 620)) + 'px';
  }
  function open(html) { pan.innerHTML = html; active = -1; input.removeAttribute('aria-activedescendant'); pan.hidden = !html; input.setAttribute('aria-expanded', String(!!html)); if (html) fit(); }
  const shut = () => { clearTimeout(timer); open(''); };
  function draw() {
    row.n = 0;
    const raw = input.value; clear.hidden = !raw;
    if (!norm(raw)) {
      got = null; const r = store.get();
      return open(r.length ? '<div class="srh" role="presentation">Opened from search before</div>' + r.map(([h, t, m]) => `<a class="sri" role="option" aria-selected="false" tabindex="-1" id="sri${row.n++}" href="${esc(root + h)}"><span class="t">${esc(t)}</span><span class="m">${esc(m)}</span></a>`).join('') : '');
    }
    if (state === 'failed') return open('<p class="srnote">Search could not load. Check your internet and type again.</p>');
    if (!D.length) return open('<p class="srnote">Loading your topics…</p>');
    got = search(raw);
    const {fixed, close, top, text, ask, rel} = got, any = top.length + text.length + ask.length;
    let h = '';
    if (!any) h = full ? `<p class="srnote">Nothing in your notes for <b>${esc(raw.trim())}</b>. Try one main word, like “pricing” or “variance”.</p>` : '<p class="srnote">Searching inside the notes…</p>';
    if (any && fixed) h += `<p class="srnote">Showing results for <b>${esc(fixed)}</b></p>`;
    if (any && close) h += '<p class="srnote">No topic has all of those words. These are the closest.</p>';
    h += group('top', close ? 'Closest topics' : 'Topics', top, 6, false) + group('text', top.length ? 'Also explained inside' : 'Explained inside', text, top.length ? 3 : 6, true) +
      group('rel', 'Related topics', rel, 5, false) + group('ask', 'Questions to practise', ask, 3, false);
    open(h); live.textContent = any ? `${any} results` : full ? 'No results' : '';
    const first = items()[0]; if (first) pick(0, false);
  }
  function pick(i, scroll) {
    const l = items(); if (!l.length) return;
    active = (i + l.length) % l.length;
    l.forEach((a, j) => { a.classList.toggle('on', j === active); a.setAttribute('aria-selected', String(j === active)); });
    input.setAttribute('aria-activedescendant', l[active].id);
    if (scroll) l[active].scrollIntoView({block: 'nearest'});
  }
  function wake() {
    const fail = () => { state = 'failed'; if (document.activeElement === input) draw(); };
    if (state === 'failed') state = '';
    loadTopics().then(() => { if (input.value && !pan.hidden) draw(); }, fail);
    loadText().then(() => { if (input.value && !pan.hidden) { const at = pan.scrollTop, on = active; draw(); pan.scrollTop = at; if (on > 0) pick(on, false); } }, () => { if (!D.length) fail(); });
  }

  input.addEventListener('focus', () => { wake(); more = {}; draw(); });
  input.addEventListener('input', () => { more = {}; if (state === 'failed') wake(); clearTimeout(timer); timer = setTimeout(draw, 90); clear.hidden = !input.value; });
  input.addEventListener('keydown', e => {
    e.stopPropagation();   // the solver guide uses the arrow keys too
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (pan.hidden) draw(); else pick(active + (e.key === 'ArrowDown' ? 1 : -1), true); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!norm(input.value) && active < 0) return; clearTimeout(timer); if (input.value && active < 1) draw(); const a = items()[Math.max(active, 0)]; if (a) a.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); if (pan.hidden) input.blur(); else shut(); }
  });
  clear.addEventListener('click', () => { input.value = ''; input.focus(); draw(); });
  pan.addEventListener('mousedown', e => { if (e.button === 0 && !e.target.closest('a')) e.preventDefault(); });
  pan.addEventListener('click', e => {
    const b = e.target.closest('[data-more]');
    if (b) { const n = items().indexOf(b.previousElementSibling), at = pan.scrollTop; more[b.dataset.more] = true; draw(); pan.scrollTop = at; pick(n + 1, false); return; }
    const a = e.target.closest('a.sri'); if (!a) return;
    const d = a.dataset.i && D[+a.dataset.i]; if (d) store.add([link(d), d.title, place(d)]);
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    const to = new URL(a.href);
    input.blur(); shut();
    if (to.href.split('#')[0] === location.href.split('#')[0]) {   // already on this page: go straight to the heading
      e.preventDefault(); input.value = ''; clear.hidden = true;
      if (!to.hash) scrollTo(0, 0); else if (to.hash === location.hash) land(true); else location.hash = to.hash;
    }
  });
  document.addEventListener('pointerdown', e => { if (!pan.hidden && !bar.contains(e.target)) shut(); });
  bar.addEventListener('focusout', e => { if (e.relatedTarget && !bar.contains(e.relatedTarget)) shut(); });
  document.addEventListener('keydown', e => { if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.isContentEditable) { e.preventDefault(); input.focus(); } });
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!pan.hidden) fit(); });
  addEventListener('pageshow', e => { if (e.persisted) { input.value = ''; clear.hidden = true; shut(); } });

  /* ---------- arriving ---------- */
  // #q-3 is the third question of a question page: open its answer and show it
  function land(flash) {
    const id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    const q = /^q-(\d+)$/.exec(id), el = document.getElementById(id) || (q && document.querySelectorAll('.pcard')[q[1] - 1]); if (!el) return;
    if (q && el.matches('.pcard')) { const a = el.querySelector('.ans'), b = el.querySelector('button.show'); if (a && a.hidden && b) b.click(); el.classList.remove('srhit'); void el.offsetWidth; el.classList.add('srhit'); }
    el.scrollIntoView({block: 'start'});
    if (flash && el.tagName === 'H3') { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  }
  if (!document.querySelector('.cpage, .ipad')) { addEventListener('hashchange', () => land(true)); css.addEventListener('load', () => land(false)); }
})();
