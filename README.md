# Huyen Nam's Universe

A personal encyclopedia of the extremes of all things, collected as the outer edge for a fictional universe. Organised by scope, in three rings:

1. **Human** (innermost): culture at its edges. Festivals, sports & games, rites & celebrations (personal milestones too), death & the dead, food & drink, body & beauty, arts & music, belief & magic, law & society (incl. crime and outlaws), places people live, weapons & war.
2. **Living** (other living things): **Animals** (flying, land, water, insects, parasites, mass spectacles, patterns) and **Plants & fungi** (plants, fungi & slime moulds, microbes & viruses).
3. **Inanimate** (outermost): natural phenomena, disasters, weather & climate, matter & materials, space & cosmos.

Plus **What's next**: domains still to collect.

Live site: https://southocean.github.io/huyanam-universe/

## Data (`data/*.json`)
- Human: `festivals.json`, `human-*.json`. Typed shape: `types` (label, colour, description) and entries with `name, where, region, when, type, what, why|origin, tags`.
- Animals: `animals-*.json`, plus `animals-patterns.json` across the kingdom. Living shape: `name, latin, where, behavior, detail, why, tags`.
- Plants & fungi: `plants.json`, `fungi.json`, `microbes.json` (living shape).
- Inanimate: `phenomena.json` (`what, cause, folklore`; type `disaster` feeds the Disasters section), `climate.json`, `matter.json`, `cosmos.json` (typed shape).
- Photos: entries carry `wiki` (English Wikipedia title), `img` (thumbnail URL) and, for Wikimedia Commons finds, `src` (file page for the credit). `noimg: true` marks a rejected photo. Built by `tools/photos.py` (see its docstring); reviewed titles live in `tools/wiki-titles/`.
- Every file except `next.json` carries `patterns`: the forces behind the extremes, and how to invent believable ones.

Each card has a ✓ checker ("I know this"), saved in the browser's localStorage. Unknown items are highlighted; known ones dim and sink to the bottom. Each section shows your progress and filters All / To learn / Known.

Static site: `index.html`, `app.js`, `style.css`. No build step. Old links (`#festivals`, `#phenomena`, `#animals-fungi`) redirect to the new sections.
