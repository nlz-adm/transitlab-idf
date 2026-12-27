# Bêta 11 · protocole de consolidation

[Base de calcul](https://github.com/nlz-adm/transitlab-idf/tree/6fc9e46291f7d85446ce46806e9ef2589917c2ab) · [Périmètre figé](../tools/beta11/plan.json)

## Réservation avant calcul

- Toute la M3 bis et toute la M7 bis, jamais utilisées comme lignes de réglage ou de contrôle du métro. Les deux lignes ont peu de stations et sont atypiques. Cette réserve ne peut suffire seule pour adopter une méthode.
- Second groupe séparé, toutes les stations encore inédites de M1, M3, M5, M7, M9, M10. Ces lignes ont déjà participé à des diagnostics, sans participer au réglage. Exclure les identifiants des cas déjà étudiés, y compris les refusés. Conserver le groupe entier, puis décrire séparément les stations dans les dix zones modifiées. Ne pas assimiler cette réserve par station à une indépendance de ligne.
- Appliquer les critères IDFM de la bêta 10, zone monoligne, code statistique univoque, médiane positive sur au moins 250 jours de semaine de 2025. N’ajouter aucun remplaçant. Les stations existantes ne valident pas la demande d’une ouverture.
- Les cinq phases M5/M7/M10, les trois M3/M9 et les stations M2/M6 déjà examinées restent descriptives. Aucun choix sur ces résultats. Garder les huit opérations de développement de la bêta 9 et le facteur V10 des six opérations exploitables, avec les mêmes bornes, **sans réajustement**. Aucune lecture des nouvelles cibles par le routage.

## Test prioritaire

Une seule expérience factorielle sur les flux RP 2023 déjà publiés. Garder le jour, les trois départs, les durées, les règles de marche, les accès GTFS, les correspondances, l’affectation aux deux extrémités ferroviaires et le seuil de 90 minutes de V10. Reproduire d’abord les affectations V10 par quai. Interrompre en cas d’écart après arrondi au centième.

1. Un repère par zone. Puis changer seulement le départ, seulement l’arrivée, enfin les deux. Raffiner Bobigny, La Courneuve, Villejuif, Boulogne-Billancourt et les arrondissements 11, 13, 14, 16, 19, 20 de Paris (les deux lignes réservées et des secteurs de comparaison sur les deux rives). Ailleurs, conserver le repère V10.
2. Pondération par population des IRIS habités. Pour les IRIS non raccordés, conserver leur masse au repère initial et publier cette proportion. Produit des poids conditionnel à chaque flux connu, calcul à la volée. À destination, cette répartition résidentielle est un test de sensibilité, faute de coordonnées des emplois. Publier la masse sans solution. Pas de matrice régionale synthétique.
3. Comparer les erreurs appariées, le nombre de stations calculables, les refus et les coûts observés en temps, mémoire et nombres de recherches. Tester les variantes à échelle fixe, mêmes cibles et même traitement des zéros. Un indice nul reste un refus dans la comparaison principale. Publier aussi les résultats sur les stations nouvellement couvertes, sans les introduire dans les erreurs appariées.

## Contrastes et arrêts

- Résidents seuls, résidents et emplois V8, sélection V9 et affectation V10 à 800 m pour les modèles de bassin. Publier MAE, biais, médiane des erreurs absolues relatives, extrêmes, taux et largeur de couverture. Comparaison sur intersection stricte et effectifs séparés par famille. Pour les stations isolées, conserver l’analogie conventionnelle V10 avec un prolongement à un arrêt. Ne pas appliquer les modèles métro au tramway ou au train.
- Sur les cas historiques seulement, ajouter les flux internes aux dix zones dans la variante fine. Comparer séparément au communal V10 le retrait du bus, l’interdiction de changer de véhicule, et un partage 50/50 avec la meilleure solution passant par un autre dernier arrêt si elle existe à cinq minutes au plus de l’optimum. Décrire la concentration par origine-destination et les contributions de chaque extrémité. Une variante par mécanisme, aucun balayage de paramètres.
- Caractériser la compatibilité des cibles par les flux de travail et les validations du week-end des anomalies. Pas d’assimilation du week-end à un motif, pas de coefficient pour les autres motifs sans observation liée aux stations.
- Un seul passage d’évaluation par définition des variantes. Le réexécuter à l’identique pour contrôler la reproduction est permis. Un effet faible, instable ou non identifiable entraîne l’arrêt de la piste. Pas de régression de couverture ni d’élargissement pour masquer une erreur. Donner la priorité au modèle le plus simple. Condition minimale de poursuite vers une généralisation, baisse conjointe de MAE et MdAPE sur au moins 20 paires et trois lignes entièrement inédites, cohérente par ligne, sans perte de couverture des stations ou des intervalles. Ce plancher de prudence n’est pas un calcul de puissance. Aucune adoption sur le seul présent audit. Quantifier les coûts avant toute extension.
