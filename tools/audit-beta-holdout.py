"""Contrôle extérieur de fréquentation métro. Source IDFM 2025, ODbL 1.0.
Usage : python tools/audit-beta-holdout.py sources
Le dossier doit contenir l'archive cal-ferre.zip décrite dans docs/ETALONNAGE.md.
"""
import hashlib
import json
from pathlib import Path
import runpy
import sys
import polars as pl

# La sélection, les codes et les agrégats attendus sont conservés dans le fichier JS.
here = Path(__file__).parent
records = json.loads((here / "audit-beta-holdout.mjs").read_text(
    encoding="utf-8").split("const cases=")[1].split(";")[0])
folder = Path(sys.argv[1])
archive = folder / "cal-ferre.zip"
with archive.open("rb") as stream:
    digest = hashlib.file_digest(stream, "sha256").hexdigest()
if digest != "4d2ad8d00d974cf6e4d24bcf4256e658acd160d68a32272c7286b6bf765eaefc":
    raise ValueError("Archive différente de l'extrait 2025 archivé par TransitLab.")
totals = runpy.run_path(str(here / "prepare-beta-validations.py"))["totals"]
counts = totals(folder, True)
valid = True
for record in records:
    ids = record["ids"]
    days = counts.filter(pl.col("id").is_in(ids)).group_by("JOUR").agg(
        pl.col("NB_VALD").sum(), pl.col("id").n_unique().alias("n")
    ).filter(pl.col("n") == len(ids))
    median = days["NB_VALD"].median()
    print(record["key"], days.height, median, flush=True)
    valid = valid and days.height == record["days"] and median == record["observed"]
if not valid:
    raise ValueError("Au moins un agrégat de contrôle diffère de la série 2025.")
