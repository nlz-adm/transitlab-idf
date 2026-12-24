"""Recalcul des observations publiques IDFM 2025 sous ODbL. Voir docs/ETALONNAGE.md."""
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import json
import sys
import polars as pl

projects = [
    ["M4a","METRO 4",["1134"],["Mairie de Montrouge"],"M4"],
    ["M4b","METRO 4",["483278","483280"],["Barbara","Bagneux - Lucie Aubrac"],"M4"],
    ["M8","METRO 8",["1072"],["Créteil - Pointe du Lac"],"M8"],
    ["M11","METRO 11",["490763","490765","490767","490769","490771","490773"],["Serge Gainsbourg","Romainville - Carnot","Montreuil - Hôpital","La Dhuys","Coteaux Beauclair","Rosny-Bois-Perrier"],"M11"],
    ["M12a","METRO 12",["1073"],["Front Populaire"],"M12"],
    ["M12b","METRO 12",["483901","483899"],["Aimé Césaire","Mairie d'Aubervilliers"],"M12"],
    ["M13","METRO 13",["1007","1008"],["Les Agnettes","Les Courtilles"],"M13"],
    ["M14","METRO 14",["1006"],["Olympiades"],"M14"],
    ["T1","TRAM 1",["A01191"],[],"T1"],
    ["T2","TRAM 2",["A01192"],[],"T2"],
    ["T5","TRAM 5",["A01760"],[],"T5"],
    ["T6","TRAM 6",["A02149"],[],"T6"],
    ["T7","TRAM 7",["A02134"],[],"T7"],
    ["T8","TRAM 8",["A02150"],[],"T8"],
    ["T9","TRAM 9",["A02371"],[],"T9"],
    ["T10","TRAM 10",["A02527"],[],"T10"],
    ["T3a","TRAM 3a",["A01193"],[],"T3"],
    ["T3b","TRAM 3b",["A01757"],[],"T3"],
]


def totals(folder, rail):
    name = 'ferre' if rail else 'surface'
    frames = []
    with ZipFile(folder / ('cal-' + name + '.zip')) as archive:
        for path in sorted(archive.namelist()):
            if '_NB_' not in path or not path.endswith('.xlsx'):
                continue
            df = pl.read_excel(BytesIO(archive.read(path)), infer_schema_length=None)
            df = df.rename({k: v for k, v in [('Date', 'JOUR'), ('ID_GROUPOFLIGNE', 'ID_GROUPOFLINES')] if k in df.columns})
            if df.schema['JOUR'] == pl.String:
                fmt = '%d/%m/%y' if len(df['JOUR'][0]) == 8 else '%d/%m/%Y'
                df = df.with_columns(pl.col('JOUR').str.to_date(fmt))
            if rail:
                df = df.filter((pl.col('CODE_STIF_TRNS').cast(pl.String) == '100')
                               & (pl.col('CODE_STIF_RES').cast(pl.String) == '110'))
            column = 'CODE_STIF_ARRET' if rail else 'ID_GROUPOFLINES'
            frames.append(df.select(pl.col('JOUR').cast(pl.Date), pl.col(column).cast(pl.String).alias('id'),
                                    pl.col('NB_VALD').cast(pl.Int64)))
    d = pl.concat(frames)
    assert len(frames) == 4 and d['JOUR'].n_unique() == 365 and d['JOUR'].dt.year().unique().to_list() == [2025]
    return d.filter(pl.col('JOUR').dt.weekday() <= 5).group_by('JOUR', 'id').agg(pl.col('NB_VALD').sum())


def observations(folder):
    for rail in (True, False):
        d = totals(folder, rail)
        for key, source, ids, names, group in projects:
            if key.startswith('M') != rail:
                continue
            days = d.filter(pl.col('id').is_in(ids)).group_by('JOUR').agg(
                pl.col('NB_VALD').sum(), pl.col('id').n_unique().alias('n')).filter(pl.col('n') == len(ids))
            if key == 'T1':
                print('T1 exclu', days.group_by(pl.col('JOUR').dt.quarter()).agg(pl.col('NB_VALD').median()), file=sys.stderr)
                continue
            assert days.height >= 250, key
            yield dict(key=key, source=source, group=group, ids=ids, names=names, days=days.height,
                       observed=days['NB_VALD'].median())


if __name__ == '__main__':
    rows = list(observations(Path(sys.argv[1])))
    header = '// © Île-de-France Mobilités · validations 2025, ODbL 1.0. Voir docs/ETALONNAGE.md.'
    print(header + '\nexport const observations=[')
    for i, record in enumerate(rows):
        if float(record['observed']).is_integer():
            record['observed'] = int(record['observed'])
        print('  ' + json.dumps(record, ensure_ascii=False, separators=(',', ':')) + (',' if i+1 < len(rows) else ''))
    print('];')
