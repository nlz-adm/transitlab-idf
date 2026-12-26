"""Agrégats IDFM 2025 et contrôle 2026. Voir docs/VALIDATION_SUBURBAIN.md.
Usage : python tools/prepare-beta-suburban.py sources > suburban-2025.json
"""
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median
from zipfile import ZipFile
from io import BytesIO, TextIOWrapper
import csv
import gzip
import hashlib
import json
import sys
import polars as pl

base = Path(sys.argv[1])
files = ['cal-ferre.zip', 'gares-idfm.geojson', 'gtfs-idfm.zip', 'audit-ferre-1er.csv', 'audit-ferre-2eme.csv']
source = {}
for path in files:
    with (base/path).open('rb') as f:
        source[path] = hashlib.file_digest(f, 'sha256').hexdigest()
report = {'source': '© Île-de-France Mobilités · validations ODbL 1.0, référentiel Licence Ouverte 2.0, offre Licence Mobilité',
          'sha256': source}
zdc = defaultdict(list)
zones = set()
with gzip.open(base/'gares-idfm.geojson') as f:
    for feature in json.load(f)['features']:
        p = feature['properties']
        zone = str(p['id_ref_zdc'])
        zdc[zone].append(p)
        if p['res_com'].startswith(('RER ', 'TRAIN ')) and p['idf']==1:
            zones.add(zone)

def series():
    tables = []
    with ZipFile(base/'cal-ferre.zip') as archive:
        for path in sorted(archive.namelist()):
            if '_NB_' not in path or not path.endswith('.xlsx'):
                continue
            df = pl.read_excel(BytesIO(archive.read(path)), infer_schema_length=None)
            df = df.rename({k: v for k,v in [('Date','JOUR'), ('ID_ZdC','ID_ZDC')] if k in df.columns})
            if df.schema['JOUR']==pl.String:
                fmt='%d/%m/%y' if len(df['JOUR'][0])==8 else '%d/%m/%Y'
                df=df.with_columns(pl.col('JOUR').str.to_date(fmt))
            df=df.select(pl.col('JOUR').cast(pl.Date), pl.col('NB_VALD').cast(pl.Int64),
                         pl.col('ID_ZDC','CODE_STIF_TRNS','CODE_STIF_RES','CODE_STIF_ARRET').cast(pl.String))
            tables.append(df)
    assert len(tables)==4
    year=pl.concat(tables)
    assert year['JOUR'].n_unique()==365 and year['JOUR'].dt.year().unique().to_list()==[2025]
    yield year
    tables=[]
    for file in files[-2:]:
        data=pl.read_csv(base/file,separator=';',infer_schema=False)
        zone='id_zdc' if 'id_zdc' in data.columns else 'ida'
        fields=[zone,'code_stif_trns','code_stif_res','code_stif_arret','nb_vald']
        tables.append(data.select(pl.col('jour').str.to_date('%Y-%m-%d').alias('JOUR'),
            *(pl.col(k).str.strip_suffix('.0').alias('ID_ZDC' if k==zone else k.upper()) for k in fields))
            .with_columns(pl.col('NB_VALD').cast(pl.Int64)))
    semester=pl.concat(tables)
    assert semester['JOUR'].n_unique()==181 and semester['JOUR'].min().isoformat()=='2026-01-01' and semester['JOUR'].max().isoformat()=='2026-06-30'
    yield semester

def measure(df):
    work=df.filter(pl.col('JOUR').dt.weekday()<=5)
    grouped=work.group_by('ID_ZDC','CODE_STIF_TRNS','CODE_STIF_RES','CODE_STIF_ARRET','JOUR').agg(pl.col('NB_VALD').sum())
    unique=grouped.group_by('ID_ZDC','CODE_STIF_TRNS','CODE_STIF_RES','CODE_STIF_ARRET').agg(
        pl.len().alias('days'),pl.col('NB_VALD').median().alias('median'))
    by_id=defaultdict(list)
    identity=defaultdict(set)
    for zone,op,net,stop,days,count in unique.iter_rows():
        key=(op,net,stop)
        identity[key].add(zone)
        by_id[zone].append((key,days,count))
    return {zone:entries[0] for zone,entries in by_id.items()
            if len(entries)==1 and len(identity[entries[0][0]])==1}

