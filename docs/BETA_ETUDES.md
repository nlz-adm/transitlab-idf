# Atelier de lignes · bêta indépendante

> **Bêta 10** · [Calcul des itinéraires et données dérivées](MOBILITE_BETA10.md) · [Contrôles sur les observations](VALIDATION_BETA10.md). Ces diagnostics expérimentaux restent séparés des estimations affichées ci-dessous.

> Voir le [deuxième audit scientifique](AUDIT_BETA9.md) pour les résultats par projet, les exclusions et les limites de transfert de la bêta 9.

[Ouvrir la bêta](https://nlz-adm.github.io/transitlab-idf/beta/?v=13) · [Arbitrage des variantes, calculs et contrôles](ARBITRAGE_BETA.md) · [Limites de la fréquentation](AUDIT_BETA11.md)

[Résultats de l’audit scientifique, erreurs et limites](AUDIT_SCIENTIFIQUE.md)

## Prendre en main l’atelier

1. Dans **Extension**, choisir une ligne en service puis un terminus ou une gare de bifurcation. Le départ reste verrouillé. La couleur et le mode sont ceux de la ligne existante.
2. Cliquer sur la carte pour ajouter des arrêts. Le champ de raccordement permet aussi de sélectionner précisément une gare. Le tracé d’origine reste intact. Le bouton **Créer** permet de dessiner une ligne indépendante et d’importer un GeoJSON.
3. Dans **Faisabilité**, choisir le projet et un rayon, puis cliquer sur **Analyser le projet**. Les disques représentent les zones étudiées. Cliquer sur un tronçon dans le rapport pour le retrouver sur la carte. Après modification, relancer le calcul.
4. **L’arbitrage est automatique.** Lire en tête du rapport l’insertion à étudier, le tronçon à vérifier et les comparaisons de coût et de carbone. **Examiner une variante** permet de consulter une autre option. Les avis, devis et inventaires détaillés sont facultatifs. Ils restent séparés en mémoire pour le tracé courant et ne sont ni enregistrés dans le GeoJSON ni conservés après rechargement.
5. **Réseau** permet d’adapter les couches visibles. Masquer une ligne en service ne la retire pas de la référence statistique.

L’exemple du métro 1 illustre une variante fictive entre Château de Vincennes et Val de Fontenay. Il ne reproduit aucun dossier d’enquête publique. Les projets sont conservés dans le navigateur, séparément de la carte principale. Les deux exports GeoJSON incluent désormais les noms d’arrêts, les correspondances, les zones tarifaires, l’origine d’extension et les embranchements pour réimport dans TransitLab. Une copie de secours reste conseillée avant d’effacer les données du navigateur.

## Ce que les résultats permettent de comparer

- **Géométrie** — Les distances suivent les segments directs entre arrêts, avec une projection locale approchée à la latitude fixe de 48,85°. Le lissage graphique, les décalages visuels des voies, les courbes d’exploitation et la profondeur ne sont pas modélisés. Les embranchements ajoutent leur propre longueur. Les retracés colinéaires détectés à 1 cm près sont refusés. Les voies parallèles, croisements à des niveaux différents et travaux communs exigent des métrés distincts. La bêta limite chaque étude à 160 points, raccordements de branches compris.
- **Sol** — Chaque segment direct est découpé aux limites des mailles et des polygones. Les contacts ponctuels sont signalés sans créer de longueur. La teinte résume le niveau le plus marqué sur le tronçon. La grille d’exposition aux argiles mesure environ 67 m par cellule à Paris. Le masque régional et la limite de Paris sont approximatifs. Une cellule sans classe reste inconnue. À Paris, les deux périmètres du PLU sont vérifiés séparément et peuvent se chevaucher. Aucun diagnostic des carrières ou du gypse n’est effectué hors de Paris.
- **Population** — Les centres de mailles de 75 m dans l’union des disques de 500, 800 ou 1 000 m sont comptés une seule fois. Le départ d’une extension est exclu des centres de disques. Pour chaque IRIS, l’estimation est la densité multipliée par la surface échantillonnée, plafonnée à sa population. La part hors du rayon des gares ferrées en service utilise la même grille et le même rayon. La population est supposée uniforme dans chaque IRIS. La couverture décrit la part des mailles renseignées. Aucune extrapolation sur les mailles manquantes.
- **Desserte** — Une correspondance potentielle est relevée à 250 m au plus d’un point du réseau de référence, hors ligne prolongée. Ce seuil technique et la comparaison de la part de population déjà desservie à 50 % sont des choix exploratoires. Les obstacles, entrées et itinéraires piétons réels ne sont pas modélisés.
- **Contexte social et économique** — Les statistiques concernent les communes des arrêts, Paris entière pour les arrondissements. Les emplois ne sont pas additionnés à la population. Les recommandations invitent à étudier les flux dans la commune comptant le plus d’emplois salariés et les besoins des ménages modestes là où le taux de pauvreté observé est le plus élevé parmi les communes traversées aux arrêts. Une valeur indisponible reste inconnue. Il n’existe aucune pénalité liée au taux de pauvreté.

Cette pré-étude géographique ne valide ni la constructibilité ni la rentabilité. Le retrait-gonflement des argiles concerne la surface et ne décrit pas la géologie d’un tunnel. Les secteurs parisiens sont informatifs. Consulter l’[Inspection générale des carrières](https://www.paris.fr/pages/tout-savoir-sur-les-sous-sols-2317/), compléter par les études de terrain et les sondages adaptés, et comparer plusieurs variantes à une situation sans projet. Il manque notamment les flux, les temps de trajet, le chiffrage détaillé, la capacité, les impacts environnementaux et la concertation pour mener une [évaluation de projet de transport](https://www.ecologie.gouv.fr/sites/default/files/publications/Note%20technique%20270614.pdf).

## Trajets et pôles d’emploi

Ouvrir **Domicile-travail · temps simulés** dans le rapport. Comparer les principaux départs et arrivées par commune ou arrondissement, ou les trajets vers dix pôles régionaux. Les [sources, hypothèses et tests de fréquentation](MOBILITES.md) décrivent l’utilisation des emplois dans l’estimation du métro.

## Étalonnage et comparaisons

Consulter les [projets réalisés, les validations de 2025 et les erreurs mesurées](ETALONNAGE.md). Les simulations de validations et de voyages des résidents sont désactivées par défaut. Elles se règlent séparément dans **Modifier les hypothèses**, sans report dans le bilan.

## Bilan socio-économique (exploratoire)

Le module **Facultatif · bilan carbone détaillé et VAN** simule, sous conditions, les coûts d’exploitation annuels, les heures économisées, les émissions de CO₂ évitées et une partie des avantages collectifs (VAN, B/C, TRI) avec des hypothèses modifiables. Renseigner les véhicules-km nets évités par an. Un pourcentage de voyageurs ayant quitté la voiture ne suffit pas. Après deux analyses, le comparatif de l’onglet reprend les derniers scénarios centraux. Voir la [méthode, les sources et les limites](SOCIO_ECO.md).

## Coût des travaux

Dans **Modifier les hypothèses**, les hypothèses changent immédiatement les chiffres. Elles restent propres au projet dans l’onglet jusqu’au rechargement. La réinitialisation des barèmes et de la demande conserve les devis et les bilans saisis. Les fourchettes représentent des tests de sensibilité, sans probabilité associée.

Le barème exploratoire HT est la somme du coût de ligne (distance directe en kilomètres × coefficient de longueur × montant par kilomètre) et du coût des points d’arrêt (nombre de sites distincts × montant unitaire). Pour une extension, le départ est exclu. Une correspondance suppose des installations nouvelles pour le projet. La longueur par défaut est la distance directe, ajustable entre 100 et 200 %. Le test de sensibilité initial de ±35 % reste un choix exploratoire. La bêta ne chiffre automatiquement que le tramway en surface et le métro souterrain. Les cas extrapolés restent identifiés. Un barème ne suffit jamais à départager les variantes.

| Base historique de la simulation | M€ HT par km avant ajustement | M€ HT par arrêt avant ajustement |
| --- | ---: | ---: |
| Tramway en surface | 32 | 4 |
| Métro souterrain | 175 | 75 |

Les [références historiques](VALIDATION_COUTS.md) sont ramenées à décembre 2025 avec TP01. Les forfaits initiaux ne détaillent pas les acquisitions, transitions, ateliers, raccordements et ouvrages exceptionnels. Les variantes sont conventionnellement uniformes. Un pont local ne justifie pas de compter tout un tronçon en viaduc.

Un devis total bas, central et haut de même périmètre, en M€ HT de décembre 2025 hors rames, remplace le barème dans les calculs. Une saisie incomplète suspend le chiffrage de cette variante. Pour remplacer la comparaison automatique par une comparaison sur dossiers, indiquer également sa provenance et confirmer la comparabilité des dossiers. Voir les [règles détaillées](ARBITRAGE_BETA.md).

Les projets franciliens aident à interpréter les ordres de grandeur. Les périmètres et bases de prix diffèrent, ce qui empêche d’en déduire un barème universel.

- [Avant-projet T10, p. 19](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/df9f1118-a342-4bf5-b23d-ecb0bd27257d_avp_synthese_20170301_vfinale.pdf#page=19) — 351 M€ HT d’infrastructure aux conditions de décembre 2011, aménagements urbains compris.
- [Métro 11, financement](https://www.iledefrance-mobilites.fr/le-reseau/projets/metro11-prolongement-rosny-bois-perrier/m11-financement-et-acteurs) — 1 084 M€ en valeur 2014 pour l’infrastructure du prolongement. La [RATP](https://www.ratp.fr/prolongement-metro-ligne-11) décrit 6 km incluant un viaduc.
- [Ligne 18, marché de génie civil](https://www.grandparisexpress.fr/actualites/attribution-deuxieme-marche-genie-civil-ligne-18) — 193 M€ HT pour le seul génie civil du viaduc annoncé en 2020.
- L’exemple de l’atelier ne reproduit ni le tracé ni le budget du projet de ligne 1. Consulter [la présentation d’Île-de-France Mobilités sur les différentes bases de prix](https://www.iledefrance-mobilites.fr/le-reseau/projets/metro1-valdefontenay/questions/les-montants-de-171-et-25-milliards-deuros-corresp).

## Voyages potentiels

La [mobilité quotidienne de l’EGT H2020, Omnil, p. 10](https://omnil.fr/medias/omnil/21d02748-73a2-4f4a-b30d-52a5f9c2658e_2023_resultats_detailles_egt_h2020.pdf#page=10) donne, en transports collectifs un jour de semaine, 1,36 déplacement par résident de 6 ans ou plus à Paris, 0,89 en petite couronne et 0,53 en grande couronne. Cette moyenne historique est appliquée à la population de chaque IRIS dans le rayon choisi. Les allers et retours sont déjà compris.

Le calcul multiplie la population proche par la proportion supposée de 6 ans et plus (93 %), la mobilité de sa zone et la part captée par la ligne (30 % ou 20 % pour le tramway). Cette part est divisée par deux près d’une gare existante. Les scénarios bas et haut multiplient la captation centrale par 0,5 et 1,5, plafonnée à 100 %. Seules les moyennes de mobilité proviennent de l’enquête. Tous les autres coefficients sont des hypothèses modifiables. Les flux extérieurs éventuels, y compris les correspondances, sont ajoutés tels que saisis à chaque scénario, par défaut zéro. Éviter de saisir des voyages déjà comptés pour les résidents.

Il s’agit de voyages potentiels dans les deux sens et non de voyageurs uniques. Le modèle ne simule ni les origines et destinations, ni l’offre, ni les reports d’itinéraires. Une couverture inférieure à 95 %, une zone inconnue ou un arrêt étudié hors couverture suspendent le calcul.

## Terrain et mode d’insertion

Le profil du sol repose sur le [RGE ALTI® © IGN](https://www.data.gouv.fr/datasets/rge-alti-r), Licence Ouverte 2.0. Les quatre bandes relief-0 à relief-3 sont issues de la [grille du service IGN](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=&CRS=EPSG:4326&BBOX=48.10,1.42,49.26,3.58&WIDTH=1440&HEIGHT=1160&FORMAT=image%2Fx-bil%3Bbits%3D32) extraite le 24 décembre 2026 à un pas d’environ 110 m, limitée aux communes franciliennes et arrondie au mètre. Les altitudes sont interpolées à intervalles de 100 m maximum. Les variations maximales sont mesurées sur des fenêtres de 250 et 500 m dont les départs sont espacés de 100 m au plus. Les profils graphiques utilisent des échelles verticales propres à chaque tronçon. Seules les intersections du segment direct avec les axes de rivières et canaux figurant dans l’[hydrographie OpenStreetMap](DATA_SOURCES.md) sont recherchées.

La pente est la différence absolue d’altitude du sol divisée par la portée, en pourcentage. Le calcul est suspendu pour une fenêtre plus longue que le tronçon ou un profil incomplet. Les maxima sont échantillonnés. La densité, les cours d’eau et le relief fournissent des points à vérifier, sans seuil de décision. Le niveau d’eau, les profondeurs de quai, les rampes, les nappes, la couverture de tunnel, l’emprise disponible et les caractéristiques du matériel doivent être étudiés ensemble. Le mode choisi dans l’éditeur ne fait pas l’objet d’une validation technique.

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

Pour reconstruire les quatre fichiers de la première version, déposer dans un dossier sources les fichiers suivants. Les liens de l’Insee et de Paris peuvent évoluer au fil des mises à jour.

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

Pour régénérer le relief, enregistrer la grille IGN liée ci-dessus sous sources/ile-relief.bil puis exécuter `uv run --no-project --python 3.13 --with numpy --with rasterio python tools/prepare-beta-relief.py sources/ile-relief.bil .` avant les tests. Les bandes d’altitudes sont encodées par différences horizontales modulo 256, avec zéro comme valeur absente après décodage.

Ouvrir [la bêta locale](http://127.0.0.1:8000/beta/). Chaque fichier texte contient du JSON compressé avec gzip puis encodé en base64. Les deux jeux parisiens dérivés sont disponibles intégralement dans [le répertoire de données](../assets/etudes/) sous ODbL.
