# Usage: python3 ff/research/validate.py ff/research/out/batchN.json
# Checks schema and that keyFFCards are real cards in the Final Fantasy pool.
import json, sys
pool = {c['n'] for c in json.load(open('ff/data/cards.json'))}
front = {n.split(' // ')[0]: n for n in pool}
ids = {l.split(' — ')[0] for l in open('ff/research/packets/synergy-ids.txt').read().splitlines()}
data = json.load(open(sys.argv[1]))
bad = 0
for e in data:
    for k in ['name','tagline','archetype','overview','synergies','keyFFCards','outsideSynergies','strengths','weaknesses','tips','power']:
        if k not in e: print(e.get('name'), 'missing', k); bad += 1
    for s in e.get('synergies', []):
        if s not in ids: print(e['name'], 'unknown synergy id', s); bad += 1
    for n in e.get('keyFFCards', []):
        if n not in pool and n not in front: print(e['name'], 'NOT in FF pool:', n); bad += 1
print(len(data), 'entries,', bad, 'problems')
