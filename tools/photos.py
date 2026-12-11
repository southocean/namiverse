"""Give every entry a photo: match it to an English Wikipedia article and take that article's lead image.

Usage: python tools/photos.py [data/file.json ...]   (default: every data file with entries)
- An entry that already has `wiki` (an article title) is looked up by that title; fix a wrong match by
  editing `wiki` and deleting `img`, then rerun.
- Otherwise it searches Wikipedia for the Latin name (living things) or the entry name, and stores
  `wiki` (the matched title) and `img` (a 640px thumbnail on upload.wikimedia.org).
- `--apply`: first read tools/wiki-titles/*.json ({file: {name: {wiki, commons}}}, reviewed titles):
  a changed `wiki` replaces the old match; entries still without a photo then try a Wikimedia Commons
  search with the `commons` phrase and store `src` (the Commons file page) for the credit link.
- `approx: true` marks a stand-in photo that only illustrates the idea (no real photo found); the site labels it.
- `noimg: true` marks an entry whose found photo was judged wrong; it is skipped until you remove the flag.
- Writes tools/photo-matches.tsv (file, name, matched title, has image) for review, over all data files.
"""
import json, re, sys, glob, urllib.request, urllib.parse, concurrent.futures as cf, time

UA = {'User-Agent': 'Namiverse/1.0 (personal reference site; static data build)'}
SKIP = {'next.json', 'animals-patterns.json'}


def api(params, tries=6, host='en.wikipedia.org'):
    q = urllib.parse.urlencode({**params, 'format': 'json', 'formatversion': 2, 'redirects': 1})
    for i in range(tries):
        try:
            req = urllib.request.Request(f'https://{host}/w/api.php?' + q, headers=UA)
            return json.load(urllib.request.urlopen(req, timeout=30))
        except Exception:
            time.sleep(3 * (i + 1))
    return {}


def clean_img(u):
    return u.split('?')[0] if u else None


def by_title(title):
    r = api({'action': 'query', 'titles': title, 'prop': 'pageimages', 'piprop': 'thumbnail', 'pithumbsize': 640})
    pages = r.get('query', {}).get('pages', [])
    p = pages[0] if pages else {}
    if p.get('missing'):
        return None, None
    return p.get('title'), clean_img(p.get('thumbnail', {}).get('source'))


def search(q):
    r = api({'action': 'query', 'generator': 'search', 'gsrsearch': q, 'gsrlimit': 3, 'gsrnamespace': 0,
             'prop': 'pageimages', 'piprop': 'thumbnail', 'pithumbsize': 640})
    pages = sorted(r.get('query', {}).get('pages', []), key=lambda p: p.get('index', 9))
    if not pages:
        return None, None
    top = pages[0]
    return top['title'], clean_img(top.get('thumbnail', {}).get('source'))


def commons(q):
    r = api({'action': 'query', 'generator': 'search', 'gsrsearch': q + ' filetype:bitmap', 'gsrlimit': 1, 'gsrnamespace': 6,
             'prop': 'imageinfo', 'iiprop': 'url', 'iiurlwidth': 640}, host='commons.wikimedia.org')
    pages = r.get('query', {}).get('pages', [])
    if not pages or not pages[0].get('imageinfo'):
        return None, None
    ii = pages[0]['imageinfo'][0]
    return clean_img(ii.get('thumburl')), ii.get('descriptionurl')


def queries(e):
    lat = e.get('latin') or ''
    out = []
    if lat and not lat.lower().startswith(('not ', 'various', 'many', 'several')):
        out.append(re.sub(r'\(.*?\)', '', lat).strip())
    name = e['name']
    out += [name, re.sub(r'\(.*?\)', '', name).strip()]
    m = re.search(r'\((.*?)\)', name)
    if m:
        out.append(m.group(1))
    return [q for i, q in enumerate(out) if q and q not in out[:i]]


def resolve(e):
    if e.get('wiki'):
        t, img = by_title(e['wiki'])
        return t or e['wiki'], img
    first = (None, None)
    for q in queries(e):
        t, img = search(q)
        if t and img:
            return t, img
        if t and not first[0]:
            first = (t, None)
    return first


def load_titles():
    out = {}
    for f in glob.glob('tools/wiki-titles/*.json'):
        for df, m in json.load(open(f, encoding='utf-8')).items():
            out.setdefault(df.replace('\\', '/').split('/')[-1], {}).update(m)
    return out


def main(files, apply=False):
    titles = load_titles() if apply else {}
    for f in files:
        d = json.load(open(f, encoding='utf-8'))
        m = titles.get(f.replace('\\', '/').split('/')[-1], {})
        for e in d.get('entries', []):
            t = (m.get(e['name']) or {}).get('wiki')
            if e['name'] in m and not t:  # reviewed: no article covers it, so skip search and use Commons
                e['_nowiki'] = True
                for k in ('wiki', 'img', 'src'):
                    e.pop(k, None)
            elif t and t != e.get('wiki'):
                e['wiki'] = t
                e.pop('img', None); e.pop('src', None)
        todo = [e for e in d.get('entries', []) if not e.get('img') and not e.get('_nowiki') and not e.get('noimg')]
        with cf.ThreadPoolExecutor(2) as ex:
            for e, (t, img) in zip(todo, ex.map(resolve, todo)):
                if t:
                    e['wiki'] = t
                if img:
                    e['img'] = img
            todo = [e for e in d.get('entries', []) if not e.get('img') and not e.get('noimg') and (m.get(e['name']) or {}).get('commons')]
            for e, (img, src) in zip(todo, ex.map(lambda e: commons(m[e['name']]['commons']), todo)):
                if img:
                    e['img'], e['src'] = img, src
        for e in d.get('entries', []):
            e.pop('_nowiki', None)
        json.dump(d, open(f, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
        with open(f, 'a', encoding='utf-8', newline='\n') as o:
            o.write('\n')
        E = d.get('entries', [])
        print(f"{f}: {sum(1 for e in E if e.get('img'))}/{len(E)} with photo", flush=True)
    rows = []
    for f in all_files():
        for e in json.load(open(f, encoding='utf-8')).get('entries', []):
            rows.append((f.replace('\\', '/').split('/')[-1], e['name'], e.get('where', ''), e.get('wiki', ''), 'commons' if e.get('src') else ('y' if e.get('img') else '')))
    with open('tools/photo-matches.tsv', 'w', encoding='utf-8', newline='\n') as o:
        o.write('file\tname\twhere\twiki\timg\n' + ''.join('\t'.join(r) + '\n' for r in rows))


def all_files():
    return [f for f in sorted(glob.glob('data/*.json')) if f.replace('\\', '/').split('/')[-1] not in SKIP]


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--apply']
    main(args or all_files(), apply='--apply' in sys.argv)
