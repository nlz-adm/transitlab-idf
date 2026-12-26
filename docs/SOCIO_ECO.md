# Bilan socio-économique des projets

[Ouvrir la bêta](https://nlz-adm.github.io/transitlab-idf/beta/?v=7) · [Étude de terrain](BETA_ETUDES.md) · [Étalonnage](ETALONNAGE.md) · [Mobilités et temps](MOBILITES.md)

Choisis un projet dans **Faisabilité**, puis **Analyser le projet**. Le **Bilan socio-économique** présente la valeur actualisée nette (VAN), les charges annuelles, les heures gagnées, les émissions d’usage et le rapport bénéfices/coûts. Ouvre **Ajuster le bilan** pour tester une autre hypothèse. Les réglages de travaux et de fréquentation restent dans **Modifier les hypothèses**.

Après deux analyses, **Comparer les projets étudiés** reprend le dernier scénario central de chaque projet de l’onglet. La comparaison et les réglages sont temporaires. Vérifie le rayon, le trafic, les paramètres de coût, le taux et l’horizon avant de conclure. Relance le calcul après modification du tracé.

**Interprétation.** Le bilan chiffre une partie des effets pour la collectivité. Les recettes tarifaires sont des transferts entre acteurs et ne sont pas ajoutées. Une VAN négative indique que les avantages comptés ici ne compensent pas les charges retenues. Une décision d’investissement exige une évaluation plus complète.

## Coûts d’exploitation annuels

Longueur directe du projet majorée du coefficient de tracé × coût par km, plus supplément par nouvel arrêt. Pour un prolongement, la gare d’origine existante est exclue. Les montants sont des ordres de grandeur en M€ HT par an, avant toute économie de bus.

| Mode | M€/km/an | M€/arrêt/an | Justification |
| --- | ---: | ---: | --- |
| Métro | 2,69 | 0 | [M13 vers Les Courtilles, bilan LOTI p. 16](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/011857-01_rapport_cle2c4ded-1.pdf#page=16) · 3,94 M€ de charges directes en 2009, pour 1,9 km. |
| Tramway | 2,19 | 0 | [T2 vers Porte de Versailles, bilan LOTI p. 11](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015101-01_rapport_2__cle794f1e.pdf#page=11) · 3,95 M€ aux prix de janvier 2010 pour 2,3 km. |
| RER | 3,8 | 0,8 | Hypothèse de travail conservée, à remplacer par un chiffrage de l’exploitant. |
| Transilien | 2,8 | 0,4 | Hypothèse de travail conservée, à remplacer par un chiffrage de l’exploitant. |

Les deux observations incluent exploitation, énergie et entretien du matériel et des installations. Le supplément par arrêt est donc nul au départ. Pour une première conversion aux prix 2025, les variations annuelles de l’[IPC Insee](https://www.insee.fr/fr/statistiques/4268033) donnent des multiplicateurs d’environ 1,296 depuis 2009 et 1,277 depuis 2010. Cette approximation assimile janvier à la moyenne annuelle. L’IPC général ne retrace pas précisément les salaires, les contrats ni les prix de traction. Un seul exemple par mode renseigne mal les écarts de fréquence, de longueur des trains, de profondeur des stations ou d’automatisation.

## Fréquentation et heures économisées

L’outil prend en priorité les validations estimées par jour de semaine, à défaut les voyages du scénario résidentiel. Les deux valeurs ne sont jamais additionnées. Une validation est assimilée à un voyage simple sur le projet, sans doubler les entrées pour créer des retours. Cette convention est particulièrement incertaine pour un prolongement avec trafic de passage. Un trafic saisi remplace les trois volumes. Sans trafic, seules les charges restent disponibles.

- Le facteur de 290 jours équivalents s’inspire du [rapport 2024 d’Île-de-France Mobilités, annexe 1](https://www.iledefrance-mobilites.fr/medias/portail-idfm/Zw_C9YF3NbkBXhbj_IDFM-GREEN-BOND-2024-FR.pdf#page=27). C’est une approximation pour des médianes de semaine incluant les vacances. Il ne modifie pas les charges déjà annuelles.
- Les [trajets comparés](MOBILITES.md) utilisent les départs et arrivées liés au travail, hors liste des dix pôles. Pour une même relation orientée entre territoires, les gains connus aux différents arrêts sont moyennés puis pondérés une seule fois par l’effectif Insee. Les gains sont bornés entre 0 et 60 minutes par trajet simulé. Le rapport indique combien de relations ont une comparaison. Une absence de durée est exclue du calcul. Les trajets sans gain restent inclus.
- Les heures économisées correspondent aux voyages annuels **hors report automobile**, multipliés par les minutes gagnées puis divisés par 60. Les durées routières sont inconnues. Le modèle suppose que le reste des voyageurs bénéficie en moyenne du gain calculé sur le réseau ferré et la marche. Cette extrapolation à tous les motifs ignore le trafic induit et les bus, et peut surestimer le gain.
- Un gain de temps saisi remplace la moyenne. Sans comparaison ni saisie, le bilan suspend la VAN si des voyages demandent un gain de temps. La valeur zéro, quand elle est renseignée, est un gain connu.

## Émissions de gaz à effet de serre

Le solde annuel en tonnes de CO₂ équivalent vaut **émissions routières évitées moins émissions ferroviaires attribuées au projet**. Il peut être négatif. Les volumes en voyageurs-km multipliés par des grammes par voyageur-km sont divisés par un million.

| Paramètre de départ | Valeur |
| --- | ---: |
| Part des voyages venant de la voiture | 10 % |
| Distance routière évitée par voyage transféré | 10 km |
| Part moyenne du tracé majoré parcourue par voyage sur le projet | 60 % |
| Voiture courte distance | 114 gCO₂e/voyageur-km |
| Métro, tramway, RER et train francilien | 4,3 · 3,8 · 4,9 · 4,9 gCO₂e/voyageur-km |

Les deux premières hypothèses sont des ordres de grandeur inspirés des [prévisions T12 et T13 d’IDFM](https://www.iledefrance-mobilites.fr/medias/portail-idfm/Zw_C9YF3NbkBXhbj_IDFM-GREEN-BOND-2024-FR.pdf#page=28), avec 10 et 12 % de report et des trajets moyens de 11 et 9 km. Les 60 % sont une hypothèse ajustable. Les [facteurs SNCF Voyageurs, édition 2026](https://data.sncf.com/api/datasets/1.0/info-ges/attachments/sncf_voyageurs_methodologie_generale_infoges_v2026_definitive_pdf/#page=4) utilisent les données RATP et la moyenne régionale train/RER. La [valeur voiture](https://data.sncf.com/api/datasets/1.0/info-ges/attachments/sncf_voyageurs_methodologie_generale_infoges_v2026_definitive_pdf/#page=5) inclut déjà 1,4 personne par véhicule. Ne pas appliquer ce diviseur une seconde fois.

Les kilomètres ferroviaires concernent tous les voyages sur le tronçon. Les facteurs moyens traduisent une allocation par voyageur, sans modéliser la consommation marginale des trains selon leur remplissage. Les émissions des transports collectifs remplacés, des gares et du matériel ne sont pas chiffrées séparément.

**Travaux facultatifs.** Saisis un inventaire de construction en tCO₂e pour déduire ce montant une fois du bilan physique sur la période et le valoriser une fois au démarrage dans la VAN. Le délai de compensation divise les émissions des travaux par le solde annuel positif. Si le champ est vide, la carte indique uniquement le bilan d’usage. Elle ne déduit aucune quantité forfaitaire du mode d’insertion.

## Rentabilité collective

Les calculs supposent des prix constants proches de 2025. Les valeurs 2023 sont multipliées par 1,02 puis 1,009 suivant l’IPC. Les coûts de travaux restent des [scénarios paramétriques](ETALONNAGE.md).

- Temps de 15,18 €/h et taux réel de 3,2 % d’après le [dossier IDFM Bus Bords de Marne, tableau 8](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/Z3gJPpbqstJ99Bpc_G_Evaluation_socio_economique.pdf#page=25), qui indique 14,75 € de 2023 pour une heure en 2030. Le taux et le montant sont des repères ajustables.
- Carbone de 263 €/tCO₂e après conversion de la valeur 2025 de 256 € de 2023 dans la [synthèse de la commission Quinet, mars 2025](https://www.strategie-plan.gouv.fr/files/files/Publications/2025/2025-03-20%20-%20Valeur%20de%20l%27action%20pour%20le%20climat/FS-2025-NS-Quinet19mars11h.pdf#page=7).
- Horizon de 30 ans modifiable, flux fixes en fin d’année dès la première année, sans valeur résiduelle. Les travaux et leur éventuel coût climatique sont imputés en année zéro. Le scénario prudent croise le coût haut avec le trafic bas, le scénario haut fait l’inverse. Ces scénarios ne constituent pas des limites statistiques.

Les avantages annuels regroupent le temps et le solde climatique monétisés. Le facteur d’actualisation **F** est la somme de (1 + taux) à la puissance −t pour les années t de 1 à l’horizon. À taux nul, il vaut le nombre d’années.

| Indicateur | Calcul |
| --- | --- |
| VAN collective | (Avantages annuels − exploitation annuelle) × F − coût initial |
| Bénéfices / coûts | Avantages actualisés positifs divisés par les charges actualisées et le coût initial. Un excédent d’émissions est compté comme une charge. |
| VAN par euro de travaux | VAN divisée par le montant initial des travaux |
| Taux de rentabilité interne (TRI) | Taux annulant la VAN, éventuellement négatif. Un tiret indique qu’aucun taux n’est calculable. |
| Retour brut | Coût initial divisé par le solde annuel positif avant actualisation, si le retour intervient sur la période |
| Seuil de temps | Minutes par trajet nécessaires pour couvrir le coût initial annualisé et les charges, déduction faite du bénéfice climatique signé |

Les prix du carbone et du temps sont constants. Le modèle ignore la montée en charge, les achats de rames, le renouvellement lourd, la durée de construction, le financement, la congestion, les effets de réseau, la pollution locale, le bruit et la sécurité. Il ne reproduit pas l’intégralité d’une évaluation réglementaire.

[Calculs](../assets/beta-socioeco.js) · [Affichage et comparaison](../assets/beta-balance.js) · [Tests](../tools/test-beta-socioeco.mjs)

```sh
node --test tools/test-beta-socioeco.mjs
```
