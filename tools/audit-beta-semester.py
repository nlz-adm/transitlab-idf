"""Contrôle temporel. Exports CSV IDFM, statistiques dérivées sous ODbL 1.0."""
from collections import defaultdict
import csv
from datetime import date
import hashlib
import json
from pathlib import Path
from statistics import median
import sys

sources=Path(sys.argv[1])
root=Path(__file__).resolve().parents[1]
projects=json.loads((root/'assets/beta-observed.js').read_text(encoding='utf-8').split('observations=')[1].strip().rstrip(';'))
report={'source':'© Île-de-France Mobilités, S1 2026, ODbL 1.0','files':{},'cases':{}}

for kind in ['surface','ferre']:
    rail=kind=='ferre'
    cases=[p for p in projects if p['key'].startswith('M')==rail]
    ids={x for p in cases for x in p['ids']}
    calendar=set()
    counts=defaultdict(lambda:defaultdict(int))
    for quarter in ['1er','2eme']:
        key='validations-reseau-'+kind+'-nombre-validations-par-jour-'+quarter+'-trimestre'
        path=sources/('audit-'+kind+'-'+quarter+'.csv')
        with path.open('rb') as f:
            digest=hashlib.file_digest(f,'sha256').hexdigest()
        with path.open(encoding='utf-8-sig',newline='') as f:
            rows=csv.DictReader(f,delimiter=';')
            fields=rows.fieldnames
            field=next(x for x in fields if x.startswith('code_stif_arret' if rail else 'id_groupofline'))
            for n,row in enumerate(rows,1):
                day=date.fromisoformat(row['jour'][:10])
                assert day.year==2026 and (day.month-1)//3==(quarter=='2eme')
                if day.weekday()>4: continue
                calendar.add(day)
                if rail and (row['code_stif_trns'].removesuffix('.0'),row['code_stif_res'].removesuffix('.0'))!=('100','110'): continue
                stop=row[field].removesuffix('.0')
                if stop in ids:
                    counts[day][stop]+=int(row['nb_vald'].removesuffix('.0'))
        report['files'][path.name]={'sha256':digest,'rows':n,'url':'https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/'+key+'/exports/csv?limit=-1&delimiter=%3B'}
    assert len(calendar)==129
    for p in cases:
        daily=[sum(counts[d][i] for i in p['ids']) for d in calendar if all(i in counts[d] for i in p['ids'])]
        assert len(daily)>=.95*len(calendar), (p['key'],len(daily))
        report['cases'][p['key']]={'days':len(daily),'expected':len(calendar),'median':median(daily) if daily else None}
print(json.dumps(report,indent=2,ensure_ascii=False))
