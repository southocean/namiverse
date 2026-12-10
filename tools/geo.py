"""Put coordinates on entries for the globe: merge tools/geo/*.json ({file: {name: [lat, lng] | null}}) into data/*.json as `geo`.

Usage: python tools/geo.py
Checks each point is in range and roughly inside its entry's `region` (catches flipped signs) and prints suspects.
"""
import json, glob

BOX = {  # rough lat/lng boxes per region: (lat_min, lat_max, lng_min, lng_max)
    'Europe': (34, 72, -32, 60), 'Africa': (-36, 38, -26, 64), 'Americas': (-57, 84, -170, -30),
    'East Asia': (18, 55, 73, 150), 'Southeast Asia': (-12, 29, 90, 142), 'South & West Asia': (5, 56, 25, 98),
    'Oceania': (-50, 30, 110, 180), 'Antarctica': (-90, -60, -180, 180),
}


def main():
    geo = {}
    for f in glob.glob('tools/geo/*.json'):
        for df, m in json.load(open(f, encoding='utf-8')).items():
            geo.setdefault(df.replace('\\', '/').split('/')[-1], {}).update(m)
    total = placed = 0
    for f in sorted(glob.glob('data/*.json')):
        n = f.replace('\\', '/').split('/')[-1]
        if n not in geo:
            continue
        d = json.load(open(f, encoding='utf-8'))
        for e in d.get('entries', []):
            total += 1
            g = geo[n].get(e['name'])
            if not g or len(g) != 2 or not (-90 <= g[0] <= 90 and -180 <= g[1] <= 180):
                e.pop('geo', None)
                continue
            e['geo'] = [round(g[0], 3), round(g[1], 3)]
            placed += 1
            b = BOX.get(e.get('region'))
            if b and not (b[0] <= g[0] <= b[1] and (b[2] <= g[1] <= b[3] or (e['region'] == 'Oceania' and g[1] < -140))):
                print(f'check: {n} | {e["name"]} | {e.get("region")} | {g}')
        json.dump(d, open(f, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
        with open(f, 'a', encoding='utf-8', newline='\n') as o:
            o.write('\n')
    print(f'{placed} of {total} entries placed')


if __name__ == '__main__':
    main()
