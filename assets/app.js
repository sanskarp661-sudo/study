document.addEventListener('click', e => {
  const b = e.target.closest('button.show'); if (!b || !b.closest('.pcard')) return;
  const a = b.closest('.pcard').querySelector('.ans'), o = a.hidden; a.hidden = !o;
  b.textContent = o ? 'Hide answer' : 'Show answer'; b.setAttribute('aria-expanded', o);
});
(function () {
  const toc = document.getElementById('toc'); if (!toc) return;
  let items = [...document.querySelectorAll('main section > h2.uh')].map(h => [h.parentElement.id, h]);
  let label = 'On this page';
  if (!items.length) { items = [...document.querySelectorAll('.notes h3[id]')].map(h => [h.id, h]); label = 'Topics in this unit'; }
  if (!items.length) { items = [...document.querySelectorAll('h3.paper, h2.band')].map((h, i) => { h.id = h.id || 'x' + i; return [h.id, h]; }); label = document.querySelector('h3.vt') ? 'Units' : 'Papers'; }
  const txt = h => { const c = h.cloneNode(true); c.querySelectorAll('.star').forEach(s => s.remove()); const sp = c.querySelector('span'); return (sp ? sp.textContent + ': ' : '') + [...c.childNodes].filter(n => n !== sp).map(n => n.textContent).join('').trim(); };
  toc.innerHTML = `<b>${label}</b>` + items.map(([id, h]) => `<a href="#${id}">${txt(h).replace(/</g, '&lt;')}</a>`).join('');
  const links = [...toc.querySelectorAll('a')];
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + en.target.id)); } }), {rootMargin: '0px 0px -70% 0px'});
  items.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
})();
(function () { const h = decodeURIComponent(location.hash.slice(1)); const el = h && document.getElementById(h); if (el && el.tagName === 'H3') el.classList.add('flash'); })();
document.addEventListener('click',e=>{const im=e.target.closest('.nbp img');if(!im)return;const z=document.createElement('div');z.className='nbzoom';z.innerHTML='<button aria-label="Close">✕ Close</button><img alt="">';z.querySelector('img').src=im.src;z.addEventListener('click',ev=>{if(ev.target.tagName!=='IMG')z.remove()});document.body.appendChild(z)});
(function () { const s = document.createElement('script'); s.src = document.currentScript.src.replace(/app\.js.*$/, 'meaning.js?v=92cdd233'); document.body.appendChild(s); })();
(function () { const s = document.createElement('script'); s.src = document.currentScript.src.replace(/app\.js.*$/, 'search.js?v=9bc6ca66'); document.body.appendChild(s); })();
