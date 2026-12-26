# Audit de référence du module Faisabilité

Référence figée avant correction · [7d3861f](https://github.com/nlz-adm/transitlab-idf/tree/7d3861f21fdce8bd9934ad82e9480564042cf516). Les 76 tests initiaux passent. La [photographie des sorties](../tools/fixtures/beta-7d3861f.json) se régénère avec le [script d’extraction](../tools/snapshot-beta.mjs) suivi du chemin de cette révision. Pour la fréquentation, il s’agit d’agrégats dérivés des validations © Île-de-France Mobilités 2025, ODbL 1.0.

## Constat avant modification

| Chaîne | Constat | Risque pour la décision |
| --- | --- | --- |
| Coûts | Prix unitaires sans base contractuelle. Trois cas par famille, prix et périmètres hétérogènes. Les mêmes cas servent au choix du modèle et à la fourchette. | Les extrêmes observés et ±35 % ne sont pas un intervalle prévisionnel. Un coefficient de longueur arbitraire multiplie aussi les charges. |
| Charges | Un seul prolongement par mode pour métro et tram, IPC général, aucun témoin RER ou Transilien. | Les économies de bus et la fréquence du service manquent. |
| Demande | Huit extensions métro et neuf lignes entières de tram en 2025. Les validations ne mesurent pas les flux traversants. Le territoire actuel intègre déjà les effets des lignes. | Le choix de la variante emplois a réutilisé les résultats de validation croisée. À 800 m, erreur absolue moyenne de 3 044 entrées et biais de +854 en métro, 12 858 et +3 327 validations en tram. La transposition entre création et prolongement est abusive. |
| Accès | Desserte circulaire sur grille de 75 m, population uniforme par IRIS et emplois uniformes par commune. Les points proches peuvent représenter la même station. | Sensibilité au maillage et aux limites des zones. Les pôles d’emploi ne sont pas localisés à l’adresse. |
| Temps | Huit relations par sens et par territoire, gares repères, GTFS statique, sans bus ni calendrier commun. La même moyenne est appliquée à tous les motifs hors voiture. | Une seule relation avec un gain de huit minutes suffit à déclencher une VAN de −852 M€ sur le cas synthétique. Le gain de marche et de rail ne prouve pas un gain porte à porte. |
| Carbone | Les intensités par passager-km sont des moyennes d’usage. Le report de 10 %, les 10 km et les 60 % de longueur sont empruntés ou postulés. | L’offre de trains, le chantier et l’entretien ne sont pas inventoriés. Obtenir zéro émission ferroviaire en supprimant la fréquentation n’est pas défendable à service constant. |
| Bilan | Investissement immédiat, charges et avantages fixes, horizon de 30 ans, coûts de renouvellement, matériel et valeur terminale incomplets. | Les heures, le carbone et la VAN héritent de tous les biais précédents. Un classement « favorable » peut même s’inverser si chaque voyage supplémentaire a un coût social net. |
| Terrain | Sur trois profils synthétiques avec carrières et argile inconnue, la règle choisit tunnel, aérien et surface, y compris sans pente calculable ou avec un seul croisement d’eau. | Aucune preuve de constructibilité. Le mode est celui saisi, sa capacité et sa pertinence ne sont pas évaluées. L’insertion retenue détermine directement le budget du bilan. |
| Traçabilité | Versions dans les URL, scripts de préparation et sources partielles. Les liens source peuvent être mis à jour en place. | Une série historique reproductible exige des empreintes, une méthode et une séparation explicite entre validation et réglage. |

## Protocole avant correction

Conserver les coefficients de demande initiaux pour le test de transfert, sans les adapter aux nouveaux cas. Tester les prolongements de 1980 à 2000 de M1, M5, M7 et M10 isolables dans les validations. Rayon principal de 800 m, sensibilités 500 et 1 000 m. Distinguer les lignes déjà vues, les phases supplémentaires et les véritables lignes extérieures. Comparer les devis à longueur publiée, sans supplément de distance, à des bilans de mise en service hors des six opérations de réglage. Identifier toute analogie partielle. Ne pas réutiliser ces témoins comme coefficients de correction.

Publier les écarts signés, absolus et relatifs, le biais moyen et les taux de couverture, y compris les résultats moins bons. Distinguer la performance numérique sur cas communs du nombre de refus. Tester séparément la cohérence des unités, les lacunes et le double comptage. Ne publier aucune probabilité de couverture garantie avec ces petits échantillons. Les scénarios paramétrés doivent rester identifiés. Ne déduire aucun verdict du seul choix d’un seuil.
