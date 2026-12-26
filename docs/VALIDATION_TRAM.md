# Tramway · audit des fuites et de la stabilité

[Protocole avant extraction](PROTOCOLE_TRAM.md) · [Calcul](../tools/research-beta-tram.mjs) · [Résultats complets](validation-tram.json)

**Pas de nouveau réglage.** Sept lignes déjà vues ne permettent pas de proclamer une performance indépendante. Le gain est très concentré sur T2. Le seul nouveau témoin dont les validations sont isolables, T1 en 2024, est hors du domaine de taille. Le code de la bêta refuse toujours ce cas et les prolongements de tram. Les simulations ci-dessous restent exploratoires.

## Comparaisons à échantillon identique

Les erreurs sont en validations par jour de semaine. Les colonnes V7 et V8 reprennent les réglages historiques. La V9 conserve les estimations de V8 pour le tram. La dernière colonne donne le nombre de cibles couvertes parmi celles pour lesquelles une enveloppe est calculable.

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2025 · V7 | 7 | 7 250 | 13,8 % | -5 004 | -28 315 à 5 450 | 6/7 |
| 2025 · résidents V8 | 7 | 8 056 | 11,5 % | -2 906 | -26 813 à 7 084 | 6/7 |
| 2025 · emplois V8/V9 | 7 | 3 445 | 5,7 % | 528 | -4 672 à 7 727 | 5/7 |
| S1 2026 · V7 | 7 | 9 126 | 17 % | -7 109 | -39 928 à 4 467 | 5/7 |
| S1 2026 · résidents V8 | 7 | 10 085 | 14,8 % | -5 012 | -38 426 à 7 769 | 4/7 |
| S1 2026 · emplois V8/V9 | 7 | 2 609 | 3 % | -1 577 | -6 759 à 3 611 | 5/7 |

**Contrôle anti-fuite.** Une prédiction retire toute la ligne et toutes ses phases avant l’ajustement des rapports et de leurs extrêmes. Masquer ses observations par une valeur non numérique ne change ni son estimation ni ses bornes. Les prédictions issues de 2025 sont ensuite comparées aux comptages 2026 sans réajustement. Les archives de 2026 n’apportent aucun coefficient. Le premier audit ayant déjà examiné ces résultats, l’exercice de 2026 n’est plus un test final inédit. L’appartenance au réseau contemporain, la localisation des emplois et la population restent postérieures à certaines mises en service. Ce biais de temporalité n’est pas résolu par la séparation des lignes.

| Ligne | Réel 2025 | V7 | V8/V9 | Écart V8/V9 | Part du gain total |
| --- | ---: | ---: | ---: | ---: | ---: |
| T2 | 117 096 | 88 781 | 124 823 | 7 727 | 77,3 % |
| T5 | 29 691 | 30 628 | 30 972 | 1 281 | -1,3 % |
| T6 | 54 838 | 47 261 | 50 166 | -4 672 | 10,9 % |
| T7 | 23 140 | 17 502 | 23 444 | 304 | 20 % |
| T8 | 31 584 | 30 224 | 29 910 | -1 674 | -1,2 % |
| T9 | 67 468 | 68 943 | 63 604 | -3 864 | -9 % |
| T10 | 18 700 | 24 150 | 23 294 | 4 594 | 3,2 % |

La part vaut la réduction de l’erreur absolue individuelle divisée par celle du total. Quatre lignes sur sept progressent en 2025. T2 représente 77,3 % de la réduction et 79,0 % au premier semestre 2026. Si l’on retire T2 du tableau de mesure, les MAE passent de 3 739 à 2 731 puis de 3 993 à 2 396. En retirant T2 du réglage également, V8 donne 2 824 et 2 310. T6 et T10 restent en dehors de la bande aux deux dates.

## Robustesse spatiale et configurations

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Réseau d’apprentissage sans la cible | 7 | 3 328 | 6,3 % | 320 | -4 672 à 7 727 | 5/7 |
| Sans bassins voisins | 7 | 3 270 | 6,6 % | 270 | -4 488 à 7 727 | 6/7 |
| Avec T3 parmi les références | 7 | 3 066 | 7,2 % | -894 | -5 697 à 3 852 | 7/7 |
| Six lignes, T8 en apprentissage | 6 | 3 740 | 6,2 % | 895 | -4 672 à 7 727 | 4/6 |
| Six lignes, sans T8 | 6 | 3 284 | 5,4 % | -84 | -5 164 à 4 937 | 4/6 |
| T8 à branches | 1 | 1 674 | 5,3 % | -1 674 | -1 674 à -1 674 | 1/1 |
| Pneumatiques T5 et T6 | 2 | 2 384 | 4,8 % | -1 795 | -4 179 à 589 | 2/2 |
| T3a et T3b forcés hors domaine | 2 | 56 029 | 41,7 % | 56 029 | 29 196 à 82 863 | 1/2 |

