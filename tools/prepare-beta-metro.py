"""Agrégats de contrôle du métro. GTFS et validations © Île-de-France Mobilités.
Les caractéristiques d'offre servent au seul diagnostic des écarts.
"""
from pathlib import Path
from statistics import median
import csv, hashlib, io, json, math, runpy, sys, zipfile
from collections import defaultdict
from datetime import date
import polars as pl

base=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1])
def digest(name):
    with (src/name).open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()
original=json.loads((base/'assets/beta-observed.js').read_text(encoding='utf8').split('observations=')[1].strip().rstrip(';'))
prior=json.loads((base/'tools/audit-beta-holdout.mjs').read_text(encoding='utf8').split('const cases=')[1].split(';')[0])
reserved=json.loads((base/'tools/fixtures/metro-reserve.json').read_text(encoding='utf8'))
cases=[x for x in original if x['key'].startswith('M')]+prior+reserved
out={'source':'© Île-de-France Mobilités · validations ODbL 1.0, horaires Licence Mobilité','sha256':{},'control':{},'service':{}}
for file in ['cal-ferre.zip','audit-ferre-1er.csv','audit-ferre-2eme.csv','gtfs-idfm.zip']:
    out['sha256'][file]=digest(file)
assert out['sha256']['cal-ferre.zip']=='4d2ad8d00d974cf6e4d24bcf4256e658acd160d68a32272c7286b6bf765eaefc'
totals=runpy.run_path(str(base/'tools/prepare-beta-validations.py'))['totals'](src,True)
later=defaultdict(lambda:defaultdict(int))
labels=defaultdict(set)
for q in ['1er','2eme']:
    with (src/('audit-ferre-'+q+'.csv')).open(encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f,delimiter=';'):
            if r['code_stif_trns'].removesuffix('.0')!='100' or r['code_stif_res'].removesuffix('.0')!='110':continue
            day=date.fromisoformat(r['jour'][:10])
            assert day.year==2026 and day.month<=6
            if day.weekday()>4:continue
            ident=r['code_stif_arret'].removesuffix('.0')
            later[day][ident]+=int(r['nb_vald'].removesuffix('.0'))
            labels[ident].add(r['libelle_arret'])
assert len(later)==129
for p in reserved:
    ids=p['ids']
    days=totals.filter(pl.col('id').is_in(ids)).group_by('JOUR').agg(
        pl.col('NB_VALD').sum(),pl.col('id').n_unique().alias('n')).filter(pl.col('n')==len(ids))
    sample=[sum(v[t] for t in ids) for v in later.values() if all(t in v for t in ids)]
    out['control'][p['key']]={'labels':{k:sorted(labels[k]) for k in ids},'days':days.height,
        'observed':days['NB_VALD'].median(),'s1days':len(sample),'s1':median(sample) if sample else None}

network=json.loads((base/'assets/network-data.json').read_text(encoding='utf8'))
centres={}
for p in cases:
    for name in p['names']:
        coord=[s['geometry']['coordinates'] for s in network['stations'] if s['properties']['line']==p['source'] and s['properties']['name']==name]
        assert len(coord)==1,name
        centres[(p['source'].split()[1],name)]=coord[0][:2]
day='20270112'
out['serviceDate']=day
archive=zipfile.ZipFile(src/'gtfs-idfm.zip')
def rows(name):
    return csv.DictReader(io.TextIOWrapper(archive.open(name+'.txt'),encoding='utf-8-sig',newline=''))
active={r['service_id'] for r in rows('calendar') if r['start_date']<=day<=r['end_date'] and r['tuesday']=='1'}
for r in rows('calendar_dates'):
    if r['date']==day:
        (active.add if r['exception_type']=='1' else active.discard)(r['service_id'])
routes={r['route_id']:(r['route_type'],r['route_short_name']) for r in rows('routes') if r['route_type'] in ('1','3')}
trips={r['trip_id']:r['route_id'] for r in rows('trips') if r['service_id'] in active and r['route_id'] in routes}
points={r['stop_id']:r for r in rows('stops') if r['stop_lat'] and r['stop_lon']}
near=defaultdict(list)
for ident,r in points.items():
    if r['location_type'] not in ('','0'):continue
    for key,(x,y) in centres.items():
        d=math.hypot((float(r['stop_lon'])-x)*73200,(float(r['stop_lat'])-y)*111320)
        if d<=300:near[ident].append((key,d))
walk=defaultdict(list)
for p in rows('pathways'):
    if p['traversal_time'] and 'StopPlaceEntrance' in p['from_stop_id']:
        walk[p['to_stop_id']].append(int(p['traversal_time']))
rail=defaultdict(set)
buses=defaultdict(set)
paths=defaultdict(set)
for r in csv.reader(io.TextIOWrapper(archive.open('stop_times.txt'),encoding='utf-8-sig',newline='')):
    trip,stop=r[0],r[5]
    if stop not in near or trip not in trips or r[7]=='1' or not ('07:00:00'<=r[2]<'09:00:00'):continue
    route=trips[trip]
    mode,line=routes[route]
    for key,d in near[stop]:
        if mode=='3':
            buses[key].add(route)
        elif line==key[0]:
            rail[key].add(trip)
            paths[key].add(stop)
for p in cases:
    details=[]
    for name in p['names']:
        k=(p['source'].split()[1],name)
        secs=[v for stop in paths[k] for v in walk[stop]]
        details.append({'name':name,'boardableMetroTrips2h':len(rail[k]) or None,'busLines300m':len(buses[k]),
                        'entrancePaths':len(secs) or None,'medianSeconds':median(secs) if secs else None})
    out['service'][p['key']]=details
print(json.dumps(out,ensure_ascii=False,indent=2))
