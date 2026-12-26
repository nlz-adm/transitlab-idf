"""Comptages IDFM de surface, agrégats dérivés sous ODbL 1.0.
Usage : python tools/prepare-beta-tram.py sources
"""
from collections import defaultdict
from datetime import datetime
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
from statistics import median
import sys
from zipfile import ZipFile

import polars as pl


def date(value):
    if not isinstance(value, str):
        return value.date() if isinstance(value, datetime) else value
    return datetime.strptime(value, '%d/%m/%y' if len(value) == 8 else '%d/%m/%Y').date()


def extract(folder, year):
    path = folder / ('audit-tram-2024.zip' if year == 2024 else 'cal-surface.zip')
    with path.open('rb') as f:
        digest = hashlib.file_digest(f, 'sha256').hexdigest()
    series = defaultdict(lambda: defaultdict(int))
    calendar = set()
    seen = set()
    with ZipFile(path) as z:
        files = sorted(x for x in z.namelist() if '_NB_' in x)
        assert len(files) == 4
        for file in files:
            if year == 2024:
                with z.open(file) as f:
                    header = f.readline().decode('ascii').strip().split('\t')
                    ix = [header.index(k) for k in ('JOUR', 'CODE_STIF_TRNS', 'CODE_STIF_RES',
                                                   'CODE_STIF_LIGNE', 'ID_GROUPOFLINES', 'NB_VALD')]
                    for row in f:
                        if b'A01191' not in row:
                            continue
                        fields = row.rstrip().split(b'\t')
                        day, op, network, line, group, count = [fields[i].strip().decode('ascii') for i in ix]
                        if group != 'A01191':
                            continue
                        d = date(day)
                        calendar.add(d)
                        if d.weekday() < 5:
                            series['all'][d] += int(count)
                            series[op + '/' + network + '/' + line][d] += int(count)
            else:
                df = pl.read_excel(BytesIO(z.read(file)), infer_schema_length=None)
                df = df.rename({k: v for k, v in [('Date', 'JOUR'), ('ID_GROUPOFLIGNE', 'ID_GROUPOFLINES')]
                                if k in df.columns})
                labels = df.select('LIBELLE_LIGNE', 'ID_GROUPOFLINES').unique().rows()
                for label, group in labels:
                    if re.search(r'(?i)\b(?:T|TRAM(?:WAY)?\s*)\s*(?:4|11|12|13)\b', str(label)):
                        seen.add((str(label), str(group)))
                for day, op, network, line, count in df.filter(pl.col('ID_GROUPOFLINES') == 'A01191').select(
                        'JOUR', 'CODE_STIF_TRNS', 'CODE_STIF_RES', 'CODE_STIF_LIGNE', 'NB_VALD').iter_rows():
                    d = date(day)
                    calendar.add(d)
                    if d.weekday() < 5:
                        series['all'][d] += int(count)
                        series[f'{op}/{network}/{line}'][d] += int(count)
    assert all(d.year == year for d in calendar)
    assert len(series['all']) >= 250
    result = {}
    for key, counts in sorted(series.items()):
        quarterly = [[n for d, n in counts.items() if (d.month-1)//3 == i] for i in range(4)]
        result[key] = dict(days=len(counts), median=median(counts.values()),
                           quarters=[dict(days=len(part), median=median(part) if part else None) for part in quarterly])
    return dict(file=path.name, sha256=digest, A01191=result, **({'candidateLabels': sorted(seen)} if year == 2025 else {}))


if __name__ == '__main__':
    data = {'source': '© Île-de-France Mobilités · réseau de surface · ODbL 1.0',
            'years': [extract(Path(sys.argv[1]), year) for year in (2024, 2025)]}
    print(json.dumps(data, ensure_ascii=False, indent=2))
