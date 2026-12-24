# Sources des données de TransitLab Île-de-France

[Accueil](../README.md) · [Mentions des composants tiers](../THIRD_PARTY_NOTICES.md) · [Catalogue de chargement](../assets/data-catalog.json)

Inventaire du 23 décembre 2026 pour la [version du 21 décembre](https://github.com/nlz-adm/transitlab-idf/tree/3c23736c789e1dbfb5a5b489bbed85fb8039e38e). Les dates de dépôt sont en UTC. Une date de commit indique quand le fichier a changé dans TransitLab. Elle ne permet pas de dater le relevé d’origine.

La [licence MIT](../LICENSE) concerne le code original du projet. Pour réutiliser une couche, identifiez d’abord **le fichier et le champ**. Un même JSON peut regrouper des données de plusieurs producteurs et des raccords dessinés pour la carte.

| Données | Fichier ou champ | État de la provenance |
| --- | --- | --- |
| [Tracés ferroviaires](#tracés-ferroviaires) | `official-rail-traces.json` | Île-de-France Mobilités · Licence Ouverte 2.0 |
| [Réseau embarqué et arrêts](#réseau-embarqué-et-arrêts) | `network-data.json` → `lines`, `stations` | Attribution IDFM, versions d’origine à retrouver |
| [Grand Paris Express](#grand-paris-express) | Mêmes champs, filtre `planned` | Tracés identifiés, droits et origine des gares à compléter |
| [Population par IRIS](#population-par-iris) | `population-iris/*.geojson.gz` | Insee et IGN · Licence Ouverte 2.0 |
| [Hydrographie](#hydrographie) | `hydrography.geojson.gz` | OpenStreetMap · ODbL 1.0 |
| [Communes et population municipale](#communes-et-population-municipale) | `communes-fast.json`, `network-data.json`, `network-optional.json` | Millésime démographique connu, fonds géographiques à identifier |
| [Établissements, emplois et lieux](#établissements-emplois-et-lieux) | `educationPlaces`, `employmentZones`, `pois` | Sources partielles |
| [Fonds de plan](#fonds-de-plan) | Tuiles distantes et image WebP | Conditions propres aux fournisseurs |

## Crédits à conserver

Pour les jeux sous [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0), indiquez la source, au minimum le concédant, et la date de dernière mise à jour des données réutilisées. Conservez les liens des fiches et distinguez les calculs de TransitLab des données publiées. Adaptez ces crédits aux couches effectivement reproduites et à leur version.

- **Réseau officiel** — Île-de-France Mobilités, [Tracés du réseau de transport ferré d’Île-de-France](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/traces-du-reseau-ferre-idf), données mises à jour le 21 octobre 2026, Licence Ouverte 2.0. Normalisation par TransitLab.
- **Population IRIS** — Source : Insee, recensement de la population 2022, base infracommunale publiée le 16 octobre 2025. Contours…IRIS® © Insee – IGN, édition 2024, via la Région Île-de-France. Licence Ouverte 2.0. Densités calculées par TransitLab.
- **Hydrographie** — © [les contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), base du 25 octobre 2026. Extrait simplifié par TransitLab.

Les indications de crédit des autres couches sont détaillées ci-dessous. Quand la licence est inconnue, il reste à établir les droits de diffusion auprès du producteur.

## Horaires et positions estimées des rames

**Île-de-France Mobilités** · [Horaires prévus sur les lignes de transport en commun d’Île-de-France (GTFS Datahub)](https://data.iledefrance-mobilites.fr/explore/dataset/offre-horaires-tc-gtfs-idfm/information/) · [archive officielle](https://eu.ftp.opendatasoft.com/stif/GTFS/IDFM-gtfs.zip) · [PRIM Prochains passages](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/idfm-ivtr-requete_unitaire) · [Licence Mobilité](https://cloud.fabmob.io/s/eYWWJBdM3fQiFNm). Conserver le nom du producteur, la date de l’extrait et les liens vers la licence et les sources. Ces données restent séparées du code MIT. TransitLab est indépendant d’Île-de-France Mobilités, de la RATP et de la SNCF.

L’extrait de secours du 23 décembre 2026 contient 54 lignes ou groupes de services. Le calendrier inclut les exceptions et les départs après minuit. Les tracés des missions proviennent de shapes.txt. Pour les consultations unitaires, les stations sont rapprochées des zones PRIM connues sur la même ligne à moins de 250 mètres, en écartant les zones concurrentes trop proches. Dans cette édition, 44 lignes ont au moins une zone associée. La couverture effective dépend des annonces fournies.

La vue 2D affiche simultanément le métro, le RER, le tramway et le Transilien (45 lignes dans cet extrait). Le [flux global des passages PRIM](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/idfm-ivtr-requete_globale) est partagé par Cloudflare, sous Licence Mobilité. Un seul relevé est demandé pour tous les visiteurs, au plus une fois toutes les deux minutes. La vue 3D peut également interroger deux zones proches de la rame choisie toutes les 61 secondes. En simulation manuelle, les horaires GTFS sont utilisés seuls.

La correspondance utilise les identifiants de ligne et de quai, la destination quand disponible et les heures de passage. Le [référentiel des arrêts IDFM](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/arrets), sous Licence Ouverte 2.0, fournit la correspondance entre quai et zone ferroviaire. Le fichier `backend/quais-idfm.json` associe les champs arrid et zdaid des arrêts de type rail de l’[export du 24 décembre 2026](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/arrets/exports/json?select=arrid%2Czdaid%2Carrtype). Les identifiants des arrêts GTFS proviennent de stops.txt.

Le filtre du flux accepte les références de quai et de point de montée (Q, SP, ZDE et BP). Un identifiant numérique est associé uniquement à une course de sa ligne. Les noms de certains terminus ont des alias explicites, par exemple Paris Gare du Nord et Gare du Nord. Les annonces déjà utilisées par une autre course sont exclues de la seconde passe. Si PRIM regroupe des passages dans un ordre incompatible avec le tracé, cette passe cherche au moins deux quais distincts dans l’ordre du trajet, avec la même destination et des décalages qui diffèrent de 30 secondes au plus. Une heure théorique de référence explicite permet aussi un rapprochement unique. Les candidats trop proches en temps sont écartés. Ces contrôles réduisent les ambiguïtés sans garantir l’identité physique des trains.

Pour les annonces sans horaire de référence qui restent libres, une troisième passe recherche des décalages de 240 secondes au plus. Deux quais distincts au minimum doivent concorder à 45 secondes près, dans le sens du trajet, avec la même ligne et le même terminus. Au moins un passage doit encore être à venir. La course libre la plus proche doit avoir au moins 20 secondes d’avance sur sa concurrente en valeur absolue. La séquence doit respecter l’ordre des courses déjà ajustées sur ces quais et s’en écarter d’au moins 55 secondes. Deux séries disjointes à égalité ne permettent pas de conclure. Ces seuils sont des choix de calcul de TransitLab.

Sur les T1 à T8, une annonce isolée de départ de l’avant-dernier quai peut ajuster le dernier tronçon. Elle doit dater de moins de deux minutes ou concerner les deux minutes à venir, être unique pour la course, correspondre au terminus et au quai et rester à deux minutes au plus de l’horaire prévu. Le calcul exclut les autres rames proches et les annonces déjà attribuées. Le trajet final conserve la durée GTFS. Le départ est une prévision, sans confirmation du passage physique.

En vue réseau, le pourcentage PRIM est la part des courses affichées qui ont au moins une correction récente. Il varie avec la circulation et les annonces reçues. Une correction peut décaler le départ ou l’arrivée au terminus et modifier le nombre de courses en circulation. Ce pourcentage ne mesure ni la précision géographique ni la ponctualité du réseau.

Le calcul distingue les heures annoncées d’arrivée et de départ. Si elles sont identiques ou incomplètes, la durée de stationnement GTFS sert d’approximation. Entre deux annonces, le décalage évolue avec les temps de parcours prévus. La progression le long de la voie tient compte de l’accélération et du freinage. Une prévision globale expire au bout de 165 secondes. Si une correspondance est ambiguë ou périmée, les horaires servent de référence. Une rame supprimée ou déviée peut donc rester affichée. Les positions ne sont pas des mesures GPS.

Les miniatures sont des volumes dessinés pour TransitLab. Chaque famille représente un matériel plausible pour sa ligne, avec des voitures raccourcies et un nombre réduit de modules. Les lignes mixtes ont un seul modèle de référence, les groupes TER une silhouette régionale générique. Exemples documentés par la [RATP pour le MF19](https://www.ratp.fr/mf19-metro-nouvelle-generation) et [IDFM pour le Francilien et le Regio 2N](https://www.iledefrance-mobilites.fr/actualites/regio-2n-ligne-n-train). Le modèle ne permet pas de déduire la composition du train annoncé.

### Matériel roulant représenté

Les modèles sont dessinés par TransitLab. Chaque ligne a une composition de référence. Les livrées, les longueurs relatives et les détails de carrosserie sont approximatifs. Les miniatures regroupent plusieurs voitures ou modules et exagèrent la largeur pour rester lisibles. La vue « Rame entière » présente la composition de référence. Les annonces traitées ne permettent pas de connaître le numéro de parc, la livrée ou la composition exacte d’une course. Sur une ligne en renouvellement, plusieurs séries peuvent coexister.

Les références pour les tramways comprennent le [TW20 du T1](https://www.alstom.com/fr/press-releases-news/2024/12/le-tramway-citadis-nouvelle-generation-dalstom-accueille-ses-premiers-voyageurs-sur-la-ligne-t1-du-reseau-ile-de-france-mobilites), [unité double du T2](https://www.iledefrance-mobilites.fr/medias/portail-idfm/aTFkDXNYClf9n0AG_ContratFER-TRAM2025-2029_vsigne%CC%81eLP.pdf#page=759), [Translohr STE3](https://www.iledefrance-mobilites.fr/medias/portail-idfm/4ba2854e-6c27-4773-90c3-7c166617e992_raa_112_-_partie_2.pdf#page=185), [Citadis du T9](https://www.alstom.com/fr/press-releases-news/2019/12/la-premiere-rame-de-tramway-citadis-dalstom-destinee-la-ligne-tram-t9) et [Dualis du T12](https://www.iledefrance-mobilites.fr/le-reseau/projets/tram-t12/actualites/zoom-sur-le-materiel-roulant-du-tram-t12).

Les compositions varient aussi pour le [MF19 de la ligne 7 bis](https://presse.iledefrance-mobilites.fr/ligne-7-bis-une-mise-en-service-reussie-pour-le-nouveau-metro-mf19/?lang=fr), les [MP14](https://www.ratp.fr/fontenay-sous-bois-projets-atelier-catenaire-et-renouvellement-metros-sur-pneus) et les [RER NG](https://www.alstom.com/sites/alstom.com/files/2024/12/06/20241209_PR_5_additional_RER_NG_FR.pdf#page=2).

### Renouvellement

Le workflow [Horaires IDFM](../.github/workflows/horaires-idfm.yml) prépare chaque jour à 17 h 37 UTC un extrait depuis la branche principale. Seul le second travail peut écrire dans le dépôt. Il publie une liste limitée de fichiers sur la branche [horaires-idfm](https://github.com/nlz-adm/transitlab-idf/tree/horaires-idfm), sans exécuter les données téléchargées. Une erreur de validation laisse le dernier extrait publié en place. Les horaires sont répartis par ligne en JSON compressé gzip et encodé en base64. L’index indique les dates de service en jours depuis le 1er janvier 1970. L’heure de circulation est celle de Paris.

Pour reproduire l’extrait avec Node 22.12 ou ultérieur et unzip sous Linux ou tar.exe sous Windows, utiliser la date de collecte de l’archive.

```sh
node tools/build-rames.mjs IDFM-gtfs.zip 2026-12-23
node --test tools/test-rames.mjs
```

## Tracés ferroviaires

**Source confirmée.** Île-de-France Mobilités (IDFM), [fiche PRIM](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/traces-du-reseau-ferre-idf) · [export GeoJSON](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/traces-du-reseau-ferre-idf/exports/geojson) · [métadonnées](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/traces-du-reseau-ferre-idf). Licence Ouverte 2.0.

Le catalogue donne le **21 octobre 2026** pour les données. Le [rafraîchissement de la version examinée](https://github.com/nlz-adm/transitlab-idf/commit/3c23736c789e1dbfb5a5b489bbed85fb8039e38e) a modifié [official-rail-traces.json](../assets/official-rail-traces.json) le **21 décembre 2026**. Le [rafraîchissement du 23 décembre 2026](https://github.com/nlz-adm/transitlab-idf/commit/0bb6ababfe6e577e5f8959cf368ec5260228bb29) a réordonné les objets. Les deux fichiers contiennent les mêmes 1 676 objets linéaires et 56 libellés de ligne. Plusieurs géométries peuvent décrire une même ligne commerciale.

Le [workflow hebdomadaire](../.github/workflows/refresh-official-rail-traces.yml) télécharge les tracés. Le [script de préparation](../tools/refresh_official_rail_traces.py) conserve les géométries linéaires renseignées, harmonise les noms, déduit le mode, normalise la couleur et conserve un identifiant source lorsqu’il existe. La [carte](../assets/map-app.js) privilégie les tracés officiels après contrôle et conserve les lignes embarquées absentes de cet export.

## Réseau embarqué et arrêts

Le fichier [network-data.json](../assets/network-data.json), modifié le **18 octobre 2026**, réunit 233 objets linéaires et 1 257 points, projets compris. Un point représente un arrêt sur une ligne. Une correspondance peut donc apparaître plusieurs fois.

- **Tracés en service** — La carte crédite IDFM sous Licence Ouverte 2.0. L’export exact ayant servi à cette copie de secours reste à retrouver. Les noms, couleurs et modes sont stockés avec les géométries. Sur l’ensemble des 233 objets, 54 portent le marqueur `gapBridge` et représentent des raccords. Ils doivent être distingués des tronçons source.
- **Stations en service** — Le jeu de référence est [Gares et stations du réseau ferré d’Île-de-France (par ligne)](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/emplacement-des-gares-idf), produit par IDFM sous Licence Ouverte 2.0. Le [catalogue](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/emplacement-des-gares-idf) date la version consultée du 21 décembre 2026. Elle est postérieure à la copie embarquée.

Le 23 décembre 2026, **1 162 des 1 192 points hors projet** correspondaient à une entrée de l’[export IDFM](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/emplacement-des-gares-idf/exports/geojson). La [comparaison reproductible](../examples/README.md#comparer-les-noms-et-positions-des-gares) exige la même ligne (`res_com`), le même nom (`nom_gares`) et les mêmes longitude et latitude après arrondi à six décimales dans les deux fichiers.

Le premier décompte de 900 correspondances arrondissait uniquement les coordonnées de l’export IDFM. L’arrondi des deux côtés explique 262 des 292 écarts initiaux. Les **30 points restants** demandent un examen individuel. Un espace autour d’un trait d’union suffit à écarter une correspondance, comme pour [Arcueil-Cachan sur le RER B](https://github.com/nlz-adm/transitlab-idf/issues/13). Cette mesure ne permet pas de confirmer la provenance exacte de la copie d’octobre.

## Grand Paris Express

Dans [network-data.json](../assets/network-data.json), le champ `planned` repère les projets. L’état du dépôt au **18 octobre 2026** comprend sept objets linéaires et 65 points de projet.

### Tracés des lignes 15 à 18

La Métropole du Grand Paris diffuse [RAIL_LIGNE_PROJET_GPE](https://www.arcgis.com/home/item.html?id=b862362901034dad9bfa6808b193097f), couche [Lignes du Grand Paris Express](https://www.carto-metropolegrandparis.fr/server/rest/services/Lignes_du_Grand_Paris_Express/FeatureServer/8). La [fiche ArcGIS](https://www.arcgis.com/sharing/rest/content/items/b862362901034dad9bfa6808b193097f?f=json) a été modifiée le 19 juin 2025. La date d’extraction initiale reste inconnue.

Six objets du dépôt reprennent les identifiants 4, 10 et 1 (M15), 5 (M16), 11 (M17) et 8 (M18). Pour chacun, le libellé de section et des sommets concordent avec la couche métropolitaine. TransitLab reprend une sélection de géométries, associe des périodes et des couleurs et inclut un septième objet de raccord sur la M15 (`gapBridge`, 414 m déclarés).

**Crédit de provenance** — Métropole du Grand Paris, Lignes du Grand Paris Express. Les libellés M15 Est et M18 mentionnent aussi la SGP. La fiche laisse `licenseInfo` vide et le service ne renseigne pas `copyrightText`. La licence et la formulation imposée pour le crédit restent à confirmer.

### Gares et calendriers

L’interface crédite la Société des grands projets (SGP). Les points portent un nom, une ligne et, selon les cas, un ordre ou un indicateur provisoire. Les périodes affichées dépendent des attributs des lignes. Pour l’avancement actuel, consulter [le site du Grand Paris Express](https://www.grandparisexpress.fr/gpe-avance).

La fiche SGP [Point de localisation des gares du Grand Paris Express](https://www.data.gouv.fr/datasets/point-de-localisation-des-gares-du-grand-paris-express), mise à jour le 19 décembre 2016, indique une Licence Ouverte. L’archive ayant servi aux 65 points et les publications datées des calendriers restent à identifier. Rien ne permet encore d’appliquer la licence de cette fiche à l’ensemble de ces éléments.

## Population par IRIS

Les deux sources sont identifiées par l’[index IRIS](../assets/population-iris-index.json) et le [script de préparation](../tools/prepare-iris-density.py). L’index indique une génération le **26 octobre 2026**. Cette date est inscrite dans le générateur. L’heure de récupération des fichiers bruts n’a pas été conservée.

| Entrée | Producteur, version et droits | Utilisation |
| --- | --- | --- |
| [Population en 2022 – Recensement de la population, base infracommunale (Iris)](https://www.insee.fr/fr/statistiques/8647014) | Insee, publication du 16 octobre 2025, géographie au 1er janvier 2024. [Conditions de l’Insee](https://www.insee.fr/fr/information/2008466), Licence Ouverte 2.0 sauf mention contraire. | Lecture du CSV compressé, champ de population `P22_POP` et identifiant `IRIS`. |
| [Contours…IRIS®](https://data.iledefrance.fr/explore/dataset/iris/information/) | Insee et IGN, édition 2024 diffusée par la Région Île-de-France. [Métadonnées régionales](https://data.iledefrance.fr/api/explore/v2.1/catalog/datasets/iris), Licence Ouverte 2.0. | Géométries GeoJSON, code `code_iris`, nom, type et commune. |

TransitLab joint les deux tables sur le code IRIS à neuf caractères, calcule la superficie sur les polygones d’origine, puis arrondit la population divisée par la surface en km². Les contours sont ensuite simplifiés et [répartis en huit fichiers départementaux](../assets/population-iris/) au format GeoJSON gzip.

**Limite de comparaison.** L’index embarqué indique 5 264 géométries avec population. Le catalogue régional mis à jour le 4 décembre 2026 en indique 5 265. Pour reproduire le résultat, il faut retrouver l’édition archivée ou comparer les codes avant de remplacer les fichiers. Un IRIS est une unité statistique qui peut couvrir une commune entière.

## Hydrographie

**Source confirmée.** © [les contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Le champ `source` du [GeoJSON compressé](../assets/hydrography.geojson.gz) date la base du **25 octobre 2026 à 23 h 20 min 21 s UTC**. L’extrait comprend 7 162 objets.

Le [générateur](../tools/prepare-hydrography.py) lit un extrait JSON Overpass. Il sélectionne les rivières, canaux et surfaces d’eau, assemble les anneaux des relations, filtre les petites surfaces (seuil de 0,02 km²), simplifie les géométries puis compresse le résultat. La requête Overpass d’origine reste à archiver.

Pour une carte ou une image publiée, conservez un crédit lisible avec un lien vers [OpenStreetMap et sa licence](https://www.openstreetmap.org/copyright). Pour une diffusion imprimée, indiquez aussi l’adresse `https://www.openstreetmap.org/copyright`. Voir les [consignes d’attribution de l’OSMF](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines).

La couche dérivée est disponible [en téléchargement direct, version inventoriée](https://raw.githubusercontent.com/nlz-adm/transitlab-idf/3c23736c789e1dbfb5a5b489bbed85fb8039e38e/assets/hydrography.geojson.gz). Les articles 4.2 à 4.6 de l’ODbL précisent les conditions de conservation des mentions, de partage à l’identique et d’accès à la base dérivée ou aux modifications lors d’une utilisation publique.

## Communes et population municipale

| Fichier et date de dépôt | Contenu et traitement | Provenance et crédit |
| --- | --- | --- |
| [network-data.json](../assets/network-data.json), 18 octobre 2026 | Huit départements et 1 266 fiches de commune avec nom, code et centre. | Producteur, fond administratif, date et licence à identifier. Les codes Insee servent d’identifiants pour les communes. |
| [communes-fast.json](../assets/communes-fast.json), 17 octobre 2026 | 1 266 objets géographiques chargés à la demande pour les contours communaux. | Même incertitude sur le jeu source. Les conditions de la couche IRIS ne permettent pas de conclure pour ces polygones. |
| [network-optional.json](../assets/network-optional.json) → `populationDensity`, 17 octobre 2026 | 1 266 fiches avec population, surface, densité et coordonnées. | La carte indique « Source : Insee », population municipale 2022. [Populations de référence 2022](https://www.insee.fr/fr/statistiques/8290669) est la référence de comparaison. Le fichier importé, la source des surfaces et la méthode de calcul initiale restent à établir. |

Les [conditions de l’Insee](https://www.insee.fr/fr/information/2008466) s’appliquent aux données issues de son site sauf exception. Pour les fichiers composites de ce tableau, la licence et les crédits complets restent à confirmer.

## Établissements, emplois et lieux

Les [données facultatives](../assets/network-optional.json) ont changé le **17 octobre 2026**. Les [points d’intérêt](../assets/network-data.json) figurent dans la version du **18 octobre 2026**. Pour ces sélections, le dépôt ne conserve pas les exports bruts, la date de collecte, les règles de sélection complètes ni une licence vérifiable par jeu. Les liens suivants permettent de poursuivre la recherche.

| Sélection | Données observées | Producteur ou piste à vérifier |
| --- | --- | --- |
| `educationPlaces` · secondaire | 705 collèges et 338 lycées, avec code UAI, localisation et champ `capacity`. Le champ `sourceYear` indique 2025 et 2025-2026. | Ministère de l’Éducation nationale, [Annuaire de l’éducation](https://data.education.gouv.fr/explore/dataset/fr-en-annuaire-education/information/). Retrouver séparément l’origine des effectifs. |
| `educationPlaces` · supérieur | 98 entrées de type `universite`. Les valeurs de `sourceYear` vont de 1966 à 2015. Leur signification reste à établir. | [Portail du ministère chargé de l’enseignement supérieur](https://data.enseignementsup-recherche.gouv.fr/). Répertoire précis à retrouver avant d’interpréter les années ou les capacités. |
| `employmentZones` | 12 pôles représentés par un centre, un rayon et un niveau qualitatif. | Auteur et méthode de délimitation inconnus. Aucun dénombrement d’emplois dans cette couche. |
| `pois` | 12 centres commerciaux, 14 pôles de transport, 11 lieux de loisirs et 3 aéroports. Chaque fiche associe une catégorie et des coordonnées à un nom. | Producteurs à identifier. Les liens de visite, notamment vers [Paris Aéroport](https://www.parisaeroport.fr/), ne prouvent pas la provenance des coordonnées. Aucune référence précise à un export DGAC n’a été retrouvée. |

## Fonds de plan

- **Tuiles distantes** — En option, le [Worker](../backend/README.md) fournit le fond © TomTom via [Map Display](https://developer.tomtom.com/map-display-api/documentation/raster/tile). Les clés résident côté serveur. Les tuiles sont demandées pour la carte et les aperçus quand ce service est activé. Vérifier les [conditions de TomTom](https://docs.tomtom.com/legal/terms-and-conditions) avant activation et redistribution des exports.
- **Image historique** — [ign-idf-fast.webp](../assets/ign-idf-fast.webp), déposée le 17 octobre 2026. La [première version de la carte](https://github.com/nlz-adm/transitlab-idf/blob/9b2f2180bb89e9ec46f94a0e0d21e4f72c95af31/carte-interactive-ile-de-france.html) crédite « © IGN ». Le produit, le millésime et les droits de reproduction de cette image restent à identifier. Elle ne sert pas de fond par défaut à la carte actuelle.

## Prochains passages

Île-de-France Mobilités · [Prochains passages, requête unitaire](https://prim.iledefrance-mobilites.fr/fr/apis/idfm-ivtr-requete_unitaire) · Licence Mobilité. Consultation à la demande en ligne, sans enregistrement des réponses dans le cache du site. Les heures de départ ou, si absentes, d’arrivée sont affichées en heure de Paris. Les valeurs théoriques sont signalées. La zone peut regrouper plusieurs lignes et directions.

L’[index des zones](../assets/prim-stations.json) est dérivé de la [liste des gares par ligne](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/emplacement-des-gares-idf), Île-de-France Mobilités, mise à jour du 21 décembre 2026, Licence Ouverte 2.0. Le [générateur](../tools/build-prim-index.cjs) associe 1 162 fiches à 1 005 identifiants de zone via la ligne, le nom et les coordonnées arrondies à six décimales.

## Documenter une mise à jour

1. Relever le producteur, le titre, l’identifiant du jeu, le lien pérenne, le millésime, la date de mise à jour du producteur et celle du téléchargement. Consigner le nom du fichier brut et, si possible, son empreinte SHA-256.
2. Conserver la version de la licence et le libellé d’attribution. Séparer les conditions des données, des images et des services en ligne. Écarter les clés et paramètres d’authentification des exemples.
3. Décrire les champs retenus, filtres, jointures, transformations et contrôles. Pour les IRIS, actualiser aussi les millésimes inscrits dans le générateur et l’index.
4. Mettre à jour cette page, les crédits visibles et, si besoin, les [mentions tierces](../THIRD_PARTY_NOTICES.md). Pour une source encore inconnue, joindre une preuve reliant le fichier à la publication du producteur.
