"""Validation uniquement · aucune microdonnée ni caractéristique personnelle en sortie."""
from collections import Counter
import polars as pl
from common import settings, verified, write, read


def aggregate(raw, out, cfg):
    f = verified(raw,cfg,'RP2023_mobpro.parquet')
    # Insee, dictionnaire RP2023, p. 124. Comptes pondérés, pas des montées.
    cols = ('still','walk','bike','motorbike','car','transit')
    a = pl.when(pl.col('COMMUNE')=='75056').then(pl.col('ARM')).otherwise(pl.col('COMMUNE'))
    flow = read(out/'flows.json')['od']
    rows = (pl.scan_parquet(f)
        .select(a.alias('a'),pl.col('DCLT').alias('b'),'TRANS','IPONDI')
        .filter(pl.col('a').str.head(2).is_in(cfg['departments']) &
                pl.col('b').str.head(2).is_in(cfg['departments']) & (pl.col('a')!=pl.col('b')))
        .group_by('a','b').agg(pl.len().alias('n'),pl.col('IPONDI').sum().alias('total'),
                  *[pl.col('IPONDI').filter(pl.col('TRANS')==str(i+1)).sum().alias(field)
                    for i,field in enumerate(cols)]).collect(engine='streaming'))
    split={'development':{}, 'holdout':{}}
    counts = Counter()
    for r in rows.iter_rows(named=True):
        a,b = r['a'],r['b']
        measured = flow.get(a,{}).get(b,0.)
        if measured < cfg['minWorkers']:
            continue
        if r['n'] < cfg['minRecords'] or r['total'] < cfg['minWorkers']:
            counts['insufficient'] += 1
            continue
        if abs(sum(r[col] for col in cols)-r['total'])>1e-5:
            raise ValueError('Nomenclature des modes non reconnue')
        # Erreur de rapprochement, jamais une marge statistique.
        if abs(measured-r['total'])>max(.1,.001*measured):
            counts['discordant'] += 1
            continue
        side='holdout' if a[:2] in cfg['holdout'] else 'development'
        split[side][a+'>'+b]=[r['n'],round(r['total'],5),*[round(r[col]/r['total'],7) for col in cols]]
    for key,block in split.items():
        write(out/(key+'.json'),{'kind':'observed','origin':'INSEE-RP2023-MOBPRO',
              'fields':['records','weighted',*cols],'rows':block})
        counts[key] = len(block)
    counts['flows'] = sum(a!=b and w>=cfg['minWorkers'] for a,row in flow.items() for b,w in row.items())
    counts['unmatched'] = counts['flows']-sum(n for key,n in counts.items() if key!='flows')
    if counts['unmatched'] < 0:
        raise ValueError('Doublons de géographie')
    write(out/'matching.json',dict(counts))
    print(counts)


if __name__ == '__main__':
    aggregate(*settings())
