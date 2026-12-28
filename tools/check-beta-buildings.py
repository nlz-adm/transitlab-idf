"""Comparer la grille de la bêta aux mêmes points dans les polygones OSM."""
import json
import runpy
import subprocess
import sys
from pathlib import Path
import numpy as np
import shapely

ROOT = Path(__file__).resolve().parents[1]
generate = runpy.run_path(str(ROOT/'tools/prepare-beta-buildings.py'))['generate']

# Trois strates géographiques de contrôle, pas un échantillon de projets.
rng = np.random.default_rng(20261228)
zones = [(2.27, 48.82, 2.40, 48.89), (2.40, 48.77, 2.60, 48.97),
         (2.60, 48.70, 3.10, 48.96)]
start = np.concatenate([rng.uniform([w, s], [e, n], (80, 2)) for w, s, e, n in zones])
angles = rng.uniform(0, 2*np.pi, len(start))
direction = np.stack((np.cos(angles), np.sin(angles)), axis=1)
scale = np.array([111320*np.cos(np.deg2rad(48.85)), 111320])
cell = max(scale*[.00011, .000072])
count = int(np.ceil(2000/cell))
d = 1000/count
points = start[:, None, None, :]+(
    (np.arange(count)[None, :, None, None]+.5)*d*direction[:, None, None, :] +
    np.arange(-1, 2)[None, None, :, None]*cell*(direction[:, ::-1]*[-1, 1])[:, None, None, :]
)/scale
tree = shapely.STRtree(shapely.points(points.reshape(-1, 2)))
hits = np.zeros(points.shape[:-1], dtype=bool)


def measure(batch):
    polygons = shapely.from_wkb(batch)
    _, indices = tree.query(polygons[shapely.is_valid(polygons)], predicate='contains')
    hits.flat[indices] = True


def longest(samples):
    edges = np.flatnonzero(np.diff(np.r_[False, samples, False]))
    return max(edges[1::2]-edges[::2], default=0)*d


script = """
import {inspectCorridor} from './assets/beta-built.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const rows=JSON.parse(readFileSync(0,'utf-8')).map(([x,y,u,v])=>
  ({a:{lng:x,lat:y},b:{lng:u,lat:v},size:1000}));
await inspectCorridor(rows,async path=>JSON.parse(gunzipSync(Buffer.from(readFileSync('assets/'+path,'utf8'),'base64'))));
console.log(JSON.stringify(rows.map(r=>r.built)));
"""
if __name__ == '__main__':
    data = np.column_stack((start, start+direction*1000/scale)).tolist()
    result = subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', script],
                            text=True, cwd=ROOT, input=json.dumps(data), capture_output=True, check=True)
    records = json.loads(result.stdout)
    assert all(r['complete'] for r in records)
    generate(Path(sys.argv[1]), measure)
    error = np.array([r['axis'] for r in records])-hits[:, :, 1].sum(axis=1)*d
    reference = np.array([longest(sample.all(axis=1)) for sample in hits]) >= cell
    detected = np.array([r['longest'] for r in records]) >= cell
    for part in (slice(80), slice(80, 160), slice(160, 240), slice(None)):
        delta = error[part]
        truth, test = reference[part], detected[part]
        print('n', len(delta), 'MAE m', np.mean(abs(delta)), 'biais m', np.mean(delta),
              'max m', max(abs(delta)), 'positifs', truth.sum(),
              'FP', (test & ~truth).sum(), 'FN', (~test & truth).sum())
