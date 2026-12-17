"""Build the offline gallery from this branch's /roles artwork and lesson data."""
from pathlib import Path
import json
import re

here = Path(__file__).resolve().parent
editor = here.parents[1] / 'apps/editor'
roles = editor / 'app/roles'
deck = json.loads((roles / 'training-deck.json').read_text(encoding='utf-8-sig'))
cues = json.loads((roles / 'pose-cues.json').read_text(encoding='utf-8-sig'))
dims = dict(re.findall(r"\['([a-z]+)', '([^']+)'\]", (roles / 'dimensions.ts').read_text(encoding='utf-8-sig')))
atlas = (editor / 'public/visual/ink-stage/atlas.svg').read_text(encoding='utf-8-sig')
cards = [dict(c, dim=dims[k], cue=cues[c['id']]) for k, rows in deck.items() for c in rows]
assert len(cards) == len(cues) == len({c['id'] for c in cards}) == 126
assert all(atlas.count(f'<g id="{c["id"]}"') == 1 for c in cards)
art = atlas.replace('<svg ', '<svg aria-hidden="true" width="0" height="0" style="position:absolute;pointer-events:none" ', 1)
page = (here / 'gallery.template').read_text(encoding='utf-8-sig')
page = page.replace('ALLITEMS', json.dumps(cards, ensure_ascii=False)).replace('ARTWORK', art)
Path('DiaGacha-126-v2.6.html').write_text(page, encoding='utf-8')

