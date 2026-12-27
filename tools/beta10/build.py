"""Reconstruire l'édition IDF depuis les sources vérifiées, hors du dossier publié."""
from argparse import ArgumentParser
import os
from pathlib import Path
import subprocess
import sys
from collect import collect
from common import ROOT, read


def build(raw, out, fetch=False):
    base = Path(__file__).resolve().parent
    if ROOT == out or ROOT in out.parents or raw == out:
        raise ValueError('Utiliser un dossier de calcul séparé des sources et du site')
    config = base/'idf.json'
    profile = read(config)
    collect(raw,profile,fetch)
    out.mkdir(exist_ok=True,parents=True)
    env = dict(os.environ,PYTHONDONTWRITEBYTECODE='1',POLARS_MAX_THREADS='2',OPENBLAS_NUM_THREADS='1')
    def execute(*args):
        print('Étape', *args, flush=True)
        subprocess.run(args,check=True,env=env)
    def python(name):
        execute(sys.executable,'-X','utf8',base/(name+'.py'),raw,out,config)
    def node(name):
        execute('node','--no-warnings',base/(name+'.mjs'),out,config)
    python('streets')
    python('offer')
    python('places')
    node('walk')
    node('check-walk')
    node('simulate')
    node('neighbourhoods')
    # Les tableaux de cibles sont produits après le calcul du réseau.
    python('targets')
    node('select')
    lock = read(base/'selection.json')
    actual = read(out/'selection.json')
    if actual['winner']!=lock['winner'] or actual['design']!=lock['design']:
        raise ValueError('Données de développement différentes de la référence')
    python('metro')
    node('package')
    expected = read(base/'quality.json')
    check = read(out/'products'/'quality.json')
    if expected!=check:
        bad=[name for name,sha in expected['saved'].items() if check['saved'].get(name)!=sha]
        raise ValueError('Indicateurs ou empreintes différents. Vérifier les sources et versions. '+str(bad))
    with (out/'validation-mobilite.json').open('w',encoding='utf8') as f:
        subprocess.run(['node','--no-warnings',base/'review.mjs','--final'],stdout=f,check=True,env=env)
    if read(out/'validation-mobilite.json')!=read(ROOT/'docs'/'validation-mobilite.json'):
        raise ValueError('Résultats de validation modifiés')
    print('Reconstruction vérifiée. Les fichiers publiés sont inchangés.')


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('sources', type=Path)
    parser.add_argument('calculation',type=Path)
    parser.add_argument('--fetch',action='store_true')
    a=parser.parse_args()
    build(a.sources.resolve(),a.calculation.resolve(),a.fetch)
