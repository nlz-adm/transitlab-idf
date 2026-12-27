"""Compilation GTFS · un seul jour de service. Aucun temps déduit des validations."""
from zipfile import ZipFile
from io import TextIOWrapper
from datetime import datetime
import csv
import numpy as np
from collections import Counter, defaultdict
from common import settings, verified, write


def seconds(s):
    h, m, sec = map(int, s.split(':'))
    if h < 0 or not 0 <= m < 60 or not 0 <= sec < 60:
        raise ValueError(s)
    return 3600*h+60*m+sec


def services(calendar, exceptions, day):
    weekday = 'monday tuesday wednesday thursday friday saturday sunday'.split()[
        datetime.strptime(day, '%Y%m%d').weekday()]
    active = {r['service_id'] for r in calendar
              if r['start_date'] <= day <= r['end_date'] and r[weekday] == '1'}
    for r in exceptions:
        if r['date'] == day:
            if r['exception_type'] not in ('1','2'):
                raise ValueError(r)
            (active.add if r['exception_type'] == '1' else active.discard)(r['service_id'])
    return active


def extract(z, out, cfg):
    def rows(name):
        return csv.DictReader(TextIOWrapper(z.open(name+'.txt'), encoding='utf-8-sig', newline=''))
    if 'frequencies.txt' in z.namelist():
        raise ValueError('Développer les services par fréquence avant compilation')
    active = services(rows('calendar'), rows('calendar_dates'), cfg['date'])
    modes = set(cfg['railTypes']+cfg['busTypes'])
    routes = {r['route_id']:r['route_type'] for r in rows('routes') if r['route_type'] in modes}
    trips = {r['trip_id']:r['route_id'] for r in rows('trips')
             if r['service_id'] in active and r['route_id'] in routes}
    stops = {r['stop_id']:r for r in rows('stops')}
    pos = {}
    def idx(s):
        return pos.setdefault(s, len(pos))
    lo, hi = min(cfg['departures']), max(cfg['departures'])+cfg['limit']
    # Un seul parcours de stop_times. Conserver la séquence réelle, même si les lignes sont mélangées.
    legs = defaultdict(list)
    rejected = set()
    with TextIOWrapper(z.open('stop_times.txt'), encoding='utf-8-sig', newline='') as stream:
        it = csv.reader(stream)
        head = next(it)
        fields = [head.index(s) for s in ('trip_id','arrival_time','departure_time','stop_id',
                                           'stop_sequence','pickup_type','drop_off_type')]
        i,j,k,m,n,p,q = fields
        for row in it:
            trip = row[i]
            if trip not in trips:
                continue
            if not row[j] or not row[k]:
                rejected.add(trip)
                continue
            dep, arr = seconds(row[k]), seconds(row[j])
            if dep < arr:
                rejected.add(trip)
            if dep < lo or arr > hi:
                continue
            legs[trip].append((int(row[n]),idx(row[m]),arr,dep,
                               int(row[p] in ('','0')),int(row[q] in ('','0'))))
    # Les heures doivent être monotones, sinon une mission amputée créerait un raccourci.
    types = [set() for _ in pos]
    route_ids = sorted(routes)
    rid = {key:i for i,key in enumerate(route_ids)}
    run_routes, events = [], []
    stats = Counter()
    for key, rows0 in sorted(legs.items()):
        seq = sorted(rows0)
        if key in rejected or any(a[0]>=b[0] or a[3]>b[2] for a,b in zip(seq,seq[1:])):
            stats['rejectedTrips'] += 1
            continue
        if len(seq) < 2:
            continue
        run = len(run_routes)
        route = trips[key]
        kind = routes[route]
        run_routes.append(rid[route])
        bus = int(kind in cfg['busTypes'])
        stats['busRuns' if bus else 'railRuns'] += 1
        for a,b in zip(seq,seq[1:]):
            types[a[1]].add(kind)
            types[b[1]].add(kind)
            flags = a[4]+2*b[5]+4*bus
            events.append((a[3],b[2],a[1],b[1],run,flags))
    if not events:
        raise ValueError('Aucun service pendant la fenêtre retenue')
    # Tri stable par départ, ordre d’un même véhicule inchangé en cas d’égalité.
    events.sort(key=lambda e:e[0])
    np.array(events, dtype='<u4').tofile(out/'events.bin')
    stats.update({'events':len(events), 'services':len(active)})
    del events, legs, trips
    transfers = {}
    for r in rows('transfers'):
        a,b = r['from_stop_id'],r['to_stop_id']
        if r['transfer_type'] != '2' or any(r.get(k) for k in ('from_route_id','to_route_id','from_trip_id','to_trip_id')):
            raise ValueError('Ce profil requiert des minima par arrêt')
        if a not in pos or b not in pos:
            stats['transfersOutside'] += 1
            continue
        t = int(r['min_transfer_time'])
        if t < 0:
            raise ValueError(r)
        # En cas de doublon retenir le plus contraignant et le signaler.
        k = pos[a],pos[b]
        if k in transfers:
            stats['duplicateTransfers'] += 1
        transfers[k] = max(transfers.get(k,0), t)
    access = defaultdict(list)
    for r in rows('pathways'):
        a,b = r['from_stop_id'],r['to_stop_id']
        if not r['traversal_time']:
            stats['noPathTime'] += 1
            continue
        def add(a,b):
            t = int(r['traversal_time'])
            if t < 0:
                raise ValueError(r)
            if stops[a]['location_type']=='2' and b in pos:
                access[pos[b]].append([a,t,1])
            elif stops[b]['location_type']=='2' and a in pos:
                access[pos[a]].append([b,t,2])
            else:
                stats['pathsOutside'] += 1
        add(a,b)
        if r['is_bidirectional']=='1':
            add(b,a)
    points, entries = [], {}
    for key,i in pos.items():
        modes_here = sorted(types[i])
        points.append([key,modes_here])
        if not modes_here:
            continue
        paths = access[i]
        # Aux arrêts de surface sans cheminement intérieur, utiliser le point d’arrêt.
        if not paths and all(m in cfg['busTypes'] or m in cfg['surfaceTypes'] for m in modes_here):
            paths = [[key,0,3]]
            stats['surfacePoints'] += 1
        elif not paths:
            stats['missingRailEntrances'] += 1
        else:
            stats['stopsWithPaths'] += 1
        for eid,t,direction in paths:
            entry = stops[eid]
            xy = [float(entry['stop_lon']),float(entry['stop_lat'])]
            entries.setdefault(eid,[*xy,[]])[2].append([i,t,direction])
    stats.update({'stops':len(pos),'entries':len(entries),'transfers':len(transfers),
                  'noSelfRule':sum((i,i) not in transfers for i in pos.values())})
    write(out/'offer.json',dict(date=cfg['date'],points=points,entries=entries,stats=dict(stats),
                                routes=route_ids,runRoutes=run_routes,
                                transfers=[[a,b,t] for (a,b),t in sorted(transfers.items())]))
    print(stats)


if __name__ == '__main__':
    raw, out, cfg = settings()
    with ZipFile(verified(raw,cfg,'gtfs-idfm.zip')) as z:
        extract(z,out,cfg)
