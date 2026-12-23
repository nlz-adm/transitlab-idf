# Sources et droits de redistribution · v0.1.0

[Accueil](../README.md) · [Notice de Leaflet](../THIRD_PARTY_NOTICES.md)

Inventaire contrôlé le 23 décembre 2026 pour les fichiers du tag `v0.1.0`. La licence MIT couvre les créations originales du projet. Les données restent régies par les conditions suivantes.

## Données sous Licence Ouverte 2.0

La [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0) autorise la réutilisation et la redistribution avec mention du producteur et de la date de dernière mise à jour. Signalez les adaptations et ne suggérez aucune validation officielle.

| Fichier | Attribution et version | Traitement |
| --- | --- | --- |
| [rail.js](../data/rail.js) | Île-de-France Mobilités · [Tracés du réseau de transport ferré d’Île-de-France](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/traces-du-reseau-ferre-idf) · [métadonnées](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/traces-du-reseau-ferre-idf) du 21 octobre 2026 | 1 676 géométries récupérées dans la [copie normalisée de TransitLab](https://github.com/nlz-adm/transitlab-idf/blob/3dad1bb782e78b11d3cc37684950c614d587d8d0/assets/official-rail-traces.json). Groupement par libellé, une couleur par groupe, coordonnées arrondies à cinq décimales. |
| [gares.js](../data/gares.js) | Île-de-France Mobilités · [Gares et stations du réseau ferré d’Île-de-France (par ligne)](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/emplacement-des-gares-idf) · [métadonnées](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/emplacement-des-gares-idf) du 21 décembre 2026 | [Export GeoJSON](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/emplacement-des-gares-idf/exports/geojson) du 23 décembre 2026. Pour chacune des 1 287 fiches, nom, ligne harmonisée, latitude et longitude arrondies à cinq décimales. Les pictogrammes sont écartés. |
| [territoire.js](../data/territoire.js) | Contours…IRIS® © Insee – IGN · édition 2024 via la [Région Île-de-France](https://data.iledefrance.fr/explore/dataset/iris/information/) · [fiche de licence](https://data.iledefrance.fr/api/explore/v2.1/catalog/datasets/iris) | Contours simplifiés à partir de la [copie départementale](https://github.com/nlz-adm/transitlab-idf/tree/3dad1bb782e78b11d3cc37684950c614d587d8d0/assets/population-iris) du 26 octobre 2026. Regroupement par code de commune ou d’arrondissement, suppression des segments intérieurs identiques et calcul d’un centre approximatif. De petits segments résiduels peuvent subsister. |
| [territoire.js](../data/territoire.js) | Source Insee · [Population en 2022, base infracommunale](https://www.insee.fr/fr/statistiques/8647014), publication du 16 octobre 2025, géographie au 1er janvier 2024 · [conditions de réutilisation](https://www.insee.fr/fr/information/2008466) | Population des IRIS additionnée par code puis arrondie pour hiérarchiser l’affichage des noms. |

La copie territoriale contient 5 264 IRIS pour huit départements. La fiche régionale mise à jour le 4 décembre 2026 en indique 5 265. La carte utilise la copie documentée, sans compléter les géométries avec des données d’origine indéterminée. Elle fournit 1 286 repères, dont les arrondissements de Paris.

## Cours d’eau sous ODbL 1.0

© [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), base du 25 octobre 2026 à 23 h 20 min 21 s UTC, [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

TransitLab sélectionne les 5 079 géométries linéaires des cours d’eau et canaux dans l’[extrait hydrographique](https://github.com/nlz-adm/transitlab-idf/blob/3dad1bb782e78b11d3cc37684950c614d587d8d0/assets/hydrography.geojson.gz), arrondit les points et simplifie les tronçons. La couche est indépendante des données IDFM et Insee–IGN. La **base dérivée complète** utilisée ici est distribuée sous ODbL 1.0 dans [data/eau.js](../data/eau.js), également disponible en [téléchargement direct](https://raw.githubusercontent.com/nlz-adm/transitlab-idf/v0.1.0/data/eau.js).

Pour extraire son JSON, retirer le préfixe `window.eau = ` et le point-virgule final. Chaque entrée comprend un code (1 pour rivière ou fleuve, 0 pour canal) et les points dans l’ordre latitude, longitude. Pour republier la carte, conservez un crédit visible avec le lien de licence. Pour redistribuer cette base ou une adaptation publique, respectez les obligations de partage à l’identique et d’accès à la base de l’ODbL. Voir les [consignes d’attribution](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines).

## Périmètre et vérification

Les données sont stockées dans quatre scripts locaux pour permettre l’ouverture directe du fichier HTML. Les coordonnées de ces fichiers sont en latitude puis longitude. Les projets GeoJSON exportés suivent l’ordre longitude puis latitude. Le plan SVG n’intègre aucun fond de carte.

Le [script de préparation](../tools/build-data.cjs) prend comme arguments le dossier de référence du dépôt à la [révision 3dad1bb](https://github.com/nlz-adm/transitlab-idf/tree/3dad1bb782e78b11d3cc37684950c614d587d8d0), un **nouveau dossier vide** de sortie et le fichier GeoJSON de gares IDFM. Il génère les données locales et recopie Leaflet, la licence et l’exemple. Une nouvelle extraction depuis un catalogue vivant peut produire un résultat différent.

Aucune ancienne capture du site, image IGN historique, tuile de service commercial, base composite d’arrêts, couche de projets, d’établissements ou d’emplois, ni aucun pictogramme de réseau n’est redistribué ici.
