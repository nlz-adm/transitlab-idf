"""Contrôle descriptif des pondérations des IRIS. Aucun accès aux cibles ni au routage."""
from argparse import ArgumentParser
import csv
import gzip
from io import TextIOWrapper
import json
from math import fsum, isfinite
from pathlib import Path
import sys
from zipfile import ZipFile

import polars as pl

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'beta10'))
from common import ROOT, digest, read

INPUTS = {
    'residents11.zip': 'f4aefb7fab425b9f7eb802e2afb475908bbf2186e0d88f542cf7a67fc70623cb',
    'FST2026_D2.xlsx': '4fdfdf6b64bd39b623018e86f322e7ed18b9af88633addee00cb68a6ddd89883',
}
FIELDS = ('P22_ACTOCC15P', 'C22_ACTOCC15P_TCOM')
# Homonymes des pôles examinés. La Courneuve Six Routes et 8 Mai 1945 sont distincts.
DISTRICTS = ('BPP', 'VLA', 'PDS')


def variation(p, q):
    if not p or p.keys() != q.keys():
        raise ValueError('Mailles différentes')
    if not all(isfinite(x) and x >= 0 for row in (p, q) for x in row.values()):
        raise ValueError('Effectif invalide')
    a, b = fsum(p.values()), fsum(q.values())
    if not a or not b:
        raise ValueError('Total nul')
    return round(50 * fsum(abs(p[k] / a - q[k] / b) for k in p), 4)


def origins(path):
    focus = read(HERE / 'plan.json')['focus']
    manifest = read(HERE.parent / 'beta10/idf.json')['repositoryInputs']
    people = {z: {} for z in focus}
    for dept in sorted({z[:2] for z in focus}):
        name = f'assets/population-iris/{dept}.geojson.gz'
        if digest(ROOT / name) != manifest[name]:
            raise ValueError('Géographie différente')
        with gzip.open(ROOT / name) as file:
            for feature in json.load(file)['features']:
                p = feature['properties']
                zone, code = p['communeCode'], p['code']
                if zone in people:
                    if not code.startswith(zone) or code in people[zone]:
                        raise ValueError('IRIS ambigu')
                    people[zone][code] = p['population']
    active = {z: {key: {} for key in FIELDS} for z in focus}
    with ZipFile(path) as archive:
        with TextIOWrapper(archive.open('base-ic-activite-residents-2022.CSV'), encoding='utf-8-sig') as file:
            for row in csv.DictReader(file, delimiter=';'):
                z, code = row['COM'], row['IRIS']
                if z in active:
                    for key in FIELDS:
                        if code in active[z][key]:
                            raise ValueError('Doublon Insee')
                        active[z][key][code] = float(row[key])
    return {z: dict(iris=len(p), inhabited=sum(v > 0 for v in p.values()),
                    population=sum(p.values()), variationPct={k: variation(p, active[z][k]) for k in FIELDS})
            for z, p in people.items()}


def districts(path):
    rows = pl.read_excel(path, sheet_name='Tableau complémentaire', has_header=False,
                         infer_schema_length=None).rows()
    if 'Population' not in rows[1][5] or 'emplois salariés' not in rows[1][10]:
        raise ValueError('Colonnes différentes')
    result = {}
    for row in rows:
        code = row[1]
        if code not in DISTRICTS:
            continue
        pop, jobs = int(row[5]), int(row[10])
        if code in result or pop <= 0 or jobs < 0:
            raise ValueError('Quartier ambigu ou données absentes')
        result[code] = dict(name=row[0], population=pop, paidJobs=jobs,
                            paidJobsPer100Residents=round(100 * jobs / pop, 3))
    if set(result) != set(DISTRICTS):
        raise ValueError('Quartier manquant')
    return result


def audit(raw):
    for name, sha in INPUTS.items():
        if digest(raw / name) != sha:
            raise ValueError('Source Insee différente ' + name)
    return dict(kind='derived', year=2022, inputs=INPUTS, zones=origins(raw / 'residents11.zip'),
                districts800m=districts(raw / 'FST2026_D2.xlsx'))


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('archives', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    result = audit(args.archives)
    if args.check and result != read(HERE / 'geography.json'):
        raise ValueError('Contrôle géographique non reproduit')
    print(json.dumps(result, indent=2, ensure_ascii=False))
