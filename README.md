# Huyen Nam's Universe

A personal encyclopedia of the extremes of all things, collected as the outer edge for a fictional universe. Organised by scope, in three rings:

1. **Human** (innermost): culture at its edges. Festivals, sports & games, rites of passage, death & the dead, food & drink, body & beauty, arts & music, belief & magic, law & society.
2. **Living** (other living things): **Animals** (flying, land, water, insects, parasites, mass spectacles, patterns) and **Plants & fungi** (plants, fungi & slime moulds, microbes & viruses).
3. **Inanimate** (outermost): natural phenomena, disasters, matter & materials, space & cosmos.

Plus **What's next**: domains still to collect.

Live site: https://southocean.github.io/huyanam-universe/

## Data (`data/*.json`)
- Human: `festivals.json`, `human-*.json`. Typed shape: `types` (label, colour, description) and entries with `name, where, region, when, type, what, why|origin, tags`.
- Animals: `animals-*.json`, plus `animals-patterns.json` across the kingdom. Living shape: `name, latin, where, behavior, detail, why, tags`.
- Plants & fungi: `plants.json`, `fungi.json`, `microbes.json` (living shape).
- Inanimate: `phenomena.json` (`what, cause, folklore`; type `disaster` feeds the Disasters section), `matter.json`, `cosmos.json` (typed shape).
- Every file except `next.json` carries `patterns`: the forces behind the extremes, and how to invent believable ones.

Static site: `index.html`, `app.js`, `style.css`. No build step. Old links (`#festivals`, `#phenomena`, `#animals-fungi`) redirect to the new sections.
