{
const main = document.getElementById('main');
const tabsEl = document.getElementById('tabs');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* Scope rings: Human is the innermost, then other living things, then the inanimate world. */
const SCOPES = [
  {k:'human', l:'Human', ring:1, acc:'#c8402f', art:'procession', h:'Human', p:'The innermost ring: what people do to each other, to themselves and for their gods. Culture at its edges.',
   subs:[['festivals','Festivals','festivals','How festivals are born, and why some survive'],['sports','Sports & games','human-sports'],['rites','Rites & celebrations','human-rites'],['death','Death & the dead','human-death'],['food','Food & drink','human-food'],['body','Body & beauty','human-body'],['arts','Arts & music','human-arts'],['belief','Belief & magic','human-belief'],['society','Law & society','human-society'],['places','Places people live','human-places'],['war','Weapons & war','human-war'],['records','Records & obsessions','human-records','What produces extreme records and obsessions']]},
  {k:'animals', l:'Animals', ring:2, acc:'#3f7d6b', art:'heron', h:'Animal kingdom', p:'The second ring: other living things that move, hunt and choose. The strangest documented behaviours, and the forces that produce them.',
   subs:[['sky','Flying','animals-sky'],['land','On land','animals-land'],['water','Under water','animals-water'],['insects','Insects & spiders','animals-insects'],['parasites','Parasites','animals-parasites'],['swarms','Mass spectacles','animals-swarms'],['patterns','Patterns across the kingdom',null]]},
  {k:'plants', l:'Plants & fungi', ring:2, acc:'#76772a', art:'mushrooms', h:'Plants, fungi & microbes', p:'Still the living ring, but life without legs or brains: plants that count and kill, fungi that steer insects, microbes that survive anything.',
   subs:[['plants','Plants','plants'],['fungi','Fungi & slime moulds','fungi'],['microbes','Microbes & viruses','microbes']]},
  {k:'inanimate', l:'Inanimate', ring:3, acc:'#44619a', art:'lightning', h:'The inanimate world', p:'The outer ring: things that do not live. Physics and chemistry at their edges, from lightning and earthquakes to strange matter and the far end of space.',
   subs:[['phenomena','Natural phenomena','phenomena','From phenomenon to superstition'],['disasters','Disasters','phenomena'],['climate','Weather & climate','climate'],['matter','Matter & materials','matter'],['cosmos','Space & cosmos','cosmos']]},
  {k:'watch', l:'Watch list', ring:0, acc:'#9a4a6a'},
  {k:'globe', l:'Globe', ring:0, acc:'#2f7f86'},
  {k:'next', l:"What's next", ring:0, acc:'#a8792a', art:'globe'}
];
const ANIMAL_FILES = ['sky','land','water','insects','parasites'];
const UMB = {'Asia': ['East Asia', 'Southeast Asia', 'South & West Asia'], 'Americas': ['North America', 'Central America & Caribbean', 'South America']};
const UP = Object.fromEntries(Object.entries(UMB).flatMap(([u, l]) => l.map(r => [r, u])));
const RORD = ['Europe', 'Africa', 'Asia', 'Americas', 'Oceania', 'Antarctica', 'Worldwide', 'Solar System', 'Milky Way', 'Deep space', 'Space', 'Lab'];
const PTYPES = {sky:{l:'Sky and light',c:'#44619a'}, weather:{l:'Weather',c:'#2a7fb8'}, earth:{l:'Earth',c:'#8a5a2b'}, water:{l:'Water',c:'#138a8a'}, sound:{l:'Sound',c:'#7a4bc2'}, disaster:{l:'Disasters',c:'#c0392b'}};

const rings = n => `<svg class="rings" viewBox="0 0 24 24" aria-hidden="true">${[3,2,1].map(i => `<circle cx="12" cy="12" r="${i*3.6}" ${i===n ? (i===1 ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.8"') : 'fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"'}/>`).join('')}</svg>`;
const PLAY_ICON = '<svg class="rings" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg>';
const GLOBE_ICON = '<svg class="rings" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.2" ry="10"/><path d="M2 12h20M4 7h16M4 17h16"/></svg>';
const bandArt = s => s.art ? `<img class="band-art" src="art/${s.art}.webp" alt="" onerror="this.remove()">` : '';

/* Light and dark, as in Namurai: auto (follows the system), paper, ink. Saved in hnu-theme. */
{
  const THEMES = ['auto', 'paper', 'ink'], LABEL = {auto: 'Theme: auto', paper: 'Theme: paper (light)', ink: 'Theme: ink (dark)'};
  const ICON = {auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/>', paper: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', ink: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'};
  const btn = document.getElementById('theme');
  let t = document.documentElement.dataset.theme || 'auto';
  const show = () => { btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[t]}</svg>`; btn.title = LABEL[t] + ' (click to change)'; btn.setAttribute('aria-label', LABEL[t]); };
  btn.onclick = () => { t = THEMES[(THEMES.indexOf(t) + 1) % 3]; if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; try { localStorage.setItem('hnu-theme', t); } catch (e) {} show(); };
  show();
}
/* Namurai is private and runs on Nam's own computer, so the header names it for everyone
   but only becomes a link there: on localhost, or on a browser that arrived from Namurai (?from=namurai). */
{
  let mine = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  try { mine ||= localStorage.getItem('hnu-namurai') === '1'; } catch (e) {}
  const el = document.getElementById('sister');
  if (mine && el) el.outerHTML = `<a class="sister" id="sister" href="http://localhost:5320/" title="Open Namurai on this computer">${el.innerHTML}</a>`;
}
tabsEl.innerHTML = SCOPES.map(s => `<a href="#${s.k}" data-tab="${s.k}">${s.ring ? rings(s.ring) : s.k === 'globe' ? GLOBE_ICON : s.k === 'watch' ? PLAY_ICON : ''}${esc(s.l)}</a>`).join('');
const tabs = [...tabsEl.querySelectorAll('a')];

const cache = {};
const load = f => cache[f] ??= fetch('data/' + f + '.json').then(r => r.ok ? r.json() : null).catch(() => null);
const pref = JSON.parse(localStorage.getItem('hnu-view') || '{}');
const st = {q:'', f:null, r:null, k: pref.k || 'all', s: pref.s === 'strange' ? 'novelty' : pref.s || 'suggested', up: !!pref.up};
const savePref = () => localStorage.setItem('hnu-view', JSON.stringify({k: st.k, s: st.s, up: st.up}));
const subbar = document.getElementById('subbar');
/* Phones keep only the section row stuck to the top: the bar rises by the tab row's height */
if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--tabs-h', tabsEl.offsetHeight + 'px')).observe(tabsEl);
const intoView = el => el && el.parentElement.scrollWidth > el.parentElement.clientWidth && el.parentElement.scrollTo({left: el.offsetLeft - 16, behavior: 'smooth'});

function patterns(p, title) {
  if (!p) return '';
  return `<section class="pat"><h2>${esc(title)}</h2>${p.intro ? `<p class="lead">${esc(p.intro)}</p>` : ''}${(p.sections||[]).map(s => `<h3>${esc(s.h)}</h3><div class="pts">${(s.items||[]).map(i => `<div class="pt"><b>${esc(i.b)}</b>${esc(i.t)}</div>`).join('')}</div>`).join('')}</section>`;
}
const hit = o => !st.q || JSON.stringify(o).toLowerCase().includes(st.q);
const chips = (id, list, on) => `<div class="sub" id="${id}">${list.map(([k,l,n]) => `<button class="chip" data-v="${esc(k)}" aria-pressed="${on(k)}">${esc(l)}${n != null ? ` <small>${n}</small>` : ''}</button>`).join('')}</div>`;

/* "I know this" checker: saved in this browser (localStorage), keyed by data file and entry name. */
const KEY = 'hnu-known';
const known = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
/* Competitions moved from Sports to Festivals keep their ✓ */
for (const id of [...known]) if (['World Toe Wrestling Championship','Yukigassen (competitive snowball fighting)','Tuna tossing','World Nettle Eating Championship','World Worm Charming Championships','Finnish Hobbyhorse Championships'].includes(id.slice(13)) && id.startsWith('human-sports|')) { known.delete(id); known.add('festivals|' + id.slice(13)); localStorage.setItem(KEY, JSON.stringify([...known])); }
const saveKnown = () => localStorage.setItem(KEY, JSON.stringify([...known]));
const kid = (file, e) => file + '|' + e.name;

const srcLabel = u => { try { const h = new URL(u).hostname.replace(/^www\./, ''); return h === 'commons.wikimedia.org' ? 'Wikimedia Commons' : h; } catch { return 'Source'; } };

/* No photo? Use the video's YouTube thumbnail: hq720 (16:9, no bars); if a video has none, hqdefault (4:3 with bars, zoomed past by .lb). */
const ytErr = "if(this.src.includes('hq720')){this.src=this.src.replace('hq720','hqdefault');this.classList.add('lb')}else this.closest('figure,.gpop img')?.remove()";
const ytThumb = e => { const m = !e.img && e.video && (e.video.url || '').match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/); return m ? `https://i.ytimg.com/vi/${m[1]}/hq720.jpg` : ''; };
const imgOf = e => e.img || ytThumb(e);

/* Compact card: photo, name, place and a one-line hook. Click it for the full view. */
const hookOf = e => e.behavior || ((e.what || e.detail || '').match(/^.*?[.!?](\s|$)/) || [e.what || e.detail || ''])[0].trim();
const APPROX = '<span class="approx" title="No real photo of this was found: the picture only illustrates the idea">Illustrative photo</span>';
const credit = e => e.src ? `<a class="cr" href="${esc(e.src)}" target="_blank" rel="noopener">${esc(srcLabel(e.src))}</a>` : e.wiki ? `<a class="cr" href="https://en.wikipedia.org/wiki/${encodeURIComponent(e.wiki.replace(/ /g,'_'))}" target="_blank" rel="noopener">Wikipedia</a>` : '';
/* Size scale for festivals and competitions, by people attending one edition (participants plus spectators). */
const SIZES = [['1','Under 1k',0,'Under 1,000 people'],['2','1k–10k',1e3,'1,000 to 10,000 people'],['3','10k–100k',1e4,'10,000 to 100,000 people'],['4','100k–1M',1e5,'100,000 to a million people'],['5','1M–10M',1e6,'1 to 10 million people'],['6','10M+',1e7,'Over 10 million people']];
const people = n => '~' + (n >= 1e6 ? +(n / 1e6).toPrecision(2) + 'M' : n >= 1e3 ? +(n / 1e3).toPrecision(2) + 'k' : String(+n.toPrecision(2))) + ' people';
const sizeOf = e => e.crowd ? SIZES.reduce((a, z) => e.crowd >= z[2] ? z : a, SIZES[0]) : null;
const sizeBadge = e => { const z = sizeOf(e); if (!z) return ''; const n = SIZES.indexOf(z) + 1;
  return `<span class="szb" title="${esc(e.crowdText || z[3])}"><i class="dots">${SIZES.map((_, j) => `<b${j < n ? ' class="on"' : ''}></b>`).join('')}</i>${esc(people(e.crowd))}</span>`; };
const badges = e => (e.comp || e.crowd) ? `<div class="badges">${e.comp ? '<span class="compb">🏆 Competition</span>' : ''}${sizeBadge(e)}</div>` : '';
function card(e, T, file, score) {
  const t = T && T[e.type];
  const id = kid(file, e), on = known.has(id);
  const meta = [e.where, e.when].filter(Boolean).join(' · ');
  const photo = imgOf(e) ? `<figure class="ph${e.img ? '' : ' yt'}"><img src="${esc(imgOf(e))}" alt="${esc(e.name)}" loading="lazy" decoding="async" onerror="${e.img ? "this.closest('figure').remove()" : ytErr}">${e.video ? '<span class="play" aria-hidden="true">▶</span>' : ''}${e.img && e.approx ? APPROX : ''}</figure>` : '';
  return `<article class="card${on ? ' known' : ''}" data-id="${esc(id)}" tabindex="0" role="button" aria-label="Open ${esc(e.name)}">${photo}<div class="cb"><div class="top">${t ? `<span class="tag solid" style="background:${t.c}">${esc(t.l)}</span>` : '<span></span>'}${score ? `<span class="score" title="Novelty score of its video, out of 100">${score}</span>` : ''}<button class="know" aria-pressed="${on}" aria-label="I know this" title="${on ? 'Known: click to unmark' : 'Mark as known'}">✓</button></div><h3>${esc(e.name)}</h3>${meta ? `<div class="meta">${esc(meta)}</div>` : ''}${badges(e)}<p class="hook">${esc(hookOf(e))}</p>${!imgOf(e) && e.video ? '<span class="vid">▶ video</span>' : ''}</div></article>`;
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
/* Swipe the open card: left for the next item, right for the previous one, down to close (touch or mouse drag).
   A short drag springs back; at the first or last item a sideways drag resists and springs back.
   Down only starts when the card is scrolled to its top, so scrolling the text still works. */
{
  let g = null, swallow = false;
  const box = () => dlg.querySelector('.ibox');
  const navBtn = dir => dlg.querySelector(`.ibar [data-go="${dir}"]:not(:disabled), .ibar [data-wgo="${dir}"]:not(:disabled)`);
  const start = (x, y, t) => {
    if (!dlg.open || t.closest('button, a, input, select, iframe, .gmap') || !t.closest('.ibox')) return;
    g = {x, y, t: performance.now(), ax: null, top: box().scrollTop};
  };
  const move = (x, y, ev) => {
    if (!g) return;
    const dx = x - g.x, dy = y - g.y, b = box();
    if (!g.ax && g.top <= 0 && dy > 0 && ev.cancelable) ev.preventDefault();  /* keep a pull-down from becoming a page scroll */
    if (!g.ax) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) g.ax = 'x';
      else if (dy > 10 && dy > Math.abs(dx) && g.top <= 0) g.ax = 'y';
      else if (Math.abs(dy) > 10) { g = null; return; }
      else return;
      b.style.transition = 'none'; b.classList.add('drag');
    }
    ev.cancelable && ev.preventDefault();
    const edge = g.ax === 'x' && !navBtn(dx < 0 ? 1 : -1);  /* nothing further that way */
    const d = g.ax === 'x' ? (edge ? dx / 4 : dx) : Math.max(0, dy);
    b.style.transform = g.ax === 'x' ? `translateX(${d}px) rotate(${d / 30}deg)` : `translateY(${d}px)`;
    if (g.ax === 'y') dlg.style.setProperty('--fade', Math.max(0, 1 - d / 500));
    g.d = d;
  };
  const end = () => {
    if (!g) return;
    const b = box(), {ax, d = 0, t} = g; g = null;
    if (!ax || !b) return;
    swallow = true; setTimeout(() => swallow = false, 50);
    const v = Math.abs(d) / (performance.now() - t);
    b.style.transition = 'transform .24s ease-out, opacity .24s';
    const far = Math.abs(d) > 90 || (v > .5 && Math.abs(d) > 30), nb = ax === 'x' && navBtn(d < 0 ? 1 : -1);
    if (far && nb) {  /* the card leaves the way it was pushed and the next one slides in from the other side */
      b.style.transform = `translateX(${Math.sign(d) * 110}vw) rotate(${Math.sign(d) * 10}deg)`; b.style.opacity = '0';
      setTimeout(() => { nb.click(); const n = box(); if (!n) return;
        n.style.transition = 'none'; n.style.transform = `translateX(${-Math.sign(d) * 60}vw)`; n.style.opacity = '0'; n.offsetWidth;
        n.style.transition = 'transform .26s ease-out, opacity .26s'; n.style.transform = ''; n.style.opacity = ''; }, 180);
    } else if (far && ax === 'y') {
      b.style.transform = 'translateY(110vh)'; b.style.opacity = '0'; dlg.style.setProperty('--fade', 0);
      setTimeout(() => dlg.close(), 220);
    } else { b.style.transform = ''; dlg.style.removeProperty('--fade'); setTimeout(() => b.classList.remove('drag'), 240); }
  };
  dlg.addEventListener('touchstart', ev => ev.touches.length === 1 && start(ev.touches[0].clientX, ev.touches[0].clientY, ev.target), {passive: true});
  dlg.addEventListener('touchmove', ev => g && move(ev.touches[0].clientX, ev.touches[0].clientY, ev), {passive: false});
  dlg.addEventListener('touchend', end); dlg.addEventListener('touchcancel', end);
  dlg.addEventListener('mousedown', ev => ev.button === 0 && start(ev.clientX, ev.clientY, ev.target));
  addEventListener('mousemove', ev => g && move(ev.clientX, ev.clientY, ev));
  addEventListener('mouseup', end);
  dlg.addEventListener('click', ev => { if (swallow) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  dlg.addEventListener('close', () => { dlg.style.removeProperty('--fade'); });
}
let view = {list: [], i: 0, onKnow: null};
function openItem(list, i, onKnow) {
  view = {list, i, onKnow};
  const {e, file, T, sec} = list[i], t = T && T[e.type], id = kid(file, e), on = known.has(id);
  const v = e.video && embed(e.video), whyLabel = e.behavior ? 'Why' : 'Why it exists';
  const media = v && v.frame ? `<div class="vwrap${v.tall ? ' tall' : ''}"><iframe src="${esc(v.frame)}" title="${esc(e.video.title || e.name)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe></div>`
    : e.img ? `<figure class="ph big"><img src="${esc(e.img)}" alt="${esc(e.name)}">${e.approx ? APPROX : ''}${credit(e)}</figure>` : '';
  const links = [v ? `<a class="chip" href="${esc(v.open)}" target="_blank" rel="noopener">▶ ${v.frame ? 'Open on ' + esc(v.site) : 'Watch on ' + esc(v.site)}${e.video.start ? ` at ${Math.floor(e.video.start/60)}:${String(Math.floor(e.video.start%60)).padStart(2,'0')}` : ''}</a>` : '',
    e.article ? `<a class="chip" href="${esc(e.article.url)}" target="_blank" rel="noopener">Read: ${esc(e.article.title || srcLabel(e.article.url))}</a>` : '',
    e.wiki ? `<a class="chip" href="https://en.wikipedia.org/wiki/${encodeURIComponent(e.wiki.replace(/ /g,'_'))}" target="_blank" rel="noopener">Wikipedia</a>` : ''].join('');
  dlg.innerHTML = `<div class="ibox${v && v.frame && v.tall ? ' tallv' : ''}"><div class="ibar"><i class="grab" aria-hidden="true"></i><button class="nav" data-go="-1" aria-label="Previous" ${i ? '' : 'disabled'}>‹</button><span>${list.length > 1 ? `${i + 1} / ${list.length}` : ''}</span><button class="nav" data-go="1" aria-label="Next" ${i < list.length - 1 ? '' : 'disabled'}>›</button><button class="know" aria-pressed="${on}" aria-label="I know this" title="${on ? 'Known: click to unmark' : 'Mark as known'}">✓</button><button class="nav x" aria-label="Close">×</button></div>
  ${media}<div class="ib">${sec ? `<div class="isec">${esc(sec)}</div>` : ''}${t ? `<span class="tag solid" style="background:${t.c}">${esc(t.l)}</span>` : ''}<h2>${esc(e.name)}</h2>${e.latin ? `<div class="lat">${esc(e.latin)}</div>` : ''}<div class="meta">${esc([e.where, e.when].filter(Boolean).join(' · '))}</div>${badges(e)}${e.crowdText ? `<p class="crowd"><b>Crowd:</b> ${esc(e.crowdText)}</p>` : ''}
  ${e.geo || e.month ? `<div class="glance">${e.geo ? `<div class="mini" data-geo="${e.geo.join(',')}"></div>` : ''}${e.month ? yearBar(e) : ''}</div>` : ''}
  ${e.behavior ? `<p class="hook">${esc(e.behavior)}</p>` : ''}${e.detail || e.what ? `<p>${esc(e.detail || e.what)}</p>` : ''}${e.origin ? `<p class="why"><b>How it began:</b> ${esc(e.origin)}</p>` : ''}${e.why ? `<p class="why"><b>${esc(whyLabel)}:</b> ${esc(e.why)}</p>` : ''}${e.cause ? `<p class="why"><b>Cause:</b> ${esc(e.cause)}</p>` : ''}${e.folklore ? `<p class="why"><b>Folklore:</b> ${esc(e.folklore)}</p>` : ''}
  ${(e.tags||[]).length ? `<div>${e.tags.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : ''}${links ? `<div class="links">${links}</div>` : ''}${v && v.frame && e.img ? '' : ''}</div></div>`;
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('.ibox').scrollTop = 0;
  const mini = dlg.querySelector('.mini'); if (mini) miniMap(mini, e.geo);
}

/* The year at a glance: twelve months, the festival's days marked, today as a tick. Days come from "when"
   ("15 to 19 Mar", "Around 5 Dec"); with no day the whole month is shaded. */
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function yearBar(e) {
  const doy = (m, d) => (Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5;
  const dim = m => new Date(Date.UTC(2026, m, 0)).getUTCDate();
  const r = (e.when || '').match(/\b(\d{1,2})(?:\s*(?:to|-|and)\s*(\d{1,2}))?\s+([A-Z][a-z]{2})/);
  const m = e.month;
  let a, b, exact = false;
  if (r && MON.indexOf(r[3]) + 1 === e.month) { a = doy(m, +r[1]); b = doy(m, +(r[2] || r[1])) + 1; exact = true; }
  else { a = doy(m, 1); b = doy(m, dim(m)) + 1; }
  const pc = x => (100 * x / 365).toFixed(2) + '%', now = new Date(), today = doy(now.getMonth() + 1, now.getDate());
  return `<div class="year" title="${esc(e.when || MON[m - 1])}"><div class="yr">${MON.map((x, i) => `<span${i + 1 === m ? ' class="on"' : ''}>${x[0]}</span>`).join('')}
    <i class="ymark${exact ? '' : ' soft'}" style="left:${pc(a)};width:max(6px,${pc(b - a)})"></i><i class="ynow" style="left:${pc(today)}" title="Today"></i></div></div>`;
}

/* A small map cropped to the region round the pin, with the country it falls in filled and named.
   Country shapes: world-atlas 110m (TopoJSON, jsDelivr), decoded by topojson-client; Mercator done here. */
const BOXES = [['Europe',-25,34,42,71],['Africa',-19,-36,53,38],['Middle East',25,12,63,43],['South Asia',60,5,98,37],['East Asia',95,18,147,54],
  ['Southeast Asia',92,-11,142,24],['Central and North Asia',45,35,180,78],['North America',-170,7,-50,72],['Central America and the Caribbean',-118,6,-58,33],
  ['South America',-83,-56,-33,13],['Oceania',110,-48,180,-5],['Antarctica',-180,-85,180,-60],['Pacific',-180,-45,-120,30]]
  .map(([n, x0, y0, x1, y1]) => ({n, x0, y0, x1, y1, area: (x1 - x0) * (y1 - y0)})).sort((a, b) => a.area - b.area);
let worldP;
const world = () => worldP ??= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js';
  s.onload = () => fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json').then(r => r.json()).then(t => ok(topojson.feature(t, t.objects.countries).features)).catch(no);
  s.onerror = no; document.head.appendChild(s);
});
const merc = ([lon, lat]) => [lon, 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, lat)) * Math.PI / 360))];
const inRing = ([x, y], ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j];
  if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const polys = f => f.geometry ? (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) : [];
const wraps = r => { let lo = 180, hi = -180; for (const [x] of r) { if (x < lo) lo = x; if (x > hi) hi = x; } return hi - lo > 180; };  /* rings across the date line break the ray test */
const inCountry = (pt, f) => polys(f).some(p => !wraps(p[0]) && inRing(pt, p[0]) && !p.slice(1).some(h => inRing(pt, h)));
async function miniMap(el, [lat, lng]) {
  let F; try { F = await world(); } catch { el.remove(); return; }
  if (!el.isConnected) return;
  const pt = [lng, lat];
  const box = BOXES.find(b => lng >= b.x0 && lng <= b.x1 && lat >= b.y0 && lat <= b.y1) || {n: 'World', x0: -180, y0: -60, x1: 180, y1: 80};
  /* several shapes can claim the point (Russia's ring crosses the date line and "contains" its neighbours): take the smallest */
  const bbox = f => { const c = polys(f).flatMap(p => p[0]); const xs = c.map(v => v[0]), ys = c.map(v => v[1]); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)); };
  let home = F.filter(f => inCountry(pt, f)).sort((a, b) => bbox(a) - bbox(b))[0];
  if (!home) {  /* a coast or an island too small for the 110m shapes: take the nearest country within ~4 degrees */
    let best = 16; for (const f of F) for (const p of polys(f)) for (const [x, y] of p[0]) { const d = (x - lng) ** 2 + (y - lat) ** 2; if (d < best) { best = d; home = f; } }
  }
  /* a short, wide strip round the country: its height fits the country (padded), its width shows the neighbours.
     Drawn at the element's own pixel size, so the labels read at body-text size. */
  const W = Math.round(el.clientWidth) || 600, H = Math.round(el.clientHeight) || 110;
  const part = home && (polys(home).find(p => inRing(pt, p[0])) || [...polys(home)].sort((a, b) => b[0].length - a[0].length)[0]);
  let y0 = lat - 4, y1 = lat + 4, x0 = lng - 4, x1 = lng + 4;
  if (part) { const xs = part[0].map(c => c[0]), ys = part[0].map(c => c[1]); x0 = Math.min(...xs); x1 = Math.max(...xs); y0 = Math.min(...ys); y1 = Math.max(...ys); }
  const pad = Math.max(1, (y1 - y0) * 0.12); y0 = Math.max(-80, y0 - pad); y1 = Math.min(82, y1 + pad);
  if (y1 - y0 < 7) { const c = (y0 + y1) / 2; y0 = c - 3.5; y1 = c + 3.5; }  /* tiny countries: keep some surroundings */
  const [ax, ay] = merc([x0, y0]), [bx, by] = merc([x1, y1]), [mx, my] = merc(pt);
  const k = Math.min(H / (by - ay), W / ((bx - ax) * 1.15)), cx = (ax + bx) / 2, cy = (ay + by) / 2;
  const m = 34, sx = W / 2 + k * (mx - cx), sy = H / 2 - k * (my - cy);
  const dx = sx < m ? m - sx : sx > W - m ? W - m - sx : 0, dy = sy < 14 ? 14 - sy : sy > H - 14 ? H - 14 - sy : 0;
  const P = c => { const [x, y] = merc(c); return [W / 2 + k * (x - cx) + dx, H / 2 - k * (y - cy) + dy]; };
  const path = f => polys(f).map(p => p.map(r => 'M' + r.map(c => P(c).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join('')).join('');
  const vis = f => polys(f).some(p => p[0].some(c => { const [x, y] = P(c); return x > -200 && x < W + 200 && y > -200 && y < H + 200; }));
  const [px, py] = P(pt);
  let lab = '';
  if (home) {  /* name the country beside the pin, flipped to stay inside the frame */
    const name = home.properties.name, right = px < W * 0.62;
    lab = `<text x="${(right ? px + 12 : px - 12).toFixed(1)}" y="${(py + 5).toFixed(1)}" text-anchor="${right ? 'start' : 'end'}" class="mlab">${esc(name)}</text>`;
  }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc((home ? home.properties.name + ', ' : '') + box.n)}">
    <rect width="${W}" height="${H}" class="msea"/>${F.filter(vis).map(f => `<path d="${path(f)}" class="${f === home ? 'mhome' : 'mland'}"/>`).join('')}
    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="9" class="mhalo"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" class="mpin"/>${lab}
    <text x="8" y="${H - 7}" class="mreg">${esc(box.n)}</text></svg>`;
}
dlg.addEventListener('click', ev => {
  if (dlg._wi != null) { if (ev.target.closest('.x')) dlg.close(); return; }  /* the watch list handles its own dialog */
  const g = ev.target.closest('[data-go]'); if (g) return openItem(view.list, view.i + +g.dataset.go, view.onKnow);
  if (ev.target.closest('.x')) return dlg.close();
  const k = ev.target.closest('.know'); if (!k) return;
  const {e, file} = view.list[view.i], id = kid(file, e), on = !known.has(id);
  on ? known.add(id) : known.delete(id); saveKnown();
  k.setAttribute('aria-pressed', on); k.title = on ? 'Known: click to unmark' : 'Mark as known';
  view.onKnow?.(id, on);
});
dlg.addEventListener('keydown', ev => { if (dlg._wi != null) { if (ev.key === 'ArrowRight') dlg._play(dlg._wi + 1); if (ev.key === 'ArrowLeft' && dlg._wi) dlg._play(dlg._wi - 1); return; } if (ev.key === 'ArrowRight' && view.i < view.list.length - 1) openItem(view.list, view.i + 1, view.onKnow); if (ev.key === 'ArrowLeft' && view.i) openItem(view.list, view.i - 1, view.onKnow); });

/* Show: all, unknown (not yet marked ✓) or known. Sort: the curated order with unknown first, the strangest
   (novelty score of the item's video in the watch list), newest added (data/added.json, from git history),
   A to Z, or festivals coming up next by month. */
const KF = [['all','All'],['todo','Unknown'],['known','Known']];
const SORTS = [['suggested','Suggested'],['novelty','Novelty'],['new','Added'],['az','Name'],['month','Coming up'],['crowd','Size']];
/* Sorts with a direction: the arrow flips them. st.up false = the natural way (highest novelty, newest, A first). */
const DIRS = {crowd: ['Largest first', 'Smallest first'], novelty: ['High to low', 'Low to high'], new: ['Newest first', 'Oldest first'], az: ['A to Z', 'Z to A']};
const dirBtn = () => DIRS[st.s] ? `<button class="chip dir" id="dir" aria-label="${DIRS[st.s][+st.up]}" title="${DIRS[st.s][+st.up]}: click to flip">${st.up !== (st.s === 'az') ? '↑' : '↓'}</button>` : '';
let scoresMemo;
const scoresP = () => scoresMemo ??= load('watchlist').then(d => { const m = {}; (d?.videos || []).forEach(v => { if (v.item && !(m[v.item] >= v.score)) m[v.item] = v.score; }); return m; });
function sortList(L, file, E, {scores, added}) {
  const pos = new Map(E.map((e, i) => [e, i])), by = f => L.sort((a, b) => f(a, b) || pos.get(a) - pos.get(b));
  const sg = st.up ? -1 : 1;  /* flips the order; items with no score stay last either way */
  if (st.s === 'novelty') return by((a, b) => { const x = scores?.[kid(file, a)], y = scores?.[kid(file, b)];
    return x == null ? (y == null ? 0 : 1) : y == null ? -1 : sg * (y - x); });
  if (st.s === 'new') return by((a, b) => { const x = added?.[kid(file, a)] || '9', y = added?.[kid(file, b)] || '9';
    return sg * (y < x ? -1 : y > x ? 1 : pos.get(b) - pos.get(a)); });
  if (st.s === 'crowd') return by((a, b) => { const x = a.crowd, y = b.crowd; return x == null ? (y == null ? 0 : 1) : y == null ? -1 : sg * (y - x); });
  if (st.s === 'az') return by((a, b) => sg * a.name.localeCompare(b.name));
  if (st.s === 'month') {  /* days until the next time it happens; the day comes from "when" (e.g. "Around 5 Dec"), else mid-month */
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const until = e => { if (!e.month) return 1e4; const d = +((e.when || '').match(/\b(\d{1,2})\s+[A-Z][a-z]{2}/) || [])[1] || 15;
      let t = new Date(now.getFullYear(), e.month - 1, d); if (t < now) t = new Date(now.getFullYear() + 1, e.month - 1, d); return (t - now) / 864e5; };
    return by((a, b) => until(a) - until(b));
  }
  return by((a, b) => known.has(kid(file, a)) - known.has(kid(file, b)));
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
  const onGlobe = E.filter(e => e.geo).length;
  main.innerHTML = head + `<div class="sthead"><h2 class="st">${esc(title)}</h2>${onGlobe ? `<a class="chip globe-link" href="#globe-${scope.k}-${k}">${GLOBE_ICON} See ${onGlobe} on the globe</a>` : ''}</div><p class="intro">${esc(intro)} ${E.length} entries.</p>
  <div class="tools"><input id="q" type="search" placeholder="Search ${esc(label.toLowerCase())}…" aria-label="Search" value="${esc(st.q)}"><span class="count" id="count"></span></div>
  ${filt.length > 1 ? chips('fl', filt, v => st.f === v).replace('class="sub"', 'class="sub scroll"') : ''}
  ${E.some(e => e.crowd || e.comp) ? `<div class="sub scroll" id="szf">${E.some(e => e.comp) ? `<button class="chip" data-c="1" aria-pressed="${!!st.c}">🏆 Competitions <small>${E.filter(e => e.comp).length}</small></button>` : ''}${SIZES.filter(z => E.some(e => sizeOf(e) === z)).map(z => `<button class="chip" data-z="${z[0]}" aria-pressed="${st.z === z[0]}" title="${esc(z[3])}">${esc(z[1])} <small>${E.filter(e => sizeOf(e) === z).length}</small></button>`).join('')}</div>` : ''}
  ${regions.length > 1 ? `<div id="regs"></div>` : ''}
  <div class="prog"><div class="pk"><div class="bar"><i id="pbar"></i></div><span id="ptext"></span></div><div class="sub seg" id="kf" role="group" aria-label="Show">${KF.map(([v,l]) => `<button class="chip" data-v="${v}" aria-pressed="${st.k===v}">${l} <small></small></button>`).join('')}</div>
  <span class="sortw"><label class="sort"><span>Sort</span><select id="sort">${SORTS.filter(([v]) => (v !== 'month' || E.some(e => e.month)) && (v !== 'crowd' || E.some(e => e.crowd))).map(([v,l]) => `<option value="${v}" ${st.s===v?'selected':''}>${l}</option>`).join('')}</select></label><span id="dirw">${dirBtn()}</span></span></div>
  <div class="grid" id="grid"></div>${k === 'disasters' ? '' : patterns(d.patterns, ptitle || 'Patterns behind ' + d.title.toLowerCase())}`;
  let shown = [];
  if ((st.s === 'month' && !E.some(e => e.month)) || (st.s === 'crowd' && !E.some(e => e.crowd))) st.s = 'suggested';
  const extra = {scores: await (st.s === 'novelty' ? scoresP() : null), added: await (st.s === 'new' ? load('added') : null)};
  const draw = () => {
    const L = E.filter(e => (!st.f || (typed ? e.type === st.f : (e.tags||[]).includes(st.f))) && (!st.r || e.region === st.r || UMB[st.r]?.includes(e.region)) && (!st.c || e.comp) && (!st.z || sizeOf(e)?.[0] === st.z) && (st.k === 'all' || (st.k === 'known') === known.has(kid(file, e))) && hit(e));
    document.getElementById('count').textContent = L.length === E.length ? '' : `${L.length} shown`;
    sortList(L, file, E, extra);
    shown = L;
    document.getElementById('grid').innerHTML = L.length ? L.map(e => card(e, typed ? T : null, file, st.s === 'novelty' && extra.scores?.[kid(file, e)])).join('') : `<p class="empty">${st.k === 'all' ? 'Nothing matches.' : `No ${st.k === 'known' ? 'known' : 'unknown'} items here${st.q || st.f || st.r ? ' with these filters' : ''}.`}</p>`;
    prog();
  };
  let resort;
  const prog = () => {
    const n = E.filter(e => known.has(kid(file, e))).length;
    document.getElementById('pbar').style.width = (100 * n / E.length) + '%';
    document.getElementById('ptext').textContent = `${Math.round(100 * n / E.length)}% known`;
    const c = {all: '', todo: E.length - n, known: n};
    document.querySelectorAll('#kf .chip').forEach(b => b.querySelector('small').textContent = c[b.dataset.v]);
  };
  const mark = (id, on) => {
    const c = [...document.querySelectorAll('.card')].find(c => c.dataset.id === id); if (!c) return;
    const b = c.querySelector('.know');
    c.classList.toggle('known', on); b.setAttribute('aria-pressed', on); b.title = on ? 'Known: click to unmark' : 'Mark as known';
    prog();
    if (st.s === 'suggested' || st.k !== 'all') { clearTimeout(resort); resort = setTimeout(() => { if (!dlg.open) draw(); }, 700); }  /* known items sink, or leave a filtered view */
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
  kf.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.k = b.dataset.v; savePref(); kf.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === st.k)); draw(); };
  document.getElementById('sort').onchange = async e => { st.s = e.target.value; st.up = false; savePref();
    document.getElementById('dirw').innerHTML = dirBtn();
    if (st.s === 'novelty') extra.scores = await scoresP(); if (st.s === 'new') extra.added = await load('added'); draw(); };
  document.getElementById('dirw').onclick = e => { if (!e.target.closest('#dir')) return; st.up = !st.up; savePref(); document.getElementById('dirw').innerHTML = dirBtn(); draw(); };
  const fl = document.getElementById('fl');
  if (fl) fl.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.f = st.f === b.dataset.v ? null : b.dataset.v; fl.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === st.f)); draw(); };
  const szf = document.getElementById('szf');
  if (szf) szf.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) st.c = !st.c; else st.z = st.z === b.dataset.z ? null : b.dataset.z;
    szf.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.c ? !!st.c : c.dataset.z === st.z)); draw(); };
  const rg = document.getElementById('regs');
  if (rg) {
    /* Umbrella regions (Asia, Americas) open a second row with their parts */
    const top = [...new Set(regions.map(r => UP[r] || r))].sort((a, b) => RORD.indexOf(a) - RORD.indexOf(b));
    const paint = () => {
      const u = UP[st.r] || st.r, kids = UMB[u] ? UMB[u].filter(r => regions.includes(r)) : [];
      const chip = (v, l, on) => `<button class="chip" data-v="${esc(v)}" aria-pressed="${on}">${esc(l)}</button>`;
      rg.innerHTML = `<div class="sub scroll">${chip('All', 'All regions', !st.r)}${top.map(r => chip(r, UMB[r] ? r + ' ▾' : r, u === r)).join('')}</div>`
        + (kids.length > 1 ? `<div class="sub scroll subreg">${chip(u, 'All of ' + u, st.r === u)}${kids.map(r => chip(r, r, st.r === r)).join('')}</div>` : '');
    };
    paint();
    rg.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; st.r = b.dataset.v === 'All' ? null : b.dataset.v; paint(); draw(); };
  }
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
  const head = `<div class="band">${bandArt(scope)}<div class="ring">${rings(scope.ring)} Scope ${scope.ring} of 3</div><h2>${esc(scope.h)}</h2><p>${esc(scope.p)}</p></div>`;
  subbar.innerHTML = `<nav class="sub subnav wrap" aria-label="${esc(scope.l)} sections">${scope.subs.map(([k,l]) => `<a class="chip" href="#${scope.k}-${k}" aria-current="${k===sub[0]?'page':'false'}">${esc(l)}</a>`).join('')}</nav>`;
  intoView(subbar.querySelector('[aria-current=page]'));
  if (sub[0] === 'patterns') {
    const p = await load('animals-patterns');
    const files = await Promise.all(ANIMAL_FILES.map(k => load('animals-' + k)));
    main.innerHTML = head + patterns(p, 'Patterns across the kingdom') + files.filter(Boolean).map(f => patterns(f.patterns, f.title + ': patterns')).join('');
    return;
  }
  return collection(scope, sub, head);
}

