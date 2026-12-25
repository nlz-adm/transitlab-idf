# Bilan socio-économique exploratoire · atelier bêta

[Ouvrir la bêta](https://nlz-adm.github.io/transitlab-idf/beta/) · [Étude de terrain](BETA_ETUDES.md) · [Étalonnage](ETALONNAGE.md) · [Mobilités et temps](MOBILITES.md)

Dans **Faisabilité**, analyser un projet puis consulter **Bilan socio-économique (exploratoire)**. Ce module estime un ordre de grandeur collectif à partir du budget travaux, de la fréquentation retenue (validations IDFM 2025 si disponibles, sinon scénario résidentiel EGT) et des gains de temps simulés. Tous les paramètres sont modifiables en direct.

> **Portée.** Ce calcul ne remplace pas une évaluation socio-économique réglementaire. Il sert à comparer des variantes à hypothèses transparentes et explicites.

## Indicateurs calculés

| Indicateur | Formule simplifiée | Unité |
| --- | --- | --- |
| **Coûts d’exploitation annuels (OPEX)** | `(longueur × coeff. tracé × coût/km) + (arrêts × coût/arrêt)` | M€ HT / an |
| **Heures économisées / an** | `voyages/jour × jours ouvrés éq. × (gain moyen en min / 60)` | h / an |
| **CO₂ évité / an** | `voyages/an × part report voiture × distance moy. × (e_voiture − e_ferré)` | tCO₂e / an |
| **Avantage annuel brut** | `(heures × valeur du temps) + (tCO₂e × prix du carbone)` | M€ / an |
| **VAN collective** | `Σ (avantages − OPEX) / (1 + ρ)^t − investissement` (`t = 1..H`) | M€ |
| **Ratio bénéfices / coûts (B/C)** | `avantages actualisés / (investissement + OPEX actualisés)` | ratio |
| **VAN par euro investi** | `VAN / investissement` | € / € |
| **TRI socio-économique** | Taux `r` annulant la VAN sur l’horizon `H` (résolu par dichotomie) | % / an |

Trois scénarios sont affichés côte à côte : **Défavorable** (budget haut, fréquentation basse), **Central** (valeurs médianes) et **Favorable** (budget bas, fréquentation haute).

## Paramètres par défaut et statut des sources

| Paramètre | Défaut | Statut / source |
| --- | ---: | --- |
| **Valeur de l’action pour le climat (CO₂)** | `256 €/tCO₂e` | Référence **France Stratégie**, rapport de la commission Alain Quinet ([mars 2025](https://www.strategie-plan.gouv.fr/publications/la-valeur-de-laction-pour-le-climat-une-reference-pour-evaluer-et-agir)), valeur 2025 en €₂₀₂₃. |
| **Taux d’actualisation** | `4,5 %` | Repère pratique issu du cadre **France Stratégie** / rapport É. Quinet (2013) pour des flux non différenciés. |
| **Horizon d’évaluation** | `30 ans` | Hypothèse courante de pré-étude, modifiable de 10 à 60 ans. |
| **Jours ouvrés équivalents / an** | `285 j` | Ordre de grandeur d’annualisation d’un trafic lundi-vendredi en Île-de-France (modifiable). |
| **Valeur du temps** | `16 €/h` | Hypothèse urbaine modifiable pour déplacements quotidiens. |
| **Gain de temps moyen** | Auto (GTFS) | Moyenne des gains positifs ou nuls pondérée par les flux Insee `out`/`inc` sur les trajets simulés (`result.commutes`). Si aucun trajet n’est disponible, `0 min` par défaut (saisie manuelle possible). |
| **Report depuis la voiture** | `15 %` | Hypothèse exploratoire modifiable (en Île-de-France, une forte part des reports provient d’autres transports collectifs ou de la marche). |
| **Émissions voiture / ferré** | `193` vs `3,3–5,0 gCO₂e/voy.-km` | Ordres de grandeur modifiables (voiture thermique moyenne vs modes ferrés électriques : tram `3,3`, métro `3,8`, RER/Transilien `5,0`). |
| **OPEX par mode (ligne + arrêt)** | Tram `1,8 + 0,08` · Métro `4,5 + 0,6` · RER `3,8 + 0,8` · Transilien `2,8 + 0,4` M€/an | Hypothèses exploratoires modifiables (non contractuelles). |
| **Distance moyenne parcourue** | Tram `3` · Métro `4` · RER `8` · Transilien `10` km | Hypothèse exploratoire modifiable. |

## Ce qui reste volontairement hors calcul

- **Recettes tarifaires** : ce sont des transferts monétaires entre usagers et collectivité, neutres dans un bilan collectif pur.
- **Émissions de construction** (béton, acier, tunnelier) et renouvellement lourd du matériel roulant.
- **Externalités hors CO₂** : congestion routière, pollution de l’air locale, bruit, insécurité routière, confort et surcharge des rames.
- **Effets réseau et territoire** : restructuration des bus, valorisation foncière, effets d’agglomération et montée en charge progressive après ouverture.

## Reproduire et tester

```sh
node --test tools/test-beta-socioeco.mjs
```

Les calculs purs se trouvent dans [assets/beta-socioeco.js](../assets/beta-socioeco.js) et l’affichage interactif dans [assets/beta-estimates.js](../assets/beta-estimates.js).
