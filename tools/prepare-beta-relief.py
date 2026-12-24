"""Préparer les bandes d’altitude IGN de l’atelier. Voir docs/BETA_ETUDES.md."""
import base64
import gzip
import json
from pathlib import Path
import sys
import numpy as np
from rasterio.features import rasterize
from rasterio.transform import from_bounds

src, root = map(Path, sys.argv[1:])
out = root / 'assets' / 'etudes'
out.mkdir(parents=True, exist_ok=True)
heights = np.fromfile(src, dtype='<f4').reshape((1160, 1440))
features = json.loads((root / 'assets/communes-fast.json').read_text('utf8'))['features']
mask = rasterize([(f['geometry'], 1) for f in features], out_shape=heights.shape,
                 transform=from_bounds(1.42, 48.10, 3.58, 49.26, 1440, 1160), dtype='uint8')
valid = (mask > 0) & np.isfinite(heights) & (heights > 0)
assert valid.sum() > 900000 and 190 < heights[valid].max() < 255
assert 25 < heights[405, 620] < 60
print('Valid cells', valid.sum(), 'range', heights[valid].min(), heights[valid].max())
grid = np.where(valid, np.rint(heights), 0).astype('uint8')
for i, band in enumerate(np.split(grid, 4)):
    # Différences horizontales modulo 256, zéro réservé aux données absentes.
    delta = np.diff(band, axis=1, prepend=np.zeros((290, 1), dtype='uint8'))
    raw = json.dumps(base64.b64encode(delta.tobytes()).decode()).encode()
    encoded = base64.b64encode(gzip.compress(raw, compresslevel=9, mtime=0))
    print(i, len(encoded))
    (out / f'relief-{i}.txt').write_bytes(encoded + b'\n')