/* Watch list: videos about the strangest things, ranked by novelty score (data/watchlist.json, built by tools/watchlist.py).
   A ✓ marks a video watched; watched ones dim and sink. "New" = about something not yet in the universe: the novelty-hunt queue. */
const WKEY = 'hnu-watched';
const watched = new Set(JSON.parse(localStorage.getItem(WKEY) || '[]'));
const saveWatched = () => localStorage.setItem(WKEY, JSON.stringify([...watched]));
const ytId = u => (u.match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/) || [])[1];
const mmss = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const vid = v => v.url + '#' + (v.start || 0);
const PARTS = [['surprise','Surprise','How hard it is to believe'],['extreme','Extremity','How far at the edge of its kind'],['obscure','Obscurity','How unlikely you have heard of it'],['rare','Rarity','How rare or one-of-a-kind it is']];
const ws = {s: 'all', n: false, w: 'all', q: '', more: 120};
async function watch() {
  const d = await load('watchlist');
  if (!d) return main.innerHTML = '<p class="empty">The watch list is still being gathered.</p>';
  const V = d.videos;
  const SC = [['all','All'],['human','Human'],['living','Living'],['inanimate','Inanimate']];
  main.innerHTML = `<div class="band"><h2>Watch list</h2><p>${esc(d.intro)}</p></div>
  ${chips('wsc', SC.map(([k,l]) => [k, l, k === 'all' ? V.length : V.filter(v => v.scope === k).length]), v => ws.s === v)}
  <div class="tools"><input id="q" type="search" placeholder="Search videos…" aria-label="Search videos" value="${esc(ws.q)}"><button class="chip" id="wnew" aria-pressed="${ws.n}">New to the universe <small>${V.filter(v => !v.item).length}</small></button><span class="count" id="count"></span></div>
  <div class="prog"><div class="bar"><i id="pbar"></i></div><span id="ptext"></span><span class="sub" id="wf" style="margin:0">${[['all','All'],['todo','To watch'],['done','Watched']].map(([v,l]) => `<button class="chip" data-v="${v}" aria-pressed="${ws.w===v}">${l}</button>`).join('')}</span></div>
  <ol class="wl" id="wl"></ol><div class="wmore" id="wmore"></div>`;
  let shown = [];
  const prog = () => { const n = V.filter(v => watched.has(vid(v))).length; document.getElementById('pbar').style.width = (100*n/V.length) + '%'; document.getElementById('ptext').textContent = `You have watched ${n} of ${V.length}`; };
  const row = v => {
    const id = ytId(v.url), on = watched.has(vid(v)), short = /shorts\//.test(v.url);
    const th = id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : '';
    const meta = [v.channel, v.mins ? (v.mins < 1 ? Math.round(v.mins*60) + ' s' : Math.round(v.mins) + ' min') : '', short ? 'Short' : '', v.start ? 'from ' + mmss(v.start) : ''].filter(Boolean).join(' · ');
    return `<li class="wv${on ? ' known' : ''}" data-id="${esc(vid(v))}" tabindex="0" role="button" aria-label="Play ${esc(v.title)}"><span class="rk">${v.rank}</span>
      <span class="wth">${th ? `<img src="${th}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span class="play" aria-hidden="true">▶</span></span>
      <span class="wb"><span class="wsub">${esc(v.subject)}${v.item ? '' : ' <span class="newb">New</span>'}</span><span class="wt">${esc(v.title)}</span><span class="meta">${esc(meta)}</span><span class="hook">${esc(v.why)}</span></span>
      <span class="wsc" title="Novelty score out of 100"><b>${v.score}</b><small>novelty</small></span><button class="know" aria-pressed="${on}" aria-label="Watched" title="${on ? 'Watched: click to unmark' : 'Mark as watched'}">✓</button></li>`;
  };
  const draw = () => {
    const L = V.filter(v => (ws.s === 'all' || v.scope === ws.s) && (!ws.n || !v.item) && (ws.w === 'all' || (ws.w === 'done') === watched.has(vid(v))) && (!ws.q || JSON.stringify(v).toLowerCase().includes(ws.q)));
    L.sort((a, b) => watched.has(vid(a)) - watched.has(vid(b)) || a.rank - b.rank);
    shown = L;
    document.getElementById('count').textContent = L.length === V.length ? '' : `${L.length} shown`;
    document.getElementById('wl').innerHTML = L.length ? L.slice(0, ws.more).map(row).join('') : '<p class="empty">Nothing matches.</p>';
    document.getElementById('wmore').innerHTML = L.length > ws.more ? `<button class="chip" id="wm">Show ${Math.min(120, L.length - ws.more)} more</button>` : '';
    prog();
  };
  const toggle = (key, on) => { on ? watched.add(key) : watched.delete(key); saveWatched(); };
  const play = i => {
    const v = shown[i]; if (!v) return;
    const m = embed(v), on = watched.has(vid(v));
    const bars = PARTS.map(([k, l, h]) => `<div class="wp" title="${esc(h)}"><span>${l}</span><span class="bar"><i style="width:${(v.parts?.[k] || 0) * 4}%"></i></span><b>${v.parts?.[k] ?? '–'}/25</b></div>`).join('');
    const raters = Object.entries(v.raters || {}).map(([r, n]) => `${r === 'codex' ? 'ChatGPT' : r === 'gemini' ? 'Gemini' : r} ${n}`).join(' · ');
    const link = v.item ? `<a class="chip" href="#${esc(v.sec)}" data-focus="${esc(v.item)}">In the universe: ${esc(v.item.split('|')[1])}</a>` : '<span class="chip newc">Not in the universe yet</span>';
    dlg.innerHTML = `<div class="ibox${m.frame && m.tall ? ' tallv' : ''}"><div class="ibar"><i class="grab" aria-hidden="true"></i><button class="nav" data-wgo="-1" aria-label="Previous" ${i ? '' : 'disabled'}>‹</button><span>#${v.rank} · ${i + 1} / ${shown.length}</span><button class="nav" data-wgo="1" aria-label="Next" ${i < shown.length - 1 ? '' : 'disabled'}>›</button><button class="know" data-w aria-pressed="${on}" aria-label="Watched" title="${on ? 'Watched: click to unmark' : 'Mark as watched'}">✓</button><button class="nav x" aria-label="Close">×</button></div>
    ${m.frame ? `<div class="vwrap${m.tall ? ' tall' : ''}"><iframe src="${esc(m.frame)}" title="${esc(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>` : ''}
    <div class="ib"><div class="isec">${esc(v.topic || '')}</div><h2>${esc(v.subject)}</h2><div class="meta">${esc(v.title)} · ${esc(v.channel || '')}</div><p class="hook">${esc(v.why)}</p>
    <div class="wscore"><div class="wbig"><b>${v.score}</b><small>novelty / 100</small></div><div class="wparts">${bars}${raters ? `<div class="meta">Scored by ${esc(raters)}</div>` : ''}</div></div>
    <div class="links"><a class="chip" href="${esc(m.open)}" target="_blank" rel="noopener">▶ Open on ${esc(m.site)}${v.start ? ' at ' + mmss(v.start) : ''}</a>${link}</div></div></div>`;
    dlg._wi = i; dlg._play = play;
    if (!dlg.open) dlg.showModal();
    dlg.querySelector('.ibox').scrollTop = 0;
  };
  dlg.onclick = ev => {
    if (dlg._wi == null) return;
    const g = ev.target.closest('[data-wgo]'); if (g) return play(dlg._wi + +g.dataset.wgo);
    const a = ev.target.closest('[data-focus]'); if (a) { focusId = a.dataset.focus; dlg.close(); return; }
    const k = ev.target.closest('[data-w]'); if (!k) return;
    const key = vid(shown[dlg._wi]), on = !watched.has(key); toggle(key, on);
    k.setAttribute('aria-pressed', on); k.title = on ? 'Watched: click to unmark' : 'Mark as watched';
  };
  onDlgClose = () => { dlg._wi = null; if (document.getElementById('wl')) draw(); };
  const wl = document.getElementById('wl');
  const openRow = r => play(shown.findIndex(v => vid(v) === r.dataset.id));
  wl.onclick = ev => {
    const r = ev.target.closest('.wv'); if (!r) return;
    const b = ev.target.closest('.know'); if (!b) return openRow(r);
    const on = !watched.has(r.dataset.id); toggle(r.dataset.id, on);
    r.classList.toggle('known', on); b.setAttribute('aria-pressed', on); prog();
    clearTimeout(wl._t); wl._t = setTimeout(draw, 700);
  };
  wl.onkeydown = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList.contains('wv')) { ev.preventDefault(); openRow(ev.target); } };
  document.getElementById('wmore').onclick = ev => { if (ev.target.closest('#wm')) { ws.more += 120; draw(); } };
  document.getElementById('wsc').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; ws.s = b.dataset.v; ws.more = 120; document.querySelectorAll('#wsc .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === ws.s)); draw(); };
  document.getElementById('wnew').onclick = e => { ws.n = !ws.n; e.currentTarget.setAttribute('aria-pressed', ws.n); ws.more = 120; draw(); };
  document.getElementById('wf').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; ws.w = b.dataset.v; document.querySelectorAll('#wf .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === ws.w)); draw(); };
  const q = document.getElementById('q'); q.addEventListener('input', () => { ws.q = q.value.trim().toLowerCase(); ws.more = 120; draw(); });
  draw();
}

async function next() {
  const d = await load('next');
  if (!d) return main.innerHTML = '<p class="empty">Could not load.</p>';
  main.innerHTML = `<div class="band">${bandArt(SCOPES.find(s => s.k === 'next'))}<h2>What's next</h2><p>${esc(d.intro)}</p></div>
  <div class="dom">${d.entries.map(e => `<article class="card dcard">${e.scope ? `<span class="tag">${esc(e.scope)}</span>` : ''}<h3>${esc(e.name)}</h3><p class="why">${esc(e.why)}</p><ul>${e.examples.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}</div>`;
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
  <span class="sub" style="margin:0"><button class="chip" id="gtodo" aria-pressed="false">Unknown only</button><button class="chip" id="gstyle">${gstyle === 'sat' ? 'Map view' : 'Satellite view'}</button></span></div>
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
    const html = `<div class="gpop">${imgOf(e) ? `<img src="${esc(imgOf(e))}" alt="" onerror="this.remove()">` : ''}<div class="gpb"><span class="tag solid" style="background:${p.sec.scope.acc}">${esc(p.sec.scope.l)} · ${esc(p.sec.l)}</span>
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
  st.q = ''; st.f = null; st.r = null; st.z = null; st.c = false;
  if (!scope.subs) subbar.innerHTML = '';
  intoView(tabs.find(a => a.dataset.tab === scope.k));
  document.body.classList.toggle('on-globe', scope.k === 'globe');
  onDlgClose = null; dlg._wi = null; dlg.onclick = null;
  if (scope.k === 'next') next(); else if (scope.k === 'watch') watch(); else if (scope.k === 'globe') globe(rest.join('-')); else scopePage(scope, rest.join('-'));
}
window.addEventListener('hashchange', () => {
  if (gmap && !location.hash.startsWith('#globe')) { gmap.remove(); gmap = null; }
  const top = document.querySelector('.hd').offsetHeight;
  if (!focusId && scrollY > top) scrollTo(0, top);  /* a new page starts at its top, not where the last one was scrolled */
  route();
});
route();
}
