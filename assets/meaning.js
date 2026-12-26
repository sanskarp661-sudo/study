/* Select any word or sentence in the notes, press "Meaning", and read it without leaving the page.
   Meanings come from the notes' own definitions and WordNet (assets/meaning-data.js), then Wikipedia. */
(function () {
  if (window.__meaning) return; window.__meaning = true;
  const me = document.currentScript.src, base = me.slice(0, me.lastIndexOf('/') + 1), root = new URL('..', base).href;
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = base + 'meaning.css'; document.head.appendChild(css);

  const POS = {n: 'noun', v: 'verb', a: 'adjective', r: 'adverb'};
  const STOP = new Set('about above after again against also among because been before being below between both cannot could does doing down during each every from further have having here into itself just like many more most much must only other over same should some such than that their them then there these they this those through under until upon very were what when where which while will with within without would your yours make makes made take takes give gives need needs using used uses use well good best help helps people thing things work works come comes goes always often never less least first second last next new old big small high low'.split(' '));
  const LIMIT = 600;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const clean = s => s.replace(/[★☆⭐]/g, '').replace(/\s+/g, ' ').trim();
  const norm = t => t.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9&+\-/' ]+/g, ' ').replace(/'s\b/g, '').replace(/\s+/g, ' ').replace(/^[ \-/']+|[ \-/']+$/g, '').replace(/^(?:a|an|the) /, '');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

  /* ---------- data ---------- */
  let data = null, index = null, loading = null;
  function load() {
    return loading = loading || new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = base + 'meaning-data.js';
      s.onload = () => {
        data = window.MEANING_DATA; index = new Map();
        data.G.forEach(g => g[0].forEach(k => { if (!index.has(k)) index.set(k, []); index.get(k).push(g); }));
        [...index].forEach(([k, v]) => { const s = '~' + stem(k); if (k.includes(' ') && !index.has(s)) index.set(s, v); });
        ok();
      };
      s.onerror = () => { loading = null; s.remove(); bad(new Error('data')); };
      document.head.appendChild(s);
    });
  }
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const singular = k => k.endsWith('ies') ? k.slice(0, -3) + 'y' : /[^s]s$/.test(k) ? k.slice(0, -1) : k;
  // "breaks bulk" and "breaking bulk" are the same term
  const stem = k => k.split(' ').map(w => w.length > 4 ? w.replace(/(?:ing|ed|es|s|e)$/, '') : w).join(' ');
  const plural = k => k.endsWith('y') ? k.slice(0, -1) + 'ies' : k + 's';
  function word(k) {
    for (let w of [k, singular(k)]) {
      if (has(data.F, w)) w = data.F[w];
      if (has(data.W, w)) return {w, freq: data.W[w][0], e: data.W[w][1]};
    }
    return null;
  }
  const here = decodeURIComponent(location.href.slice(root.length)).split('/').slice(0, 2).join('/') + '/';
  function terms(k) {
    const hit = index.get(k) || index.get(singular(k)) || index.get(plural(k)) || (k.includes(' ') && index.get('~' + stem(k))) || [];
    // this subject's own definition first, then full "X is ..." sentences
    return hit.slice().sort((a, b) => (b[3].startsWith(here) - a[3].startsWith(here)) || (b[4] - a[4]));
  }
  // one-word headings such as "Producer:" are often about something narrower than the word itself
  const solid = g => g[4] || g[0].some(k => k.includes(' ')) || /^[A-Z&0-9]{2,}$/.test(g[1]) || /\([A-Z&]{2,}\)/.test(g[1]);

  /* ---------- panel ---------- */
  let panel, body, input, run = 0, opener = null;
  const recent = () => { try { return JSON.parse(localStorage.getItem('meaning-recent')) || []; } catch (e) { return []; } };
  function remember(q) { try { localStorage.setItem('meaning-recent', JSON.stringify([q, ...recent().filter(x => x !== q)].slice(0, 8))); } catch (e) { /* private mode */ } }
  function build() {
    panel = el('section', 'mn', '<div class="mnhead"><h2>Meaning</h2><button type="button" class="mnx">Close</button></div><form class="mnform"><input type="search" aria-label="Word or sentence" placeholder="Type a word" autocomplete="off" autocapitalize="off" enterkeyhint="search"><button>Search</button></form><div class="mnbody" aria-live="polite"></div>');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Meaning'); panel.hidden = true;
    document.body.appendChild(panel);
    body = panel.querySelector('.mnbody'); input = panel.querySelector('input');
    panel.querySelector('.mnx').addEventListener('click', close);
    panel.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (clean(input.value)) { input.blur(); show(input.value); } });
    body.addEventListener('click', e => {
      const c = e.target.closest('[data-q]'); if (c) { show(c.dataset.q); return; }
      const g = e.target.closest('.mngoogle');
      if (g && matchMedia('(min-width:700px) and (pointer:fine)').matches) {
        // a small window beside the notes; if the browser blocks it the link opens normally
        const w = window.open(g.href, 'google-meaning', `width=520,height=${Math.min(760, screen.availHeight)},left=${Math.max(0, screen.availWidth - 540)},top=40`);
        if (w) { e.preventDefault(); w.focus(); }
      }
    });
  }
  function close() { run++; panel.hidden = true; if (opener && opener.isConnected) opener.focus(); opener = null; }
  function reveal() { if (!panel) build(); panel.hidden = false; }
  const chips = list => '<div class="mnchips">' + list.map(q => `<button type="button" data-q="${esc(q)}">${esc(q.length > 40 ? q.slice(0, 38) + '…' : q)}</button>`).join('') + '</div>';
  const section = (title, html) => `<div class="mnsec"><h3>${title}</h3>${html}</div>`;
  const termCard = g => `<div class="mncard own"><p><b>${esc(g[1])}</b></p><p>${esc(g[2])}</p><a class="src" href="${esc(root + g[3])}">Read this part of the notes</a></div>`;
  const sense = ([p, d, x]) => `<div class="mncard"><p><span class="pos">${POS[p] || esc(p)}</span>${esc(d)}</p>${x ? `<p><i>“${esc(x)}”</i></p>` : ''}</div>`;
  const google = q => `<a class="mngoogle" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(q.split(' ').length > 8 ? q : q + ' meaning')}">See Google results</a>`;

  function home() {
    reveal(); input.value = ''; run++;
    const r = recent();
    body.innerHTML = '<p class="mnnote">Select any word or sentence in the notes and press Meaning, or type a word above.</p>' + (r.length ? section('Looked up before', chips(r)) : '');
    load().catch(() => {});
    input.focus();
  }

  function sentence(q) {
    const w = norm(q).split(' '), found = [], used = new Set(), rare = new Map();
    for (let i = 0; i < w.length; i++) {
      for (let n = Math.min(5, w.length - i); n > 0; n--) {
        const k = w.slice(i, i + n).join(' ');
        if (n === 1 && (k.length < 3 || STOP.has(k))) break;
        const t = terms(k).filter(solid)[0], d = n > 1 && word(k);
        if (t || d) {
          if (!used.has(k)) { used.add(k); found.push(t ? termCard(t) : `<div class="mncard"><p><b>${esc(k)}</b></p><p>${esc(d.e[0][1])}</p></div>`); }
          i += n - 1; break;
        }
        if (n === 1 && k.length > 4) { const e = word(k); if (e && !STOP.has(e.w) && !rare.has(e.w)) rare.set(e.w, e); }
      }
    }
    const words = [...rare.values()].sort((a, b) => a.freq - b.freq).slice(0, 8);
    return (found.length ? section('Terms in this sentence', found.slice(0, 6).join('')) : '')
      + (words.length ? section('Harder words in this sentence', words.map(e => `<div class="mncard"><p><b>${esc(e.w)}</b> <span class="pos">${POS[e.e[0][0]]}</span></p><p>${esc(e.e[0][1])}</p></div>`).join('')) : '');
  }
  function single(q) {
    const k = norm(q), t = k ? terms(k) : [], w = k && word(k);
    const own = l => l.length ? section('From your notes', l.slice(0, 3).map(termCard).join('')) : '';
    const dict = w ? section(w.w === k ? 'Dictionary' : `Dictionary: ${esc(w.w)}`, w.e.slice(0, 4).map(sense).join('')) : '';
    return {html: own(t.filter(solid)) + dict + own(t.filter(g => !solid(g))), dict: !!w, any: !!(w || t.length)};
  }
  const get = url => { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); return fetch(url, {signal: c.signal}).finally(() => clearTimeout(t)); };
  async function online(k) {
    const r = await get('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(k));
    if (r.status === 404) return ''; if (!r.ok) throw new Error(r.status);
    const out = [];
    (await r.json()).forEach(e => e.meanings.forEach(m => m.definitions.slice(0, 2).forEach(d => out.push({p: m.partOfSpeech, d: d.definition, x: d.example}))));
    return out.length ? section('Dictionary', out.slice(0, 4).map(o => sense([o.p, o.d, o.x])).join('')) : '';
  }
  async function wiki(q) {
    const r = await get('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: q, gsrlimit: 2, prop: 'extracts|info', inprop: 'url', exintro: 1, explaintext: 1, exsentences: 2, exlimit: 2}));
    if (!r.ok) throw new Error(r.status);
    const pages = Object.values(((await r.json()).query || {}).pages || {}).filter(p => p.extract).sort((a, b) => a.index - b.index);
    return pages.length ? section('From Wikipedia', pages.map(p => `<div class="mncard"><p><b>${esc(p.title)}</b></p><p>${esc(p.extract)}</p><a class="src" target="_blank" rel="noopener" href="${esc(p.fullurl)}">Open on Wikipedia</a></div>`).join('')) : '';
  }

  async function show(raw) {
    let q = clean(raw); if (!q) return;
    const cut = q.length > LIMIT; if (cut) q = q.slice(0, LIMIT).replace(/\s\S*$/, '');
    reveal(); const id = ++run; input.value = q.length > 80 ? '' : q; body.scrollTop = 0;
    const count = norm(q).split(' ').length, head = `<p class="mnq${q.length > 40 ? ' long' : ''}">${esc(q)}</p>` + (cut ? '<p class="mnnote">That was a long selection, so this covers the first part.</p>' : '');
    body.innerHTML = head + '<p class="mnnote">Looking it up…</p>' + google(q);
    let local = '', res = {}, failed = false;
    try {
      await load();
      res = single(q); local = res.any ? res.html : '';
      if (!res.any && count > 1) local = sentence(q);
    } catch (e) { failed = true; }
    if (id !== run) return;
    remember(q);
    const k = norm(q), jobs = [];
    if (count === 1 && !res.dict && /^[a-z'-]{2,}$/.test(k)) jobs.push(online(k));
    if (count <= 8 && k) jobs.push(wiki(q));
    const draw = (extra, note) => { body.innerHTML = head + local + extra + (note ? `<p class="mnnote">${note}</p>` : '') + google(q); };
    draw('', jobs.length ? 'Checking online for more…' : local ? '' : 'No meaning found here. Try selecting fewer words.');
    if (!jobs.length) return;
    const done = await Promise.allSettled(jobs); if (id !== run) return;
    const extra = done.map(d => d.value || '').join(''), offline = done.every(d => d.status === 'rejected');
    const top = body.scrollTop;
    draw(extra, local || extra ? '' : offline || failed ? 'Could not reach the online dictionary. Check your internet and try again.' : 'No meaning found. Check the spelling, or try Google.');
    body.scrollTop = top;
  }

  /* ---------- the button that appears on selection ---------- */
  const pill = el('button', 'mnpill', '🔍 Meaning'); pill.type = 'button'; pill.hidden = true;
  let picked = '', shown = '', timer = 0, pressing = false;
  const touch = () => matchMedia('(pointer:coarse)').matches;
  function selection() {
    const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
    const n = s.anchorNode, host = n && (n.nodeType === 1 ? n : n.parentElement);
    if (!host || host.closest('input,textarea,.mnpill')) return null;
    const t = clean(s.toString()); return /[A-Za-z0-9]/.test(t) ? {t, r: s.getRangeAt(0).getBoundingClientRect()} : null;
  }
  function place() {
    if (pressing) return;
    const s = selection();
    if (!s) { pill.hidden = true; shown = ''; return; }
    if (s.t === shown) { pill.hidden = true; return; }  // already looked up, text is still highlighted
    picked = s.t; load().catch(() => {});
    pill.hidden = false;
    const low = touch(); pill.classList.toggle('low', low);
    pill.classList.toggle('up', low && !!document.querySelector('.bar'));
    if (low) {
      // iPhone shows its own Copy menu beside the text, so ours sits at the bottom, above the open panel
      const h = panel && !panel.hidden && innerWidth < 700 ? panel.offsetHeight + 12 : 0;
      pill.style.cssText = h ? `bottom:${h}px` : '';
    } else {
      const w = pill.offsetWidth, below = s.r.bottom + 8, y = below + 50 > innerHeight ? Math.max(8, s.r.top - 54) : below;
      const max = innerWidth - w - 12;
      pill.style.cssText = `left:${scrollX + Math.max(8, Math.min(s.r.left, max))}px;top:${scrollY + y}px`;
    }
  }
  const soon = ms => { clearTimeout(timer); timer = setTimeout(place, ms); };
  let dragging = false;
  document.addEventListener('mousedown', e => { if (e.button === 0) dragging = true; });
  document.addEventListener('mouseup', () => { dragging = false; soon(10); });
  document.addEventListener('selectionchange', () => { if (!dragging || touch()) soon(200); });
  // keep the selection alive while the button is pressed
  pill.addEventListener('pointerdown', () => { pressing = true; const s = selection(); if (s) picked = s.t; });
  pill.addEventListener('mousedown', e => e.preventDefault());
  addEventListener('pointerup', () => setTimeout(() => { pressing = false; }, 350));
  addEventListener('pointercancel', () => { pressing = false; });
  pill.addEventListener('click', () => { pressing = false; clearTimeout(timer); pill.hidden = true; opener = null; shown = picked; show(picked); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { pill.hidden = true; if (panel && !panel.hidden) close(); } });

  document.body.appendChild(pill);
  const top = document.querySelector('header.top');
  if (top) {
    const b = el('button', 'mnopen', '🔍 Meaning'); b.type = 'button';
    b.addEventListener('click', () => { opener = b; home(); });
    top.insertBefore(b, top.querySelector('.dlbtn'));
  }
})();
