"""Contrôle numérique local du PLU par un second moteur (Shapely 2).
Les axes de test sont synthétiques. Ils ne valident pas la réalité du sous-sol.
"""
import base64
import gzip
import json
import random
import subprocess
from pathlib import Path
from statistics import mean

import shapely
from shapely.geometry import LineString, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
LAYERS = ('carriere', 'gypse')


def union(name):
    raw = (ROOT / 'assets' / 'etudes' / (name + '.txt')).read_bytes()
    layer = json.loads(gzip.decompress(base64.b64decode(raw)))
    return unary_union([shape(p) for p in layer])


def axes():
    rng = random.Random(20261228)
    for _ in range(250):
        yield [[rng.uniform(2.24, 2.43), rng.uniform(48.812, 48.903)] for _ in range(2)]


# Ancienne règle de la bêta et nouvelle mesure sur les mêmes tracés.
SCRIPT = """
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {groundSection,contains,levelAt} from './assets/beta-geology.js';
const read=n=>JSON.parse(gunzipSync(Buffer.from(readFileSync('assets/etudes/'+n+'.txt','utf8'),'base64')));
const data={argiles:read('argiles'),carriere:read('carriere'),gypse:read('gypse')};
data.argiles.grid=Buffer.from(data.argiles.grid,'base64');
const traces=JSON.parse(readFileSync(0,'utf8'));
const out=traces.map(axis=>{
  const [a,b]=axis.map(([lng,lat])=>({lng,lat}));
  const dx=b.lng-a.lng,dy=b.lat-a.lat;
  const size=111320*Math.hypot(dx*Math.cos(48.85*Math.PI/180),dy);
  const old={carriere:0,gypse:0},steps=Math.ceil(size/40);
  for(let i=0;i<steps;i++){
    const t=(i+.5)/steps,x=a.lng+dx*t,y=a.lat+dy*t;
    if(levelAt(data.argiles,x,y)!==4)continue;
    for(const k of Object.keys(old))if(data[k].some(g=>contains(g,x,y)))old[k]+=size/steps;
  }
  return {size,old,now:groundSection(a,b,size,data).lengths};
});
console.log(JSON.stringify(out));
"""


def main():
    traces = list(axes())
    result = subprocess.run(
        ['node', '--no-warnings', '--input-type=module', '-e', SCRIPT],
        cwd=ROOT, input=json.dumps(traces), text=True, capture_output=True, check=True
    )
    rows = json.loads(result.stdout)
    print(f'Shapely {shapely.__version__}, {len(traces)} axes de contrôle')
    for layer in LAYERS:
        sectors = union(layer)
        errors = {'old': [], 'now': []}
        missed = dict.fromkeys(errors, 0)
        hits = 0
        for trace, row in zip(traces, rows, strict=True):
            line = LineString(trace)
            metres = line.intersection(sectors).length / line.length * row['size']
            hits += int(metres > 0)
            for key, values in errors.items():
                values.append(row[key][layer] - metres)
                missed[key] += int(metres > 0 and row[key][layer] == 0)
        for key, values in errors.items():
            absolute = list(map(abs, values))
            print(f'{layer:10} {key} | traversées {hits} | manquées {missed[key]} '
                  f'| EAM {mean(absolute):.8f} m | biais {mean(values):.8f} m '
                  f'| maximum {max(absolute):.8f} m')
        if max(map(abs, errors['now'])) > 1e-4 or missed['now']:
            raise ValueError(f'Intersection incohérente pour {layer}')


if __name__ == '__main__':
    main()
