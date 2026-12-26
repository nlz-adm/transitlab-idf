# Métro · sélection, diagnostic et contrôle final

[Protocole](PROTOCOLE_BETA9.md) · [Calcul](../tools/research-beta-metro.mjs) · [Jeu de contrôle](../tools/fixtures/metro-controle.json) · [Résultats complets](validation-metro.json)

**À 800 m, l’erreur médiane de 37,07 % du premier audit reste inchangée.** Elle est déterminée par l’opération de Villejuif. Trois des cinq phases relèvent de la ligne 7. Le diagnostic met en évidence des effets possibles de réseau, sans permettre une attribution causale. Il n'y a pas de validation d’une création de ligne de métro.

## Sélection sans les projets de contrôle

Huit prolongements, six lignes. Retirer successivement toutes les opérations de M4, M8, M11, M12, M13 et M14. Le score de choix est la moyenne des MAE par ligne avec poids égaux entre lignes. La MAE du tableau, elle, pondère chaque **opération** également. Ne pas confondre ces deux statistiques. Les contrôles M5, M7, M10 puis M3 et M9 n’entrent jamais dans ces boucles.

Soient P et E les potentiels résidentiel et d’emplois, pondérés par les mobilités EGT, chacun séparé en zone nouvelle et zone partagée avec le réseau. Indice = P nouveau + j × E nouveau + w × (P partagé + j × E partagé). Coefficient appris = médiane de la cible divisée par cet indice, calculée uniquement sur les lignes restantes. V8 prend j = 1 et w = 0,5. Les autres spécifications testent j = 0, j = 0,5 ou w = 1. Le comparateur par arrêt emploie le nombre de nouveaux arrêts comme indice. La combinaison géométrique est la racine du produit des deux prévisions V8 et par arrêt. Pas d’estimation de coefficients multiples sur huit points.

| Critère par ligne · entrées/j | 500 m | 800 m | 1 000 m |
| --- | ---: | ---: | ---: |
| V8 | 5 221 | **3 441** | 3 155 |
| Résidents | 6 176 | 4 828 | 4 318 |
| Par arrêt | 7 233 | 7 233 | 7 233 |
| Combinaison géométrique | 5 383 | 4 474 | 3 990 |
| Emplois à demi-poids | 6 744 | 4 009 | **3 045** |
| Recouvrement sans décote | **4 693** | 5 816 | 7 193 |

Le minimum de développement fixe la variante exploratoire de chaque rayon. À 500 m, aucune décote des secteurs partagés. À 800 m, maintien de V8. À 1 000 m, demi-poids des emplois. En simulation manuelle, décocher les emplois force le comparateur résidentiel. Les hypothèses modifiées ne bénéficient pas de la mesure de performance du modèle initial.

### Prédictions hors ligne de développement à 800 m

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| V8 | 8 | 3 089 | 11,4 % | 777 | -5 658 à 7 566 | 6/8 |
| Résidents | 8 | 4 565 | 26 % | 1 503 | -4 830 à 9 413 | 7/8 |
| Par arrêt | 8 | 6 487 | 28,3 % | -380 | -13 359 à 17 550 | 7/8 |
| Combinaison | 8 | 4 113 | 24,9 % | -364 | -6 706 à 9 859 | 7/8 |
| Demi-emplois | 8 | 3 698 | 19,4 % | 1 059 | -4 514 à 8 126 | 7/8 |
| Sans décote | 8 | 4 983 | 18,6 % | 2 338 | -5 302 à 19 352 | 7/8 |
| Sélection imbriquée | 8 | 3 912 | 19,8 % | 1 600 | -5 658 à 9 859 | 7/8 |

La dernière rangée mesure l’algorithme de choix lui-même, en répétant la sélection complète dans chaque apprentissage après retrait de la ligne testée. Sa MAE dépasse celle de V8 aux trois rayons. Le choix n’est stable que dans 3, 5 et 2 des 6 retraits, respectivement. Ces résultats rendent particulièrement fragiles les variantes à 500 et 1 000 m. L’activation de l’analogie reste volontaire. Une faible erreur de sélection ne prouve pas une meilleure prévision dans un nouveau territoire.

Bande V8 recalculée sans la cible. Pour chaque autre candidat, retirer une ligne interne, calculer sur cette ligne le maximum de max(observé/prédit, prédit/observé), puis encadrer la nouvelle prédiction obtenue avec ce pli en la divisant et la multipliant par ce facteur. Prendre l’union des limites des plis, avec les mêmes retraits pour la procédure de sélection. Dans la carte, l’enveloppe inclut aussi l’intégralité de la bande V8. Il s’agit d’une sensibilité empirique. Six lignes de réglage ne permettent pas de promettre une couverture donnée. Les marges ne sont pas resserrées à partir des résultats du contrôle.

