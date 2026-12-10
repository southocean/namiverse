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
  {k:'globe', l:'Globe', ring:0, acc:'#0e8fb0'},
  {k:'next', l:"What's next", ring:0, acc:'#d99a00'}
];
const ANIMAL_FILES = ['sky','land','water','insects','parasites'];
const PTYPES = {sky:{l:'Sky and light',c:'#3d4fe0'}, weather:{l:'Weather',c:'#2a7fb8'}, earth:{l:'Earth',c:'#8a5a2b'}, water:{l:'Water',c:'#138a8a'}, sound:{l:'Sound',c:'#7a4bc2'}, disaster:{l:'Disasters',c:'#c0392b'}};

const rings = n => `<svg class="rings" viewBox="0 0 24 24" aria-hidden="true">${[3,2,1].map(i => `<circle cx="12" cy="12" r="${i*3.6}" ${i===n ? (i===1 ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.8"') : 'fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"'}/>`).join('')}</svg>`;
const GLOBE_ICON = '<svg class="rings" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.2" ry="10"/><path d="M2 12h20M4 7h16M4 17h16"/></svg>';
tabsEl.innerHTML = SCOPES.map(s => `<a href="#${s.k}" data-tab="${s.k}">${s.ring ? rings(s.ring) : s.k === 'globe' ? GLOBE_ICON : ''}${esc(s.l)}</a>`).join('');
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

const srcLabel = u => { try { const h = new URL(u).hostname.replace(/^www\./, ''); return h === 'commons.wikimedia.org' ? 'Wikimedia Commons' : h; } catch { return 'Source'; } };

/* Compact card: photo, name, place and a one-line hook. Click it for the full view. */
const hookOf = e => e.behavior || ((e.what || e.detail || '').match(/^.*?[.!?](\s|$)/) || [e.what || e.detail || ''])[0].trim();
const credit = e => e.src ? `<a class="cr" href="${esc(e.src)}" target="_blank" rel="noopener">${esc(srcLabel(e.src))}</a>` : e.wiki ? `<a class="cr" href="https://en.wikipedia.org/wiki/${encodeURIComponent(e.wiki.replace(/ /g,'_'))}" target="_blank" rel="noopener">Wikipedia</a>` : '';
function card(e, T, file) {
  const t = T && T[e.type];
  const id = kid(file, e), on = known.has(id);
  const meta = [e.where, e.when].filter(Boolean).join(' · ');
  const photo = e.img ? `<figure class="ph"><img src="${esc(e.img)}" alt="${esc(e.name)}" loading="lazy" decoding="async" onerror="this.closest('figure').remove()">${e.video ? '<span class="play" aria-hidden="true">▶</span>' : ''}</figure>` : '';
  return `<article class="card${on ? ' known' : ''}" data-id="${esc(id)}" tabindex="0" role="button" aria-label="Open ${esc(e.name)}">${photo}<div class="cb"><div class="top">${t ? `<span class="tag solid" style="background:${t.c}">${esc(t.l)}</span>` : '<span></span>'}<button class="know" aria-pressed="${on}" aria-label="I know this" title="${on ? 'Known: click to unmark' : 'Mark as known'}">✓</button></div><h3>${esc(e.name)}</h3>${meta ? `<div class="meta">${esc(meta)}</div>` : ''}<p class="hook">${esc(hookOf(e))}</p>${!e.img && e.video ? '<span class="vid">▶ video</span>' : ''}</div></article>`;
}

/* Enlarged view: full text, video (YouTube first) and a source to read. */
function embed(v) {
  const u = v.url, st = Math.max(0, Math.floor(v.start || 0));
  let m;
  if ((m = u.match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/)))
    return {frame: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0${st ? '&start=' + st : ''}`, open: `https://www.youtube.com/watch?v=${m[1]}${st ? '&t=' + st + 's' : ''}`, tall: /shorts\//.test(u), site: 'YouTube'};
  if ((m = u.match(/vimeo\.com\/(\d+)/))) return {frame: `https://player.vimeo.com/video/${m[1]}${st ? '#t=' + st + 's' : ''}`, open: u, site: 'Vimeo'};
  if ((m = u.match(/instagram\.com\/(p|reel|reels|tv)\/([\w-]+)/))) return {frame: `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed`, open: u, tall: true, site: 'Instagram'};
  if ((m = u.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/))) return {frame: `https://www.tiktok.com/embed/v2/${m[1]}`, open: u, tall: true, site: 'TikTok'};
  return {open: u, site: srcLabel(u)};
}
const dlg = document.createElement('dialog'); dlg.className = 'item'; document.body.appendChild(dlg);
dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
let onDlgClose = null;
dlg.addEventListener('close', () => { dlg.innerHTML = ''; onDlgClose?.(); });
let view = {list: [], i: 0, onKnow: null};
function openItem(list, i, onKnow) {
  view = {list, i, onKnow};
  const {e, file, T, sec} = list[i], t = T && T[e.type], id = kid(file, e), on = known.has(id);
  const v = e.video && embed(e.video), whyLabel = e.behavior ? 'Why' : 'Why it exists';
  const media = v && v.frame ? `<div class="vwrap${v.tall ? ' tall' : ''}"><iframe src="${esc(v.frame)}" title="${esc(e.video.title || e.name)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe></div>`
    : e.img ? `<figure class="ph big"><img src="${esc(e.img)}" alt="${esc(e.name)}">${credit(e)}</figure>` : '';
  const links = [v ? `<a class="chip" href="${esc(v.open)}" target="_blank" rel="noopener">▶ ${v.frame ? 'Open on ' + esc(v.site) : 'Watch on ' + esc(v.site)}${e.video.start ? ` at ${Math.floor(e.video.start/60)}:${String(Math.floor(e.video.start%60)).padStart(2,'0')}` : ''}</a>` : '',
    e.article ? `<a class="chip" href="${esc(e.article.url)}" target="_blank" rel="noopener">Read: ${esc(e.article.title || srcLabel(e.article.url))}</a>` : '',
    e.wiki ? `<a class="chip" href="https://en.wikipedia.org/wiki/${encodeURIComponent(e.wiki.replace(/ /g,'_'))}" target="_blank" rel="noopener">Wikipedia</a>` : ''].join('');
  dlg.innerHTML = `<div class="ibox"><div class="ibar"><button class="nav" data-go="-1" aria-label="Previous" ${i ? '' : 'disabled'}>‹</button><span>${list.length > 1 ? `${i + 1} / ${list.length}` : ''}</span><button class="nav" data-go="1" aria-label="Next" ${i < list.length - 1 ? '' : 'disabled'}>›</button><button class="know" aria-pressed="${on}" aria-label="I know this" title="${on ? 'Known: click to unmark' : 'Mark as known'}">✓</button><button class="nav x" aria-label="Close">×</button></div>
  ${media}<div class="ib">${sec ? `<div class="isec">${esc(sec)}</div>` : ''}${t ? `<span class="tag solid" style="background:${t.c}">${esc(t.l)}</span>` : ''}<h2>${esc(e.name)}</h2>${e.latin ? `<div class="lat">${esc(e.latin)}</div>` : ''}<div class="meta">${esc([e.where, e.when].filter(Boolean).join(' · '))}</div>
  ${e.behavior ? `<p class="hook">${esc(e.behavior)}</p>` : ''}${e.detail || e.what ? `<p>${esc(e.detail || e.what)}</p>` : ''}${e.origin ? `<p class="why"><b>How it began:</b> ${esc(e.origin)}</p>` : ''}${e.why ? `<p class="why"><b>${esc(whyLabel)}:</b> ${esc(e.why)}</p>` : ''}${e.cause ? `<p class="why"><b>Cause:</b> ${esc(e.cause)}</p>` : ''}${e.folklore ? `<p class="why"><b>Folklore:</b> ${esc(e.folklore)}</p>` : ''}
  ${(e.tags||[]).length ? `<div>${e.tags.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : ''}${links ? `<div class="links">${links}</div>` : ''}${v && v.frame && e.img ? '' : ''}</div></div>`;
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('.ibox').scrollTop = 0;
}
dlg.addEventListener('click', ev => {
  const g = ev.target.closest('[data-go]'); if (g) return openItem(view.list, view.i + +g.dataset.go, view.onKnow);
  if (ev.target.closest('.x')) return dlg.close();
  const k = ev.target.closest('.know'); if (!k) return;
  const {e, file} = view.list[view.i], id = kid(file, e), on = !known.has(id);
  on ? known.add(id) : known.delete(id); saveKnown();
  k.setAttribute('aria-pressed', on); k.title = on ? 'Known: click to unmark' : 'Mark as known';
  view.onKnow?.(id, on);
});
dlg.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight' && view.i < view.list.length - 1) openItem(view.list, view.i + 1, view.onKnow); if (ev.key === 'ArrowLeft' && view.i) openItem(view.list, view.i - 1, view.onKnow); });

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
  const onGlobe = E.filter(e => e.geo).length;
  main.innerHTML = head + `<div class="sthead"><h2 class="st">${esc(title)}</h2>${onGlobe ? `<a class="chip globe-link" href="#globe-${scope.k}-${k}">${GLOBE_ICON} See ${onGlobe} on the globe</a>` : ''}</div><p class="intro">${esc(intro)} ${E.length} entries.</p>
  ${filt.length > 1 ? chips('fl', filt, v => st.f === v) : ''}
  <div class="tools"><input id="q" type="search" placeholder="Search ${esc(label.toLowerCase())}…" aria-label="Search" value="${esc(st.q)}">${regions.length > 1 ? `<span class="sub" id="regs" style="margin:0">${['All',...regions].map(r => `<button class="chip" data-v="${esc(r)}" aria-pressed="${(r==='All'&&!st.r)||st.r===r}">${esc(r)}</button>`).join('')}</span>` : ''}<span class="count" id="count"></span></div>
  <div class="prog"><div class="bar"><i id="pbar"></i></div><span id="ptext"></span><span class="sub" id="kf" style="margin:0">${[['all','All'],['todo','To learn'],['known','Known']].map(([v,l]) => `<button class="chip" data-v="${v}" aria-pressed="${st.k===v}">${l}</button>`).join('')}</span></div>
  <div class="grid" id="grid"></div>${k === 'disasters' ? '' : patterns(d.patterns, ptitle || 'Patterns behind ' + d.title.toLowerCase())}`;
  let shown = [];
  const draw = () => {
    const L = E.filter(e => (!st.f || (typed ? e.type === st.f : (e.tags||[]).includes(st.f))) && (!st.r || e.region === st.r) && (st.k === 'all' || (st.k === 'known') === known.has(kid(file, e))) && hit(e));
    document.getElementById('count').textContent = `${L.length} of ${E.length}`;
    L.sort((a, b) => known.has(kid(file, a)) - known.has(kid(file, b)));
    shown = L;
    document.getElementById('grid').innerHTML = L.length ? L.map(e => card(e, typed ? T : null, file)).join('') : '<p class="empty">Nothing matches.</p>';
    prog();
  };
  let resort;
  const prog = () => {
    const n = E.filter(e => known.has(kid(file, e))).length;
    document.getElementById('pbar').style.width = (100 * n / E.length) + '%';
    document.getElementById('ptext').textContent = `You know ${n} of ${E.length}`;
  };
  const mark = (id, on) => {
    const c = [...document.querySelectorAll('.card')].find(c => c.dataset.id === id); if (!c) return;
    const b = c.querySelector('.know');
    c.classList.toggle('known', on); b.setAttribute('aria-pressed', on); b.title = on ? 'Known: click to unmark' : 'Mark as known';
    prog();
    clearTimeout(resort); resort = setTimeout(() => { if (!dlg.open) draw(); }, 700);  /* known items sink to the bottom */
  };
  onDlgClose = () => { if (document.getElementById('grid')) draw(); };
  const grid = document.getElementById('grid');
  const open = c => { const i = shown.findIndex(e => kid(file, e) === c.dataset.id); if (i < 0) return;
    openItem(shown.map(e => ({e, file, T: typed ? T : null, sec: scope.l + ' · ' + label})), i, mark); };
  grid.onclick = ev => {
    if (ev.target.closest('a')) return;
    const c = ev.target.closest('.card'); if (!c) return;
    const b = ev.target.closest('.know');
    if (!b) return open(c);
    const id = c.dataset.id, on = !known.has(id);
    on ? known.add(id) : known.delete(id); saveKnown(); mark(id, on);
  };
  grid.onkeydown = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList.contains('card')) { ev.preventDefault(); open(ev.target); } };
  const kf = document.getElementById('kf');
  kf.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.k = b.dataset.v; kf.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === st.k)); draw(); };
  const fl = document.getElementById('fl');
  if (fl) fl.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.f = st.f === b.dataset.v ? null : b.dataset.v; fl.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === st.f)); draw(); };
  const rg = document.getElementById('regs');
  if (rg) rg.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.r = b.dataset.v === 'All' ? null : b.dataset.v; rg.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', (c.dataset.v==='All'&&!st.r) || c.dataset.v===st.r)); draw(); };
  const q = document.getElementById('q');
  q.addEventListener('input', () => { st.q = q.value.trim().toLowerCase(); draw(); });
  draw();
  if (focusId) {  /* arriving from a globe pin: scroll to that card and flash it */
    const c = [...document.querySelectorAll('.card')].find(c => c.dataset.id === focusId);
    focusId = null;
    if (c) { c.scrollIntoView({block: 'center'}); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 2400); }
  }
}
let focusId = null;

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


/* Globe: every item with a place (`geo`: [lat, lng]) on a 3D globe. MapLibre GL, loaded on first visit; no API key.
   Satellite imagery from Esri World Imagery, labelled map from OpenFreeMap. Pins cluster when zoomed out. */
const SECTIONS = SCOPES.filter(s => s.subs).flatMap(s => s.subs.filter(x => x[2]).map(x => ({scope: s, k: x[0], l: x[1], file: x[2]})));
const SAT = {version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources: {sat: {type: 'raster', tileSize: 256, maxzoom: 19, attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
  tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}']}}, layers: [{id: 'sat', type: 'raster', source: 'sat'}]};
const MAPSTYLE = 'https://tiles.openfreemap.org/styles/liberty';
let mlReady, gmap, gstyle = 'sat';
const loadML = () => mlReady ??= new Promise((ok, no) => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.css'; document.head.appendChild(l);
  const s = document.createElement('script'); s.src = 'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s);
});

async function allPins() {
  const files = [...new Set(SECTIONS.map(s => s.file))];
  const data = Object.fromEntries(await Promise.all(files.map(async f => [f, await load(f)])));
  const pins = [], seen = {};
  for (const sec of SECTIONS) {
    const d = data[sec.file]; if (!d) continue;
    for (const e of d.entries || []) {
      if (!e.geo) continue;
      if (sec.file === 'phenomena' && (sec.k === 'disasters') !== (e.type === 'disaster')) continue;
      let [lat, lng] = e.geo;
      const key = lat.toFixed(2) + ',' + lng.toFixed(2), n = seen[key] = (seen[key] || 0) + 1;
      if (n > 1) { const a = n * 2.4, r = 0.012 * Math.sqrt(n); lat += r * Math.sin(a); lng += r * Math.cos(a); }  /* fan out pins that share a spot */
      pins.push({sec, e, id: kid(sec.file, e), lat, lng});
    }
  }
  return pins;
}

async function globe(filter) {
  const [fs, ...fr] = filter.split('-'), fsub = fr.join('-');
  main.innerHTML = `<div class="gbar"><div><h2 class="st">The globe</h2><p class="intro" id="gcount">Loading…</p></div>
  <div class="sub" id="gscopes" style="margin:0">${SCOPES.filter(s => s.subs).map(s => `<button class="chip dot" style="--dc:${s.acc}" data-v="${s.k}" aria-pressed="${!fs || fs === s.k}">${esc(s.l)}</button>`).join('')}</div>
  <select id="gsec" aria-label="Section"><option value="">All sections</option>${SECTIONS.map(x => `<option value="${x.scope.k}-${x.k}" ${fs === x.scope.k && fsub === x.k ? 'selected' : ''}>${esc(x.scope.l)} · ${esc(x.l)}</option>`).join('')}</select>
  <span class="sub" style="margin:0"><button class="chip" id="gtodo" aria-pressed="false">To learn only</button><button class="chip" id="gstyle">${gstyle === 'sat' ? 'Map view' : 'Satellite view'}</button></span></div>
  <div id="gmap" class="gmap"></div>`;
  let pins;
  try { [pins] = await Promise.all([allPins(), loadML()]); }
  catch { document.getElementById('gcount').textContent = 'Could not load the globe. Check the connection and reload.'; return; }
  if (!document.getElementById('gmap')) return;
  const on = new Set(SCOPES.filter(s => s.subs && (!fs || fs === s.k)).map(s => s.k));
  let sec = fs && fsub ? fs + '-' + fsub : '', todo = false;
  const fc = () => {
    const L = pins.filter(p => on.has(p.sec.scope.k) && (!sec || p.sec.scope.k + '-' + p.sec.k === sec) && (!todo || !known.has(p.id)));
    document.getElementById('gcount').textContent = `${L.length} items on the globe. Zoom in to split the clusters; click a pin for its card.`;
    return {type: 'FeatureCollection', features: L.map((p, i) => ({type: 'Feature', geometry: {type: 'Point', coordinates: [p.lng, p.lat]},
      properties: {i: pins.indexOf(p), c: p.sec.scope.acc, k: known.has(p.id) ? 1 : 0}}))};
  };
  if (gmap) { gmap.remove(); gmap = null; }
  gmap = new maplibregl.Map({container: 'gmap', style: gstyle === 'sat' ? SAT : MAPSTYLE, center: [20, 20], zoom: 1.4, attributionControl: {compact: true}});
  gmap.addControl(new maplibregl.NavigationControl({visualizePitch: true}), 'top-right');
  const layers = () => {
    gmap.setProjection({type: 'globe'});
    if (gmap.getSource('pins')) return;
    gmap.addSource('pins', {type: 'geojson', data: fc(), cluster: true, clusterMaxZoom: 8, clusterRadius: 42});
    gmap.addLayer({id: 'cl', type: 'circle', source: 'pins', filter: ['has', 'point_count'], paint: {'circle-color': 'rgba(20,18,23,.82)', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2,
      'circle-radius': ['step', ['get', 'point_count'], 14, 10, 18, 50, 24, 150, 30]}});
    gmap.addLayer({id: 'cn', type: 'symbol', source: 'pins', filter: ['has', 'point_count'], layout: {'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 13},
      paint: {'text-color': '#fff'}});
    gmap.addLayer({id: 'pt', type: 'circle', source: 'pins', filter: ['!', ['has', 'point_count']], paint: {'circle-color': ['get', 'c'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 6, 10, 10],
      'circle-stroke-color': '#fff', 'circle-stroke-width': 2, 'circle-opacity': ['case', ['==', ['get', 'k'], 1], .35, 1], 'circle-stroke-opacity': ['case', ['==', ['get', 'k'], 1], .4, 1]}});
  };
  gmap.on('style.load', layers);
  function refresh() { gmap?.getSource('pins')?.setData(fc()); }
  gmap.on('click', 'cl', async ev => {
    const f = ev.features[0], z = await gmap.getSource('pins').getClusterExpansionZoom(f.properties.cluster_id);
    gmap.easeTo({center: f.geometry.coordinates, zoom: z + 0.3});
  });
  gmap.on('click', 'pt', ev => {
    const f = ev.features[0], p = pins[f.properties.i], e = p.e;
    const html = `<div class="gpop">${e.img ? `<img src="${esc(e.img)}" alt="" onerror="this.remove()">` : ''}<div class="gpb"><span class="tag solid" style="background:${p.sec.scope.acc}">${esc(p.sec.scope.l)} · ${esc(p.sec.l)}</span>
      <b>${esc(e.name)}</b><small>${esc(e.where || '')}</small><p>${esc(e.behavior || (e.what || e.detail || '').split('. ')[0] + '.')}</p>
      <button class="gopen" data-pin="${f.properties.i}">Open${e.video ? ' · ▶ video' : ''}</button> <a href="#${p.sec.scope.k}-${p.sec.k}" data-focus="${esc(p.id)}">Go to section</a>${known.has(p.id) ? ' <span class="kn">✓ known</span>' : ''}</div></div>`;
    new maplibregl.Popup({maxWidth: '300px', offset: 12}).setLngLat(f.geometry.coordinates).setHTML(html).addTo(gmap);
  });
  for (const l of ['cl', 'pt']) { gmap.on('mouseenter', l, () => gmap.getCanvas().style.cursor = 'pointer'); gmap.on('mouseleave', l, () => gmap.getCanvas().style.cursor = ''); }
  const gctx = {};
  document.getElementById('gmap').addEventListener('click', async ev => {
    const a = ev.target.closest('[data-focus]'); if (a) focusId = a.dataset.focus;
    const o = ev.target.closest('[data-pin]'); if (!o) return;
    const p = pins[+o.dataset.pin], d = gctx[p.sec.file] ??= await load(p.sec.file);
    const T = d.types || (p.sec.file === 'phenomena' ? PTYPES : null);
    openItem([{e: p.e, file: p.sec.file, T, sec: p.sec.scope.l + ' · ' + p.sec.l}], 0, (id, on) => refresh());
  });
  const gs = document.getElementById('gscopes');
  gs.onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; on.has(b.dataset.v) ? on.delete(b.dataset.v) : on.add(b.dataset.v); b.setAttribute('aria-pressed', on.has(b.dataset.v)); refresh(); };
  document.getElementById('gsec').onchange = ev => { sec = ev.target.value; if (sec) { on.clear(); on.add(sec.split('-')[0]); gs.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', on.has(c.dataset.v))); } refresh(); };
  document.getElementById('gtodo').onclick = ev => { todo = !todo; ev.currentTarget.setAttribute('aria-pressed', todo); refresh(); };
  document.getElementById('gstyle').onclick = ev => { gstyle = gstyle === 'sat' ? 'map' : 'sat'; ev.currentTarget.textContent = gstyle === 'sat' ? 'Map view' : 'Satellite view'; gmap.setStyle(gstyle === 'sat' ? SAT : MAPSTYLE); };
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
  document.body.classList.toggle('on-globe', scope.k === 'globe');
  onDlgClose = null;
  if (scope.k === 'next') next(); else if (scope.k === 'globe') globe(rest.join('-')); else scopePage(scope, rest.join('-'));
}
window.addEventListener('hashchange', () => { if (gmap && !location.hash.startsWith('#globe')) { gmap.remove(); gmap = null; } route(); });
route();
}
