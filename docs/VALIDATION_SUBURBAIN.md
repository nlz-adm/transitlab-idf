# RER et Transilien · validation de pré-étude

## Protocole fixé avant comparaison des erreurs

Cible unique, médiane des validations de semaine en 2025 par **gare existante monoligne**. Aucune opération de construction observée dans cette expérience. Ne jamais présenter le résultat comme une prévision de trafic nouveau. Aucun paramètre n’alimente la carte.

- Développement séparé pour le RER et le Transilien. Réserver **tout le RER D** et **les lignes J et N** pour le contrôle final. Ces lignes entières ne déterminent ni les paramètres, ni le choix du rayon, ni les bornes. Exclure les correspondances plutôt que de répartir les entrées. Aucun mélange intermodal d’observations.
- Référentiel IDFM des gares. Zone de correspondance unique tous modes ferrés confondus, gare dans la région, un seul couple opérateur statistique / réseau et un seul code d’arrêt sur l’année. Exclure les identifiants absents ou discordants, moins de 250 jours de semaine renseignés, gare non localisée ou couverture IRIS inférieure à 95 % sur les disques comparés. Aucune imputation.
- Tester la médiane constante du mode (comparateur), les potentiels résidentiels à 500, 800, 1 500 et 3 000 m, une desserte à deux couronnes (800 m puis couronne jusqu’à 3 km pondérée au quart), puis l’ajout des emplois, du nombre de départs ferroviaires de pointe et des lignes de bus proches. Exclure les dimensions d’offre de la prévision prospective car le GTFS est postérieur à la cible. Elles ne servent qu’à mesurer un effet descriptif potentiel.
- Ajustement robuste de chaque variante simple par la médiane des rapports validation / potentiel. Pour les combinaisons, régression linéaire régularisée sur logarithmes des entrées et des variables, standardisés uniquement sur le lot d’ajustement, pénalité unité hors constante. Sélection sur la moyenne des erreurs absolues par ligne, ligne de développement entière retirée à chaque tour, poids égaux entre lignes. À égalité, première variante dans l’ordre indiqué.
- L’enveloppe de chaque variante utilise le 90e centile empirique des erreurs absolues de développement, par ligne retirée puis regroupées par gare. Plancher à zéro. Mesurer sa couverture sur les gares réservées, sans garantie de probabilité. La comparaison avant / après est impossible pour la carte qui ne publiait aucun modèle RER ou Transilien. Comparer les candidats au même modèle constant et aux mêmes gares.
- Fixer les résultats de sélection avant la mesure finale. Vérifier la robustesse sur janvier à juin 2026 avec les mêmes identifiants et au moins 95 % des jours du lundi au vendredi, jours fériés compris. Ne recalibrer aucun modèle avec cette période.

## Choix arrêté sur les seules lignes de développement

Le calcul sans option de contrôle final sélectionne la population dans les **800 m** pour le RER (A, B, C et E, 99 gares) et dans les **1 500 m** pour le Transilien (H, K, L, P, R et V, 82 gares). La MAE à poids égal par ligne vaut respectivement 4 274,05 et 650,61 validations. Pour le Transilien, l’écart de 6,16 validations avec le rayon de 800 m est trop faible pour soutenir une norme universelle. La règle de choix et les deux variantes ci-dessus sont figées avant d’examiner les trois lignes réservées.

## Sources et éligibilité

