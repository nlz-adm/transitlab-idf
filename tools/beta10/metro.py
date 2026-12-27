"""Contrôle additionnel des stations de métro · aucune utilisation pour le réglage."""
from collections import Counter, defaultdict
from io import BytesIO
from zipfile import ZipFile
import csv
from io import TextIOWrapper
import numpy as np
import gzip
import json
import polars as pl
from common import settings, verified, write, read


def metro(raw,out,cfg):
    areas = defaultdict(list)
    refs = []
    with gzip.open(verified(raw,cfg,'gares-idfm.geojson')) as f:
        for item in json.load(f)['features']:
            p=item['properties']
            z=str(p['id_ref_zdc'])
            areas[z].append(p['res_com'])
            if p['res_com'].startswith('METRO '):
                refs.append(dict(name=p['nom_gares'],line=p['res_com'],zone=z,area=p['id_ref_zda'],route='IDFM:'+str(p['idrefligc']),
                                 lng=p['geo_point_2d']['lon'],lat=p['geo_point_2d']['lat']))
    # Les quais du métro utilisent leur identifiant propre. Appariement par ligne ET gare parente.
    with ZipFile(verified(raw,cfg,'gtfs-idfm.zip')) as z:
        parent={r['stop_id']:r['parent_station'] for r in csv.DictReader(
            TextIOWrapper(z.open('stops.txt'),encoding='utf-8-sig'))}
    offer=read(out/'offer.json')
    events=np.fromfile(out/'events.bin',dtype='<u4').reshape(-1,6)
    points=defaultdict(set)
    for idx in (2,3):
        for stop,run in np.unique(events[:,[idx,4]],axis=0):
            key,types=offer['points'][stop]
            if '1' in types:
                line=offer['routes'][offer['runRoutes'][run]]
                points[parent[key],line].add(key)
    for r in refs:
        r['platforms']=sorted(points['IDFM:'+r['zone'],r['route']])
    parts=[]
    with ZipFile(verified(raw,cfg,'cal-ferre.zip')) as z:
        for name in sorted(z.namelist()):
            if '_NB_' not in name or not name.endswith('.xlsx'):
                continue
            df = pl.read_excel(BytesIO(z.read(name)),infer_schema_length=None)
            df = df.rename({k:v for k,v in [('Date','JOUR'),('ID_ZdC','ID_ZDC')] if k in df.columns})
            if df.schema['JOUR']==pl.String:
                fmt='%d/%m/%y' if len(df['JOUR'][0])==8 else '%d/%m/%Y'
                df=df.with_columns(pl.col('JOUR').str.to_date(fmt))
            parts.append(df.select(pl.col('JOUR').cast(pl.Date), pl.col('NB_VALD').cast(pl.Int64),
                                   pl.col('ID_ZDC','CODE_STIF_TRNS','CODE_STIF_RES','CODE_STIF_ARRET').cast(pl.String)))
    df = pl.concat(parts)
    if len(parts)!=4 or df['JOUR'].n_unique()!=365 or df['JOUR'].dt.year().unique().to_list()!=[2025]:
        raise ValueError('Millésime de validation incomplet')
    sums=(df.filter(pl.col('JOUR').dt.weekday()<=5)
          .group_by('ID_ZDC','CODE_STIF_TRNS','CODE_STIF_RES','CODE_STIF_ARRET','JOUR')
          .agg(pl.col('NB_VALD').sum())
          .group_by('ID_ZDC','CODE_STIF_TRNS','CODE_STIF_RES','CODE_STIF_ARRET')
          .agg(pl.len().alias('days'),pl.col('NB_VALD').median().alias('median')))
    by_code=defaultdict(set)
    by_zone=defaultdict(list)
    for z,o,n,i,d,m in sums.iter_rows():
        by_code[o,n,i].add(z)
        by_zone[z].append((o,n,i,d,m))
    controls=[]
    reasons=Counter()
    for r in refs:
        if r['line'] not in cfg['metroHoldout']:
            continue
        z=r['zone']
        if len(areas[z])!=1 or not z.isdecimal():
            reasons['sharedOrMissingZone']+=1
        elif len(by_zone[z])!=1:
            reasons['ambiguousOrAbsent']+=1
        else:
            o,n,i,d,m=by_zone[z][0]
            if (o,n)!=('100','110') or len(by_code[o,n,i])!=1 or not (i or '').isdecimal():
                reasons['badCode']+=1
            elif d<250 or not m or m<0:
                reasons['incomplete']+=1
            else:
                controls.append(dict(**r,code=i,days=d,target=m))
    write(out/'metro.json',dict(kind='observed',source='IDFM-2025',controls=controls,
                               refs=refs,reasons=dict(reasons)))
    print(len(controls),reasons)


if __name__ == '__main__':
    metro(*settings())
