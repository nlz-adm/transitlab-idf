# Reproduire la consolidation de la bêta 11

[Décisions et résultats](AUDIT_BETA11.md) · [Sources](SOURCES_BETA11.md) · [Protocole](PROTOCOLE_BETA11.md) · [Complément sur les motifs](MOTIFS_BETA11.md)

## Contrôle rapide à partir des agrégats

Node.js 24.15.0 a servi aux essais locaux. Depuis la racine du dépôt, ces commandes fonctionnent hors ligne.

```sh
node tools/beta11/review.mjs
node --test tools/beta11/test.mjs
```

[review.mjs](../tools/beta11/review.mjs) relit les observations, les profils et les expositions par quai de [evidence.json](../tools/beta11/evidence.json), recalcule les bassins des stations, retrouve le coefficient sur les seules opérations de développement et contrôle les prévisions antérieures au centième ou à la précision des archives. Le test compare le résultat au [JSON de référence](validation-beta11.json). Le temps d’exécution, sensible à la charge de la machine, reste dans [costs.json](../tools/beta11/costs.json). La CI importe les tests via [la suite mobilité](../tools/test-beta-mobility.mjs). Aucune de ces commandes ne sollicite le moteur en ligne.

## Repartir du réseau et des flux

1. Reconstituer le répertoire `../calcul` et les archives `../sources` comme indiqué dans la [méthode V10](MOBILITE_BETA10.md). Les exports GTFS et gares sont variables dans le temps. Pour retrouver les résultats exacts, il faut les fichiers portant les empreintes archivées. Un fichier plus récent entraînera un refus.
2. En plus des archives V10, enregistrer le [CSV zippé des flux scolaires 2023](https://www.insee.fr/fr/statistiques/fichier/8998322/base-flux-mobilite-domicile-lieu-etude-2023_csv.zip) sous `../sources/school11.zip`. Source Insee, 25 juin 2026, Licence Ouverte 2.0. SHA-256 attendu `fe1375d695d29226831645cd8ccf854062aa1840ef968f892c30f550a3c5c78c`.
3. Utiliser Python 3.13 et les dépendances épinglées de V10. Les fichiers `b11-*` du dossier de calcul sont des intermédiaires régénérés. Conserver les sources et les calculs hors des fichiers servis par le site.

```sh
uv run --python 3.13 --no-project --with-requirements tools/beta10/requirements.txt python tools/beta11/reproduce.py ../sources ../calcul
```

[reproduce.py](../tools/beta11/reproduce.py) vérifie les [empreintes des entrées V10](../tools/beta11/inputs.json). Il produit les neuf variantes dans des processus distincts, exécute les mesures de temps des modèles de bassin, isole l’adaptateur de validation ferroviaire dans un dossier temporaire, regroupe les résultats et compare les données et le rapport à la version publiée. Les coûts matériels ne font pas partie des égalités attendues. Les calculs peuvent prendre plusieurs dizaines de minutes. Aucun recalibrage ou transfert au site n’est réalisé.

### Vérifier le temps et la charge de travail

Le fichier [costs.json](../tools/beta11/costs.json) conserve la première série. La section `repeat` contient les mêmes entrées rejouées dans l’ordre du protocole et la section `reverse` la dernière vérification des deux résolutions extrêmes dans l’ordre inverse. Les trois séries portent sur le même poste. Les durées et les pics mémoire dépendent de son état. Comparer les compteurs `scans`, `queries` et les sorties numériques des fichiers `b11-centre.json` et `b11-both.json` en excluant l’objet `cost`. Réserver un répertoire extérieur séparé `../chrono` contenant les neuf [entrées V10](../tools/beta11/inputs.json) inchangées.

```sh
node tools/beta11/routes.mjs ../chrono both
node tools/beta11/routes.mjs ../chrono centre
```

Cette vérification ne lit aucune nouvelle validation et ne réestime aucun paramètre.

### Retrouver un résultat

| Élément | Emplacement et interprétation |
| --- | --- |
| Définition des groupes | [plan.json](../tools/beta11/plan.json). `unseen` désigne les lignes entières réservées. `additional` désigne les autres lignes de contrôle, avec exclusion des stations connues. |
| Observations et profils | [observations.py](../tools/beta11/observations.py). `reserve.controls` conserve les agrégats IDFM 2025 recevables. `profiles` décrit les quatre contrôles historiques. Les deux valeurs de chaque trimestre sont les pourcentages de validations des plages de 7 à 9 h et de 16 à 19 h. |
| Routage | [routes.mjs](../tools/beta11/routes.mjs). `compact[modèle].market` contient les indicateurs simulés par quai en équivalents de flux, arrondis au centième selon la convention V10. Les variantes annexes ne conservent que les quais des quatre cas étudiés. Les relations synthétiques élémentaires ne sont pas distribuées. |
| Masse et couverture | `totals` donne les flux considérés, ceux ayant une solution et ceux empruntant le rail, pondérés par tiers pour les départs. `support` détaille les IRIS, habitants et fractions réaffectées au centre. `structure` contient les contributions de première montée et dernière descente, le rabattement initial et les changements, qui peuvent se recouper. |
| Référence et coûts | [basins.mjs](../tools/beta11/basins.mjs) et [benchmark.mjs](../tools/beta11/benchmark.mjs). Le comparateur résidentiel emploie la calibration sans emplois. Les appels à V8 et V9 conservent la même hypothèse d’extension. |
| Contrôles | [compact.mjs](../tools/beta11/compact.mjs) et [test.mjs](../tools/beta11/test.mjs). Le fichier `evidence.json` associe les simulations à leurs cibles séparées. Toute modification hors protocole des résultats doit être distinguée d’une reproduction. |
| Rapport | `rows` donne les observations et les estimations `mid`, bornes `low` et `high` par cas. `null` signifie refus. `cohorts.common` dans chaque groupe correspond à l’intersection des sept modèles, `legacy` à celle des trois bassins, `allGeo` aux quatre résolutions et `paired` au couple centre et IRIS complet. `acquired` et `lost` sont traités à part. `anomalies` et `sensitivity` détaillent les contrastes historiques. |

## Contrôler les poids géographiques à part

Ce complément descriptif est indépendant de l’exécution des variantes. Il lit exclusivement les mailles de population de V10, la liste des dix territoires et deux sources de l’Insee. Enregistrer [l’activité des résidents 2022](https://www.insee.fr/fr/statistiques/fichier/8647006/base-ic-activite-residents-2022_csv.zip) sous `../sources/residents11.zip` et le [classeur des quartiers du Grand Paris Express](https://www.insee.fr/fr/statistiques/fichier/8687967/FST2026_D2.xlsx) sous `../sources/FST2026_D2.xlsx`.

```sh
uv run --python 3.13 --no-project --with-requirements tools/beta10/requirements.txt python tools/beta11/geography.py ../sources --check
```

[geography.py](../tools/beta11/geography.py) vérifie les empreintes des fichiers et l’égalité exacte des ensembles de codes IRIS, puis contrôle les distances et rapports contre [geography.json](../tools/beta11/geography.json). La [méthode et les limites](SOURCES_BETA11.md#contrôle-des-pondérations-géographiques) précisent pourquoi ces résultats ne sont pas des cibles de fréquentation.

## Garantie et limites

L’affectation communale doit reproduire les expositions V10 sur tous les quais, avec et sans bus. Un point IRIS conservé doit disposer de ses listes d’entrée et de sortie, même si elles sont vides. Le poids réparti par zone doit sommer à un, y compris les replis. Le contrôle final exige les mêmes identifiants, les jours requis et des valeurs positives. Les signaux calculés ne sont jamais considérés comme des validations observées. Ces invariants garantissent la cohérence interne. Les erreurs empiriques sont mesurées uniquement contre les statistiques externes IDFM.
