"""Reconstruire l'audit à partir des entrées V10 archivées, sans écriture sur le site."""
from argparse import ArgumentParser
import os
from pathlib import Path
import subprocess
import sys
from observations import ROOT, digest, read, profiles, school, reserve

BASE=Path(__file__).resolve().parent


def verify(out):
    for name,value in read(BASE/'inputs.json').items():
        if digest(out/name)!=value:
            raise ValueError('Entrée V10 différente '+name)


def run(raw,out):
    if out==ROOT or ROOT in out.parents or raw==out:
        raise ValueError('Répertoire de travail distinct hors site requis')
    verify(out)
    env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1',POLARS_MAX_THREADS='2')
    def execute(script,*args,**kw):
        subprocess.run(['node','--no-warnings',BASE/(script+'.mjs'),*args],check=True,env=env,**kw)
    school(raw,out)
    profiles(raw,out)
    for variant in ['centre','both','origin','destination','local','noBus','noChange','split','school']:
        execute('routes',out,variant)
    for model in ['residents','v8','v9']:
        execute('benchmark',out,model)
    reserve(raw,out)
    execute('compact',out)
    if read(out/'b11-evidence.json')!=read(BASE/'evidence.json'):
        raise ValueError('Agrégats différents')
    with (out/'b11-report.json').open('wb') as f:
        execute('review',out/'b11-evidence.json',stdout=f)
    if read(out/'b11-report.json')!=read(ROOT/'docs/validation-beta11.json'):
        raise ValueError('Rapport différent')
    print('Reproduction vérifiée. Les coûts matériels restent spécifiques à cette exécution.')


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('archives',type=Path)
    parser.add_argument('calcul_v10',type=Path)
    args=parser.parse_args()
    run(args.archives.resolve(),args.calcul_v10.resolve())