## Les cinq erreurs du premier audit

Médianes de semaine IDFM 2025 et sorties à 800 m. Les nouvelles populations correspondent aux habitants éloignés de toute autre station dans le réseau contemporain, au même rayon. Population et emplois sont estimés par grille dans le disque ou l’union des disques. Pour comparer des densités, diviser ces effectifs par la surface de l’union des cellules documentées, et non par le nombre d’arrêts.

| Phase | Observé | Estimé | Écart | Habitants | Hors desserte | Emplois | Autre rail ≤ 250 m |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| M5-1985 | 33 885 | 13 005 | -20 880 | 38 042 | 6 130 | 17 946 | TRAM 1 |
| M7-1982 | 8 930 | 8 774 | -156 | 30 602 | 0 | 14 215 | Aucun |
| M7-1985 | 30 067 | 18 920 | -11 147 | 61 964 | 10 854 | 21 624 | TRAM 7 |
| M7-1987 | 18 599 | 5 668 | -12 931 | 23 698 | 0 | 5 832 | TRAM 1 |
| M10-1981 | 9 927 | 9 786 | -141 | 28 989 | 585 | 21 039 | Aucun |

| Phase | km² documentés | Habitants/km² | Emplois/km² |
| --- | ---: | ---: | ---: |
| M5-1985 | 4,03 | 9 446 | 4 456 |
| M7-1982 | 2,01 | 15 239 | 7 079 |
| M7-1985 | 4,92 | 12 590 | 4 393 |
| M7-1987 | 2,03 | 11 670 | 2 872 |
| M10-1981 | 2 | 14 476 | 10 506 |

| Phase | Départs métro 7–9 h | Lignes bus à 300 m | Accès GTFS, s | Résidents seuls | Marche × 1,2 | Sans décote |
| --- | --- | --- | --- | ---: | ---: | ---: |
| M5-1985 | 116 / 62 | 4 / 9 | 115 / 104 | 12 406 | 9 662 | 21 491 |
| M7-1982 | 62 | 4 | 27 | 8 712 | 6 489 | 17 549 |
| M7-1985 | 62 / 62 / 33 | 2 / 3 / 7 | 35,5 / 20 / 58 | 20 451 | 16 886 | 32 086 |
| M7-1987 | 62 | 3 | 67 | 6 656 | 4 223 | 11 335 |
| M10-1981 | 33 | 9 | 88 | 8 306 | 8 427 | 19 204 |

Valeurs par station dans l’ordre du [jeu de contrôle](../tools/fixtures/metro-controle.json). Comptage des missions embarquables des deux sens réunis, sans confondre un terminus et une station traversante. Les bus sont des identifiants de lignes distincts, pas des passagers. Les temps des accès sont les médianes de traversal_time des cheminements GTFS de l’entrée au point d’arrêt relié. La colonne marche applique un rayon effectif de 800 / 1,2 à coefficient fixé. La colonne sans décote met le poids partagé à 100 % à coefficient inchangé. Ces deux perturbations ne sont pas des modèles réentraînés.

- **M5, Bobigny.** L’erreur de −20 880 entrées représente 46 % des erreurs absolues du groupe. Seuls 6 130 des 38 042 habitants sont traités comme nouvellement proches. T1 et neuf lignes de bus près du terminus sont compatibles avec un rabattement au-delà des disques. Même la suppression de toute décote donne seulement 21 491.
- **M7, Le Kremlin-Bicêtre.** Seulement 156 entrées d’écart malgré un bassin entièrement partagé. Supprimer la décote double presque la prévision et la dégrade. La proximité d’une autre ligne ne détermine pas seule l’erreur.
- **M7, Villejuif.** Écart de −11 147. La variante sans emplois réduit l’erreur de quelque 1 532 entrées. Le T7 et les bus au terminus pourraient apporter des voyageurs extérieurs. Le poids complet du recouvrement porte la simulation à 32 086, au-dessus des 30 067 observées.
- **M7, La Courneuve.** Écart de −69,5 %. Bassin intégralement partagé et potentiel d’emploi faible. La correspondance avec T1 est traitée comme concurrence dans l’indice, alors qu’elle peut alimenter le métro. La suppression de la décote laisse un déficit de plus de 7 200 entrées.
- **M10, Pont de Saint-Cloud.** Écart de −141 entrées malgré neuf lignes de bus à proximité. Un bonus systématique par ligne de bus est injustifié. Boulogne – Jean Jaurès en 1980 reste hors calcul faute d’IRIS à l’arrêt.

