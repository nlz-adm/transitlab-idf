"""Adaptateur Insee/IGN et appariement spatial. Les parts modales restent hors de ce module."""
from collections import defaultdict, Counter
import csv
import gzip
from io import TextIOWrapper
import json
from zipfile import ZipFile
from math import isfinite
import numpy as np
from pyproj import Transformer
from scipy.spatial import cKDTree
from shapely import STRtree, transform
from shapely.geometry import shape, LineString
from common import settings, ROOT, read, write, digest, verified


def flows(raw, cfg, out):
    names, od = {}, defaultdict(dict)
    incoming, leaving = defaultdict(float), defaultdict(float)
    def inside(code):
        return code[:2] in cfg['departments'] and len(code)==5 and code.isdecimal()
    with ZipFile(verified(raw,cfg,'flux2023.zip')) as z:
        with TextIOWrapper(z.open('base-flux-mobilite-domicile-lieu-travail-2023.csv'), encoding='utf-8-sig') as f:
            for r in csv.DictReader(f, delimiter=';'):
                a,b = r['CODGEO'],r['DCLT']
                if not inside(a) and not inside(b):
                    continue
                n = float(r['NBFLUX_C23_ACTOCC15P'])
                if not isfinite(n) or n < 0:
                    raise ValueError('Flux invalide')
                if not n:
                    continue
                if inside(a):
                    names[a] = r['LIBGEO']
                if inside(b):
                    names[b] = r['L_DCLT']
                if inside(a) and inside(b):
                    if b in od[a]:
                        raise ValueError('Relation dupliquée')
                    od[a][b] = n
                elif inside(a):
                    leaving[a] += n
                else:
                    incoming[b] += n
    # Toutes provenances, y compris les actifs restant dans leur zone de résidence.
    jobs = {k:incoming[k] for k in names}
    for row in od.values():
        for dest,n in row.items():
            jobs[dest] += n
    write(out/'flows.json',dict(od=od, incoming=incoming, outgoing=leaving))
    return names, jobs


def anchor(groups):
    # Point intérieur de l’IRIS le plus proche du barycentre des points pondérés.
    pop = sum(x[0] for x in groups)
    if pop <= 0:
        return None
    centre = np.average([g[1] for g in groups], axis=0, weights=[g[0] for g in groups])
    return min((sum((g[1]-centre)**2),g[2],g[1]) for g in groups if g[0]>0)[-1]


def places(raw, out, cfg):
    names, jobs = flows(raw,cfg,out)
    to_m = Transformer.from_crs('EPSG:4326', cfg['crs'], always_xy=True)
    to_ll = Transformer.from_crs(cfg['crs'], 'EPSG:4326', always_xy=True)
    def projected(geo):
        return transform(shape(geo), to_m.transform, interleaved=False)
    groups = defaultdict(list)
    hashes = {}
    seen = set()
    for dept in cfg['departments']:
        rel = 'assets/population-iris/'+dept+'.geojson.gz'
        hashes[rel] = digest(ROOT/rel)
        with gzip.open(ROOT/rel) as f:
            for item in json.load(f)['features']:
                p = item['properties']
                zone = cfg['areaRemap'].get(p['communeCode'],p['communeCode'])
                if p['code'] in seen:
                    raise ValueError('IRIS en double')
                seen.add(p['code'])
                geo = projected(item['geometry'])
                pt = geo.centroid
                if not geo.contains(pt):
                    pt = geo.representative_point()
                if not isfinite(p['population']) or p['population'] < 0:
                    raise ValueError(p['code'])
                groups[zone].append((p['population'],np.array([pt.x,pt.y]),p['code'],geo.area))
    areas = {}
    for z in sorted(names):
        rows = groups[z]
        pt = anchor(rows)
        area = sum(g[3] for g in rows)/1e6
        pop = sum(g[0] for g in rows)
        areas[z] = dict(name=names[z],jobs=round(jobs[z],4),population=pop,
                        density=round(pop/area,4) if area else None,
                        xy=None if pt is None else list(pt),
                        ll=None if pt is None else list(to_ll.transform(*pt)))
    rel = 'assets/hydrography.geojson.gz'
    hashes[rel] = digest(ROOT/rel)
    with gzip.open(ROOT/rel) as f:
        water = STRtree([projected(x['geometry']) for x in json.load(f)['features']])
    offer = read(out/'offer.json')
    xy = np.memmap(out/'xy.bin',dtype='<i4',mode='r').reshape(-1,2)/100
    tree = cKDTree(xy)
    stats = Counter()
    def snap(p,role):
        if p is None:
            stats[role+'Missing'] += 1
            return None
        dist, i = tree.query(p)
        if dist > cfg['maxSnapM']:
            stats[role+'Far'] += 1
            return None
        if dist and water.query(LineString([p,xy[i]]),predicate='intersects').size:
            stats[role+'Water'] += 1
            return None
        stats[role+'Linked'] += 1
        return [int(i),int(round(dist*100))]
    for row in areas.values():
        row['snap'] = snap(row['xy'],'zone')
    # Contrôle de sensibilité géographique. Il ne modifie aucun repère communal.
    iris = {code:dict(zone=z,population=pop,snap=snap(pt,'iris'))
            for z,rows in groups.items() if z in areas for pop,pt,code,area in rows if pop>0}
    write(out/'iris.json',iris)
    for key,(x,y,paths) in offer['entries'].items():
        offer['entries'][key].append(snap(to_m.transform(x,y),'entry'))
    write(out/'zones.json',areas)
    write(out/'snap.json',dict(stats=stats,inputs=hashes,iris=len(seen),zones=len(areas),
                               unpaired=sorted(set(groups)-set(names)),entries=offer['entries']))
    print(len(areas),len(seen),stats)


if __name__ == '__main__':
    places(*settings())
