"""Contrôle du stockage et de la rasterisation, indépendant des observations de terrain.
Usage : python tools/audit-beta-terrain.py /dossier/sources [racine_projet]
Les sources sont ile-relief.bil et argile.pmtiles, voir docs/BETA_ETUDES.md.
"""
import hashlib
import base64,gzip,json,sys,numpy as np,shapely
from pathlib import Path
from shapely.geometry import shape
from pmtiles.reader import Reader,MmapSource
from mapbox_vector_tile import decode

src=Path(sys.argv[1])
root=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parents[1]
for path in [src/'ile-relief.bil',src/'argile.pmtiles']:
    with path.open('rb') as f:
        print(path.name,'sha256',hashlib.file_digest(f,'sha256').hexdigest(),flush=True)
def layer(s):
    return json.loads(gzip.decompress(base64.b64decode((root/'assets/etudes'/f'{s}.txt').read_bytes())))
bands=np.vstack([np.cumsum(np.frombuffer(base64.b64decode(layer('relief-'+str(i))),dtype='uint8').reshape((290,1440)),axis=1,dtype='uint8') for i in range(4)])
raw=np.fromfile(src/'ile-relief.bil',dtype='<f4').reshape((1160,1440))
valid=bands>0
dz=bands[valid].astype(float)-raw[valid]
assert np.isfinite(dz).all() and np.max(np.abs(dz))<=.5
print('Relief IGN, cellules valides, MAE, biais, max, écarts après arrondi',len(dz),np.mean(abs(dz)),np.mean(dz),max(abs(dz)),np.count_nonzero(np.rint(raw[valid])-bands[valid]),flush=True)
g=layer('argiles')
grid=np.frombuffer(base64.b64decode(g['grid']),dtype='uint8').reshape((g['h'],g['w']))
levels={'Faible':1,'Moyen':2,'Fort':3}
conf=np.zeros((4,4),dtype='int64')
edges=np.zeros((4,4),dtype='int64')
communes=json.loads((root/'assets/communes-fast.json').read_text('utf8'))['features']
paris=shape(next(t['geometry'] for t in communes if t['properties']['code']=='75056'))
n,res=g['n'],g['res']
xs=(np.arange(g['w'])+.5)/res+g['x']
ys=(np.arange(g['h'])+.5)/res+g['y']
inside=shapely.contains_xy(paris,((xs/n-.5)*360)[None,:],np.degrees(np.arctan(np.sinh(np.pi*(1-2*ys/n))))[:,None])
print('Masque Paris, centres dans le contour communal, différences',np.count_nonzero(inside),np.count_nonzero(inside!=(grid==4)),flush=True)
with (src/'argile.pmtiles').open('rb') as f:
    reader=Reader(MmapSource(f))
    for j in range(0,g['h'],res):
        for i in range(0,g['w'],res):
            tile=grid[j:j+res,i:i+res]
            use=(tile>0)&(tile<4)
            if not np.any(use):continue
            chunk=reader.get(12,g['x']+i//res,g['y']+j//res)
            assert chunk
            data=decode(gzip.decompress(chunk))['rga']
            extent=data['extent']
            # Points de contrôle au centre de la cellule, puis à 4 positions décalées vers les angles.
            yy,xx=np.where(use)
            px=(xx+np.array([[.5],[.25],[.25],[.75],[.75]]))*extent/res
            py=extent-(yy+np.array([[.5],[.25],[.75],[.25],[.75]]))*extent/res
            test=np.zeros(px.shape,dtype='uint8')
            for item in data['features']:
                poly=shape(item['geometry'])
                shapely.prepare(poly)
                mask=shapely.intersects_xy(poly,px,py)
                test[mask]=np.maximum(test[mask],levels[item['properties']['ALEA']])
            np.add.at(conf,(test[0],tile[use]),1)
            np.add.at(edges,(test[1:],tile[use]),1)
print('Lignes = classe tuile, colonnes = classe grille (0 non renseignée, 1 faible, 2 moyenne, 3 forte)')
for tag,m in [('Centres',conf),('Décalés',edges)]:
    assert m.sum()==np.count_nonzero((grid>0)&(grid<4))*(1 if tag=='Centres' else 4)
    print(tag,m.sum(),m.sum()-np.trace(m),m,sep='\n')
