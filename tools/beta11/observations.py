"""Réserves, flux scolaires et profils. Aucune valeur individuelle ne sort des archives."""
import csv
import gzip
import json
import shutil
import sys
import tempfile
from pathlib import Path
from statistics import median
from zipfile import ZipFile
from io import BytesIO, TextIOWrapper

import polars as pl
from shapely.geometry import shape, Point

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'tools/beta10'))
from common import read, write, verified, digest
from metro import metro

PLAN = read(Path(__file__).with_name('plan.json'))
CFG = read(ROOT/'tools/beta10/idf.json')
SCHOOL = 'fe1375d695d29226831645cd8ccf854062aa1840ef968f892c30f550a3c5c78c'
ANOMALIES = ('M5-1985', 'M7-1987', 'M7-1985', 'M9-1934')


def known():
    original = (ROOT/'assets/beta-observed.js').read_text('utf8').split('observations=')[1]
    history = (ROOT/'tools/audit-beta-holdout.mjs').read_text('utf8').split('const cases=')[1].split(';')[0]
    return [r for r in json.loads(original.strip().rstrip(';')) if r['source'].startswith('METRO ')] + \
        json.loads(history) + read(ROOT/'tools/fixtures/metro-reserve.json')


def reserve(raw, out):
    # L'adaptateur V10 écrit metro.json. L'isoler pour ne pas modifier la référence.
    with tempfile.TemporaryDirectory(dir=out) as name:
        tmp = Path(name)
        for f in ['events.bin','offer.json']:
            shutil.copyfile(out/f, tmp/f)
        metro(raw,tmp,dict(CFG,metroHoldout=PLAN['unseen']+PLAN['additional']))
        result = read(tmp/'metro.json')
    if result['refs'] != read(out/'metro.json')['refs'] or PLAN['minDays'] != 250:
        raise ValueError('Appariement ou critère V10 modifié')
    old = {code for x in known() for code in x['ids']}
    old.update(x['code'] for x in read(out/'metro.json')['controls'])
    shapes = []
    for d in sorted({k[:2] for k in PLAN['focus']}):
        rel = 'assets/population-iris/'+d+'.geojson.gz'
        if digest(ROOT/rel)!=CFG['repositoryInputs'][rel]:
            raise ValueError('Géographie différente')
        with gzip.open(ROOT/rel) as f:
            for x in json.load(f)['features']:
                zone = x['properties']['communeCode']
                if zone in PLAN['focus']:
                    shapes.append((zone,shape(x['geometry'])))
    controls=[]
    for p in result['controls']:
        if p['code'] in old:
            result['reasons']['knownCode']=result['reasons'].get('knownCode',0)+1
            continue
        hits={k for k,g in shapes if g.covers(Point(p['lng'],p['lat']))}
        controls.append(dict(p,focus=sorted(hits)))
    if len({p['code'] for p in controls})!=len(controls):
        raise ValueError('Observation répétée')
    write(out/'b11-reserve.json',dict(kind='observed',source='IDFM-2025',
          controls=controls,reasons=result['reasons']))


def school(raw,out):
    path=raw/'school11.zip'
    if digest(path)!=SCHOOL:
        raise ValueError('Archive Insee scolaire différente')
    zones=read(out/'zones.json')
    od={}
    with ZipFile(path) as z:
        with TextIOWrapper(z.open('base-flux-mobilite-domicile-lieu-etude-2023.csv'),encoding='utf-8-sig') as f:
            for r in csv.DictReader(f,delimiter=';'):
                a,b=r['CODGEO'],r['DCETU']
                if a not in zones or b not in zones or a==b:
                    continue
                n=float(r['NBFLUX_C23_SCOL02P'])
                if n<0 or b in od.setdefault(a,{}):
                    raise ValueError('Flux incorrect ou dupliqué')
                if n>0:
                    od[a][b]=n
    write(out/'b11-school-od.json',dict(od=od,source='Insee RP 2023 SCOL02P',kind='observed'))


def profiles(raw,out):
    groups={x['key']:x['ids'] for x in known() if x['key'] in ANOMALIES}
    codes=sum(groups.values(),[])
    daily,profiles=[],{x:[] for x in codes}
    with ZipFile(verified(raw,CFG,'cal-ferre.zip')) as z:
        for name in sorted(z.namelist()):
            if not name.endswith('.xlsx'):
                continue
            t=pl.read_excel(BytesIO(z.read(name)),infer_schema_length=None)
            t=t.filter((pl.col('CODE_STIF_TRNS').cast(pl.String)=='100') &
                       (pl.col('CODE_STIF_RES').cast(pl.String)=='110') &
                       pl.col('CODE_STIF_ARRET').cast(pl.String).is_in(codes))
            if '_NB_' in name:
                if 'Date' in t.columns:
                    t=t.rename({'Date':'JOUR'})
                if t.schema['JOUR']==pl.String:
                    fmt='%d/%m/%y' if len(t['JOUR'][0])==8 else '%d/%m/%Y'
                    t=t.with_columns(pl.col('JOUR').str.to_date(fmt))
                daily.append(t.select(pl.col('JOUR').cast(pl.Date),pl.col('CODE_STIF_ARRET').cast(pl.String),
                                       pl.col('NB_VALD').cast(pl.Int64)))
            elif '_PROFIL_' in name:
                for code in codes:
                    rows=t.filter((pl.col('CODE_STIF_ARRET').cast(pl.String)==code)&(pl.col('CAT_JOUR')=='JOHV'))
                    vals=rows.select('TRNC_HORR_60',pl.col('Pourcentage_validations').cast(pl.Float64)).rows()
                    v=dict(vals)
                    if len(v)!=len(vals) or abs(sum(v.values())-100)>0.5:
                        raise ValueError((name,code,'profil incomplet',sum(v.values())))
                    def percentage(hours):
                        return round(sum(v[f'{i}H-{i+1}H'] for i in hours),3)
                    profiles[code].append([percentage([7,8]),percentage([16,17,18])])
    daily=pl.concat(daily)
    stats={}
    for k,ids in groups.items():
        days=(daily.filter(pl.col('CODE_STIF_ARRET').is_in(ids)).group_by('JOUR')
              .agg(pl.col('NB_VALD').sum(),pl.col('CODE_STIF_ARRET').n_unique().alias('n'))
              .filter(pl.col('n')==len(ids)))
        vals={key:[v for d,v,_ in days.rows() if (d.weekday()>=5)==weekend]
              for key,weekend in [('week',False),('end',True)]}
        stats[k]={key:dict(n=len(v),median=median(v)) for key,v in vals.items()}
        stats[k]['quarters']={i:profiles[i] for i in ids}
        # Médiane de chaque station sur les mêmes jours complets que l'opération.
        complete={d for d,_,_ in days.rows() if d.weekday()<5}
        stats[k]['stations']={}
        for code in ids:
            sums=daily.filter(pl.col('CODE_STIF_ARRET')==code).group_by('JOUR').agg(pl.col('NB_VALD').sum())
            stats[k]['stations'][code]=median(v for d,v in sums.rows() if d in complete)
    if any(len(x)!=4 for x in profiles.values()):
        raise ValueError('Trimestre manquant')
    write(out/'b11-profiles.json',stats)


if __name__=='__main__':
    raw,out=map(Path,sys.argv[1:3])
    for step in sys.argv[3:]:
        {'school':school,'profiles':profiles,'reserve':reserve}[step](raw,out)