Les trois phases avec un autre rail à 250 m concentrent **99,3 %** de l’erreur absolue sur ces cinq cas. Cette association est exploratoire, intimement liée aux terminus. Les bus peuvent être concurrents ou alimenter le réseau. La fréquence actuelle est aussi une conséquence de la demande. Les temps d’accès ne mesurent pas la marche résidentielle ou les obstacles réels. Seuls des flux origine-destination et des temps porte à porte permettraient de départager ces mécanismes.

## Contrôle final réservé

[Histoire de M3](https://www.ratp.fr/decouvrir/patrimoine/histoire-metro-ligne-3) et [de M9](https://www.ratp.fr/decouvrir/patrimoine/histoire-metro-ligne-9). Deux lignes, quatre opérations identifiées avant lecture des volumes. La phase Gallieni de 1971 est refusée car ses deux arrêts sont renseignés ensemble 249 jours au lieu des 250 exigés. Pas de remplacement ni de seuil assoupli. Le contrôle 2026 réemploie exclusivement les trois cas recevables de 2025.

| Opération à 800 m | Jours | Observé 2025 | Simulation | Écart relatif | Enveloppe |
| --- | ---: | ---: | ---: | ---: | ---: |
| M3-1937 | 252 | 36 303,5 | 44 234 | 21,8 % | 27 100 – 63 342 |
| M3-1971 | 249 | 26 037 | n.d. | refus | — |
| M9-1934 | 259 | 41 757 | 28 744 | -31,2 % | 20 569 – 41 160 |
| M9-1937 | 261 | 46 605 | 30 496 | -34,6 % | 21 823 – 43 669 |

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 500 m · V8 | 3 | 12 362 | 29 % | -241 | -13 537 à 18 182 | 2/3 |
| 500 m · V9 | 3 | 14 158 | 36,8 % | -1 856 | -17 160 à 18 453 | 3/3 |
| 800 m · V8 | 3 | 12 351 | 31,2 % | -7 064 | -16 109 à 7 931 | 1/3 |
| 800 m · V9 | 3 | 12 351 | 31,2 % | -7 064 | -16 109 à 7 931 | 1/3 |
| 1000 m · V8 | 3 | 12 866 | 33,1 % | -9 628 | -18 312 à 4 857 | 1/3 |
| 1000 m · V9 | 3 | 12 026 | 33,3 % | -11 374 | -19 568 à 978 | 1/3 |
| S1 2026, 800 m · V8 et V9 | 3 | 12 468 | 32,8 % | -8 568 | -17 547 à 5 849 | 1/3 |

Le test final est descriptif. À 500 m, une couverture supérieure s’accompagne d’une MAE plus forte, à 1 000 m le biais devient plus négatif. Aucun retour des témoins dans les coefficients. Le fichier complet sépare les colonnes training, transfer, control et repeat et donne également les erreurs extrêmes. Trois projets sur deux lignes ne justifient aucune garantie. Les validations de stations en exploitation depuis des décennies, le réseau d’aujourd’hui et la population et les emplois postérieurs aux ouvertures ne reconstituent pas la demande antérieure aux travaux.

## Sources et reproduction

- [IDFM, validations ferrées 2025](ETALONNAGE.md), [deux exports 2026](../tools/fixtures/idfm-2026-s1.json), agrégats © IDFM sous ODbL 1.0. Codes et dénominations comparés au [périmètre réservé](../tools/fixtures/metro-reserve.json).
- [Horaires IDFM](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm) du 23 décembre 2026, Licence Mobilité. Mardi 12 janvier 2027, services et exceptions de calendrier, départs de 7 h inclus à 9 h exclues. Usage descriptif uniquement. [IRIS, emplois et hypothèses de mobilité](BETA_ETUDES.md).
- Sous Python 3.13, fournir dans sources les archives cal-ferre.zip et gtfs-idfm.zip et les deux CSV audit-ferre-1er.csv et audit-ferre-2eme.csv. Les empreintes sont dans le manifeste du jeu de contrôle. Node seul suffit pour recalculer les résultats à partir des agrégats.

```sh
uv run --no-project --python 3.13 --with polars --with fastexcel python tools/prepare-beta-metro.py sources
node tools/research-beta-metro.mjs
```
