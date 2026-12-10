"""Build data/watchlist.json: videos about the strangest things, ranked by novelty score.

Sources
- every entry's `video` in data/*.json (already checked by tools/media.py);
- novelty-hunt results in tools/hunt/*.json: arrays of {url, start, title, channel, mins, scope, topic, subject,
  in_wiki, why} found by Gemini/ChatGPT web search, about things mostly NOT yet in the universe.

Novelty score (0-100) = Surprise + Extremity + Obscurity + Rarity, each 0-25, judged independently by each rater
(tools/watch-scores/<rater>-*.json: {key: {"surprise": n, "extreme": n, "obscure": n, "rare": n}}) and averaged:
- Surprise: how hard it is for an educated adult to believe it is real.
- Extremity: how far at the edge of its kind (biggest, oldest, hottest, most dangerous...).
- Obscurity: how unlikely that adult has already heard of it (famous = low).
- Rarity: how rare or one-of-a-kind it is in the world (one place, one species, one event = high).

Usage
  python tools/watchlist.py batches   write tools/_watch-in/NN.txt (key | subject | title | why) for raters to score
  python tools/watchlist.py           check new links, join scores, rank, write data/watchlist.json
"""
import json, glob, os, sys, re, urllib.parse, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(__file__))
from media import get, YT

SEC = {'festivals': 'human-festivals', 'human-sports': 'human-sports', 'human-rites': 'human-rites', 'human-death': 'human-death',
       'human-food': 'human-food', 'human-body': 'human-body', 'human-arts': 'human-arts', 'human-belief': 'human-belief',
       'human-society': 'human-society', 'human-places': 'human-places', 'human-war': 'human-war', 'human-records': 'human-records',
       'animals-sky': 'animals-sky', 'animals-land': 'animals-land', 'animals-water': 'animals-water',
       'animals-insects': 'animals-insects', 'animals-parasites': 'animals-parasites', 'animals-swarms': 'animals-swarms',
       'plants': 'plants-plants', 'fungi': 'plants-fungi', 'microbes': 'plants-microbes', 'phenomena': 'inanimate-phenomena',
       'climate': 'inanimate-climate', 'matter': 'inanimate-matter', 'cosmos': 'inanimate-cosmos'}
LABEL = {'festivals': 'Festivals', 'human-sports': 'Sports & games', 'human-rites': 'Rites & celebrations', 'human-death': 'Death & the dead',
         'human-food': 'Food & drink', 'human-body': 'Body & beauty', 'human-arts': 'Arts & music', 'human-belief': 'Belief & magic',
         'human-society': 'Law & society', 'human-places': 'Places people live', 'human-war': 'Weapons & war', 'human-records': 'Records & obsessions',
         'animals-sky': 'Flying animals', 'animals-land': 'Animals on land', 'animals-water': 'Under water', 'animals-insects': 'Insects & spiders',
         'animals-parasites': 'Parasites', 'animals-swarms': 'Mass spectacles', 'plants': 'Plants', 'fungi': 'Fungi', 'microbes': 'Microbes',
         'phenomena': 'Natural phenomena', 'climate': 'Weather & climate', 'matter': 'Matter & materials', 'cosmos': 'Space & cosmos'}
INTRO = ("Videos about the strangest, most extreme and least-known things in people, nature and the universe, ranked by novelty "
         "score: surprise, extremity, obscurity and rarity, each out of 25, judged by AI (ChatGPT, with Gemini as a second rater "
         "where it has scored; two scores are averaged). Videos marked New are about things not yet in the universe: they are where the next entries come from. "
         "Tick ✓ when you have watched one.")


def key(v):
    m = YT.search(v['url'])
    return (m.group(1) if m else v['url']) + '@' + str(int(v.get('start') or 0))


def scope_of(f):
    return 'human' if f == 'festivals' or f.startswith('human') else 'inanimate' if f in ('phenomena', 'climate', 'matter', 'cosmos') else 'living'


def hook(e):
    if e.get('behavior'): return e['behavior']
    t = e.get('what') or e.get('detail') or ''
    m = re.match(r'^.*?[.!?](\s|$)', t)
    return (m.group(0) if m else t).strip()


