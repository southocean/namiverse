"""Attach a video and an article to each entry: merge tools/media/*.json into data/*.json after checking every link.

Usage: python tools/media.py
tools/media/*.json shape: {file: {name: {"video": {url, start, kind, title} | null, "article": {url, title} | null}}}
- YouTube links are checked with YouTube's oEmbed endpoint (a removed, private or invented video fails), and the
  real video title replaces the suggested one.
- Other links must answer without a 404/410 or a connection error (sites that block robots with 401/403/429 are kept).
- Writes tools/media-report.tsv (file, name, kind, verified title, status) for review.
"""
import json, glob, re, urllib.request, urllib.parse, urllib.error, concurrent.futures as cf

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) HuyenNamUniverse/1.0 link check'}
YT = re.compile(r'(?:youtube\.com/(?:watch\?.*v=|shorts/|embed/|live/)|youtu\.be/)([\w-]{11})')


def get(url, timeout=20):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout)
        return r.status, r.read(200000)
    except urllib.error.HTTPError as e:
        return e.code, b''
    except Exception:
        return 0, b''


def check_video(v):
    if not v or not v.get('url'):
        return None, 'none'
    if 'grounding-api-redirect' in v['url']:  # expired search redirect (run resolve_redirects.py first)
        return None, 'redirect'
    m = YT.search(v['url'])
    if m:
        code, body = get('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote(f'https://www.youtube.com/watch?v={m.group(1)}'))
        if code != 200:
            return None, f'youtube {code}'
        v = dict(v, title=json.loads(body).get('title', v.get('title')), kind='short' if '/shorts/' in v['url'] else 'youtube')
        return v, 'ok'
    code, _ = get(v['url'])
    return (v, 'ok') if code and code not in (404, 410) else (None, f'dead {code}')


def check_article(a):
    if not a or not a.get('url') or 'grounding-api-redirect' in a['url']:
        return None
    code, _ = get(a['url'])
    return a if code and code not in (404, 410) else None


def main():
    media = {}
    for f in glob.glob('tools/media/*.json'):
        for df, m in json.load(open(f, encoding='utf-8')).items():
            media.setdefault(df.replace('\\', '/').split('/')[-1], {}).update(m)
    rows = []
    for f in sorted(glob.glob('data/*.json')):
        n = f.replace('\\', '/').split('/')[-1]
        if n not in media:
            continue
        d = json.load(open(f, encoding='utf-8'))
        E = [e for e in d.get('entries', []) if e['name'] in media[n]]
        def work(e):
            m = media[n][e['name']] or {}
            v, st = check_video(m.get('video'))
            return e, v, st, check_article(m.get('article'))
        with cf.ThreadPoolExecutor(6) as ex:
            for e, v, st, a in ex.map(work, E):
                for k, val in (('video', v), ('article', a)):
                    if val:
                        e[k] = {x: val[x] for x in ('url', 'start', 'kind', 'title') if val.get(x) not in (None, '')}
                    else:
                        e.pop(k, None)
                rows.append((n, e['name'], (v or {}).get('kind', ''), (v or {}).get('title', ''), st))
        json.dump(d, open(f, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
        with open(f, 'a', encoding='utf-8', newline='\n') as o:
            o.write('\n')
        print(f"{n}: {sum(1 for e in d['entries'] if e.get('video'))} videos, {sum(1 for e in d['entries'] if e.get('article'))} articles of {len(d['entries'])}", flush=True)
    with open('tools/media-report.tsv', 'w', encoding='utf-8', newline='\n') as o:
        o.write('file\tname\tkind\ttitle\tstatus\n' + ''.join('\t'.join(map(str, r)) + '\n' for r in rows))


if __name__ == '__main__':
    main()
