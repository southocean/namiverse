"""Merge festival and competition hunts into data/festivals.json.

Inputs (tools/fest/):
- <lane>.json or <lane>.raw: arrays of new items from AI web search (see the brief shape: name, where, region, when, month,
  type, comp, crowd, crowdText, what, origin, wiki, geo, video, img, src);
- crowd.json: {name: {crowd, crowdText, comp}} for entries already in festivals.json (and moved competitions).
Also moves event-like championships from human-sports.json into festivals (they get the competition badge).

Every new item is checked: duplicates (by name, against the whole site) are dropped; YouTube videos must pass oEmbed;
the photo comes from its Wikipedia article, else the hunt's image if it loads as an image, else a Commons search.
An item with neither a working video nor a photo is dropped and listed.
Usage: python tools/fest.py   (writes tools/fest-report.tsv)
"""
import json, glob, os, re, sys, urllib.request, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(__file__))
from media import check_video
import photos

REGIONS = {'Europe', 'Africa', 'East Asia', 'Southeast Asia', 'South & West Asia', 'North America', 'Central America & Caribbean',
           'South America', 'Oceania', 'Antarctica'}
TYPES = {'vow', 'story', 'accident', 'season', 'chaos', 'invented', 'dead'}
MOVE = ['World Toe Wrestling Championship', 'Yukigassen (competitive snowball fighting)', 'Tuna tossing',
        'World Nettle Eating Championship', 'World Worm Charming Championships', 'Finnish Hobbyhorse Championships']
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36', 'Accept': 'image/*'}


def norm(n):
    return re.sub(r'[^a-z0-9]', '', re.sub(r'\(.*?\)', '', n.lower().replace('&', 'and')).replace('the ', ''))


def parse(p):
    t = open(p, encoding='utf-8').read()
    t = t[t.find('['):t.rfind(']') + 1]
    try:
        a = json.loads(t)
        return a if isinstance(a, list) else []
    except Exception as x:
        print('skip', p, x)
        return []


def is_image(u):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=20)
        return r.headers.get('Content-Type', '').startswith('image') and len(r.read(5000)) > 2000
    except Exception:
        return False


def finish(e):
    """Check the video, find a photo. Returns (entry or None, status)."""
    v = e.get('video')
    if v and v.get('url'):
        v, st = check_video(dict(v, start=int(v.get('start') or 0)))
        e['video'] = v
    if not e.get('video'): e.pop('video', None)
    img, src = None, None
    if e.get('wiki'):
        t, img = photos.by_title(e['wiki'])
        if t: e['wiki'] = t
        else: e.pop('wiki', None)
    if not img and e.get('img') and is_image(e['img']):
        img, src = e['img'], e.get('src') or e['img']
    if not img:
        img, src = photos.commons(re.sub(r'\(.*?\)', '', e['name']).strip() + ' ' + e['where'].split(',')[0])
        src = src if img else None
    e.pop('img', None); e.pop('src', None)
    if img:
        e['img'] = img
        if src: e['src'] = src
    if not e.get('img') and not e.get('video'):
        return None, 'no media'
    return e, 'ok'


def main():
    fp = 'data/festivals.json'
    d = json.load(open(fp, encoding='utf-8'))
    E = d['entries']
    # move event-like championships from sports
    sp = json.load(open('data/human-sports.json', encoding='utf-8'))
    moved = [e for e in sp['entries'] if e['name'] in MOVE]
    if moved:
        sp['entries'] = [e for e in sp['entries'] if e['name'] not in MOVE]
        json.dump(sp, open('data/human-sports.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
        for e in moved:
            e['type'] = e.get('type') if e.get('type') in TYPES else 'invented'; e['comp'] = True
            if 'what' not in e: e['what'] = e.pop('detail', '') or e.get('behavior', '')
        E += moved
        print('moved from sports:', [e['name'] for e in moved])
    # crowd sizes for existing entries
    cp = 'tools/fest/crowd.json'
    if os.path.exists(cp):
        cr = json.load(open(cp, encoding='utf-8'))
        for e in E:
            c = cr.get(e['name'])
            if not c: continue
            if isinstance(c.get('crowd'), (int, float)) and c['crowd'] > 0: e['crowd'] = int(c['crowd'])
            if c.get('crowdText'): e['crowdText'] = c['crowdText']
            if c.get('comp'): e['comp'] = True
    # new items
    seen = set()
    for p in glob.glob('data/*.json'):
        x = json.load(open(p, encoding='utf-8'))
        if isinstance(x, dict):
            seen |= {norm(e['name']) for e in x.get('entries', []) if isinstance(e, dict) and e.get('name')}
    seen |= {norm(e['name']) for e in E}
    cand = []
    for p in sorted(glob.glob('tools/fest/*.json') + glob.glob('tools/fest/*.raw')):
        if p.endswith('crowd.json'): continue
        for e in parse(p):
            if not isinstance(e, dict) or not e.get('name') or not e.get('what'): continue
            k = norm(e['name'])
            if k in seen: continue
            seen.add(k)
            if e.get('region') not in REGIONS or e.get('type') not in TYPES: continue
            g = e.get('geo')
            if not (isinstance(g, list) and len(g) == 2 and all(isinstance(x, (int, float)) for x in g)): e.pop('geo', None)
            if not isinstance(e.get('month'), int) or not 1 <= e['month'] <= 12: e.pop('month', None)
            if not (isinstance(e.get('crowd'), (int, float)) and e['crowd'] > 0): e.pop('crowd', None)
            else: e['crowd'] = int(e['crowd'])
            e['comp'] = bool(e.get('comp'))
            if not e['comp']: e.pop('comp')
            for f in ('crowdText', 'wiki', 'origin'):
                if not e.get(f): e.pop(f, None)
            e['lane'] = os.path.basename(p).split('.')[0]
            cand.append(e)
    print('new candidates', len(cand))
    with cf.ThreadPoolExecutor(4) as ex:
        res = list(ex.map(finish, cand))
    rep, added = [], []
    order = ['name', 'where', 'region', 'when', 'month', 'type', 'comp', 'crowd', 'crowdText', 'what', 'origin', 'wiki', 'geo', 'img', 'src', 'video']
    for c, (e, stt) in zip(cand, res):
        rep.append('\t'.join([c['lane'], c['name'], stt, 'video' if e and e.get('video') else '', 'img' if e and e.get('img') else '']))
        if e:
            e.pop('lane', None)
            added.append({k: e[k] for k in order if k in e} | {k: v for k, v in e.items() if k not in order})
    E += added
    d['entries'] = E
    json.dump(d, open(fp, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    open('tools/fest-report.tsv', 'w', encoding='utf-8', newline='\n').write('lane\tname\tstatus\tvideo\timg\n' + '\n'.join(rep))
    print(f'added {len(added)}; dropped {len(cand) - len(added)} without media; festivals now {len(E)}; '
          f'with video {sum(1 for e in E if e.get("video"))}, with crowd {sum(1 for e in E if e.get("crowd"))}, competitions {sum(1 for e in E if e.get("comp"))}')


if __name__ == '__main__' and not sys.argv[1:]:
    main()


def videos():
    """python tools/fest.py videos: apply tools/fest/*.vid ({name: {url,start,title} | null, "name#img": {img, src}}) to
    festivals without a video, and bring back items in tools/fest/_dropped.json that now have media."""
    found, imgs = {}, {}
    for p in glob.glob('tools/fest/*.vid'):
        t = open(p, encoding='utf-8').read()
        t = t[t.find('{'):t.rfind('}') + 1]
        try: m = json.loads(t)
        except Exception as x: print('skip', p, x); continue
        for k, v in m.items():
            if k.endswith('#img') and isinstance(v, dict) and v.get('img'): imgs[k[:-4]] = v
            elif isinstance(v, dict) and v.get('url'): found[k] = v
    fp = 'data/festivals.json'
    d = json.load(open(fp, encoding='utf-8'))
    E = d['entries']
    todo = [e for e in E if not e.get('video') and e['name'] in found]

    def chk(e):
        v, st = check_video(dict(found[e['name']], start=int(found[e['name']].get('start') or 0)))
        return v
    with cf.ThreadPoolExecutor(4) as ex:
        res = list(ex.map(chk, todo))
    n = 0
    for e, v in zip(todo, res):
        if v: e['video'] = v; n += 1
    back = []
    for e in json.load(open('tools/fest/_dropped.json', encoding='utf-8')):
        if e['name'] in found: e['video'] = found[e['name']]
        if e['name'] in imgs: e['img'], e['src'] = imgs[e['name']]['img'], imgs[e['name']].get('src')
        if e.get('video') or e.get('img'): back.append(e)
    names = {norm(e['name']) for e in E}
    back = [e for e in back if norm(e['name']) not in names]
    for e in back:
        e['comp'] = bool(e.get('comp'))
        if not e['comp']: e.pop('comp')
        if not (isinstance(e.get('crowd'), (int, float)) and e['crowd'] > 0): e.pop('crowd', None)
        else: e['crowd'] = int(e['crowd'])
    with cf.ThreadPoolExecutor(4) as ex:
        res2 = list(ex.map(finish, back))
    order = ['name', 'where', 'region', 'when', 'month', 'type', 'comp', 'crowd', 'crowdText', 'what', 'origin', 'wiki', 'geo', 'img', 'src', 'video']
    added = [{k: e[k] for k in order if k in e} for e, st in res2 if e]
    E += added
    json.dump(d, open(fp, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print(f'videos added to {n} of {len(todo)} found; brought back {len(added)} of {len(back)} dropped; festivals now {len(E)}, '
          f'with video {sum(1 for e in E if e.get("video"))}, with neither {sum(1 for e in E if not e.get("video") and not e.get("img"))}')


if __name__ == '__main__' and sys.argv[1:] == ['videos']:
    videos()
