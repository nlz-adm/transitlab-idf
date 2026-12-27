# Bêta 10 · mobilité et données dérivées

> [Bêta 11 · comparaison des méthodes et test de la répartition par IRIS](AUDIT_BETA11.md). Le routage décrit ici reste inchangé.

[Résultats et limites](VALIDATION_BETA10.md) · [Protocole](PROTOCOLE_BETA10.md) · [Bêta indépendante](https://nlz-adm.github.io/transitlab-idf/beta/?v=10) · [Code de production](../tools/beta10/)

**Ce que l’on peut étudier** — Comment l’accès à pied, les bus et les correspondances changent-ils les destinations accessibles le matin ? Quelle perte de temps simuler si une ligne est retirée ? Quelle part du territoire le calcul représente-t-il ?

**Ce qui reste sans réponse** — Combien de voyageurs emprunteront une nouvelle ligne ? Quel temps gagneront-ils réellement ? Aucune conversion automatique en trafic, report automobile, carbone ou valeur socio-économique. Les affichages et les calculs par défaut de la [bêta 9](AUDIT_BETA9.md) restent en place. La bêta 10 fournit des données de référence et des simulations facultatives au moteur de la bêta.

## Reproduire les résultats

### À partir des agrégats distribués

Depuis la racine du dépôt, avec Node.js 24 (essai sous 24.15.0), sans clé, connexion ni téléchargement de données individuelles.

```sh
node tools/beta10/review.mjs
node tools/beta10/review.mjs --final
node --test tools/beta10/test.mjs
```

La première commande recalcule la sélection sur six départements. La deuxième ouvre aussi les contrôles réservés et fournit le [rapport complet](validation-mobilite.json). Le test compare les résultats à ce fichier. Les six empreintes de [quality.json](../tools/beta10/quality.json) portent sur le JSON décompressé et sérialisé par Node. Ce choix évite que des variations du conteneur gzip changent l’identité d’un jeu.

### Depuis les sources

Utiliser Python 3.13, Node.js 24 et [les versions des dépendances testées](../tools/beta10/requirements.txt). Les matrices binaires intermédiaires sont en petit-boutiste. Les commandes ci-dessous utilisent `uv`. Les dossiers de sources et de calcul sont distincts et extérieurs au site. Prévoir plusieurs gigaoctets libres. Conserver les fichiers du dépôt sans conversion des fins de ligne.

```sh
uv run --python 3.13 --no-project --with-requirements tools/beta10/requirements.txt python tools/beta10/test_adapters.py
uv run --python 3.13 --no-project --with-requirements tools/beta10/requirements.txt python tools/beta10/build.py ../sources ../calcul --fetch
```

Omettre `--fetch` pour une reconstruction hors ligne avec les fichiers déjà archivés. Le [manifeste francilien](../tools/beta10/idf.json) donne pour chaque fichier le nom local, l’URL, l’empreinte SHA-256 et la provenance. **Les exports GTFS et gares sont renouvelés à la même adresse.** Un téléchargement actuel ne garantit pas de retrouver la version de décembre 2026. Pour les gares, l’empreinte porte sur les octets gzip reçus sous le nom `gares-idfm.geojson`. Le collecteur refuse un contenu différent et ne remplace aucun fichier existant. Les agrégats permettent de reproduire l’évaluation si une archive brute manque.

[build.py](../tools/beta10/build.py) exécute les étapes dans l’ordre, vérifie le choix du modèle et l’empreinte des données de développement, puis compare les six produits reconstruits et les compteurs au manifeste. Il recalcule enfin le rapport depuis les agrégats du dépôt et le compare au JSON publié. Les originaux et les produits du dépôt restent en lecture seule. La reconstruction ne doit jamais transférer de parquet individuel, d’archive horaire brute ou de dossier de calcul dans la carte.

## Producteurs et périmètre des sources

| Source et attribution | Utilisation | Conditions indiquées par la source |
| --- | --- | --- |
| [Insee, flux de mobilité domicile-travail, RP 2023](https://www.insee.fr/fr/statistiques/8998300) | Actifs occupés, résidence et lieu de travail. Paris par arrondissement. | Licence Ouverte 2.0 |
| [Insee, fichier détail MOBPRO, RP 2023](https://www.insee.fr/fr/statistiques/9004795) et [dictionnaire, p. 124](https://www.insee.fr/fr/statistiques/fichier/9004795/contenu_RP2023_mobpro.pdf#page=124) | Mode principal déclaré et pondération. Agrégation locale, contrôle uniquement. | Licence Ouverte 2.0 |
| [Insee, population 2022 et contours IRIS 2024 © Insee – IGN](DATA_SOURCES.md#population-par-iris) | Population, point intérieur, densité et contrôle de sensibilité spatiale. | Licence Ouverte 2.0 |
| © [Contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), [extrait Geofabrik](https://download.geofabrik.de/europe/france/ile-de-france/index.html) au 1ᵉʳ janvier 2026 et [hydrographie simplifiée](DATA_SOURCES.md#hydrographie) au 25 octobre 2026 | Voies, obstacles et filtrage des raccordements. Les modifications et scripts de reconstruction sont dans le dépôt. | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Île-de-France Mobilités, [horaires prévus](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm) du 23 décembre 2026 | Offre théorique, entrées et minima de correspondance. [Spécification GTFS](https://gtfs.org/documentation/schedule/reference/). | [Licence Mobilité](https://cloud.fabmob.io/s/eYWWJBdM3fQiFNm) |
| Île-de-France Mobilités, [emplacements des gares](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/emplacement-des-gares-idf) du 21 décembre 2026 | Ligne, zone de correspondance, zone d’arrêt et positions. | Licence Ouverte 2.0 |
| Île-de-France Mobilités, [historique des validations du réseau ferré](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/histo-validations-reseau-ferre), 2025 | Contrôles métro et suburbains. Une validation est un enregistrement de titre. Elle ne dénombre ni toutes les montées ni les voyageurs uniques. | ODbL 1.0 |

Les conditions des sources restent distinctes de la licence MIT du code. Les entrées complémentaires de la bêta 9, dont les données de référence ferroviaires, sont inventoriées avec empreintes dans `repositoryInputs`. Voir aussi les [hypothèses de mobilité antérieures](MOBILITES.md).

## Chaîne de production

### 1. Collecte et transformations séparées

- [collect.py](../tools/beta10/collect.py) contrôle les six entrées externes et les fichiers locaux. Les adaptateurs vérifient également leurs archives.
- [streets.py](../tools/beta10/streets.py) construit les arcs orientés à partir des nœuds OSM. Les croisements sans nœud partagé restent indépendants. Liste de voies admissibles du profil, restrictions `foot` et `access`, sens piétons et obstacles. Les voies conditionnelles, intérieures et surfaciques sont écartées. Un sens unique automobile ne s’applique pas automatiquement à pied.
- [offer.py](../tools/beta10/offer.py) applique le calendrier et les exceptions du mardi **5 janvier 2027**. Il trie les passages par course puis les segments par heure de départ. Il rejette les séquences incohérentes et gère les heures au-delà de 24 h. Ce profil attend des courses explicites, des minima de type 2 par arrêt et des cheminements directs entre entrée et quai. Les services par fréquence et les règles de correspondance par course demandent un autre adaptateur.
- [places.py](../tools/beta10/places.py) conserve les flux positifs dirigés, les apports et les sorties de région à part. Il rattache les IRIS de Pierrefitte-sur-Seine (93059) à Saint-Denis (93066) pour le millésime des flux. La densité divise la population par la somme des aires projetées en km². Chaque IRIS habité est représenté par son centroïde s’il est intérieur, sinon par un point intérieur. Le repère communal est le point d’IRIS habité le plus proche du barycentre de ces points pondéré par les habitants. Les lieux de travail utilisent le même repère. Cette approximation est particulièrement fragile dans les pôles tertiaires.

### 2. Accès piéton et horaires

Les distances sont projetées en Lambert-93 et stockées en centimètres. Chaque repère ou entrée est relié au sommet le plus proche à 100 m au maximum. Un raccordement qui coupe l’eau simplifiée est écarté. Des ponts peuvent échapper à ce filtre et des obstacles non cartographiés subsister. Aucune conclusion réglementaire ou sur l’accessibilité en fauteuil.

[walk.mjs](../tools/beta10/walk.mjs) cherche les plus courts chemins par Dijkstra sur le graphe orienté et son inverse. Le scénario suppose 1,25 m/s, 1 500 m au plus de voirie de chaque côté, raccordements inclus, et 2 000 m pour la marche directe. Le temps en secondes vaut `plafond(distance / vitesse) + temps intérieur GTFS`. Les entrées et les sorties sont distinctes. En l’absence de cheminement intérieur, seuls les arrêts bus et tram de surface peuvent servir directement de point d’accès. Les feux, pentes, affluence, fermetures et vitesses individuelles ne sont pas modélisés.

Le [moteur générique](../assets/beta-mobility-engine.js) parcourt chronologiquement les segments pour chaque heure de départ. Il mémorise l’arrivée à la descente, l’heure à laquelle on peut remonter à chaque arrêt et l’état à bord de chaque course. Il respecte les interdictions de montée et de descente. Rester dans la même course n’entraîne aucune correspondance. Entre courses, appliquer une seule fois le minimum GTFS orienté. Sur un même quai sans règle, le scénario retient **120 s**, hypothèse à vérifier. Pas de chaîne de transferts sans embarquement intermédiaire.

L’itinéraire retenu minimise l’heure d’arrivée dans les 90 minutes, marche directe comprise. Une égalité entre trajets encore disponibles favorise moins d’embarquements. Aucun optimum global du nombre de changements ni préférence comportementale n’est garanti. La durée totale additionne marche d’accès et de sortie, attente résiduelle, durée minimale des correspondances et temps à bord. Le résultat décrit une offre prévue. Les retards, la saturation et le renoncement à monter restent inconnus.

### 3. Matrices, emplois et affectation

[simulate.mjs](../tools/beta10/simulate.mjs) calcule la marche et le réseau hors bus (`rail`, types GTFS 0, 1, 2 et 7), puis ouvre aussi le type 3 (`all`). Les départs ont lieu à 7 h 30, 8 h et 8 h 30, heure locale du jour de service. L’offre proche compte les lignes et les courses distinctes permettant une montée à un arrêt accessible entre 7 h 30 incluse et 8 h 30 exclue. Ce comptage ne garantit pas que chaque départ reste attrapable depuis le domicile.

Pour une destination *j*, `jobs[j]` additionne les actifs déclarant y travailler, toutes origines connues, y compris les résidents et les entrants hors région. C’est un indicateur du volume d’emploi occupé, sans localisation des établissements. Pour une origine *i* et un seuil *s*, sommer `jobs[j]` pour les autres zones *j* atteintes dans le délai *s*. Chaque zone compte une fois, même si plusieurs lignes la desservent. Les destinations non raccordées manquent au total. Les trois seuils sont 30, 45 et 60 minutes. [neighbourhoods.mjs](../tools/beta10/neighbourhoods.mjs) recommence à 8 h à partir des IRIS pour le seuil de 45 minutes, à destinations inchangées.

Pour éprouver la fréquentation, un indice de marché potentiel répartit chaque flux interzone positif en trois fractions égales. À chaque départ, si le trajet retenu emprunte le réseau hors bus, attribuer un tiers du flux à la première montée et à la dernière descente sur ce réseau, une seule fois en cas d’identifiant identique. La descente représente l’hypothèse d’une entrée au retour. Aucune redistribution d’un départ sans solution. Un trajet à pied ou uniquement en bus ne reçoit aucune affectation ferroviaire. **Ne pas additionner ces indices pour compter des personnes.** Les flux inférieurs à 200 actifs, fragiles selon l’Insee, ne servent ici qu’à cette exploration et aux agrégats. Les actifs ne se déplacent pas tous le matin, ni tous en transport collectif.

### 4. Contrôles et livrables

[targets.py](../tools/beta10/targets.py) et [metro.py](../tools/beta10/metro.py) agrègent les cibles externes après la simulation. Les étapes [sélection](../tools/beta10/select.mjs), [conditionnement](../tools/beta10/package.mjs), [qualité](../tools/beta10/quality.mjs) et [évaluation](../tools/beta10/review.mjs) restent distinctes. Aucun comptage de validation ni part modale déclarée ne pilote le routage.

| Nature | Champs et interprétation |
| --- | --- |
| Observée ou déclarée | `population`, `workers`, parts déclarées pondérées et validations IDFM. Ce sont des statistiques de sources externes avec leurs incertitudes propres. |
| Dérivée | `density`, `jobs`, `distance` en mètres, `snapCm`, `inbound` et `outbound` en nombres de quais, `lines` et `runs`. L’horaire est une donnée planifiée. |
| Estimée | `point` en longitude puis latitude, temps piétons `busSeconds` et `railSeconds`, paramètres ajustés sur les données de développement. |
| Simulée | `base`, `rail`, `all`, accessibilité temporelle, itinéraires et indices de gare. Ces sorties ne valident jamais leur propre modèle. |

Les deux lots [mobility.txt](../assets/beta10/mobility.txt) et [iris.txt](../assets/beta10/iris.txt) sont du JSON compressé en gzip puis encodé en base64. Les métadonnées donnent le profil, la date, les heures, les classes de données, les paramètres et l’ordre des colonnes.

- `zones[code].access[rail|all]` contient pour chaque seuil le minimum, la médiane et le maximum des trois totaux. `pairs` contient les relations interzones d’au moins 200 actifs, identifiées par `a` et `b`. `base` est le temps de référence en secondes. Les lignes de `rail` et `all` donnent l’index du départ, la durée, la marche, l’attente, les correspondances et le trajet à bord en secondes, puis le nombre de changements et le code de mode. Codes 0 marche seule, 1 réseau sans bus, 2 bus utilisé sans rabattement initial sur le rail, 3 bus avant le premier segment ferroviaire.
- `iris.rows` indique le code IRIS, la zone, la population, la longueur du raccordement en cm, les secondes jusqu’au bus et au réseau hors bus, puis les emplois accessibles à 8 h en 45 minutes. `centres` contient la référence communale à la même heure. La moyenne pondérée par la population n’est diffusée par le moteur que pour une zone entièrement mesurée.
- `null` ou un départ absent signifie que le calcul ne dispose pas d’une solution. Zéro peut être une valeur calculée. Les [agrégats de recherche](../tools/beta10/) séparés du chargement de la carte contiennent les parts observées de développement et de contrôle, les indices simulés et les contrôles métro.

## Expérimenter sans modifier la carte

Après reconstruction, comparer deux suppressions fictives de service d’Aubervilliers à Saint-Denis.

```sh
node tools/beta10/scenario.mjs ../calcul tools/beta10/idf.json tools/beta10/example.json
node tools/beta10/scenario.mjs ../calcul tools/beta10/idf.json tools/beta10/example-both.json
```

Le [script](../tools/beta10/scenario.mjs) accepte aussi des courses nouvelles `services`. Spécifier pour chacune `bus` et la liste `stops`, avec indice de quai `stop`, arrivée `arr` et départ `dep` en secondes lorsque requis. Les quais ajoutés sont numérotés à partir de `offer.points.length`. Donner leur nombre `newStops`, les temps d’accès et de sortie `addedAccess` et `addedExit` sous forme de couples [quai, secondes] et les correspondances `transfers` sous forme de triplets [origine, destination, secondes]. Les gains sont signés et restent absents si un trajet manque. [Exemples unitaires](../tools/beta10/test.mjs).

Le [worker de la bêta](../assets/beta-study-worker.js) accepte ces messages depuis un client de calcul.

```js
const worker = new Worker('/transitlab-idf/assets/beta-study-worker.js?v=10', {type: 'module'})
worker.onmessage = ({data}) => console.log(data.result ?? data.error)
worker.postMessage({id: 1, type: 'mobility', zones: ['93001', '93066']})
```

`type: 'service'` prend `base`, `plan` et `query` au format de `compareServices`. `includeMobility: true` joint facultativement le contexte des territoires à une analyse de projet. Le chargement de ces deux fichiers est à la demande. Le champ `forecast` reste nul. Aucun appel supplémentaire à PRIM ou à TomTom.

## Transposer le calcul

La recherche sur graphe et le parcours des horaires ne dépendent ni des numéros de département ni d’une échelle de trafic française. Fournir des temps en secondes, des arcs orientés et les hypothèses locales. Les adaptateurs Insee et IDFM, le Lambert-93, les seuils de diffusion et la géographie de validation sont propres à ce profil. Pour un autre pays, fournir des adaptateurs et un profil distincts, vérifier les unités, les droits et les conventions d’arrêt, puis figer un nouveau protocole avec témoins locaux. `build.py` orchestre uniquement l’édition francilienne. Aucun coefficient de demande ou d’affectation de ce profil n’est une valeur par défaut internationale.
