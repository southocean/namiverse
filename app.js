{
const main = document.getElementById('main');
const tabsEl = document.getElementById('tabs');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* Scope rings: Human is the innermost, then other living things, then the inanimate world. */
const SCOPES = [
  {k:'human', l:'Human', ring:1, acc:'#e2331b', h:'Human', p:'The innermost ring: what people do to each other, to themselves and for their gods. Culture at its edges.',
   subs:[['festivals','Festivals','festivals','How festivals are born, and why some survive'],['sports','Sports & games','human-sports'],['rites','Rites & celebrations','human-rites'],['death','Death & the dead','human-death'],['food','Food & drink','human-food'],['body','Body & beauty','human-body'],['arts','Arts & music','human-arts'],['belief','Belief & magic','human-belief'],['society','Law & society','human-society'],['places','Places people live','human-places'],['war','Weapons & war','human-war']]},
  {k:'animals', l:'Animals', ring:2, acc:'#1f9d6b', h:'Animal kingdom', p:'The second ring: other living things that move, hunt and choose. The strangest documented behaviours, and the forces that produce them.',
   subs:[['sky','Flying','animals-sky'],['land','On land','animals-land'],['water','Under water','animals-water'],['insects','Insects & spiders','animals-insects'],['parasites','Parasites','animals-parasites'],['swarms','Mass spectacles','animals-swarms'],['patterns','Patterns across the kingdom',null]]},
  {k:'plants', l:'Plants & fungi', ring:2, acc:'#6f8a0e', h:'Plants, fungi & microbes', p:'Still the living ring, but life without legs or brains: plants that count and kill, fungi that steer insects, microbes that survive anything.',
   subs:[['plants','Plants','plants'],['fungi','Fungi & slime moulds','fungi'],['microbes','Microbes & viruses','microbes']]},
  {k:'inanimate', l:'Inanimate', ring:3, acc:'#3d4fe0', h:'The inanimate world', p:'The outer ring: things that do not live. Physics and chemistry at their edges, from lightning and earthquakes to strange matter and the far end of space.',
   subs:[['phenomena','Natural phenomena','phenomena','From phenomenon to superstition'],['disasters','Disasters','phenomena'],['climate','Weather & climate','climate'],['matter','Matter & materials','matter'],['cosmos','Space & cosmos','cosmos']]},
  {k:'next', l:"What's next", ring:0, acc:'#d99a00'}
];
const ANIMAL_FILES = ['sky','land','water','insects','parasites'];
const PTYPES = {sky:{l:'Sky and light',c:'#3d4fe0'}, weather:{l:'Weather',c:'#2a7fb8'}, earth:{l:'Earth',c:'#8a5a2b'}, water:{l:'Water',c:'#138a8a'}, sound:{l:'Sound',c:'#7a4bc2'}, disaster:{l:'Disasters',c:'#c0392b'}};

const rings = n => `<svg class="rings" viewBox="0 0 24 24" aria-hidden="true">${[3,2,1].map(i => `<circle cx="12" cy="12" r="${i*3.6}" ${i===n ? (i===1 ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.8"') : 'fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"'}/>`).join('')}</svg>`;
tabsEl.innerHTML = SCOPES.map(s => `<a href="#${s.k}" data-tab="${s.k}">${s.ring ? rings(s.ring) : ''}${esc(s.l)}</a>`).join('');
const tabs = [...tabsEl.querySelectorAll('a')];

const cache = {};
const load = f => cache[f] ??= fetch('data/' + f + '.json').then(r => r.ok ? r.json() : null).catch(() => null);
const st = {q:'', f:null, r:null, k:'all'};

function patterns(p, title) {
  if (!p) return '';
  return `<section class="pat"><h2>${esc(title)}</h2>${p.intro ? `<p class="lead">${esc(p.intro)}</p>` : ''}${(p.sections||[]).map(s => `<h3>${esc(s.h)}</h3><div class="pts">${(s.items||[]).map(i => `<div class="pt"><b>${esc(i.b)}</b>${esc(i.t)}</div>`).join('')}</div>`).join('')}</section>`;
}
const hit = o => !st.q || JSON.stringify(o).toLowerCase().includes(st.q);
const chips = (id, list, on) => `<div class="sub" id="${id}">${list.map(([k,l,n]) => `<button class="chip" data-v="${esc(k)}" aria-pressed="${on(k)}">${esc(l)}${n != null ? ` <small>${n}</small>` : ''}</button>`).join('')}</div>`;

/* "I know this" checker: saved in this browser (localStorage), keyed by data file and entry name. */
const KEY = 'hnu-known';
const known = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
const saveKnown = () => localStorage.setItem(KEY, JSON.stringify([...known]));
const kid = (file, e) => file + '|' + e.name;

/* One card for every data shape: culture (what, origin|why), animals and plants (latin, behavior, detail, why), phenomena (what, cause, folklore). */
function card(e, T, whyLabel, file) {
  const t = T && T[e.type];
  const id = kid(file, e), on = known.has(id);
  const meta = [e.where, e.when].filter(Boolean).join(' · ');
  const photo = e.img ? `<figure class="ph"><img src="${esc(e.img)}" alt="${esc(e.name)}" loading="lazy" decoding="async" onerror="this.closest('figure').remove()">${e.src ? `<a class="cr" href="${esc(e.src)}" target="_blank" rel="noopener">Wikimedia Commons</a>` : e.wiki ? `<a class="cr" href="https://en.wikipedia.org/wiki/${encodeURIComponent(e.wiki.replace(/ /g,'_'))}" target="_blank" rel="noopener">Wikipedia</a>` : ''}</figure>` : '';
  return `<article class="card${on ? ' known' : ''}" data-id="${esc(id)}">${photo}<div class="cb"><div class="top">${t ? `<span class="tag solid" style="background:${t.c}">${esc(t.l)}</span>` : '<span></span>'}<button class="know" aria-pressed="${on}" aria-label="I know this" title="${on ? 'Known: click to unmark' : 'Mark as known'}">✓</button></div><h3>${esc(e.name)}</h3>${e.latin ? `<div class="lat">${esc(e.latin)}</div>` : ''}${meta ? `<div class="meta">${esc(meta)}</div>` : ''}${e.behavior ? `<p class="hook">${esc(e.behavior)}</p>` : ''}${e.detail || e.what ? `<p>${esc(e.detail || e.what)}</p>` : ''}${e.origin ? `<p class="why"><b>How it began:</b> ${esc(e.origin)}</p>` : ''}${e.why ? `<p class="why"><b>${esc(whyLabel)}:</b> ${esc(e.why)}</p>` : ''}${e.cause ? `<p class="why"><b>Cause:</b> ${esc(e.cause)}</p>` : ''}${e.folklore ? `<p class="why"><b>Folklore:</b> ${esc(e.folklore)}</p>` : ''}${(e.tags||[]).length ? `<div>${e.tags.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : ''}</div></article>`;
}

async function collection(scope, sub, head) {
  const [k, label, file, ptitle] = sub;
  const d = await load(file);
  if (!d) return main.innerHTML = head + '<p class="empty">This section is still being collected.</p>';
  let E = d.entries || [];
  if (file === 'phenomena') E = E.filter(e => (k === 'disasters') === (e.type === 'disaster'));
  const T = d.types || (file === 'phenomena' ? PTYPES : null);
  const typed = !!T && E.some(e => e.type);
  const count = {};
  E.forEach(e => typed ? count[e.type] = (count[e.type]||0) + 1 : (e.tags||[]).forEach(t => count[t] = (count[t]||0) + 1));
  const filt = typed ? Object.keys(T).filter(t => count[t]).map(t => [t, T[t].l, count[t]]) : Object.keys(count).sort((a,b) => count[b]-count[a]).slice(0, 12).map(t => [t, t, count[t]]);
  const regions = [...new Set(E.map(e => e.region).filter(Boolean))];
  const title = k === 'disasters' ? 'Disasters' : d.title;
  const intro = k === 'disasters' ? 'Earthquakes, eruptions, impacts and storms that changed history, bent religion and left their mark in myth.' : d.intro;
  main.innerHTML = head + `<h2 class="st">${esc(title)}</h2><p class="intro">${esc(intro)} ${E.length} entries.</p>
  ${filt.length > 1 ? chips('fl', filt, v => st.f === v) : ''}
  <div class="tools"><input id="q" type="search" placeholder="Search ${esc(label.toLowerCase())}…" aria-label="Search" value="${esc(st.q)}">${regions.length > 1 ? `<span class="sub" id="regs" style="margin:0">${['All',...regions].map(r => `<button class="chip" data-v="${esc(r)}" aria-pressed="${(r==='All'&&!st.r)||st.r===r}">${esc(r)}</button>`).join('')}</span>` : ''}<span class="count" id="count"></span></div>
  <div class="prog"><div class="bar"><i id="pbar"></i></div><span id="ptext"></span><span class="sub" id="kf" style="margin:0">${[['all','All'],['todo','To learn'],['known','Known']].map(([v,l]) => `<button class="chip" data-v="${v}" aria-pressed="${st.k===v}">${l}</button>`).join('')}</span></div>
  <div class="grid" id="grid"></div>${k === 'disasters' ? '' : patterns(d.patterns, ptitle || 'Patterns behind ' + d.title.toLowerCase())}`;
  const whyLabel = E.some(e => e.behavior) ? 'Why' : 'Why it exists';
  const draw = () => {
    const L = E.filter(e => (!st.f || (typed ? e.type === st.f : (e.tags||[]).includes(st.f))) && (!st.r || e.region === st.r) && (st.k === 'all' || (st.k === 'known') === known.has(kid(file, e))) && hit(e));
    document.getElementById('count').textContent = `${L.length} of ${E.length}`;
    L.sort((a, b) => known.has(kid(file, a)) - known.has(kid(file, b)));
    document.getElementById('grid').innerHTML = L.length ? L.map(e => card(e, typed ? T : null, whyLabel, file)).join('') : '<p class="empty">Nothing matches.</p>';
    prog();
  };
  let resort;
  const prog = () => {
    const n = E.filter(e => known.has(kid(file, e))).length;
    document.getElementById('pbar').style.width = (100 * n / E.length) + '%';
    document.getElementById('ptext').textContent = `You know ${n} of ${E.length}`;
  };
  document.getElementById('grid').onclick = ev => {
    const b = ev.target.closest('.know'); if (!b) return;
    const c = b.closest('.card'), id = c.dataset.id, on = !known.has(id);
    on ? known.add(id) : known.delete(id); saveKnown();
    c.classList.toggle('known', on); b.setAttribute('aria-pressed', on); b.title = on ? 'Known: click to unmark' : 'Mark as known';
    prog();
    clearTimeout(resort); resort = setTimeout(draw, 700);  /* known items sink to the bottom */
  };
  const kf = document.getElementById('kf');
  kf.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.k = b.dataset.v; kf.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === st.k)); draw(); };
  const fl = document.getElementById('fl');
  if (fl) fl.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.f = st.f === b.dataset.v ? null : b.dataset.v; fl.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === st.f)); draw(); };
  const rg = document.getElementById('regs');
  if (rg) rg.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.r = b.dataset.v === 'All' ? null : b.dataset.v; rg.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', (c.dataset.v==='All'&&!st.r) || c.dataset.v===st.r)); draw(); };
  const q = document.getElementById('q');
  q.addEventListener('input', () => { st.q = q.value.trim().toLowerCase(); draw(); });
  draw();
}

async function scopePage(scope, subKey) {
  const sub = scope.subs.find(s => s[0] === subKey) || scope.subs[0];
  const head = `<div class="band"><div class="ring">${rings(scope.ring)} Scope ${scope.ring} of 3</div><h2>${esc(scope.h)}</h2><p>${esc(scope.p)}</p></div>
  <nav class="sub subnav" aria-label="${esc(scope.l)} sections">${scope.subs.map(([k,l]) => `<a class="chip" href="#${scope.k}-${k}" aria-current="${k===sub[0]?'page':'false'}">${esc(l)}</a>`).join('')}</nav>`;
  if (sub[0] === 'patterns') {
    const p = await load('animals-patterns');
    const files = await Promise.all(ANIMAL_FILES.map(k => load('animals-' + k)));
    main.innerHTML = head + patterns(p, 'Patterns across the kingdom') + files.filter(Boolean).map(f => patterns(f.patterns, f.title + ': patterns')).join('');
    return;
  }
  return collection(scope, sub, head);
}

async function next() {
  const d = await load('next');
  if (!d) return main.innerHTML = '<p class="empty">Could not load.</p>';
  main.innerHTML = `<div class="band"><h2>What's next</h2><p>${esc(d.intro)}</p></div>
  <div class="dom">${d.entries.map(e => `<article class="card">${e.scope ? `<span class="tag">${esc(e.scope)}</span>` : ''}<h3>${esc(e.name)}</h3><p class="why">${esc(e.why)}</p><ul>${e.examples.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}</div>`;
}

/* Old links keep working: #festivals, #phenomena, #animals-fungi. */
const OLD = {festivals:'human-festivals', phenomena:'inanimate-phenomena', 'animals-fungi':'plants-fungi'};
function route() {
  let h = location.hash.slice(1) || 'human';
  if (OLD[h]) { history.replaceState(null, '', '#' + OLD[h]); h = OLD[h]; }
  const [tk, ...rest] = h.split('-');
  const scope = SCOPES.find(s => s.k === tk) || SCOPES[0];
  tabs.forEach(a => a.setAttribute('aria-current', a.dataset.tab === scope.k ? 'page' : 'false'));
  document.documentElement.style.setProperty('--acc', scope.acc);
  st.q = ''; st.f = null; st.r = null; st.k = 'all';
  if (scope.k === 'next') next(); else scopePage(scope, rest.join('-'));
}
window.addEventListener('hashchange', route);
route();
}
