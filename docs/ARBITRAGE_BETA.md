# Faisabilité · arbitrer entre la surface, l’aérien et le souterrain

[Ouvrir la bêta](https://nlz-adm.github.io/transitlab-idf/beta/?v=13) · [Données et atelier](BETA_ETUDES.md) · [Contrôles des coûts](VALIDATION_COUTS.md) · [Bilan socio-économique](SOCIO_ECO.md)

**La décision porte sur la variante à approfondir pour un même tracé et un même service.** Elle ne vaut ni validation réglementaire, ni engagement financier, ni avis de sécurité. Le mode de transport reste celui du projet. Les travaux mixtes et les changements de tracé demandent une étude distincte.

## Analyse automatique sans dossier

Choisir **Faisabilité**, puis **Analyser le projet**. La première réponse compare la surface, l’aérien et le souterrain sur un même axe. Elle propose une étude prioritaire et localise les vérifications à mener. **Examiner une variante** permet de consulter son bilan sans changer la recommandation. Les avis techniques, les devis et les inventaires restent facultatifs.

| Situation détectée | Orientation initiale |
| --- | --- |
| Pas d’obstacle persistant sur les trois axes testés | Étudier la surface, éventuellement avec décalage. Vérifier la continuité de la plateforme et les carrefours. |
| Intersection en plan avec un axe de rivière ou de canal, sans obstacle bâti persistant | Vérifier les ponts existants, puis étudier un ouvrage aérien local. La simulation uniforme sur la ligne entière ne donne pas le prix du pont. |
| Obstacle bâti sur les trois axes | Pour préserver le bâti en maintenant le tracé, examiner le souterrain. Comparer à une déviation en surface, en particulier pour un tramway. |
| Obstacle persistant et périmètre de carrière ou de gypse sur le même tronçon | Tester d’abord un déplacement du tracé. Aucune conclusion sur la profondeur des vides. |
| Couverture du bâti ou de l’eau incomplète sans obstacle connu | Aucune orientation par défaut vers la surface. Les ordres de grandeur restent disponibles. Les autres lacunes rendent la proposition provisoire. |

Ce sont des conventions de présélection, réversibles. La présence d’argiles, même forte, conduit à vérifier les fondations. Elle ne démontre aucun avantage du tunnel. Le profil de terrain est indépendant de la voie. Pour le tramway, au-delà de 7 % sur une fenêtre de terrain de 250 m, le rapport signale un profil à reprendre selon le [repère spécifique de l’étude du T7 à Juvisy](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/ee8bab2a-05c3-4b5c-adc9-1710a690b83c_3.pdf#page=26). Ce repère ne constitue pas un seuil réglementaire. Les autres modes restent sans seuil de pente générique. Les intersections ferroviaires, l’occupation en hauteur, la propriété, les déviations de réseaux et les rampes d’accès n’ont pas été levées.

### Coûts et carbone comparés automatiquement

Le comparateur applique les repères suivants à des variantes uniformes. Le linéaire vaut la longueur totale des segments, corrigée par le facteur commun de longueur de la simulation. Les trois nombres de la dernière colonne concernent les ouvrages à double voie. Les chiffres affichés sont arrondis après calcul.

| Insertion | Indice de coût par km, surface = 1 | Repère d’ouvrage, tCO₂e/km |
| --- | ---: | ---: |
| Surface | 1 | 475 pour les matériaux de plateforme |
| Aérien | 2 à 2,5 | 5 761 pour le viaduc béton ou 20 177 pour le viaduc métallique |
| Tunnel | 4 à 6 | 14 754 pour l’ouvrage de génie civil |

- **Coût relatif.** [Flyvbjerg et al., tableau 6, d’après Halcrow Fox (2000)](https://vbn.aau.dk/ws/files/14076659/Comparison_of_Capital_Costs.pdf#page=10). Ces rapports historiques concernent le métro neuf. Pour les autres modes, le calcul est un test de scénario par analogie. Il ne valide pas des ratios locaux. Les acquisitions foncières, les adaptations et les stations peuvent inverser cette hiérarchie. Les indices ne sont jamais multipliés par les tarifs franciliens pour fabriquer des devis.
- **Analogie monétaire complémentaire pour le métro.** [Contre-expertise de la ligne 18, pages 10 et 11](https://www.info.gouv.fr/upload/media/organization/0001/01/sites_default_files_contenu_piece-jointe_2022_09_rapport_ce_ligne_18_2019.pdf#page=10). La section courante aérienne, incluant des transitions et une courte partie au sol, est évaluée à 50–60 M€ HT 2012/km et la souterraine à 90–100. Multiplier chaque borne par le linéaire en km. Ce périmètre exclut gares, atelier et acquisitions. Ne pas additionner ces résultats au test de travaux en euros 2025.
- **Carbone de construction partiel.** [Société des grands projets, CarbOptimum, rapport 2024](https://www.grandparisexpress.fr/sites/default/files/2025-05/Bilan%202024%20des%20%C3%A9missions%20de%20gaz%20%C3%A0%20effet%20de%20serre%20du%20Grand%20Paris%20Express%20_%20CarbOptimum%C2%AE%20%20-%20Rapport%20complet%20.pdf#page=20), page 20 pour les viaducs et les matériaux de surface, tableaux 42 et 44 des pages 164 et 165 pour les lignes « Tunnel » et « Plateforme de surface » de l’annexe méthodologique. Le modèle prend les ouvrages seuls, sans ajouter les voies équipées. Il juxtapose deux conceptions de viaduc et des hypothèses de plateforme et tunnel de millésimes méthodologiques différents. Les détails de périmètre et les conditions réelles d’exécution varient. Ni l’énergie complète du chantier, ni les transports de déblais, ni le changement d’usage des sols, les gares, les rames, l’exploitation ou la fin de vie ne sont reconstitués. Le produit du facteur par les km est un repère indicatif, distinct d’un inventaire du projet.

Après la présélection géographique, le calcul recherche une variante qui, face à chaque concurrent, a un indice de coût haut inférieur ou égal à son indice bas et des émissions d’ouvrage inférieures ou égales, avec au moins une amélioration stricte. La comparaison est faite une fois avec viaduc béton, une seconde fois avec viaduc acier. Si l’aérien l’emporte avec le béton mais perd l’avantage carbone avec l’acier, la recommandation est conditionnelle. Un avis compatible sur dossier peut réintroduire une option, par exemple un pont réutilisable. Une exclusion sourcée ou une cote hors limite la retire de la présélection. Une fois les avis et données comparables disponibles, le calcul sur dossier prend le relais. Les repères ne renseignent jamais automatiquement les champs de la VAN ou du report routier.

### Couche de bâti et contrôle géométrique

Les [80 tuiles](../assets/beta-sol) constituent une base dérivée de © [contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), distribuée sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Extrait francilien Geofabrik au 1ᵉʳ janvier 2026](https://download.geofabrik.de/europe/france/ile-de-france/ile-de-france-260101.osm.pbf), empreinte dans [le registre des sources](../tools/beta10/idf.json). L’analyse est locale, sans demande de clé ou appel à un service externe de géocodage.

Le script assemble les polygones et multipolygones portant `building`, sauf les valeurs `no`, `roof`, `construction`, `demolished`, `proposed`. Il vérifie l’appartenance des centres de cellules aux surfaces, trous exclus. La grille de 20 480 × 16 384 cellules débute à 1,4° E et 48,10° N et progresse vers le nord et l’est par pas de 0,00011° et 0,000072°. Chaque tuile contient ses deux indices et un masque binaire par ligne, bit de poids fort en premier. La génération a lu 3 303 740 surfaces candidates. L’absence de géométrie OSM ne garantit pas la disponibilité du terrain.

Le navigateur charge les seules tuiles traversées par l’axe et deux parallèles distantes d’environ 8 m de l’axe central. Il sonde les milieux d’intervalles de 4 m au plus. Une présence simultanée sur les trois axes pendant au moins une maille continue dans un tronçon est considérée comme un obstacle persistant. Le contrôle recommence à chaque arrêt. C’est une convention liée à la résolution de l’image, sans valeur de gabarit. Les imports de plus de 2 000 km au total ne lancent pas l’inspection du bâti. Une tuile manquante produit une lacune.

**Contrôle de discrétisation.** Sur 240 axes synthétiques d’un kilomètre, comparer les tests de la grille aux mêmes points dans les polygones OSM initiaux. Un positif indique une présence simultanée persistante. L’erreur sur la longueur centrale est mesurée en mètres, grille moins polygones.

| Zone de test | Axes | Erreur absolue moyenne | Biais | Maximum absolu | Positifs de référence | Faux positifs | Faux négatifs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Paris et abords | 80 | 16,82 | −2,56 | 76,31 | 77 | 0 | 3 |
| Est proche | 80 | 13,30 | +1,46 | 72,29 | 54 | 3 | 6 |
| Est éloigné | 80 | 6,07 | +1,46 | 36,14 | 16 | 1 | 3 |
| Total | 240 | 12,06 | +0,12 | 76,31 | 147 | 4 | 12 |

Ce test mesure la perte liée à la grille sur un jeu géométrique construit. Il ne valide ni la complétude d’OSM ni le choix de génie civil. Pour reproduire les calculs avec l’extrait ci-dessus, utiliser Python 3.12, NumPy 2.5.5, osmium 4.4.0, Shapely 2.2.0 et Node 22 ou plus récent. La première commande régénère les tuiles. La seconde les vérifie sans les modifier.

```sh
python tools/prepare-beta-buildings.py idf-260101.osm.pbf
python tools/check-beta-buildings.py idf-260101.osm.pbf
```

## Comparaison facultative sur dossiers

| État du dossier | Suite proposée |
| --- | --- |
| Avis absent, non sourcé ou contradictoire | L’orientation automatique reste indicative. Vérifier les contraintes avant de valider un choix technique. |
| Trois avis d’exclusion motivés | Reprendre le tracé ou étudier une solution mixte. |
| Seule variante compatible, deux exclusions motivées | Instruire cette piste et contrôler ses coûts, son impact et son financement. |
| Plusieurs variantes compatibles, périmètres différents ou bilans incomplets | Rendre les dossiers comparables. L’application indique les pièces manquantes. |
| Variantes compatibles et variante encore à examiner | Arbitrage partiel visible entre les variantes compatibles, pièces manquantes nommées pour chacune, sans valeur de choix final tant que l’examen reste ouvert. |
| Une variante domine toutes les autres dans les plages déclarées | L’approfondir en priorité. Si elle reste émettrice, corriger son impact avant de décider. |
| Coût et climat en conflit | Afficher séparément le surcoût minimal et le gain carbone minimal. Le choix dépend de la priorité collective. |
| Intervalles qui se recoupent sans dominance | Affiner les quantités de travaux ou les hypothèses de trafic, selon le critère non départagé. |

### Utilisation

1. Dans **Faisabilité**, analyser un projet. Ouvrir **Contraintes par tronçon** pour consulter les profils et localiser les points sensibles.
2. Utiliser **Examiner une variante**. La sélection sert à éditer un dossier et à simuler son bilan.
3. Dans **Facultatif · avis et devis**, indiquer le document, sa date et le motif. Contrôler les cotes disponibles. Pour un avis favorable, confirmer la revue de tout le tracé. Un avis d’exclusion doit être motivé.
4. Si plusieurs variantes restent ouvertes, saisir les trois valeurs du devis et sa source. Dans **Ajuster le bilan**, renseigner l’inventaire physique et les bornes du trafic évité net. Contrôler les périmètres et références avant de confirmer leur équivalence.
5. Répéter pour chaque insertion. Les calculs se mettent à jour sur place. Un champ vide signifie que l’information manque. Le zéro doit correspondre à un écart nul documenté.

Les trois dossiers sont séparés, y compris les charges, le trafic et les émissions. Une modification du tracé ou du mode change le dossier actif. Un changement du rayon de desserte ne modifie pas les travaux. La réinitialisation du bilan porte sur l’insertion affichée. Les avis, références et hypothèses sont sauvegardés dans le navigateur pour la ligne concernée, hors GeoJSON, et exportables ou importables en JSON versionné depuis le panneau « Dossier ». Conserver les pièces sources séparément. TransitLab vérifie la cohérence des valeurs et la présence de références sans pouvoir authentifier les pièces ni vérifier leur contenu.

## Ce qui est connu et ce qui reste à prouver

| Nature | Éléments | Usage |
| --- | --- | --- |
| Données publiques | Grille dérivée de la carte d’exposition aux argiles, périmètres du PLU de Paris, relief IGN, axes hydrographiques OSM | Repérage à l’échelle des données disponibles. Aucun sondage local. |
| Calcul géométrique | Tracé direct, longueurs par classe, variations du relief, intersections en plan | Localiser les vérifications. Aucune conclusion sur les profondeurs ou les gabarits. |
| Estimations historiques | Barèmes des travaux et charges annuelles | Tester un ordre de grandeur. Les dépassements observés excluent de les traiter comme des plafonds. |
| Données déclarées | Revue technique, cotes du projet et limites du matériel, devis et inventaire sourcés | Comparaison conditionnelle. Chaque pièce doit concerner la variante et le même scénario de référence. |
| Simulation | Trafic net, bilan carbone à horizon fixe, VAN partielle, analogies de fréquentation sur demande | Tester la sensibilité. Aucune observation indépendante nouvelle. |

Le [cadre français d’évaluation des projets de transport](https://www.ecologie.gouv.fr/politiques-publiques/evaluation-projets-transport) distingue contexte, option de référence et options de projet. La règle ci-dessous est propre à TransitLab. Elle ne remplace ni l’analyse stratégique ni le bilan complet des effets et des risques. Les [limites de la bêta 11](AUDIT_BETA11.md) restent applicables à la fréquentation. Aucun nouveau moteur de demande ou d’affectation IRIS n’intervient ici.

## Géologie, relief et contraintes

La longueur de chaque segment utilise la projection locale de l’atelier. Les degrés de latitude valent 111 320 m et les degrés de longitude 111 320 × cos(48,85°) m. La longueur ne comprend ni courbures futures ni profil vertical. Le calcul suit le segment direct, sans bande de chantier.

- La [carte Géorisques 2026](https://www.georisques.gouv.fr/donnees/bases-de-donnees/retrait-gonflement-des-argiles-version-2026) a été rasterisée à environ 67 m dans la région. L’axe est découpé à chaque frontière de la grille, en inversant les coordonnées Web Mercator. Le milieu de chaque intervalle fournit sa classe. Un segment sur une frontière suit la convention de cellule de la grille. Les classes faible, moyenne, forte, inconnue et Paris forment une partition. Le masque et la résolution limitent la précision sur le terrain.
- Les [anciennes carrières](https://opendata.paris.fr/explore/dataset/plub_carriere/) et la [dissolution du gypse](https://opendata.paris.fr/explore/dataset/plub_gypse/) sont intersectées séparément, indépendamment du masque raster. Tous les anneaux sont pris en compte. Les superpositions d’une même couche sont réunies. Les longueurs des deux couches ne s’additionnent pas. Un contact ponctuel déclenche un contrôle sans ajouter de mètres. Une limite longée est comptée une fois. **Ces couches ne couvrent que Paris.** Une couche absente reste inconnue. Consulter les [indications de la Ville et de l’Inspection générale des carrières](https://www.paris.fr/pages/travaux-en-sous-sol-2359).
- Le profil IGN du sol, ses fenêtres de 250 et 500 m et les axes de rivières et canaux donnent des indices de terrain. Une intersection en plan ne renseigne ni le niveau d’eau ni l’existence d’un passage utilisable. Les [sources, licences et limites](BETA_ETUDES.md#terrain-et-mode-dinsertion) restent celles de la bêta.
- Le premier contrôle affiché suit un ordre de lecture, sans pondération de risque. Il vise les périmètres souterrains parisiens, puis les franchissements, la forte exposition des argiles, les lacunes du sol et du profil, l’exposition moyenne, enfin l’emprise. Tous les tronçons restent consultables. Pour un prolongement, ajouter le raccordement, les interruptions et la capacité du réseau existant.

La surface du tramway et le souterrain du métro disposent chacun de trois références de coût. Cela détermine par où commencer le chiffrage. Pour le RER et le Transilien, commencer par vérifier les emprises et la capacité ferroviaires existantes. Ces repères ne confèrent aucun avis favorable.

Le contrôle des cotes facultatives compare largeur disponible ≥ largeur requise, rayon minimal tracé ≥ rayon minimal admissible et pente maximale absolue de la **voie projetée** ≤ limite du matériel. Unités en mètres et en pourcentage. Les limites doivent être strictement positives. Une paire incomplète ou hors limite suspend un avis favorable. Aucune valeur normative par défaut. En l’absence de cotes saisies, la revue sur dossier reste nécessaire. La pente du sol ne devient jamais la pente de la voie. Les sondages, les nappes, la couverture du tunnel, les rampes, les réseaux, les appuis, les accès, la sécurité et le phasage nécessitent des études adaptées à chaque variante.

## Travaux et carbone

Le test de barème applique les prix au km à la longueur corrigée et un forfait aux arrêts distincts à créer. La gare de départ d’un prolongement en est exclue. Les hypothèses et la sensibilité figurent dans [l’atelier](BETA_ETUDES.md#coût-des-travaux). Le barème est signalé comme extrapolé pour une longueur ou un nombre d’arrêts hors de la plage de référence, un projet à branches ou une création de métro. La mention « test manuel » identifie des tarifs modifiés.

Sur les deux contrôles extérieurs de surface T3 Sud et T2 Nord, l’erreur absolue moyenne historique atteint 99,07 M€ et le biais −99,07 M€. Un seul coût est dans la bande. Ce résultat ancien reste inchangé. Il ne valide ni l’aérien ni le souterrain. Les [montants et périmètres des projets](VALIDATION_COUTS.md) ne permettent pas de transférer une ventilation universelle des coûts.

Le devis total de la variante doit couvrir ouvrages, stations, équipements, acquisitions, études, aléas, adaptations du réseau et raccordements, en M€ HT constants de décembre 2025, hors rames. Il remplace intégralement le barème et n’est pas remultiplié par la longueur. La condition est 0 &lt; bas ≤ central ≤ haut avec bas &lt; haut. Les montants ne sont pas réindexés automatiquement. Un devis incomplet bloque le chiffrage de cette variante. Un devis sans source ou périmètre confirmé reste hors arbitrage.

Le bilan physique compare le scénario sans projet au scénario avec projet. Le [guide ministériel sur les émissions de GES](https://www.ecologie.gouv.fr/sites/default/files/documents/Prise%20en%20compte%20des%20%C3%A9missions%20de%20gaz%20%C3%A0%20effet%20de%20serre%20dans%20les%20%C3%A9tudes%20d%E2%80%99impact.pdf#page=16) motive la distinction des postes. Les hypothèses du calcul simplifié sont les suivantes.

| Symbole | Définition |
| --- | --- |
| V | Véhicules-km évités nets par an, rabattement, covoiturage et trafic réinduit compris. Valeur négative si le trafic augmente. |
| f | Facteur routier en gCO₂e/véhicule-km, modifiable. Repère de 159 pour une voiture moyenne sur trajet court, [SNCF Voyageurs 2026, page 5](https://www.sncf-voyageurs.com/medias-publics/2026-11/sncf_voyageurs_methodologie-generale-infoges_2026.pdf#page=5). |
| S, M | Émissions annuelles différentielles du service, puis de l’entretien et des renouvellements, en tonnes. Signes positifs ou négatifs. |
| C, F | Émissions initiales du chantier et des rames, puis de fin de période, en tonnes. Les crédits négatifs ne sont pas modélisés sur ces deux postes. |
| H | Durée entière de l’étude. Les flux physiques annuels et le facteur routier sont constants. |

- Gain annuel G = V × f / 10⁶ − S − M.
- Solde évité B = H × G − C − F, en tCO₂e sans actualisation. Un résultat négatif est une émission supplémentaire.
- Compensation initiale C / G en années si G > 0 et si le délai est dans l’horizon. La fin de période peut annuler la compensation. Le seuil physique complet vaut (S + M + (C + F) / H) × 10⁶ / f pour f > 0. Le seuil est affiché arrondi au véhicule-km supérieur. Il est calculable sans connaître V.
- L’intervalle de sensibilité remplace V par deux bornes distinctes qui encadrent V. Il ne représente ni un intervalle de confiance ni toute l’incertitude du bilan. Tester aussi les quantités de matériaux, le renouvellement et la décarbonation des véhicules hors de cette comparaison à flux constants.

Ne jamais déduire les kilomètres supprimés d’une proportion de passagers. Les flux domicile-travail et les validations ne suffisent pas. L’absence de trafic renseigné n’empêche pas d’examiner les postes physiques disponibles. Les [effets collectifs](SOCIO_ECO.md) restent partiels. Le classement ne réutilise ni la VAN, ni la valeur monétaire du carbone, ni les prévisions de fréquentation.

## Règle de décision sur dossiers

Pour plusieurs avis favorables, exiger des devis et des inventaires sourcés à périmètre commun, le même horizon, le même facteur routier et des bornes de trafic renseignées. A domine B si son coût haut ne dépasse pas le coût bas de B et si son solde évité bas atteint au moins le solde haut de B, avec au moins une inégalité stricte. La comparaison porte sur les montants non arrondis.

Les variantes dominées sont mises à part. Entre options restantes, si le surcoût minimal de B (coût bas de B moins coût haut de A) est positif ou nul et son gain minimal (solde bas de B moins solde haut de A) strictement positif, le rapport expose le compromis. Si les intervalles sont indécis, préciser le poste concerné. Aucun score pondéré, prix implicite de la tonne ou seuil de rentabilité ne départage ces cas. Une préférence relative peut subsister avec un solde carbone défavorable.

## Vérification reproductible

Les commandes suivantes s’exécutent à la racine du dépôt. Les tests de navigateur utilisent Playwright installé par `npm ci` et Chromium. La variable facultative `CHROMIUM_PATH` permet d’utiliser un exécutable local. Le contrôle indépendant des polygones emploie Shapely 2.2.0 avec Python 3.12. Les données du dépôt suffisent.

```sh
node --test tools/test-beta.mjs tools/test-beta-mobility.mjs tools/test-beta-socioeco.mjs
node tools/check-beta-arbitrage.mjs
python tools/check-beta-geology.py
```

Le contrôle géométrique utilise les mêmes 250 axes construits en Île-de-France, graine 20261228, avec l’ancien échantillonnage et la nouvelle découpe. La référence indépendante de calcul est l’intersection GEOS via Shapely sur les **mêmes** polygones du PLU. Les longueurs sont rapportées à la métrique locale de TransitLab.

| Couche | Traversées de longueur positive | Oublis avant → après | Erreur absolue moyenne avant | Maximum avant | Maximum après |
| --- | ---: | ---: | ---: | ---: | ---: |
| Anciennes carrières | 201 | 1 → 0 | 16,66 m | 229,51 m | < 0,0001 m |
| Dissolution du gypse | 100 | 0 → 0 | 7,41 m | 203,65 m | < 0,0001 m |

Le seuil de 0,0001 m contrôle l’équivalence numérique des intersections. Il n’exprime aucune précision topographique. Les tracés et les dossiers du test navigateur sont synthétiques. Ces contrôles ne prouvent ni l’exactitude du PLU, ni l’emplacement réel des ouvrages, ni la validité externe d’un coût ou d’un facteur d’émission.