# Le réseau 803 est partagé par le RER C et le train V. Le seul code ne suffit jamais.
codes={'RER '+letter:('810' if i<=2 else '800','80'+str(i)) for i,letter in enumerate('ABCDE',1)}
codes.update({'TRAIN '+k:('800',v) for k,v in zip('HJKLNPRUV','853 854 853 854 852 850 851 852 803'.split())})
year,semester=map(measure,series())
reject=Counter()
records=[]
for zone in sorted(zones):
    if len(zdc[zone])!=1 or not zone.isdecimal():
        reject['sharedOrMissingZone']+=1
        continue
    station=zdc[zone][0]
    line=station['res_com']
    if zone not in year:
        reject['missingOrAmbiguousValidation']+=1
        continue
    compound,days,observed=year[zone]
    if compound[:2]!=codes[line] or not (compound[2] or '').isdecimal():
        reject['inconsistentOperatorOrCode']+=1
        continue
    if days<250 or not observed or observed<=0:
        reject['incomplete2025']+=1
        continue
    next_id,next_days,later=semester.get(zone,(None,0,None))
    record={'line':line,'zone':zone,'area':station['id_ref_zda'],'name':station['nom_gares'],
            'code':'/'.join(compound),'lat':station['geo_point_2d']['lat'],'lng':station['geo_point_2d']['lon'],
            'days':days,'target':observed,'days26':next_days,'target26':later if next_id==compound and next_days>=.95*129 else None}
    records.append(record)

# Mardi hors vacances du calendrier de service archivé. L'offre est un diagnostic a posteriori.
day='20270105'
with ZipFile(base/'gtfs-idfm.zip') as gtfs:
    def rows(name):
        return csv.DictReader(TextIOWrapper(gtfs.open(name+'.txt'),encoding='utf-8-sig',newline=''))
    active={r['service_id'] for r in rows('calendar') if r['start_date']<=day<=r['end_date'] and r['tuesday']=='1'}
    for r in rows('calendar_dates'):
        if r['date']==day:
            (active.add if r['exception_type']=='1' else active.discard)(r['service_id'])
    buses={r['route_id'] for r in rows('routes') if r['route_type']=='3'}
    rail={'IDFM:'+str(zdc[r['zone']][0]['idrefligc']) for r in records}
    route={r['trip_id']:r['route_id'] for r in rows('trips')
           if r['service_id'] in active and (r['route_id'] in buses or r['route_id'] in rail)}
    nearby=defaultdict(list)
    cells=defaultdict(list)
    for i,r in enumerate(records):
        x,y=int(r['lng']*73200/300),int(r['lat']*111320/300)
        cells[x,y].append((i,r))
    for p in rows('stops'):
        if p['location_type'] not in ('','0') or not p['stop_lon'] or not p['stop_lat']:
            continue
        lon,lat=float(p['stop_lon']),float(p['stop_lat'])
        x,y=int(lon*73200/300),int(lat*111320/300)
        for ix in [x-1,x,x+1]:
            for iy in [y-1,y,y+1]:
                for i,r in cells.get((ix,iy),[]):
                    if ((lon-r['lng'])*73200)**2+((lat-r['lat'])*111320)**2<=300**2:
                        nearby[p['stop_id']].append(i)
    stops=defaultdict(set)
    departures=defaultdict(set)
    matching={('IDFM:monomodalStopPlace:'+str(r['area']), 'IDFM:'+str(zdc[r['zone']][0]['idrefligc'])):i for i,r in enumerate(records)}
    with TextIOWrapper(gtfs.open('stop_times.txt'),encoding='utf-8-sig',newline='') as stream:
        iterator=csv.reader(stream)
        header=next(iterator)
        assert [header[i] for i in [0,2,5,7,8]]==['trip_id','departure_time','stop_id','pickup_type','drop_off_type']
        for values in iterator:
            if not ('06:00:00'<=values[2]<'10:00:00'):continue
            trip,stop=values[0],values[5]
            line=route.get(trip)
            if line in buses and (values[7]!='1' or values[8]!='1'):
                for i in nearby.get(stop,[]):stops[i].add(line)
            elif (stop,line) in matching and values[7] in ('0',''):
                departures[matching[stop,line]].add(trip)
    for i,r in enumerate(records):
        r['bus']=len(stops[i])
        r['peak']=len(departures[i])
assert len(records)+sum(reject.values())==len(zones)
report.update(zones=len(zones),rejected=dict(reject),offerDate=day,records=records)
print(json.dumps(report,ensure_ascii=False,indent=2))
