{
const main = document.getElementById('main');
const tabs = [...document.querySelectorAll('#tabs a')];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ACC = {festivals:'#e2331b', animals:'#1f9d6b', phenomena:'#3d4fe0', next:'#d99a00'};
const SUBS = [
  ['sky','Flying'],['land','On land'],['water','Under water'],['insects','Insects & spiders'],['parasites','Parasites'],['fungi','Fungi'],['patterns','Patterns across the kingdom']
];
const PTYPES = {sky:'Sky and light', weather:'Weather', earth:'Earth', water:'Water', sound:'Sound', life:'Living spectacles', disaster:'Disasters'};
const cache = {};
const load = f => cache[f] ??= fetch('data/' + f + '.json').then(r => r.ok ? r.json() : null).catch(() => null);
const st = {q:'', f:null, r:null};

function patterns(p, title) {
  if (!p) return '';
  return `<section class="pat"><h2>${esc(title)}</h2>${p.intro ? `<p class="lead">${esc(p.intro)}</p>` : ''}${(p.sections||[]).map(s => `<h3>${esc(s.h)}</h3><div class="pts">${(s.items||[]).map(i => `<div class="pt"><b>${esc(i.b)}</b>${esc(i.t)}</div>`).join('')}</div>`).join('')}</section>`;
}
function tools(ph, chips) {
  return `<div class="tools"><input id="q" type="search" placeholder="${esc(ph)}" aria-label="Search" value="${esc(st.q)}">${chips}<span class="count" id="count"></span></div>`;
}
function bindSearch(redraw) {
  const q = document.getElementById('q');
  q.addEventListener('input', () => { st.q = q.value.trim().toLowerCase(); redraw(); });
}
const hit = o => !st.q || JSON.stringify(o).toLowerCase().includes(st.q);

async function festivals() {
  const d = await load('festivals');
  if (!d) return main.innerHTML = '<p class="empty">Could not load festivals.</p>';
  const T = d.types, counts = {};
  d.entries.forEach(e => counts[e.type] = (counts[e.type]||0) + 1);
  const regions = [...new Set(d.entries.map(e => e.region))];
  main.innerHTML = `<div class="band"><h2>Strange festivals</h2><p>${esc(d.intro)} ${d.entries.length} festivals.</p></div>
  <div class="sub" id="types">${Object.keys(T).map(k => `<button class="chip" data-f="${k}" aria-pressed="${st.f===k}">${esc(T[k].l)} <small>${counts[k]||0}</small></button>`).join('')}</div>
  ${tools('Search: fire, cheese, Japan, ghosts…', `<span class="sub" id="regs" style="margin:0">${['All',...regions].map(r => `<button class="chip" data-r="${esc(r)}" aria-pressed="${(r==='All'&&!st.r)||st.r===r}">${esc(r)}</button>`).join('')}</span>`)}
  <div class="grid" id="grid"></div>${patterns(d.patterns, 'How festivals are born, and why some survive')}`;
  const draw = () => {
    const L = d.entries.filter(e => (!st.f||e.type===st.f) && (!st.r||e.region===st.r) && hit(e));
    document.getElementById('count').textContent = `${L.length} of ${d.entries.length}`;
    document.getElementById('grid').innerHTML = L.length ? L.map(e => `<article class="card"><span class="tag" style="background:${T[e.type].c};color:#fff">${esc(T[e.type].l)}</span><h3>${esc(e.name)}</h3><div class="meta">${esc(e.where)} · ${esc(e.when)}</div><p>${esc(e.what)}</p><p class="why"><b>How it began:</b> ${esc(e.origin)}</p></article>`).join('') : '<p class="empty">Nothing matches.</p>';
  };
  document.getElementById('types').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; st.f = st.f===b.dataset.f ? null : b.dataset.f; document.querySelectorAll('#types .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.f===st.f)); draw(); };
  document.getElementById('regs').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; st.r = b.dataset.r==='All' ? null : b.dataset.r; document.querySelectorAll('#regs .chip').forEach(c => c.setAttribute('aria-pressed', (c.dataset.r==='All'&&!st.r)||c.dataset.r===st.r)); draw(); };
  bindSearch(draw); draw();
}

async function animals(sub) {
  const nav = `<div class="band"><h2>Animal kingdom</h2><p>The strangest documented behaviours, from the sky to the soil, and the forces that produce them.</p></div>
  <nav class="sub" aria-label="Animal groups">${SUBS.map(([k,l]) => `<a class="chip" href="#animals-${k}" aria-current="${k===sub?'page':'false'}">${esc(l)}</a>`).join('')}</nav>`;
  if (sub === 'patterns') {
    const p = await load('animals-patterns');
    const files = await Promise.all(SUBS.slice(0,6).map(([k]) => load('animals-' + k)));
    const per = files.filter(Boolean).map(f => patterns(f.patterns, f.title + ': patterns')).join('');
    main.innerHTML = nav + patterns(p, 'Patterns across the kingdom') + per;
    return;
  }
  const d = await load('animals-' + sub);
  if (!d) return main.innerHTML = nav + '<p class="empty">This group is still being collected.</p>';
  const tc = {};
  d.entries.forEach(e => (e.tags||[]).forEach(t => tc[t] = (tc[t]||0) + 1));
  const top = Object.keys(tc).sort((a,b) => tc[b]-tc[a]).slice(0, 12);
  main.innerHTML = nav + `<p style="max-width:72ch">${esc(d.intro)} ${d.entries.length} entries.</p>
  ${tools('Search behaviours, species, places…', `<span class="sub" id="tags" style="margin:0">${top.map(t => `<button class="chip" data-f="${esc(t)}" aria-pressed="${st.f===t}">${esc(t)} <small>${tc[t]}</small></button>`).join('')}</span>`)}
  <div class="grid" id="grid"></div>${patterns(d.patterns, 'Patterns behind ' + d.title.toLowerCase())}`;
  const draw = () => {
    const L = d.entries.filter(e => (!st.f||(e.tags||[]).includes(st.f)) && hit(e));
    document.getElementById('count').textContent = `${L.length} of ${d.entries.length}`;
    document.getElementById('grid').innerHTML = L.length ? L.map(e => `<article class="card"><h3>${esc(e.name)}</h3><div class="lat">${esc(e.latin)}</div><div class="meta">${esc(e.where)}</div><p class="hook">${esc(e.behavior)}</p><p>${esc(e.detail)}</p><p class="why"><b>Why:</b> ${esc(e.why)}</p><div>${(e.tags||[]).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div></article>`).join('') : '<p class="empty">Nothing matches.</p>';
  };
  document.getElementById('tags').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; st.f = st.f===b.dataset.f ? null : b.dataset.f; document.querySelectorAll('#tags .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.f===st.f)); draw(); };
  bindSearch(draw); draw();
}

async function phenomena() {
  const d = await load('phenomena');
  if (!d) return main.innerHTML = '<div class="band"><h2>Natural phenomena</h2></div><p class="empty">Still being collected.</p>';
  const tc = {};
  d.entries.forEach(e => tc[e.type] = (tc[e.type]||0) + 1);
  main.innerHTML = `<div class="band"><h2>Strange natural phenomena</h2><p>${esc(d.intro)} ${d.entries.length} entries.</p></div>
  <div class="sub" id="types">${Object.keys(PTYPES).filter(k => tc[k]).map(k => `<button class="chip" data-f="${k}" aria-pressed="${st.f===k}">${esc(PTYPES[k])} <small>${tc[k]}</small></button>`).join('')}</div>
  ${tools('Search: lightning, glow, lake, omen…', '')}
  <div class="grid" id="grid"></div>${patterns(d.patterns, 'From phenomenon to superstition')}`;
  const draw = () => {
    const L = d.entries.filter(e => (!st.f||e.type===st.f) && hit(e));
    document.getElementById('count').textContent = `${L.length} of ${d.entries.length}`;
    document.getElementById('grid').innerHTML = L.length ? L.map(e => `<article class="card"><span class="tag">${esc(PTYPES[e.type]||e.type)}</span><h3>${esc(e.name)}</h3><div class="meta">${esc(e.where)}</div><p>${esc(e.what)}</p><p class="why"><b>Cause:</b> ${esc(e.cause)}</p><p class="why"><b>Folklore:</b> ${esc(e.folklore)}</p></article>`).join('') : '<p class="empty">Nothing matches.</p>';
  };
  document.getElementById('types').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; st.f = st.f===b.dataset.f ? null : b.dataset.f; document.querySelectorAll('#types .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.f===st.f)); draw(); };
  bindSearch(draw); draw();
}

async function next() {
  const d = await load('next');
  if (!d) return main.innerHTML = '<p class="empty">Could not load.</p>';
  main.innerHTML = `<div class="band"><h2>What's next</h2><p>${esc(d.intro)}</p></div>
  <div class="dom">${d.entries.map(e => `<article class="card"><h3>${esc(e.name)}</h3><p class="why">${esc(e.why)}</p><ul>${e.examples.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}</div>`;
}

function route() {
  const h = location.hash.slice(1) || 'festivals';
  const tab = h.startsWith('animals') ? 'animals' : (['festivals','phenomena','next'].includes(h) ? h : 'festivals');
  tabs.forEach(a => a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'));
  document.documentElement.style.setProperty('--acc', ACC[tab]);
  st.q = ''; st.f = null; st.r = null;
  if (tab === 'animals') { const sub = h.split('-')[1]; animals(SUBS.some(s => s[0]===sub) ? sub : 'sky'); }
  else if (tab === 'phenomena') phenomena();
  else if (tab === 'next') next();
  else festivals();
}
window.addEventListener('hashchange', route);
route();
}