- [Gares et stations par ligne](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/emplacement-des-gares-idf), Île-de-France Mobilités, Licence Ouverte 2.0. Export GeoJSON de la couche traitée le 21 décembre 2026. La zone de correspondance (ZdC) sert au rapprochement avec les validations. La zone d’arrêt (ZdA) et la ligne servent au rapprochement des horaires. Un point du référentiel ne restitue pas tous les accès.
- [Historique IDFM des validations ferrées](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/histo-validations-reseau-ferre), quatre trimestres 2025, puis [les deux trimestres suivants](../tools/fixtures/idfm-2026-s1.json). Les médianes de validations et les agrégats dérivés sont sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © Île-de-France Mobilités. Somme des titres par jour du lundi au vendredi, jours fériés et vacances inclus, puis médiane sur les jours présents. Des validations manquantes à l’intérieur d’une journée, la fraude et les reports entre gares restent possibles.
- [Contours IGN / Insee et population IRIS 2022](DATA_SOURCES.md#population-par-iris) sur grille de 75 m. [Emplois salariés 2023](MOBILITES.md) répartis uniformément par commune. Les rayons définissent des disques à vol d’oiseau. On ne somme pas les prédictions de gares, dont les disques peuvent se recouvrir.
- [Horaires IDFM GTFS](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm) du 23 décembre 2026 sous Licence Mobilité. Analyse du mardi 5 janvier 2027, de 6 h incluses à 10 h exclues, services du calendrier avec exceptions. Les horaires ne sont pas des circulations observées. Les mécanismes de rabattement sont distincts dans le [guide des pôles IDFM](https://www.iledefrance-mobilites.fr/medias/portail-idfm/56d626cf-ed37-4caf-8bdf-af307bd75bbb_GuideDesPolesDechanges_230124.pdf#page=74). Les distances et poids testés ici sont exploratoires.

Sur 415 ZdC franciliennes comportant au moins un RER ou Transilien, exclusion de 104 zones partagées ou sans identifiant exploitable, 10 absences ou ambiguïtés de validation et 12 séries insuffisantes en 2025. Les 289 gares restantes ont des identifiants composites uniques. Deux gares n’ont pas d’IRIS à leur point et huit autres présentent une couverture insuffisante. Il reste **279 gares**, dont 181 de développement et 98 de contrôle. Aucun arrêt affecté à la fois au développement et au contrôle. Les gares intermodales, les pôles parisiens et les franges régionales sont sous-représentés. La ligne U n’a aucun cas éligible. La condition d’unicité vaut pour ce référentiel, pas pour chaque train effectivement emprunté.

Les codes de réseau ne sont pas des identifiants de ligne. Le couple code transporteur / réseau de validation du fichier IDFM peut différer de l’exploitant commercial, notamment pour le RER A et B. Le contrôle utilise 810/801–802 pour A–B et 800/803–805 pour C–E. Le code 803 est partagé avec V, le 853 avec H et K et le 854 avec J et L. Les codes sont détaillés dans le [script d’agrégation](../tools/prepare-beta-suburban.py). Chaque triplet transporteur, réseau et arrêt doit être unique dans les deux sens avec la ZdC pour chaque période. Aucun rapprochement par nom approché. Pour janvier à juin 2026, conserver le même triplet et au moins 123 jours sur 129. Saint-Fargeau ne satisfait pas au contrôle 2026.

## Modèles et lecture des erreurs

La comparaison porte sur **zéro projet de création ou de prolongement** et 98 gares existantes de trois lignes retirées en bloc. L’ancienne bêta s’abstenait sur les deux modes. En l’absence de prédiction antérieure, la première ligne de chaque tableau est un comparateur neuf sur les mêmes gares. Les rayons n’indiquent pas la distance parcourue par chaque voyageur.

1. Médiane constante des validations des gares d’apprentissage du même mode.
2. Pour chaque rayon, population P dans le disque, pondérée par la médiane des rapports validations / P des gares dont P > 0. Si P vaut zéro en test, le modèle purement résidentiel renvoie zéro et son échec éventuel est comptabilisé.
3. Deux couronnes, P800 + 0,25 × max(0, P3000 − P800), même méthode d’ajustement. Le poids de 0,25 sert à tester un accès plus éloigné, sans prétendre mesurer un taux de rabattement.
4. Régression sur P800, la population dans la couronne extérieure et les emplois à 800 m. Les deux variantes descriptives y ajoutent les départs commerciaux ferroviaires de pointe (missions distinctes avec montée autorisée à la ZdA), puis le nombre de lignes de bus distinctes desservant au moins un point à 300 m ou moins, sans doublon par direction ou plateforme. Ces variables ignorent le temps de correspondance, le maillage cyclable, le stationnement, le trajet réel en bus et la desserte de chaque destination.
5. Pour la régression, chaque colonne x devient log(1 + x) puis est centrée et divisée par son écart-type de population du pli, ou 1 si constant. Réponse z = log(1 + validations). Avec X ainsi standardisée et I identité, coefficients = (XᵀX + I)⁻¹ Xᵀ(z − moyenne(z)). Retour par max(0, exp(moyenne(z) + Xβ) − 1). Ce prédicteur log-linéaire n’est pas une estimation sans biais de l’espérance. La médiane et les régressions sont calculées sans observation de la ligne à prédire.

La colonne « Sélection MAE » ne concerne que le développement. Les colonnes suivantes portent sur les gares réservées, une voix par gare. Pour chaque gare, e = prédiction − observation. MAE = moyenne de |e|, biais = moyenne de e, MdAPE = médiane de 100 × |e| / observation. Erreurs et bornes en validations par jour de semaine. Le rayon d’incertitude est la valeur de rang plafond(0,9 × n) sur les n erreurs absolues des gares de développement prédites après retrait de leur ligne. Couverture comptée bornes incluses. Les observations voisines et les gares d’une même ligne sont corrélées, la couverture hors ligne n’est donc pas garantie. Les lignes marquées d’une étoile emploient l’offre postérieure au trafic et sont exclues de la sélection.

### RER D · 44 gares extérieures

| Variante | Sélection MAE | MAE | MdAPE | Biais | e min | e max | ± borne | Couverture |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Médiane constante | 5 317 | 4 091 | 191,85 % | 1 818 | -13 113 | 5 607 | 12 690 | 43/44 (97,7 %) |
| 500 m | 4 573 | 2 695 | 69,26 % | -234 | -8 480 | 7 388 | 12 659 | 44/44 (100 %) |
| **800 m** | 4 274 | 2 440 | 60,42 % | -456 | -9 446 | 5 569 | 12 120 | 44/44 (100 %) |
| 1 500 m | 4 603 | 2 359 | 60,01 % | -559 | -10 330 | 4 669 | 14 193 | 44/44 (100 %) |
| 3 000 m | 5 383 | 2 616 | 67,03 % | -651 | -10 410 | 6 213 | 15 646 | 44/44 (100 %) |
| Deux couronnes | 5 148 | 2 514 | 62,79 % | -544 | -10 125 | 6 304 | 15 399 | 44/44 (100 %) |
| Couronnes et emplois | 4 490 | 2 650 | 64,72 % | -634 | -10 278 | 4 903 | 13 942 | 44/44 (100 %) |
| Avec pointe ferroviaire* | 4 295 | 2 214 | 76,8 % | -391 | -7 286 | 8 384 | 14 166 | 44/44 (100 %) |
| Avec pointe et bus* | 3 492 | 1 673 | 56,55 % | 338 | -6 372 | 11 605 | 10 265 | 43/44 (97,7 %) |

La borne du modèle retenu atteint ±12 120 validations. La couverture de 100 % tient à cet intervalle très large. Villeneuve-Saint-Georges donne 5 416 validations simulées contre 14 862 mesurées et Créteil Pompadour 2 429 contre 10 854. Ces deux gares concentrent respectivement neuf et cinq lignes de bus proches dans le GTFS. Le constat est compatible avec un rabattement plus large que le disque piéton. Il n’établit pas de causalité. Le rayon 1 500 m donne une MAE finale plus faible que 800 m mais ne remplace pas le choix effectué en développement.

### Transilien J et N · 54 gares extérieures

| Variante | Sélection MAE | MAE | MdAPE | Biais | e min | e max | ± borne | Couverture |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Médiane constante | 1 411 | 1 866 | 73,43 % | -1 656 | -19 177 | 579 | 5 010 | 48/54 (88,9 %) |
| 500 m | 713 | 1 355 | 54,53 % | -186 | -14 667 | 6 517 | 2 799 | 48/54 (88,9 %) |
| 800 m | 657 | 1 353 | 59,86 % | -390 | -15 853 | 5 578 | 2 259 | 41/54 (75,9 %) |
| **1 500 m** | 651 | 1 443 | 55,72 % | -540 | -16 863 | 5 498 | 2 330 | 41/54 (75,9 %) |
| 3 000 m | 730 | 1 575 | 67,29 % | -427 | -15 312 | 8 247 | 2 490 | 42/54 (77,8 %) |
| Deux couronnes | 695 | 1 498 | 66,43 % | -509 | -15 633 | 7 208 | 2 438 | 42/54 (77,8 %) |
| Couronnes et emplois | 782 | 1 415 | 61,24 % | -688 | -16 380 | 4 595 | 2 451 | 42/54 (77,8 %) |
| Avec pointe ferroviaire* | 725 | 1 235 | 48,99 % | -815 | -14 576 | 1 960 | 1 964 | 43/54 (79,6 %) |
| Avec pointe et bus* | 829 | 952 | 47,04 % | -344 | -4 658 | 3 634 | 3 203 | 48/54 (88,9 %) |

Pour J, 33 gares, MAE 1 628, MdAPE 48,48 %, biais −1 120 et 25/33 couvertes. Pour N, 21 gares, MAE 1 151, MdAPE 71,61 %, biais +371 et 16/21 couvertes. Argenteuil est sous-estimée de 16 863 validations, Vanves-Malakoff surestimée de 5 498. Les deux gares diffèrent fortement par leur offre de bus et la fréquence du rail. Le meilleur score d’une variante sur ces seules gares n’autorise pas à changer le modèle retenu.

### Stabilité temporelle et conclusion

Sans réestimer les coefficients, au premier semestre 2026 le RER D atteint une MAE de 2 474 sur 43 gares, MdAPE 56,55 %, biais −585 et couverture 43/43. Sur J et N ensemble, MAE 1 457 sur 54 gares, MdAPE 57,75 %, biais −631 et couverture 42/54. Les mêmes gares reviennent et la saisonnalité change. Les statistiques par variante, y compris les extrêmes, et les prédictions individuelles des modèles retenus sont émises par le script.

La desserte de pointe et les bus améliorent la description de certaines gares, mais les horaires 2027 peuvent eux-mêmes répondre au trafic de 2025. La disponibilité d’une ligne de bus ne prouve aucun transfert effectif. Les résultats ne justifient pas de publier un trafic automatique de projet. Il faudrait des observations avant travaux et à offre comparable, une enquête de rabattement et des cas futurs de prolongement ou de nouvelle ligne distincts de ces gares.

## Reproduction

Le [fichier agrégé](../tools/fixtures/suburban-2025.json) contient les empreintes des cinq fichiers bruts. Depuis la racine du dépôt, Node 22 récent ou ultérieur suffit pour vérifier les chiffres sans connexion. La commande sans option limite l’affichage à la sélection. Le test modifie toutes les valeurs de fréquentation des lignes finales et vérifie que la sélection, les prédictions et les bornes restent identiques.

```sh
node tools/research-beta-suburban.mjs
node tools/research-beta-suburban.mjs --final
node --test tools/test-beta-suburban.mjs
```

La reconstruction facultative demande l’[archive fer 2025](ETALONNAGE.md), les [deux exports ferrés 2026](../tools/fixtures/idfm-2026-s1.json), le GeoJSON IDFM compressé gzip et l’archive GTFS source, aux noms du manifeste SHA-256. Les données en ligne peuvent changer. Conserver les instantanés originaux pour reproduire exactement les agrégats, notamment l’offre de 2027.

```sh
uv run --no-project --python 3.13 --with polars --with fastexcel python tools/prepare-beta-suburban.py sources
```
