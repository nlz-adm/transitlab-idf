"""Construire les fichiers locaux de la bêta. Voir docs/BETA_ETUDES.md."""
import base64
import csv
import gzip
import json
import math
import sys
import zipfile
import io
from pathlib import Path
import numpy as np
from pmtiles.reader import Reader, MmapSource
from mapbox_vector_tile import decode
from rasterio.features import rasterize
from rasterio.transform import from_bounds
from shapely import transform
from shapely.geometry import shape

src, root = map(Path, sys.argv[1:])
out = root / 'assets' / 'etudes'
out.mkdir(parents=True, exist_ok=True)

def save(file, obj):
    data = json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode()
    data = base64.b64encode(gzip.compress(data, compresslevel=9, mtime=0))
    (out / file).write_bytes(data + b'\n')
    print(file, len(data))

communes = json.loads((root / 'assets/communes-fast.json').read_text('utf8'))['features']
codes = {f['properties']['code'] for f in communes}
socio = {}
with zipfile.ZipFile(src / 'cmp.zip') as archive:
    with archive.open('comparateur.csv') as table:
        for row in csv.DictReader(io.TextIOWrapper(table,encoding='utf-8-sig'), delimiter=';'):
            code, key = row['GEO'], row['TAB_MEASURE']
            if code not in codes or row['GEO_OBJECT']!='COM' or row['TIME_PERIOD']!='2023':
                continue
            if key not in ('NBEMP_EMPFORM_2','PR_MD60') or row['OBS_STATUS']!='A' or not row['OBS_VALUE']:
                continue
            value=float(row['OBS_VALUE'])
            socio.setdefault(code,{})['jobs' if key=='NBEMP_EMPFORM_2' else 'poverty'] = round(value) if key=='NBEMP_EMPFORM_2' else value
print(len(codes), len(socio), socio.get('75056'), socio.get('93001'))
save('communes.txt',socio)
for name in ['gypse','carriere']:
    data = json.loads((src/(name+'.geojson')).read_text('utf8'))
    save(name+'.txt', [f['geometry'] for f in data['features'] if f.get('geometry')])

# Rasteriser les tuiles vectorielles en Web Mercator (coordonnées de tuiles).
z=12
n=2**z
res=96
def tile(lon,lat):
    return int((lon/360+.5)*n), int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*n/2)
x0,y0=tile(1.43,49.26)
x1,y1=tile(3.57,48.11)
grid=np.zeros(((y1-y0+1)*res,(x1-x0+1)*res),dtype='uint8')
levels={'Faible':1,'Moyen':2,'Fort':3}
seen=set()
with open(src/'argile.pmtiles','rb') as f:
    reader=Reader(MmapSource(f))
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            t=reader.get(z,x,y)
            if not t:
                continue
            layer=decode(gzip.decompress(t))['rga']
            extent=layer['extent']
            polygons=[]
            for item in layer['features']:
                level=item['properties']['ALEA']
                seen.add(level)
                polygons.append((item['geometry'],levels[level]))
            if polygons:
                row,col=(y-y0)*res,(x-x0)*res
                grid[row:row+res,col:col+res]=rasterize(sorted(polygons,key=lambda t:t[1]),out_shape=(res,res),transform=from_bounds(0,0,extent,extent,res,res),dtype='uint8')

def project(xy):
    return np.column_stack(((xy[:,0]/360+.5)*n, (1-np.arcsinh(np.tan(np.deg2rad(xy[:,1])))/np.pi)*n/2))
# Exclure les autres régions et marquer Paris séparément.
masks=[(transform(shape(f['geometry']),project),4 if f['properties']['code']=='75056' else 1) for f in communes]
mask=rasterize(masks,out_shape=grid.shape,transform=from_bounds(x0,y1+1,x1+1,y0,*grid.shape[::-1]),dtype='uint8')
grid[mask==0]=0
grid[mask==4]=4
print(seen,grid.shape,np.bincount(grid.ravel()))
assert grid.max()==4 and all(np.bincount(grid.ravel())[:5]>0)
# Quatre classes d'argile (dont non renseigné) et un masque Paris.
save('argiles.txt',dict(n=n,res=res,x=x0,y=y0,w=grid.shape[1],h=grid.shape[0],grid=base64.b64encode(grid.tobytes()).decode()))
