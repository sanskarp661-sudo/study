/* Select any word or sentence in the notes, press "Meaning", and read it without leaving the page.
   The answer follows the subject and section the text came from: meanings written for that subject, then the
   notes themselves, then the dictionary sense that fits. Wikipedia is used only when its page is about the
   same thing (assets/meaning-data.js holds the first three). */
(function () {
  if (window.__meaning) return; window.__meaning = true;
  const me = document.currentScript.src, base = me.slice(0, me.lastIndexOf('/') + 1), root = new URL('..', base).href;
  const css = document.createElement('link'); css.rel = 'stylesheet'; 

  // ID of a Google Programmable Search Engine (programmablesearchengine.google.com). If it is empty, there are no Google results.
  const GOOGLE_ID = '044e2830321884ad4';
  const POS = {n: 'noun', v: 'verb', a: 'adjective', r: 'adverb'};
  const STOP = new Set('about above after again against also among because been before being below between both cannot could does doing down during each every from further have having here into itself just like many more most much must only other over same should some such than that their them then there these they this those through under until upon very were what when where which while will with within without would your yours make makes made take takes give gives need needs using used uses use well good best help helps people thing things work works come comes goes always often never less least first second last next new old big small high low'.split(' '));
  const LIMIT = 600;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const clean = s => s.replace(/[★☆⭐]/g, '').replace(/\s+/g, ' ').trim();
  const norm = t => t.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9&+\-/' ]+/g, ' ').replace(/'s\b/g, '').replace(/\s+/g, ' ').replace(/^[ \-/']+|[ \-/']+$/g, '').replace(/^(?:a|an|the) /, '');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

  /* ---------- data ---------- */
  // Three files with a version in their address (filled in by meaning_data.py), so an old saved copy is never mixed with new code
  const V = {"terms": "e7a5c93f", "notes": "136fb38b", "words": "2b9cb46b", "css": "de78c6b1"};
  const data = {T: [], G: [], N: [], W: {}, F: {}}, index = new Map(), written = new Map(), loading = {};
  const add = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
  const limit = (promise, ms) => new Promise((ok, bad) => { const t = setTimeout(() => bad(new Error('too slow')), ms); promise.then(ok, bad).finally(() => clearTimeout(t)); });
  function use(part) {
    const got = (window.MEANING || {})[part]; if (!got) throw new Error('no ' + part);
    Object.assign(data, got);
    if (part !== 'terms') return;
    data.T.forEach(t => t[0].forEach(k => new Set([k, '~' + stem(k)]).forEach(key => add(written, key, t))));
    data.G.forEach(g => g[0].forEach(k => add(index, k, g)));
    [...index].forEach(([k, v]) => { const s = '~' + stem(k); if (k.includes(' ') && !index.has(s)) index.set(s, v); });
  }
  // settles every time: loaded, failed, or too slow. After a failure the next search tries again.
  function load(part) {
    if (!loading[part]) {
      const file = new Promise((ok, bad) => {
        const s = document.createElement('script'); s.src = `${base}meaning-${part}.js?v=${V[part]}`;
        s.onload = () => { try { use(part); ok(); } catch (e) { bad(e); } };
        s.onerror = () => bad(new Error('not loaded'));
        document.head.appendChild(s);
      });
      file.catch(() => { loading[part] = null; });
      loading[part] = file;
    }
    return limit(loading[part], 15000);
  }
  css.href = base + 'meaning.css?v=' + V.css; document.head.appendChild(css);
  const loadAll = () => ['terms', 'notes', 'words'].map(load);
  const preload = () => loadAll().forEach(p => p.catch(() => {}));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const singular = k => k.endsWith('ies') ? k.slice(0, -3) + 'y' : /[^s]s$/.test(k) ? k.slice(0, -1) : k;
  // "breaks bulk" and "breaking bulk" are the same term
  const stem = k => k.split(' ').map(w => w.length > 4 ? w.replace(/(?:ings|ing|ed|es|s|e)$/, '') : w).join(' ');
  const plural = k => k.endsWith('y') ? k.slice(0, -1) + 'ies' : k + 's';
  function word(k) {
    for (let w of [k, singular(k)]) {
      if (has(data.F, w)) w = data.F[w];
      if (has(data.W, w)) return {w, freq: data.W[w][0], e: data.W[w][1]};
    }
    return null;
  }
  const path = decodeURIComponent(location.href.slice(root.length)).split(/[?#]/)[0];
  const folder = path.split('/').length > 2 ? path.split('/')[1] : '', here = path.split('/').slice(0, 2).join('/') + '/';
  const NAMES = {'service-marketing': 'Service Marketing', 'b2b-marketing': 'B2B Marketing', 'decision-science': 'Decision Science', 'entrepreneurship-development': 'Entrepreneurship Development', imc: 'Integrated Marketing Communication', 'product-brand-management': 'Product & Brand Management', 'retail-management': 'Retail Management', 'rural-marketing': 'Rural Marketing', 'management-principles-ob': 'Management Principles & Organisational Behaviour', 'accounting-managerial-decisions': 'Accounting for Managerial Decisions', 'managerial-economics': 'Managerial Economics', 'business-statistics': 'Business Statistics', 'operations-supply-chain': 'Operations & Supply Chain Management', 'marketing-management': 'Marketing Management', 'basic-advanced-excel': 'Basic & Advanced Excel', 'business-analytics-excel': 'Business Analytics Using Excel', 'introduction-to-erp': 'Introduction to ERP', 'communication-training-1': 'Communication Training I', 'aptitude-training-1': 'Aptitude Training I', 'human-resource-management': 'Human Resource Management', 'financial-management': 'Financial Management', 'tableau': 'Business Intelligence Tool: Tableau', 'python-basics': 'Basics of Python', 'marketing-analytics-power-bi': 'Marketing Analytics Using Power BI', 'consumer-buying-behaviour': 'Consumer & Organisational Buying Behaviour', 'sap-sales-distribution': 'Sales & Distribution (SAP SD)', 'communication-training-2': 'Communication Training II', 'aptitude-training-2': 'Aptitude Training II', 'csr-project': 'CSR Project', 'business-research-methods': 'Business Research Methods', 'advanced-excel': 'Advanced Excel', 'sustainability-esg': 'Sustainability & ESG I'};
  // meanings written for this subject, and for the other subjects
  function meanings(k) {
    const all = [...new Set(written.get(k) || written.get(singular(k)) || written.get(plural(k)) || written.get('~' + stem(k)) || [])];
    return {own: all.filter(t => t[3] === folder), other: all.filter(t => t[3] !== folder)};
  }
  function terms(k) {
    const hit = index.get(k) || index.get(singular(k)) || index.get(plural(k)) || (k.includes(' ') && index.get('~' + stem(k))) || [];
    // this subject's own definition first, then full "X is ..." sentences
    return hit.slice().sort((a, b) => (b[3].startsWith(here) - a[3].startsWith(here)) || (b[4] - a[4]));
  }
  // one-word headings such as "Producer:" are often about something narrower than the word itself
  const solid = g => g[4] || g[0].some(k => k.includes(' ')) || /^[A-Z&0-9]{2,}$/.test(g[1]) || /\([A-Z&]{2,}\)/.test(g[1]);

  /* ---------- context: the section the text was selected in ---------- */
  const BUSINESS = new Set('market marketing business company firm customer consumer buyer seller sale selling retail retailer store shop product service brand price pricing cost profit money finance financial economic economy trade goods industry industrial commercial commerce advertising advertisement promotion media manager management organization organisation employee strategy planning distribution supplier supply demand investment capital bank credit agricultural farmer rural entrepreneur enterprise venture decision probability optimal optimization linear network project'.split(' ').map(w => stem(w)));
  const wordsOf = t => norm(t).split(' ').filter(w => w.length > 2 && !STOP.has(w)).map(w => stem(w));
  function contextOf(node) {
    const c = {heading: '', id: '', words: new Set()};
    const e = node && (node.nodeType === 1 ? node : node.parentElement); if (!e || !e.closest('main, .wrap')) return c;
    let h = null;
    document.querySelectorAll('main h3[id], main h2.uh').forEach(x => { if (x.contains(e) || x.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) h = x; });
    if (h) {
      c.id = h.id; c.heading = clean([...h.childNodes].map(n => n.textContent).join(''));
      for (let x = h.nextElementSibling, n = 0; x && x.tagName !== 'H3' && n < 40; x = x.nextElementSibling, n++) if (!x.matches('.vids')) wordsOf(x.textContent).forEach(w => c.words.add(w));
    }
    const block = e.closest('p,li,tr,figure'); if (block) wordsOf(block.textContent).forEach(w => c.words.add(w));
    wordsOf(c.heading + ' ' + (NAMES[folder] || '')).forEach(w => c.words.add(w));
    return c;
  }
  // dictionary senses, the one that fits this section first
  function senses(e, k, ctx) {
    const self = new Set(wordsOf(k));
    return e.map((s, i) => {
      const w = new Set(wordsOf(s[1] + ' ' + (s[2] || '')).filter(x => !self.has(x))); let n = -0.7 * i;
      w.forEach(x => { if (BUSINESS.has(x)) n += 1; else if (ctx.words.has(x)) n += 0.6; });
      return [n, s];
    }).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }
  // places in the notes that use the phrase: this section, then this subject
  function places(k, ctx, max) {
    const want = ' ' + stem(k) + ' ', out = [];
    data.N.forEach(([url, heading, parts]) => {
      const mine = url.startsWith(here); if (folder && NAMES[folder] && !mine) return;
      const inHead = (' ' + stem(norm(heading)) + ' ').includes(want), same = mine && ctx.id && url.endsWith('#' + ctx.id);
      parts.forEach((t, i) => {
        const at = (' ' + stem(norm(t)) + ' ').indexOf(want); if (at < 0 && !(inHead && i === 0)) return;
        out.push({url, heading, t, n: (same ? 3 : 0) + (mine ? 1 : 0) + (inHead ? 2 : 0) + (at >= 0 && at < 12 ? 2 : 0) - i * 0.02});
      });
    });
    const seen = new Set();
    return out.sort((a, b) => b.n - a.n).filter(p => !seen.has(p.t) && seen.add(p.t)).slice(0, max);
  }

  /* ---------- panel ---------- */
  let panel, body, scroller, web, input, run = 0, opener = null, ctx = contextOf(null);
  const recent = () => { try { return JSON.parse(localStorage.getItem('meaning-recent')) || []; } catch (e) { return []; } };
  function remember(q) { try { localStorage.setItem('meaning-recent', JSON.stringify([q, ...recent().filter(x => x !== q)].slice(0, 8))); } catch (e) { /* private mode */ } }
  function build() {
    panel = el('section', 'mn', '<div class="mnhead"><h2>Meaning</h2><button type="button" class="mnx">Close</button></div><form class="mnform"><input type="search" aria-label="Word or sentence" placeholder="Type a word" autocomplete="off" autocapitalize="off" enterkeyhint="search"><button>Search</button></form><div class="mnscroll"><div class="mnbody" aria-live="polite"></div><div class="mnweb" hidden><h3>Google results</h3><p class="mnnote"></p><div id="mnweb"></div></div></div>');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Meaning'); panel.hidden = true;
    document.body.appendChild(panel);
    body = panel.querySelector('.mnbody'); scroller = panel.querySelector('.mnscroll'); web = panel.querySelector('.mnweb'); input = panel.querySelector('input');
    panel.querySelector('.mnx').addEventListener('click', close);
    panel.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (clean(input.value)) { input.blur(); show(input.value); } });
    scroller.addEventListener('click', e => {
      const c = e.target.closest('[data-q]'); if (c) show(c.dataset.q);
    });
  }
  function close() { run++; panel.hidden = true; if (opener && opener.isConnected) opener.focus(); opener = null; }
  function reveal() { if (!panel) build(); panel.hidden = false; }
  const chips = list => '<div class="mnchips">' + list.map(q => `<button type="button" data-q="${esc(q)}">${esc(q.length > 40 ? q.slice(0, 38) + '…' : q)}</button>`).join('') + '</div>';
  const section = (title, html) => `<div class="mnsec"><h3>${title}</h3>${html}</div>`;
  const termCard = g => `<div class="mncard own"><p><b>${esc(g[1])}</b></p><p>${esc(g[2])}</p><a class="src" href="${esc(root + g[3])}">Read this part of the notes</a></div>`;
  const meaningCard = t => `<div class="mncard own"><p><b>${esc(t[1])}</b></p><p>${esc(t[2])}</p></div>`;
  const placeCard = p => `<div class="mncard"><p><b>${esc(p.heading)}</b></p><p>${esc(p.t)}</p><a class="src" href="${esc(root + p.url)}">Read this part of the notes</a></div>`;
  const wordCard = (w, s) => `<div class="mncard"><p><b>${esc(w)}</b> <span class="pos">${POS[s[0]]}</span></p><p>${esc(s[1])}</p></div>`;
  const sense = ([p, d, x]) => `<div class="mncard"><p><span class="pos">${POS[p] || esc(p)}</span>${esc(d)}</p>${x ? `<p><i>“${esc(x)}”</i></p>` : ''}</div>`;

  /* ---------- Google results inside the panel ---------- */
  // the subject goes with every search, so "supplementary services" means the marketing ones
  // Tried in order until one finds something: rare words are often missing from the chosen sites.
  function topics(q) {
    const subject = NAMES[folder] || '', short = q.split(' ').length <= 8, join = (...a) => a.filter(Boolean).join(' ');
    return [...new Set([short && join(q, subject), short && q.includes(' ') && q, ctx.heading && join(ctx.heading, subject), !short && q.split(' ').slice(0, 12).join(' ')].filter(Boolean))];
  }
  let engine = null;
  function startGoogle() {
    return engine = engine || limit(new Promise((ok, bad) => {
      window.__gcse = {parsetags: 'explicit', initializationCallback: () => {
        try {
          const api = window.google.search.cse.element;
          api.render({div: 'mnweb', tag: 'searchresults-only', gname: 'notes', attributes: {linkTarget: '_blank', webSearchResultSetSize: 5, enableOrderBy: false, noResultsString: 'Google found nothing on this topic.'}});
          ok(api.getElement('notes'));
        } catch (e) { bad(e); }
      }};
      const s = document.createElement('script'); s.async = true; s.src = 'https://cse.google.com/cse.js?cx=' + encodeURIComponent(GOOGLE_ID);
      s.onerror = () => bad(new Error('google')); document.head.appendChild(s);
    }), 10000).catch(e => { engine = null; throw e; });
  }
  function searchGoogle(q, id) {
    if (!GOOGLE_ID) return;
    const note = web.querySelector('.mnnote'), box = web.querySelector('#mnweb');
    const say = t => { note.innerHTML = t; note.hidden = !t; };
    const failed = () => { if (id === run) { box.hidden = true; say(`Google did not answer. Check your internet, or allow this page in your ad blocker.<br><button type="button" class="mnretry" data-q="${esc(q)}">Try again</button>`); } };
    web.hidden = false; box.hidden = true; say('Searching Google…');
    startGoogle().then(e => {
      if (id !== run) return;
      const list = topics(q);
      // Google fills the box by itself; wait for each answer, then show it or try the next wording
      const attempt = n => {
        e.clearAllResults(); e.execute(list[n]);
        const t0 = Date.now(), timer = setInterval(() => {
          if (id !== run) { clearInterval(timer); return; }
          const none = box.querySelector('.gs-no-results-result'), found = !none && box.querySelector('.gsc-webResult .gs-title');
          if (found) { clearInterval(timer); box.hidden = false; say(list[n].startsWith(q) ? '' : `Closest results, for “${esc(list[n])}”:`); }
          else if (none) { clearInterval(timer); if (n + 1 < list.length) attempt(n + 1); else say('Google found nothing about this on your study sites.'); }
          else if (Date.now() - t0 > 10000) { clearInterval(timer); failed(); }
        }, 100);
      };
      attempt(0);
    }).catch(failed);
  }

  function home() {
    reveal(); input.value = ''; run++; web.hidden = true;
    const r = recent();
    body.innerHTML = '<p class="mnnote">Select any word or sentence in the notes and press Meaning, or type a word above.</p>' + (r.length ? section('Looked up before', chips(r)) : '');
    preload();
    input.focus();
  }

  // terms and harder words inside a longer selection
  function inside(q, phrase, inNotes) {
    const w = norm(q).split(' '), found = [], used = new Set(), rare = new Map();
    for (let i = 0; i < w.length; i++) {
      for (let n = Math.min(5, w.length - i); n > 0; n--) {
        const k = w.slice(i, i + n).join(' ');
        if (n === 1 && (k.length < 3 || STOP.has(k))) break;
        if (n === w.length) continue;
        const m = meanings(k), t = m.own[0] || (n > 1 && m.other[0]), g = !t && terms(k).filter(x => solid(x) && (x[3].startsWith(here) || !NAMES[folder]))[0];
        const e = word(k), d = n > 1 && !t && !g && e;
        if (t || g || d) {
          const id = t ? t[1] : g ? g[1] : e.w;
          if (!used.has(id)) { used.add(id); found.push(t ? meaningCard(t) : g ? termCard(g) : wordCard(k, senses(d.e, k, ctx)[0])); }
          i += n - 1; break;
        }
        if (n === 1 && k.length > 4 && e && !STOP.has(e.w)) rare.set(e.w, e);
      }
    }
    const words = [...rare.values()].sort((a, b) => a.freq - b.freq).slice(0, phrase ? 4 : 8), what = phrase ? 'phrase' : 'sentence';
    return (found.length ? section(`Terms in this ${what}`, found.slice(0, 6).join('')) : '')
      + (words.length && !(phrase && inNotes) ? section(phrase ? 'Word by word' : `Harder words in this ${what}`, words.map(e => wordCard(e.w, senses(e.e, e.w, ctx)[0])).join('')) : '');
  }
  // html to show, whether the notes explain it, and whether a dictionary entry was found
  function local(q) {
    // "Saddle point (pure strategy)" is looked up as "saddle point" when the full wording is not known
    let k = norm(q); const bare = norm(q.replace(/\s*\([^)]*\)?/g, ''));
    if (bare && bare !== k && !meanings(k).own.length && (meanings(bare).own.length || terms(bare).length)) k = bare;
    const count = k ? k.split(' ').length : 0; if (!k) return {html: '', known: false, dict: false};
    const subject = esc(NAMES[folder] || ''), m = meanings(k), all = terms(k).filter(solid);
    const mine = all.filter(g => g[3].startsWith(here)), w = word(k);
    let html = '', known = false, inNotes = false;
    if (m.own.length) { html += section(`Meaning in ${subject}`, m.own.slice(0, 2).map(meaningCard).join('')); known = true; }
    else if (mine.length) {
      // "X is ..." is a definition; "X: ..." may only be an example or a detail
      known = !!mine[0][4]; html += section(known ? `Meaning in ${subject}` : 'What your notes say', mine.slice(0, 2).map(termCard).join(''));
    }
    else if ((count > 1 || !NAMES[folder]) && m.other.length) { html += m.other.slice(0, 3).map(t => section(`Meaning in ${esc(NAMES[t[3]] || t[3])}`, meaningCard(t))).join(''); known = true; }
    const used = !m.own.length ? mine.slice(0, 2).map(g => g[2].slice(0, 60)) : [];
    const dict = !known && !mine.length && w ? section(NAMES[folder] ? 'Dictionary meaning that fits here' : 'Dictionary', senses(w.e, k, ctx).slice(0, NAMES[folder] ? 1 : 3).map(sense).join('')) : '';
    html += dict;
    if (count <= 8) {
      const p = places(k, ctx, 4).filter(x => !used.some(u => x.t.includes(u.slice(-30)))).slice(0, known || mine.length ? 1 : 2);
      if (p.length) { html += section(known || mine.length ? 'How your notes use it' : 'What your notes say', p.map(placeCard).join('')); inNotes = true; }
    }
    if (!known && !w && m.other.length) { html += m.other.slice(0, 1).map(t => section(`Meaning in ${esc(NAMES[t[3]] || t[3])}`, meaningCard(t))).join(''); }
    const direct = m.own.length || mine.length || m.other.length || w;
    if (count > 1 && !direct) html += inside(q, count <= 5, inNotes);
    return {html, known, dict: !!w || count > 1};
  }
  const get = url => { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); return fetch(url, {signal: c.signal}).finally(() => clearTimeout(t)); };
  async function online(k) {
    const r = await get('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(k));
    if (r.status === 404) return ''; if (!r.ok) throw new Error(r.status);
    const out = [];
    (await r.json()).forEach(e => e.meanings.forEach(m => m.definitions.slice(0, 2).forEach(d => out.push({p: m.partOfSpeech, d: d.definition, x: d.example}))));
    return out.length ? section('Dictionary', out.slice(0, 4).map(o => sense([o.p, o.d, o.x])).join('')) : '';
  }
  // Wikipedia only when the page is about this very term and about business, not a namesake from another field
  function fits(p, k) {
    const want = stem(k), title = stem(norm(p.title.replace(/\s*\(.*\)/, ''))), start = stem(norm(p.extract.slice(0, 160)));
    if (title !== want && !(' ' + start + ' ').includes(' ' + want + ' ')) return false;
    const self = new Set(want.split(' ')), near = new Set(wordsOf(p.extract).filter(w => !self.has(w)));
    return [...near].filter(w => BUSINESS.has(w)).length >= (title === want ? 1 : 2);
  }
  async function wiki(q) {
    const k = norm(q), r = await get('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: q + (/marketing/i.test(q) ? '' : folder === 'decision-science' ? ' operations research' : ' marketing'), gsrlimit: 6, prop: 'extracts|info', inprop: 'url', exintro: 1, explaintext: 1, exsentences: 2, exlimit: 6}));
    if (!r.ok) throw new Error(r.status);
    const p = Object.values(((await r.json()).query || {}).pages || {}).filter(x => x.extract && fits(x, k)).sort((a, b) => a.index - b.index)[0];
    return p ? section('From Wikipedia', `<div class="mncard"><p><b>${esc(p.title)}</b></p><p>${esc(p.extract)}</p><a class="src" target="_blank" rel="noopener" href="${esc(p.fullurl)}">Open on Wikipedia</a></div>`) : '';
  }

  async function show(raw, from) {
    let q = clean(raw); if (!q) return;
    const cut = q.length > LIMIT; if (cut) q = q.slice(0, LIMIT).replace(/\s\S*$/, '');
    reveal(); const id = ++run; ctx = from || contextOf(null); input.value = q.length > 80 ? '' : q; scroller.scrollTop = 0;
    const count = norm(q).split(' ').length, head = `<p class="mnq${q.length > 40 ? ' long' : ''}">${esc(q)}</p>` + (from && ctx.heading && norm(ctx.heading) !== norm(q) ? `<p class="mnnote">From: ${esc(ctx.heading)}</p>` : '') + (cut ? '<p class="mnnote">That was a long selection, so this covers the first part.</p>' : '');
    const k = norm(q); let res = {html: '', known: false, dict: false}, last = null;
    const draw = (extra, note) => {
      const now = head + res.html + extra + (note ? `<p class="mnnote">${note}</p>` : ''); if (now === last) return;
      last = now; const top = scroller.scrollTop; body.innerHTML = now; scroller.scrollTop = top;
    };
    draw('', 'Looking it up…'); remember(q); searchGoogle(q, id);
    // show what is known as soon as each file arrives; the written meanings come first
    const parts = loadAll(), again = () => { if (id === run) { res = local(q); draw('', res.known ? '' : 'Looking it up…'); } };
    const got = await Promise.allSettled(parts.map(p => p.then(again))); if (id !== run) return;
    const missing = got.some(g => g.status === 'rejected'), jobs = [];
    if (count === 1 && !res.dict && !res.known && /^[a-z'-]{2,}$/.test(k)) jobs.push(online(k));
    if (count <= 6 && k) jobs.push(wiki(q));
    if (jobs.length && !res.known) draw('', 'Checking online for more…');
    const done = await Promise.allSettled(jobs.map(j => limit(j, 5000))); if (id !== run) return;
    const extra = done.map(d => d.value || '').join(''), retry = `<br><button type="button" class="mnretry" data-q="${esc(q)}">Try again</button>`;
    draw(extra, missing && !res.known ? 'Your internet is slow, so part of the word list did not load.' + retry
      : res.html || extra ? '' : jobs.length && done.every(d => d.status === 'rejected') ? 'This is not in your notes, and the online dictionary did not answer.' + retry
        : 'No meaning found. Try selecting fewer words.');
  }

  /* ---------- the button that appears on selection ---------- */
  const pill = el('button', 'mnpill', '🔍 Meaning'); pill.type = 'button'; pill.hidden = true;
  let picked = '', where = null, shown = '', timer = 0, pressing = false;
  const touch = () => matchMedia('(pointer:coarse)').matches;
  function selection() {
    const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
    const n = s.anchorNode, host = n && (n.nodeType === 1 ? n : n.parentElement);
    if (!host || host.closest('input,textarea,.mnpill')) return null;
    const t = clean(s.toString()); return /[A-Za-z0-9]/.test(t) ? {t, n: s.getRangeAt(0).startContainer, r: s.getRangeAt(0).getBoundingClientRect()} : null;
  }
  const host = n => (panel && panel.contains(n) ? ctx : contextOf(n));
  function place() {
    if (pressing) return;
    const s = selection();
    if (!s) { pill.hidden = true; shown = ''; return; }
    if (s.t === shown) { pill.hidden = true; return; }  // already looked up, text is still highlighted
    picked = s.t; where = host(s.n); preload();
    pill.hidden = false;
    const low = touch(); pill.classList.toggle('low', low);
    pill.classList.toggle('up', low && !!document.querySelector('.bar'));
    if (low) {
      // iPhone shows its own Copy menu beside the text, so ours sits at the bottom, above the open panel
      const h = panel && !panel.hidden && innerWidth < 700 ? panel.offsetHeight + 12 : 0;
      pill.style.cssText = h ? `bottom:${h}px` : '';
    } else {
      const w = pill.offsetWidth, below = s.r.bottom + 8, y = below + 50 > innerHeight ? Math.max(8, s.r.top - 54) : below;
      const max = (panel && !panel.hidden && innerWidth >= 700 ? panel.getBoundingClientRect().left : innerWidth) - w - 12;  // never under the open panel
      pill.style.cssText = `left:${scrollX + Math.max(8, Math.min(s.r.left, max))}px;top:${scrollY + y}px`;
    }
  }
  const soon = ms => { clearTimeout(timer); timer = setTimeout(place, ms); };
  let dragging = false;
  document.addEventListener('mousedown', e => { if (e.button === 0) dragging = true; });
  document.addEventListener('mouseup', () => { dragging = false; soon(10); });
  document.addEventListener('selectionchange', () => { if (!dragging || touch()) soon(200); });
  // keep the selection alive while the button is pressed
  pill.addEventListener('pointerdown', () => { pressing = true; const s = selection(); if (s) picked = s.t; where = host(s.n); });
  pill.addEventListener('mousedown', e => e.preventDefault());
  addEventListener('pointerup', () => setTimeout(() => { pressing = false; }, 350));
  addEventListener('pointercancel', () => { pressing = false; });
  pill.addEventListener('click', () => { pressing = false; clearTimeout(timer); pill.hidden = true; opener = null; shown = picked; show(picked, where); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { pill.hidden = true; if (panel && !panel.hidden) close(); } });

  document.body.appendChild(pill);
  const top = document.querySelector('header.top');
  if (top) {
    const b = el('button', 'mnopen', '🔍 Meaning'); b.type = 'button';
    b.addEventListener('click', () => { opener = b; home(); });
    top.insertBefore(b, top.querySelector('.dlbtn'));
  }
})();
