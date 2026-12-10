"""Replace Google grounding redirect links (vertexaisearch.cloud.google.com/grounding-api-redirect/...) with their real
target, in tools/media/*.json and data/*.json. These redirects come from Gemini's web search and expire, so never keep them.
Usage: python tools/resolve_redirects.py
"""
import json, glob, urllib.request, urllib.error, concurrent.futures as cf

class NoRedir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None

OPEN = urllib.request.build_opener(NoRedir)


def target(u):
    for _ in range(3):
        try:
            OPEN.open(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20)
            return None
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308):
                return e.headers.get('Location')
            return None
        except Exception:
            continue
    return None


def walk(o, found):
    if isinstance(o, dict):
        for v in o.values(): walk(v, found)
    elif isinstance(o, list):
        for v in o: walk(v, found)
    elif isinstance(o, str) and 'grounding-api-redirect' in o:
        found.add(o)


def swap(o, m):
    if isinstance(o, dict):
        return {k: swap(v, m) for k, v in o.items()}
    if isinstance(o, list):
        return [swap(v, m) for v in o]
    return m.get(o, o) if isinstance(o, str) else o


def main():
    files = glob.glob('tools/media/*.json') + glob.glob('data/*.json')
    docs = {f: json.load(open(f, encoding='utf-8')) for f in files}
    found = set()
    for d in docs.values(): walk(d, found)
    with cf.ThreadPoolExecutor(8) as ex:
        m = {u: t for u, t in zip(found, ex.map(target, found)) if t}
    print(f'{len(found)} redirects, {len(m)} resolved')
    for f, d in docs.items():
        nd = swap(d, m)
        if nd != d:
            json.dump(nd, open(f, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
            with open(f, 'a', encoding='utf-8', newline='\n') as o: o.write('\n')


if __name__ == '__main__':
    main()
