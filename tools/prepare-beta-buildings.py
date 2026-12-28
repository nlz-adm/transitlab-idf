"""Bâti OSM pour le repérage en plan. © contributeurs OpenStreetMap, ODbL 1.0."""
import base64
import gzip
import hashlib
import json
from pathlib import Path
import sys
import numpy as np
import osmium as osm
import shapely

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'beta-sol'
N, NX, NY = 2048, 10, 8
ORIGIN = np.array([1.4, 48.10])
STEP = np.array([.00011, .000072])


def burn(grid, wkb):
    """Tester les centres des cellules candidates, y compris les trous."""
    polys = shapely.from_wkb(wkb)
    valid = shapely.is_valid(polys) & ~shapely.is_empty(polys)
    polys = polys[valid]
    limits = np.array([NX*N, NY*N])
    bounds = shapely.bounds(polys)
    lower = np.clip(np.ceil((bounds[:, :2]-ORIGIN)/STEP-.5), 0, limits).astype(int)
    upper = np.clip(np.floor((bounds[:, 2:]-ORIGIN)/STEP-.5)+1, 0, limits).astype(int)
    size = upper - lower
    counts = size[:, 0]*size[:, 1]
    if counts.sum() > 2_000_000 and len(wkb) > 1:
        mid = len(wkb)//2
        return burn(grid, wkb[:mid])+burn(grid, wkb[mid:])
    indices = np.repeat(np.arange(len(polys)), counts)
    offset = np.arange(len(indices)) - (np.cumsum(counts)-counts)[indices]
    x = lower[indices, 0]+offset % size[indices, 0]
    y = lower[indices, 1]+offset // size[indices, 0]
    hit = shapely.contains_xy(polys[indices], ORIGIN[0]+(x+.5)*STEP[0], ORIGIN[1]+(y+.5)*STEP[1])
    x, y = x[hit], y[hit]
    np.bitwise_or.at(grid, (y, x//8), (128 >> (x % 8)).astype(np.uint8))
    return int((~valid).sum())


def generate(path, check=None):
    cfg = json.loads((ROOT/'tools/beta10/idf.json').read_text('utf8'))
    with path.open('rb') as f:
        digest = hashlib.file_digest(f, 'sha256').hexdigest()
    if digest != cfg['sources']['idf-260101.osm.pbf'][1]:
        raise ValueError('Extrait Geofabrik 2026-01-01 attendu')
    grid = np.zeros((NY*N, NX*N//8), np.uint8)
    factory = osm.geom.WKBFactory()
    items = (osm.FileProcessor(str(path)).with_locations('flex_mem')
             .with_areas(osm.filter.KeyFilter('building'))
             .with_filter(osm.filter.EntityFilter(osm.osm.AREA))
             .with_filter(osm.filter.KeyFilter('building')))
    batch = []
    count = errors = 0
    for area in items:
        if area.tags.get('building') in ('no', 'roof', 'construction', 'demolished', 'proposed'):
            continue
        count += 1
        try:
            batch.append(bytes.fromhex(factory.create_multipolygon(area)))
        except (ValueError, RuntimeError):
            errors += 1
        if len(batch) >= 4096:
            if check:
                check(batch)
            else:
                errors += burn(grid, batch)
            batch.clear()
    if check:
        if batch:
            check(batch)
        return
    if batch:
        errors += burn(grid, batch)
    if not grid.any():
        raise ValueError('Bâti absent')
    OUT.mkdir(exist_ok=True)
    total = 0
    for j in range(NY):
        for i in range(NX):
            tile = grid[j*N:(j+1)*N, i*N//8:(i+1)*N//8]
            data = [i, j, base64.b64encode(tile.tobytes()).decode('ascii')]
            raw = json.dumps(data, separators=(',', ':')).encode('ascii')
            packed = base64.b64encode(gzip.compress(raw, compresslevel=9, mtime=0))+b'\n'
            (OUT/f'{i}-{j}.txt').write_bytes(packed)
            total += len(packed)
    print(dict(candidates=count, skipped=errors, bytes=total, tiles=NX*NY))


if __name__ == '__main__':
    generate(Path(sys.argv[1]))
