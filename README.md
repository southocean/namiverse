# Namiverse

Nam's universe, said as one word. A personal encyclopedia of the extremes of all things, collected as the outer edge for a fictional universe. Organised by scope, in three rings:

1. **Human** (innermost): culture at its edges. Festivals, sports & games, rites & celebrations (personal milestones too), death & the dead, food & drink, body & beauty, arts & music, belief & magic, law & society (incl. crime and outlaws), places people live, weapons & war, records & human obsessions (`human-records.json`). Regions group under Asia and Americas umbrellas; a stand-in photo is flagged `approx` and labelled "Illustrative photo".
2. **Living** (other living things): **Animals** (flying, land, water, insects, parasites, mass spectacles, patterns) and **Plants & fungi** (plants, fungi & slime moulds, microbes & viruses).
3. **Inanimate** (outermost): natural phenomena, disasters, weather & climate, matter & materials, space & cosmos.

Plus **What's next**: domains still to collect.

Live site: https://southocean.github.io/namiverse/ (renamed from huyanam-universe on 10 Dec 2026; the old Pages URL no longer resolves)

## Data (`data/*.json`)
- Human: `festivals.json`, `human-*.json`. Typed shape: `types` (label, colour, description) and entries with `name, where, region, when, type, what, why|origin, tags`.
- Animals: `animals-*.json`, plus `animals-patterns.json` across the kingdom. Living shape: `name, latin, where, behavior, detail, why, tags`.
- Plants & fungi: `plants.json`, `fungi.json`, `microbes.json` (living shape).
- Inanimate: `phenomena.json` (`what, cause, folklore`; type `disaster` feeds the Disasters section), `climate.json`, `matter.json`, `cosmos.json` (typed shape).
- Photos: entries carry `wiki` (English Wikipedia title), `img` (thumbnail URL) and, for Wikimedia Commons finds, `src` (file page for the credit). `noimg: true` marks a rejected photo. Built by `tools/photos.py` (see its docstring); reviewed titles live in `tools/wiki-titles/`.
- Photos found on the open web (not only Wikimedia) are hotlinked from their source site; `src` links to the page they came from. They may be copyrighted and may break.
- Globe: entries with `geo: [lat, lng]` show as pins on the Globe tab (MapLibre GL, satellite or map). Built by `tools/geo.py` from `tools/geo/*.json`.
- Media: `video {url, start, kind, title}` (YouTube Shorts first, then a short video, then a timestamped segment, then other sites) and `article {url, title}` fill the enlarged view when a card is clicked. Built by `tools/media.py` from `tools/media/*.json`; it checks every YouTube id via oEmbed and drops dead links. Run `tools/resolve_redirects.py` first if search results contain Google redirect links.
- Festivals also carry `crowd` (people attending one edition, participants plus spectators), `crowdText` (the source figure) and `comp: true` for competitions. The Festivals section shows a size badge (~people, with a 6-step meter: under 1k, 1k–10k, 10k–100k, 100k–1M, 1M–10M, 10M+), a 🏆 Competition badge, filters for both and a Size sort. Built by `tools/fest.py` from AI hunts in `tools/fest/` (`python tools/fest.py videos` applies found videos).
- Watch list (`data/watchlist.json`, tab Watch list): every item's video plus novelty-hunt finds (`tools/hunt/*.json`, AI web search), ranked by novelty score = surprise + extremity + obscurity + rarity (0-25 each) from AI raters (`tools/watch-scores/<rater>-*.json`, averaged). Videos marked New are about things not yet in the universe: the queue for new entries. Built by `tools/watchlist.py` (`batches <rater>` writes unscored videos for a rater). ✓ marks watched (localStorage `hnu-watched`).
- Every file except `next.json` carries `patterns`: the forces behind the extremes, and how to invent believable ones.

Each card has a ✓ checker ("I know this"), saved in this browser's localStorage (`hnu-known`; not synced between devices). Unknown items are highlighted; known ones dim. Each section shows All / Unknown / Known (with counts) and a sort: Suggested (curated order, unknown first), Novelty (the novelty score of the item's video in the watch list; items without one stay last), Added (`data/added.json`, built from git history by `tools/added.py`: run it after adding entries), Name, and Coming up (festivals, by days until the next date). The arrow next to Novelty, Added and Name flips the order (high to low / low to high, newest / oldest, A to Z / Z to A). The filter, sort and direction are remembered (`hnu-view`).

Layout: the scope tabs and section chips sit in a sticky bar. On phones the chip rows scroll sideways, cards go two to a row, and an opened item is a bottom sheet. In an opened item, swipe left for the next item and right for the previous one, and swipe down to close (touch or mouse drag). Tapping outside, Esc or × also close it; ‹ › and the arrow keys also step through.

Static site: `index.html`, `app.js`, `style.css`. No build step. Old links (`#festivals`, `#phenomena`, `#animals-fungi`) redirect to the new sections.

## Look
Dressed like Namurai (Mộng Nam's private writing tool): paper and ink themes (theme button top right, saved as `hnu-theme`), Literata headings over Inter, the red seal (`art/seal.svg`, three rings), calm cards. Ink-wash art in `art/*.webp` was cut from `art/src/sheet1.png` (one ChatGPT sheet). The header names Namurai for everyone; it becomes a link to http://localhost:5320 only on localhost or in a browser that arrived via Namurai's link (`?from=namurai` sets `hnu-namurai`).