def gather():
    items, names = [], {}
    for p in sorted(glob.glob('data/*.json')):
        f = os.path.basename(p)[:-5]
        if f not in SEC: continue
        for e in json.load(open(p, encoding='utf-8')).get('entries', []):
            names[e['name'].lower()] = f + '|' + e['name']
            v = e.get('video')
            if not v: continue
            sec = 'inanimate-disasters' if f == 'phenomena' and e.get('type') == 'disaster' else SEC[f]
            items.append({'url': v['url'], 'start': v.get('start') or 0, 'title': v.get('title') or e['name'], 'channel': v.get('channel'),
                          'scope': scope_of(f), 'topic': LABEL[f], 'subject': e['name'], 'why': hook(e),
                          'item': f + '|' + e['name'], 'sec': sec})
    hunt = []
    for p in sorted(glob.glob('tools/hunt/*.json')):
        try: arr = json.load(open(p, encoding='utf-8'))
        except Exception as x: print('skip', p, x); continue
        for v in arr if isinstance(arr, list) else []:
            if not v.get('url') or not v.get('subject'): continue
            it = names.get((v.get('in_wiki') or '').lower()) or names.get(v['subject'].lower())
            f = it.split('|')[0] if it else None
            hunt.append({'url': v['url'], 'start': int(v.get('start') or 0), 'title': v.get('title'), 'channel': v.get('channel'),
                         'mins': v.get('mins'), 'scope': v.get('scope') if v.get('scope') in ('human', 'living', 'inanimate') else 'living',
                         'topic': v.get('topic'), 'subject': v['subject'], 'why': v.get('why', ''), 'item': it,
                         'sec': SEC.get(f) if f else None, 'src': os.path.basename(p)})
    out = {}
    for v in items + hunt:  # item videos first: they win on duplicates
        out.setdefault(key(v), v)
    return list(out.values())


def check(v):
    m = YT.search(v['url'])
    if m:
        code, body = get('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote(f'https://www.youtube.com/watch?v={m.group(1)}'))
        if code != 200: return None
        j = json.loads(body)
        return dict(v, title=j.get('title', v['title']), channel=j.get('author_name', v.get('channel')))
    code, _ = get(v['url'])
    return v if code and code not in (404, 410) else None


def main():
    V = gather()
    cache_p = 'tools/watch-checked.json'
    cache = json.load(open(cache_p, encoding='utf-8')) if os.path.exists(cache_p) else {}
    todo = [v for v in V if key(v) not in cache]
    with cf.ThreadPoolExecutor(6) as ex:
        for v, r in zip(todo, ex.map(check, todo)):
            cache[key(v)] = {'ok': bool(r), 'title': r and r['title'], 'channel': r and r.get('channel')}
    json.dump(cache, open(cache_p, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
    V = [dict(v, title=cache[key(v)]['title'], channel=cache[key(v)]['channel']) for v in V if cache[key(v)]['ok']]

    scores = {}
    for p in glob.glob('tools/watch-scores/*.json'):
        rater = os.path.basename(p).split('-')[0]
        for k, s in json.load(open(p, encoding='utf-8')).items():
            if all(isinstance(s.get(x), (int, float)) for x in ('surprise', 'extreme', 'obscure', 'rare')):
                scores.setdefault(k, {})[rater] = s
    if sys.argv[1:2] == ['batches']:  # write only videos this rater has not scored yet, as new numbered batches
        rater = sys.argv[2] if len(sys.argv) > 2 else 'codex'
        os.makedirs('tools/_watch-in', exist_ok=True)
        todo = [v for v in V if rater not in scores.get(key(v), {})]
        n0 = len(glob.glob('tools/_watch-in/*.txt'))
        for i in range(0, len(todo), 100):
            with open(f'tools/_watch-in/{n0 + i // 100:02d}.txt', 'w', encoding='utf-8', newline='\n') as o:
                o.write('\n'.join(f"{key(v)} | {v['subject']} | {v['title']} | {v['why']}" for v in todo[i:i + 100]))
        print(len(todo), 'videos to score in batches', n0, 'to', n0 + (len(todo) + 99) // 100 - 1)
        return
    out = []
    for v in V:
        r = scores.get(key(v))
        if not r: continue
        parts = {x: round(sum(min(25, max(0, s[x])) for s in r.values()) / len(r)) for x in ('surprise', 'extreme', 'obscure', 'rare')}
        v = {k: x for k, x in v.items() if x not in (None, '') and k != 'src'}
        v.update(parts=parts, score=sum(parts.values()), raters={n: sum(min(25, max(0, s[x])) for x in parts) for n, s in r.items()})
        out.append(v)
    out.sort(key=lambda v: (-v['score'], -v['parts']['obscure']))
    for i, v in enumerate(out): v['rank'] = i + 1
    json.dump({'title': 'Watch list', 'intro': INTRO, 'videos': out}, open('data/watchlist.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    new = sum(1 for v in out if not v.get('item'))
    split = sum(1 for v in out if len(v['raters']) > 1 and max(v['raters'].values()) - min(v['raters'].values()) > 25)
    print(f'{len(V)} checked videos, {len(out)} scored, {new} new to the universe, {split} with raters >25 apart')


if __name__ == '__main__':
    main()
