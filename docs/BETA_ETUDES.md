# Atelier de lignes · bêta indépendante

[Ouvrir la bêta](https://nlz-adm.github.io/transitlab-idf/beta/)

## Prendre en main l’atelier

1. Dans **Extension**, choisir une ligne en service puis un terminus ou une gare de bifurcation. Le départ reste verrouillé. La couleur et le mode sont ceux de la ligne existante.
2. Cliquer sur la carte pour ajouter des arrêts. Le champ de raccordement permet aussi de sélectionner précisément une gare. Le tracé d’origine reste intact. Le bouton **Créer** permet de dessiner une ligne indépendante et d’importer un GeoJSON.
3. Dans **Faisabilité**, choisir le projet et un rayon, puis cliquer sur **Analyser le projet**. Les disques représentent les zones étudiées. Cliquer sur un tronçon dans le rapport pour le retrouver sur la carte. Après modification, relancer le calcul.
4. **Réseau** permet d’adapter les couches visibles. Masquer une ligne en service ne la retire pas de la référence statistique.

L’exemple du métro 1 illustre une variante fictive entre Château de Vincennes et Val de Fontenay. Il ne reproduit aucun dossier d’enquête publique. Les projets sont conservés dans le navigateur, séparément de la carte principale. L’export des lignes reprend le tronc principal. Les embranchements sont sauvegardés localement et inclus dans le diagnostic mais ne sont pas inclus dans le GeoJSON. Une copie de secours est conseillée avant d’effacer les données du navigateur.

## Ce que les résultats permettent de comparer

- **Géométrie** — Les distances suivent les segments directs entre arrêts, avec une projection locale approchée à la latitude de départ. Le lissage graphique, les décalages visuels des voies, les courbes d’exploitation et la profondeur ne sont pas modélisés. Les embranchements ajoutent leur propre longueur. La bêta limite chaque étude à 160 points, raccordements de branches compris.
- **Sol** — Un point au milieu de chaque intervalle de 40 m maximum sert à estimer la longueur par classe. La teinte résume le niveau le plus marqué sur le tronçon. Une petite zone peut échapper à cet échantillonnage. La grille d’exposition aux argiles mesure environ 67 m par cellule à Paris. Le masque régional et la limite de Paris sont approximatifs. Une cellule sans classe reste inconnue. À Paris, les deux périmètres du PLU sont vérifiés séparément et peuvent se chevaucher. Aucun diagnostic des carrières ou du gypse n’est effectué hors de Paris.
- **Population** — Les centres de mailles de 75 m dans l’union des disques de 500, 800 ou 1 000 m sont comptés une seule fois. Le départ d’une extension est exclu des centres de disques. Pour chaque IRIS, l’estimation est la densité multipliée par la surface échantillonnée, plafonnée à sa population. La part hors du rayon des gares ferrées en service utilise la même grille et le même rayon. La population est supposée uniforme dans chaque IRIS. La couverture décrit la part des mailles renseignées. Aucune extrapolation sur les mailles manquantes.
- **Desserte** — Une correspondance potentielle est relevée à moins de 10 m d’un point de gare regroupé, hors ligne prolongée. Ce seuil technique et la comparaison de la part de population déjà desservie à 50 % sont des choix exploratoires. Les obstacles, entrées et itinéraires piétons réels ne sont pas modélisés.
- **Contexte social et économique** — Les statistiques concernent les communes des arrêts, Paris entière pour les arrondissements. Les emplois ne sont pas additionnés à la population. Les recommandations invitent à étudier les flux dans la commune comptant le plus d’emplois salariés et les besoins des ménages modestes là où le taux de pauvreté observé est le plus élevé parmi les communes traversées aux arrêts. Une valeur indisponible reste inconnue. Il n’existe aucune pénalité liée au taux de pauvreté.

Cette pré-étude géographique ne valide ni la constructibilité ni la rentabilité. Le retrait-gonflement des argiles concerne la surface et ne décrit pas la géologie d’un tunnel. Les secteurs parisiens sont informatifs. Consulter l’[Inspection générale des carrières](https://www.paris.fr/pages/tout-savoir-sur-les-sous-sols-2317/), compléter par les études de terrain et les sondages adaptés, et comparer plusieurs variantes à une situation sans projet. Il manque notamment les flux, les temps de trajet, les coûts, la capacité, les impacts environnementaux et la concertation pour mener une [évaluation de projet de transport](https://www.ecologie.gouv.fr/sites/default/files/publications/Note%20technique%20270614.pdf).

## Sources et réutilisation

Données supplémentaires récupérées le 24 décembre 2026. La licence du code ne s’applique pas aux données. Chaque fichier compressé reste séparé des autres bases.

| Fichier dans assets/etudes | Source et traitement | Licence |
| --- | --- | --- |
| argiles.txt | BRGM / Géorisques, [carte d’exposition au retrait-gonflement des argiles 2026](https://www.georisques.gouv.fr/donnees/bases-de-donnees/retrait-gonflement-des-argiles-version-2026), [diffusion tuilée sur data.gouv.fr](https://www.data.gouv.fr/datasets/carte-des-risques-retrait-gonflement-des-argiles-2026). Classes rasterisées et découpées sur les communes franciliennes. Paris traité à part. | [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) |
| carriere.txt | © Ville de Paris, [PLU bioclimatique, anciennes carrières](https://opendata.paris.fr/explore/dataset/plub_carriere/), géométries uniquement | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| gypse.txt | © Ville de Paris, [PLU bioclimatique, dissolution du gypse](https://opendata.paris.fr/explore/dataset/plub_gypse/), géométries uniquement | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| communes.txt | Insee, [Comparateur de territoires](https://www.insee.fr/fr/statistiques/2521169), indicateurs communaux 2023, emplois salariés NBEMP_EMPFORM_2 et taux de pauvreté PR_MD60 au seuil de 60 % du niveau de vie médian. Observations disponibles de statut A. | [Conditions de l’Insee](https://www.insee.fr/fr/information/2008466), Licence Ouverte 2.0 |

Le réseau, les limites communales et la [population IRIS](DATA_SOURCES.md#population-par-iris) proviennent de la carte existante. Population Insee, recensement 2022 et Contours…IRIS® © Insee – IGN 2024. Voir [les autres attributions](DATA_SOURCES.md) et [les composants tiers](../THIRD_PARTY_NOTICES.md).

## Reproduire et tester

L’entrée beta/index.html et le module assets/beta-map.js sont des copies adaptées de la carte au commit 77013d3. Les commandes et calculs de la bêta sont séparés dans les modules beta-atelier, beta-report, beta-study et beta-study-worker. Aucune inscription de service worker, clé utilisateur ou requête PRIM. Les données sont chargées depuis le site et le traitement se fait dans le navigateur.

Pour reconstruire les quatre fichiers, déposer dans un dossier sources les fichiers suivants. Les liens de l’Insee et de Paris peuvent évoluer au fil des mises à jour.

- [argile.pmtiles](https://static.data.gouv.fr/resources/carte-des-risques-retrait-gonflement-des-argiles-2026/20260401-081931/argile-2026.pmtiles)
- [cmp.zip](https://www.insee.fr/fr/statistiques/fichier/2521169/comparateur_csv.zip)
- [carriere.geojson](https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/plub_carriere/exports/geojson)
- [gypse.geojson](https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/plub_gypse/exports/geojson)

Depuis la racine du dépôt, avec Node 22 récent ou ultérieur et uv pour la reconstruction facultative des données.

```sh
uv run --no-project --python 3.13 --with numpy --with shapely --with rasterio --with pmtiles --with mapbox-vector-tile python tools/prepare-beta-data.py sources .
node --test tools/test-beta.mjs
python -m http.server 8000 --bind 127.0.0.1
```

Ouvrir [la bêta locale](http://127.0.0.1:8000/beta/). Chaque fichier texte contient du JSON compressé avec gzip puis encodé en base64. Les deux jeux parisiens dérivés sont disponibles intégralement dans [le répertoire de données](../assets/etudes/) sous ODbL.
