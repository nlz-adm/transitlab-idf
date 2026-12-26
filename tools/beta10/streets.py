"""OSM vers arcs piétons orientés. Un croisement sans nœud partagé ne crée pas de jonction."""
from collections import Counter
import struct
import numpy as np
import osmium as osm
from pyproj import Transformer
from common import settings, verified, write

ALLOW = {'yes', 'permissive', 'designated', 'official'}
DENY = {'private', 'no', 'customers', 'use_sidepath', 'agricultural', 'delivery', 'forestry'}
BARRIERS = {'wall', 'fence', 'retaining_wall', 'hedge', 'ditch', 'block'}


def blocked(t):
    return (t.get('foot') in DENY or
            (t.get('foot') not in ALLOW and
             (t.get('access') in DENY or t.get('barrier') in BARRIERS)))


def directions(t, roads):
    # 1 sens du chemin, 2 inverse, 3 les deux. oneway seul concerne les véhicules.
    h = t.get('highway')
    if not h or blocked(t) or t.get('area') == 'yes' or t.get('indoor') == 'yes':
        return 0
    if h not in roads and not (h in ('cycleway', 'bridleway') and t.get('foot') in ALLOW):
        return 0
    if t.get('foot:conditional') or t.get('access:conditional') or t.get('motorroad') == 'yes':
        return 0
    one = t.get('oneway:foot')
    forward = one != '-1' and t.get('foot:forward') not in DENY
    backward = one not in ('1', 'yes', 'true') and t.get('foot:backward') not in DENY
    return int(forward) + 2*int(backward)


def extract(source, out, profile):
    bans = set()
    roads = set(profile['walkingWays'])
    c = Counter()
    stream = (osm.FileProcessor(str(source), osm.osm.NODE | osm.osm.WAY)
              .with_locations('sparse_file_array')
              .with_filter(osm.filter.KeyFilter('highway', 'barrier', 'foot', 'access')))
    write(out/'osm-time.json', {'timestamp': stream.header.get('osmosis_replication_timestamp')})
    pack = struct.Struct('<qiiB').pack
    with (out/'ways.bin').open('wb', buffering=1048576) as target:
        for obj in stream:
            if obj.is_node():
                if blocked(obj.tags):
                    bans.add(obj.id)
                continue
            if 'highway' not in obj.tags:
                continue
            direction = directions(obj.tags, roads)
            if not direction:
                c['excludedWays'] += 1
                continue
            c['ways'] += 1
            prev = False
            for n in obj.nodes:
                if n.ref in bans or not n.location.valid():
                    c['cuts'] += 1
                    prev = False
                    continue
                target.write(pack(n.ref, n.location.x, n.location.y, direction if prev else 0))
                prev = True
    c['bannedNodes'] = len(bans)
    if not c['ways']:
        raise ValueError("Graphe vide")
    return c


def compress(out, profile, stats):
    raw = np.memmap(out/'ways.bin', mode='r', dtype=[('id','<i8'), ('x','<i4'), ('y','<i4'), ('d','u1')])
    ids = np.unique(raw['id'])
    lookup = np.searchsorted(ids, raw['id']).astype(np.int32)
    xy = np.empty((len(ids), 2), dtype='<i4')
    to_m = Transformer.from_crs('EPSG:4326', profile['crs'], always_xy=True)
    for i in range(0, len(raw), 250000):
        r = raw[i:i+250000]
        x, y = to_m.transform(r['x']/1e7, r['y']/1e7)
        xy[lookup[i:i+len(r)]] = np.rint(np.column_stack([x, y])*100)
    xy.tofile(out/'xy.bin')
    n = 0
    with (out/'edges.bin').open('wb') as arcs:
        for bit in (1, 2):
            for i in range(0, len(raw), 250000):
                at = i+np.flatnonzero(raw['d'][i:i+250000] & bit)
                a, b = lookup[at-1], lookup[at]
                delta = xy[a]-xy[b]
                cost = np.maximum(1, np.rint(np.hypot(delta[:,0], delta[:,1])))
                if bit == 2:
                    a, b = b, a
                np.column_stack((a,b,cost)).astype('<u4').tofile(arcs)
                n += len(a)
    stats.update({'arcs': n, 'vertices': len(ids)})
    write(out/'osm-stats.json', dict(stats))
    print(stats)


if __name__ == '__main__':
    raw, out, cfg = settings()
    source = verified(raw, cfg, 'idf-260101.osm.pbf')
    stats = extract(source, out, cfg)
    print('OSM', stats, flush=True)
    compress(out, cfg, stats)
