/* Course page: syllabus, video player, language switch and progress.
   Lessons come from the JSON in #course-data; the notes under each video are read from the unit pages. */
(function () {
  const root = document.getElementById('course');
  const data = JSON.parse(document.getElementById('course-data').textContent);
  const lessons = data.units.flatMap(u => u.lessons.map(l => ({...l, unit: u})));
  const LANGS = [['hi', 'Hindi'], ['en', 'English'], ['mr', 'Marathi']];
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing: progress lasts for this visit */ } }
  };
  const KEY = 'course:' + data.slug;
  const ids = new Set(lessons.map(l => l.id));
  const done = new Set(store.get(KEY + ':done', []).filter(id => ids.has(id)));
  let lang = store.get('course:lang', 'en');
  let at = 0;
  const pages = {};
  const $ = s => root.querySelector(s);
  const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const num = l => l.id.replace('-', '.');

  root.innerHTML = `
    <div class="chead"><p class="ckick">${esc(data.kicker)}</p><h1>${esc(data.subject)} course</h1>
      <p class="cstat">${data.units.length} units · ${lessons.length} lessons · videos and notes together</p>
      <div class="cbar" role="progressbar" aria-label="Course progress" aria-valuemin="0" aria-valuemax="${lessons.length}"><i></i></div>
      <div class="crow"><span class="cprog" aria-live="polite"></span><button type="button" class="cgo"></button></div></div>
    <div class="cgrid"><section class="cplay" aria-label="Lesson">
        <div class="cvid"></div>
        <p class="cunit"></p><h2 class="clt" tabindex="-1"></h2>
        <div class="clang" role="group" aria-label="Video language"></div>
        <p class="csrc"></p>
        <div class="cnav"><button type="button" class="cprev">← Back</button><button type="button" class="cdone"></button><button type="button" class="cnext">Next →</button></div>
        <h3 class="cnh">📖 Notes for this lesson</h3><div class="cnotes notes"></div>
      </section>
      <nav class="csyl" aria-label="Course content"><h2>Course content</h2>${data.units.map(u => `
        <details data-u="${u.n}"><summary><b>Unit ${u.n}</b><span>${esc(u.title)}</span><small></small></summary><ol>${u.lessons.map(l => `
          <li><button type="button" data-id="${l.id}"><i aria-hidden="true"></i><span>${l.id.replace('-', '.')} ${esc(l.title)}</span></button></li>`).join('')}</ol></details>`).join('')}
        <div class="cfin"><b>Finish the course</b>${data.finish.map(f => `<a href="${f.href}">${esc(f.label)} →</a>`).join('')}</div></nav></div>`;

  function progress() {
    const n = done.size;
    $('.cbar i').style.width = n / lessons.length * 100 + '%';
    $('.cbar').setAttribute('aria-valuenow', n);
    $('.cprog').textContent = `${n} of ${lessons.length} lessons done`;
    const next = lessons.find(l => !done.has(l.id));
    $('.cgo').textContent = !n ? 'Start course' : next ? `Continue: lesson ${num(next)}` : 'Start again from lesson 1.1';
    data.units.forEach(u => {
      const d = root.querySelector(`details[data-u="${u.n}"]`);
      d.querySelector('small').textContent = `${u.lessons.filter(l => done.has(l.id)).length} of ${u.lessons.length} done`;
    });
    root.querySelectorAll('.csyl li button').forEach(b => {
      const on = b.dataset.id === lessons[at].id, ok = done.has(b.dataset.id);
      b.classList.toggle('ok', ok);
      b.toggleAttribute('aria-current', on);
      b.setAttribute('aria-label', b.querySelector('span').textContent + (ok ? ' (done)' : ''));
    });
    const ok = done.has(lessons[at].id);
    $('.cdone').textContent = ok ? '✓ Done' : 'Mark as done';
    $('.cdone').setAttribute('aria-pressed', ok);
  }

  function video() {
    const l = lessons[at];
    const code = l.v[lang] ? lang : ['en', 'hi', 'mr'].find(c => l.v[c]);
    const q = name => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${l.title} ${data.subject} in ${name}`);
    $('.clang').innerHTML = LANGS.map(([c, name]) => l.v[c]
      ? `<button type="button" data-lang="${c}" aria-pressed="${c === code}">${name}</button>`
      : `<a href="${q(name)}" target="_blank" rel="noopener">Search ${name}</a>`).join('');
    if (!code) {
      $('.cvid').innerHTML = '<p>No matching video found for this lesson. Read the notes below, or search YouTube.</p>';
      $('.csrc').textContent = '';
      return;
    }
    const [id, title] = l.v[code];
    $('.cvid').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1" title="${esc(title)}" allow="accelerometer; encrypted-media; fullscreen; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    $('.csrc').innerHTML = `${esc(title)} · <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Video not playing? Open in YouTube</a>`;
  }

  async function notes() {
    const l = lessons[at], box = $('.cnotes'), url = `unit-${l.unit.n}.html`;
    box.innerHTML = '<p>Loading notes…</p>';
    try {
      pages[url] ??= fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html'));
      const doc = await pages[url];
      if (l !== lessons[at]) return;
      const out = document.createDocumentFragment();
      for (let n = doc.getElementById('unit-' + l.id).nextElementSibling; n && !/^H[123]$/.test(n.tagName); n = n.nextElementSibling)
        if (!n.classList.contains('vids')) out.append(document.importNode(n, true));
      box.replaceChildren(out);
    } catch {
      delete pages[url];
      if (l === lessons[at]) box.innerHTML = `<p><a href="${url}#unit-${l.id}">Open the notes for this lesson →</a></p>`;
    }
  }

  function open(i, move) {
    at = i;
    const l = lessons[at];
    store.set(KEY + ':last', l.id);
    $('.cunit').textContent = `Unit ${l.unit.n} · Lesson ${num(l)}`;
    $('.clt').textContent = l.title;
    $('.cprev').disabled = at === 0;
    $('.cnext').disabled = at === lessons.length - 1;
    root.querySelectorAll('.csyl details').forEach(d => { if (d.dataset.u === String(l.unit.n)) d.open = true; });
    video(); progress(); notes();
    if (move) {
      history.replaceState(null, '', '#' + l.id);
      $('.clt').focus({preventScroll: true});
      $('.cplay').scrollIntoView({block: 'start'});
    }
  }

  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.id) open(lessons.findIndex(l => l.id === b.dataset.id), true);
    else if (b.dataset.lang) { lang = b.dataset.lang; store.set('course:lang', lang); video(); $(`[data-lang="${lang}"]`).focus(); }
    else if (b.matches('.cprev')) open(at - 1, true);
    else if (b.matches('.cnext')) open(at + 1, true);
    else if (b.matches('.cgo')) open(Math.max(0, lessons.findIndex(l => !done.has(l.id))), true);
    else if (b.matches('.cdone')) {
      const id = lessons[at].id;
      done.has(id) ? done.delete(id) : done.add(id);
      store.set(KEY + ':done', [...done]);
      progress();
    }
  });
  const find = id => lessons.findIndex(l => l.id === id);
  addEventListener('hashchange', () => { const i = find(location.hash.slice(1)); if (i >= 0) open(i, true); });
  const linked = find(location.hash.slice(1));
  open(linked >= 0 ? linked : Math.max(0, find(store.get(KEY + ':last', ''))), linked >= 0);
})();