Supprimer la ligne cible dans les réseaux servant aux autres bassins, ou retirer de l’apprentissage les lignes dont les disques de 800 m se recouvrent, ne fait pas disparaître le gain. Le second contrôle donne 3 270 puis 2 718 de MAE. Il ne prouve pas l’absence de toute dépendance spatiale. [T8](https://www.iledefrance-mobilites.fr/medias/portail-idfm-projets/3212db39-b82d-4fbc-9617-ad46d404849d_IDFM-T8-postconc-BilanEtAnnexes-230419-MW.pdf#page=5) est bifurqué et fait partie des références V8, alors qu’un tracé neuf à branches est refusé. Le retrait de T8 améliore la MAE 2025 sur six cas mais dégrade le semestre suivant de 2 923 à 3 729. Le conserver pour reproduire le modèle ne valide aucune branche nouvelle.

### Départements entièrement retirés de l’apprentissage

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 75 · 2025 | 2 | 4 088 | 4,5 % | 849 | -3 239 à 4 937 | 2/2 |
| 78 · 2025 | 1 | 4 672 | 8,5 % | -4 672 | -4 672 à -4 672 | 0/1 |
| 91 · 2025 | 1 | 304 | 1,3 % | 304 | 304 à 304 | 1/1 |
| 92 · 2025 | 3 | 5 114 | 6,6 % | 3 100 | -3 021 à 7 727 | 2/3 |
| 93 · 2025 | 2 | 985 | 3,2 % | -396 | -1 381 à 589 | 2/2 |
| 94 · 2025 | 2 | 2 469 | 4,3 % | -2 469 | -4 488 à -450 | 2/2 |
| 95 · 2025 | 2 | 5 642 | 5,8 % | 5 642 | 767 à 10 516 | 2/2 |

Un tram peut traverser plusieurs départements. Les lignes ne sont donc pas additionnables entre rangées. Moins de quatre références distinctes ne donnent pas d’enveloppe. Les effectifs restreints rendent les classements territoriaux fragiles. Les autres rayons, les partitions et les résultats 2026 sont dans le fichier JSON.

## Témoin de transportabilité

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| T1 2024 · V7 | 1 | 20 985 | 33 % | 20 985 | 20 985 à 20 985 | 1/1 |
| T1 2024 · résidents | 1 | 24 887 | 39,1 % | 24 887 | 24 887 à 24 887 | 1/1 |
| T1 2024 · emplois | 1 | 21 910 | 34,4 % | 21 910 | 21 910 à 21 910 | 0/1 |

T1 n’est jamais utilisé pour l’ajustement. L’identifiant A01191 a une médiane de 63 662,5 sur 262 jours en 2024, identique avec ou sans le code de substitution 933. La série décline dès 2024 et les médianes trimestrielles de 2025 passent de 27 318 à 1 933,5. Ne pas attribuer de cause sans enquête de comptage. Le tracé contemporain de 37 stations dépasse 13–24 stations. Forcer V8 donne 85 573, soit +34,4 %, hors de 68 077–95 710. La géographie de 2024 n’a pas été reconstituée. Les T3 ne sont pas des témoins neufs. Les identifiants de surface ne permettent pas d’isoler de façon comparable les T4, T11, T12 et T13. **Nombre de nouvelles lignes éligibles validées indépendamment · zéro.**

## Sources et reproduction

[Archive de surface 2024](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/histo-validations-reseau-surface/files/73c8353c8431e192a1c561e38487b963) sous le nom audit-tram-2024.zip, [2025](ETALONNAGE.md) sous cal-surface.zip, [agrégats et empreintes](../tools/fixtures/tram-2024-2025.json), [semestre 2026](../tools/fixtures/idfm-2026-s1.json). © Île-de-France Mobilités, validations dérivées sous ODbL 1.0. Géographie et mobilité selon [l’atelier](BETA_ETUDES.md).

```sh
uv run --no-project --python 3.13 --with polars --with fastexcel python tools/prepare-beta-tram.py sources
node tools/research-beta-tram.mjs --json
node --test tools/test-beta-tram.mjs
```
