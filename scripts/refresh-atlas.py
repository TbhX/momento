"""Refresh the static map labels offline from a saved API Géo response.
https://geo.api.gouv.fr/communes?fields=nom,code,mairie,centre,population&format=json
Run from the repository root: python scripts/refresh-atlas.py communes.json
"""
import json
from pathlib import Path
import sys

client = Path('src/client')
cities = json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
hubs = json.loads((client / 'roundtable.js').read_text(encoding='utf8').split('const hubs=')[1].split('.map(')[0])
levels = [(50000, 2), (15000, 4), (5000, 7), (2000, 11), (1000, 16), (500, 22), (250, 32), (0, 44)]
layers = {2: [], 11: [], 32: []}
seen = set()
for city in sorted(cities, key=lambda row: (-row.get('population', 0), row['code'])):
    if city['code'][:2] in ('97', '98'):
        continue
    name = city['nom']
    lon, lat = city['mairie']['coordinates']
    if not (-5.4 < lon < 10 and 41 < lat < 52):
        raise ValueError(name)
    if any(n == name and abs(lon - x) < .08 and abs(lat - y) < .08 for n, y, x in hubs):
        seen.add(name)
        continue
    zoom = next(z for minimum, z in levels if city.get('population', 0) >= minimum)
    layers[max(k for k in layers if k <= zoom)].append([zoom, lon, lat, name])
if len(seen) != len(hubs) or sum(map(len, layers.values())) < 34000:
    raise ValueError('Incomplete map data')
for key, rows in layers.items():
    path = client / f'communes-{key}.json'
    path.write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
    print(path, len(rows), path.stat().st_size)
