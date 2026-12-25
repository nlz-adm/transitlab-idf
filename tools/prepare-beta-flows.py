"""RP 2023 Insee, base complète CSV. Usage : python tools/prepare-beta-flows.py flux2023.zip"""
import base64
import csv
import gzip
import io
import json
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

def region(code):
    return code[:2] in {'75','77','78','91','92','93','94','95'} and len(code)==5 and code.isdigit()

def quantize(n):
    # Ne pas faire franchir par arrondi le seuil de prudence de l'Insee.
    return min(199.9, max(0.1,round(n,1))) if n<200 else round(n,1)

names={}
rows=defaultdict(dict)
incoming=defaultdict(float)
outgoing=defaultdict(float)
with zipfile.ZipFile(sys.argv[1]) as archive:
    with archive.open('base-flux-mobilite-domicile-lieu-travail-2023.csv') as raw:
        for record in csv.DictReader(io.TextIOWrapper(raw,encoding='utf-8-sig'),delimiter=';'):
            a,b=record['CODGEO'],record['DCLT']
            if not (region(a) or region(b)):
                continue
            n=float(record['NBFLUX_C23_ACTOCC15P'])
            if n<=0:
                continue
            if region(a):
                names[a]=record['LIBGEO']
            if region(b):
                names[b]=record['L_DCLT']
            if region(a) and region(b):
                assert b not in rows[a]
                rows[a][b]=quantize(n)
            elif region(a):
                outgoing[a]+=n
            else:
                incoming[b]+=n

assert len(names)==1285 and '75056' not in names and '75120' in names
assert sum(map(len,rows.values()))==120918
payload=dict(year=2023,names=names,rows=rows,
             incoming={k:quantize(v) for k,v in incoming.items()},
             outgoing={k:quantize(v) for k,v in outgoing.items()})
dst=Path(__file__).resolve().parents[1]/'assets/etudes/flux-idf.txt'
raw=json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
dst.write_bytes(base64.b64encode(gzip.compress(raw,mtime=0))+b'\n')
print(len(names),dst.stat().st_size)
