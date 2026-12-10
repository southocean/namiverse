"""When was each entry added? Builds data/added.json from git history, for the "Newest" sort.

For every data file, walks its commits oldest first and records the first commit (author time) in which
each entry name appears: {"file|name": "2026-12-10T18:10"}. Entries added after the last run have no
date; the site treats them as the newest.

Run from the repo root after adding entries:  python tools/added.py
"""
import json, subprocess, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP = {'next', 'watchlist', 'added', 'animals-patterns'}


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, encoding='utf-8').stdout


out = {}
for f in sorted((ROOT / 'data').glob('*.json')):
    key = f.stem
    if key in SKIP:
        continue
    for line in git('log', '--reverse', '--format=%H %aI', '--', f'data/{f.name}').splitlines():
        sha, when = line.split(' ', 1)
        try:
            d = json.loads(git('show', f'{sha}:data/{f.name}'))
        except json.JSONDecodeError:
            continue
        for e in d.get('entries', []):
            out.setdefault(f'{key}|{e["name"]}', when[:16])

(ROOT / 'data' / 'added.json').write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding='utf-8')
print(len(out), 'entries dated')
