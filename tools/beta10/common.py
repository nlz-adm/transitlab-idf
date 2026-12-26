"""Outils communs de construction hors ligne. Aucun accès réseau implicite."""
from pathlib import Path
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parents[2]


def settings():
    if len(sys.argv) not in (3, 4):
        raise SystemExit("Arguments attendus · dossier sources, dossier de calcul, [profil.json]")
    raw, out = map(Path, sys.argv[1:3])
    out.mkdir(exist_ok=True, parents=True)
    file = Path(sys.argv[3]) if len(sys.argv) == 4 else Path(__file__).with_name("idf.json")
    return raw, out, read(file)


def digest(file):
    with file.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def verified(raw, profile, name):
    path = raw / name
    if digest(path) != profile['sources'][name][1]:
        raise ValueError(f"{name} ne correspond pas au millésime annoncé")
    return path


def read(file):
    return json.loads(file.read_text('utf8'))


def write(file, data):
    file.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, sort_keys=True,
                               separators=(',', ':'))+'\n', encoding='utf8', newline='\n')
