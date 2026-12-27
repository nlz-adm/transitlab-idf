"""Collecte explicite. Aucun remplacement silencieux d'un millésime archivé."""
from pathlib import Path
from argparse import ArgumentParser
import shutil
import tempfile
from urllib.request import urlopen
from common import ROOT, digest, read


def collect(raw, profile, fetch=False):
    raw.mkdir(exist_ok=True, parents=True)
    missing = []
    for name,(url,expected,_) in profile['sources'].items():
        if Path(name).name != name or not url.startswith('https://'):
            raise ValueError('Fichier ou URL invalide')
        target = raw/name
        if not target.exists() and fetch:
            with tempfile.TemporaryDirectory(dir=raw) as tmp:
                stage=Path(tmp)/'download'
                with urlopen(url, timeout=180) as r, stage.open('wb') as f:
                    shutil.copyfileobj(r, f)
                if digest(stage)==expected:
                    with stage.open('rb') as f, target.open('xb') as dest:
                        shutil.copyfileobj(f,dest)
                else:
                    print('Autre version disponible, ignorée', name, digest(stage))
        if not target.exists() or digest(target)!=expected:
            missing.append(name)
        else:
            print('Vérifié', name)
    for name,expected in profile['repositoryInputs'].items():
        if digest(ROOT/name)!=expected:
            missing.append(name)
    if missing:
        raise SystemExit('Instantanés absents ou différents · '+', '.join(missing))


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('sources', type=Path)
    parser.add_argument('--fetch',action='store_true',help='Télécharger les fichiers publics manquants')
    parser.add_argument('--profile', type=Path, default=Path(__file__).with_name('idf.json'))
    args = parser.parse_args()
    collect(args.sources,read(args.profile),args.fetch)
