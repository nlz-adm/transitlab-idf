# Étalonnage de la pré-étude · décembre 2026

> **Bêta 10** · [Calcul des itinéraires et données dérivées](MOBILITE_BETA10.md) · [Contrôles sur les observations](VALIDATION_BETA10.md). Ces diagnostics expérimentaux restent séparés des estimations affichées ci-dessous.

> Voir le [deuxième audit scientifique](AUDIT_BETA9.md) pour les résultats par projet, les exclusions et les limites de transfert de la bêta 9.

[Essayer la bêta](https://nlz-adm.github.io/transitlab-idf/beta/?v=10) · [Terrain, population et hypothèses de départ](BETA_ETUDES.md)

Dans **Faisabilité**, ouvrir **Références et précision des tests**. Les résultats utilisent les observations disponibles dans le navigateur sans nouvelle requête à une API de transport. Les données décrivent des projets en service. Elles ne prédisent ni l’année d’ouverture ni le coût final.

## Fréquentation

Les chiffres de la carte sont des scénarios facultatifs. Les erreurs des variantes sont publiées dans [Mobilités](MOBILITES.md) et [l’audit scientifique](AUDIT_SCIENTIFIQUE.md).

Les [validations sur le réseau ferré](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/histo-validations-reseau-ferre) et [sur le réseau de surface](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/histo-validations-reseau-surface) sont fournies par Île-de-France Mobilités sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). L’[extrait dérivé](../assets/beta-observed.js) est redistribué sous la même licence. Voir la [documentation des validations](https://data.iledefrance-mobilites.fr/api/datasets/1.0/histo-validations-reseau-ferre/attachments/donnees_de_validation_pdf#page=26).

Les observations sont les médianes de 258 à 261 totaux journaliers du lundi au vendredi en 2025, jours fériés et vacances inclus. Les catégories de titres sont additionnées. Un jour est conservé si chaque point retenu dispose de données. Le filtre ne corrige ni la fraude ni les validations manquantes à l’intérieur d’une journée.

- **Métro** — Entrées directes aux seules stations ouvertes avec le prolongement. Les correspondances internes et le trafic qui traverse le tronçon depuis l’ancienne ligne ne sont pas mesurés. Les huit opérations sont M4a (Mairie de Montrouge), M4b (Barbara et Bagneux), M8 (Pointe du Lac), M11 (six stations vers Rosny), M12a (Front Populaire), M12b (Aimé Césaire et Mairie d’Aubervilliers), M13 (Les Agnettes et Les Courtilles) et M14 (Olympiades).
- **Tramway** — Validations à bord des lignes entières T2, T3a, T3b, T5, T6, T7, T8, T9 et T10. Le réglage exclut désormais T3a et T3b, avec respectivement deux et un arrêt sans rattachement IRIS. Les sept lignes restantes comptent entre 13 et 24 arrêts. Le transfert à une extension est suspendu. Le T1 est exclu à cause d’une rupture apparente de la série A01191, dont la médiane trimestrielle passe de 27 318 à 1 933,5 entre le premier et le dernier trimestre. La cause reste à établir.
- **RER et Transilien** — Le calcul résidentiel reste disponible seul. Les données de gare n’identifient pas de façon générale la part des entrées imputable à chaque ligne. Les projets atypiques comme les aéroports ou les grandes gares de correspondance demandent une étude de flux dédiée.

### Calcul et contrôle

Pour chaque projet de référence, retirer de la liste des gares existantes les seuls arrêts étudiés sur la ligne concernée. Reconstituer les disques de desserte sur la population IRIS 2022 avec le réseau actuel. Les autres lignes restent en place, y compris les correspondances. Cette approximation décrit la situation récente, sans reconstituer le territoire avant les travaux. Le calcul utilise les mêmes points de référence sur la carte et dans les scripts, hors projets. La position d’un arrêt dessiné peut toutefois être aimantée au centre visuel d’un groupe.

Pour le calcul historique, à chaque rayon et pour chaque mode, calculer une base pondérée en déplacements EGT. Elle additionne le potentiel hors desserte existante et 50 % du potentiel près d’une gare. Le coefficient est la médiane des rapports entre validations observées et base pondérée. La projection multiplie la base du projet par ce coefficient et par le réglage de demande relative, fixé à 100 % au départ. La projection reste indisponible sous 95 % de couverture, si un arrêt n’a pas de rattachement IRIS, si le potentiel est nul ou si le département est inconnu. Certains arrêts proches d’une limite IRIS peuvent ne pas être affectés à une commune alors que les disques sont presque entièrement renseignés.

La [sélection métro V9](VALIDATION_METRO.md) conserve les poids V8 à 800 m. En simulation avec emplois, elle applique un poids complet aux zones partagées à 500 m et un demi-poids aux emplois à 1 000 m. L’enveloppe inclut celle de V8 pour chaque projet comparable. Le [contrôle tramway](VALIDATION_TRAM.md) reprend les poids V8.

La validation croisée retire une **ligne entière** avant chaque calcul, y compris les deux phases de M4 ou M12. L’erreur présentée est la médiane des écarts absolus divisés par les observations. L’enveloppe inclut les rapports observé / prédit en validation croisée, et leur variation quand on réestime tout le modèle en retirant une ligne supplémentaire. Ce petit échantillon ne permet pas de lui associer une probabilité. La précision ne s’applique pas aux réglages personnalisés.

Le comparateur simple multiplie le nombre d’arrêts par la médiane des validations par arrêt des autres lignes. Les tests utilisent les mêmes coefficients de recouvrement et d’intensité pour chaque cas. Le scénario de voyages résidentiels reste indépendant. Ne jamais le cumuler avec les validations.

## Coûts d’infrastructure

| Projet et source | Périmètre | km / arrêts | M€ et base de prix | M€ de déc. 2025 |
| --- | --- | ---: | ---: | ---: |
| [T2](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015101-01_rapport_2__cle794f1e.pdf#page=11) | Issy – Porte de Versailles · part SNCF reconstituée | 2,3 / 4 | 108,7 · 2010 | 143 |
| [T5](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015446-01_rapport-publie_cle5945ac.pdf#page=13) | Saint-Denis – Garges-Sarcelles · tramway sur pneus | 6,6 / 16 | 227 · 2014 | 277 |
| [T7](https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0013852/015757-01%20-%20Rapport_publie.pdf#page=12) | Villejuif – Athis-Mons | 11,2 / 18 | 389,5 · 01/2014 | 470 |
| [M12](https://www.iledefrance-mobilites.fr/medias/portail-idfm/cc160097-fa78-4c3f-bff9-374416027e8c_Rapport%2Benvironnemental%2B2023.pdf#page=12) | Mairie d’Aubervilliers · phase 2, montant publié par IDFM | 1,5 / 2 | 243 · 2006 | 372 |
| [M13](https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0010615/011857-01_rapport-publie.pdf#page=15) | Les Courtilles · hors modernisation Ouragan | 1,9 / 2 | 177,8 · 01/2009 | 246 |
| [M14](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/no_010335-01_cle76428d.pdf#page=9) | Olympiades · tunnel de travaux, atelier repris | 0,7 / 1 | 100,7 · 01/1999 | 210 |
| [M8](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015448-01_rapport_publie_cle51f8d7.pdf#page=16) | Pointe du Lac · voirie et terminus inclus | 1,8 / 1 | 108,1 · 01/2012 | 133 |
| [RER E](https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/RER_E_cle2ea181-1.pdf#page=23) | EOLE · section centrale parisienne, foncier inclus | 4 / 2 | 1185 · 2003 | 2078 |

Pour le T7, voir aussi la [longueur commerciale publiée par IDFM](https://www.iledefrance-mobilites.fr/medias/portail-idfm/aTFkDXNYClf9n0AG_ContratFER-TRAM2025-2029_vsigne%CC%81eLP.pdf#page=769). Pour Olympiades, les 100,7 M€ incluent 93,3 M€ d’investissement et 7,4 M€ de surcoût d’investissement après effondrement, hors exploitation. Les [700 m de tunnel aménagé](https://www.leparisien.fr/seine-et-marne-77/metro-la-ligne-14-creuse-son-trou-26-11-2004-2005486541.php) ne décrivent pas une extension standard. Le montant de M12 est celui communiqué par IDFM pour cette phase, sans garantie d’exhaustivité comptable. Le T2 inclut des montants reconstitués. Le foncier, les travaux connexes et les ateliers ne sont pas isolables uniformément.

Conversion au moyen de l’index général de travaux publics TP01 de l’Insee, [série ancienne](https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/000849754) et [nouvelle série](https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/001711007). La valeur nominale est multipliée par [130,3 en décembre 2025](https://www.insee.fr/fr/statistiques/8739372) et par le [coefficient de raccordement de 6,5345](https://www.insee.fr/fr/metadonnees/source/fichier/MET_CORRESPONDANCE_NOUV_ANCIENS_TP.pdf), puis divisée par l’ancien indice du mois source. Si seule l’année est précisée, utiliser la moyenne des douze indices, après raccordement des derniers mois de 2014. Les valeurs sont dans [le module de calcul](../assets/beta-calibration.js). Cet index général ne reproduit pas l’évolution spécifique des prix des tunnels.

Seules les familles métro souterrain et tramway de surface comportent au moins trois références. Les autres opérations servent de contexte. Pour chaque famille, appliquer le barème initial aux kilomètres et aux arrêts réellement construits, sans rallonge de longueur sur les projets existants. La médiane des rapports coût observé / coût simulé fournit un repère de comparaison, distinct du devis paramétrable. Les références historiques restent inchangées en cas de modification des prix.

| Test sur les longueurs publiées | Barème initial | Correction estimée avec les deux autres projets |
| --- | ---: | ---: |
| Métro souterrain | 11 % | 34 % |
| Tramway de surface | 8 % | 33 % |

L’erreur médiane augmente dans les deux cas. TransitLab conserve donc le montant central initial et élargit la marge de chaque variante pour inclure les rapports extrêmes observés, indépendamment de la marge minimale de l’utilisateur. Le barème initial est une hypothèse sans millésime propre. Ce contrôle compare ses chiffres aux références en euros de décembre 2025. Les faibles effectifs et les différences de périmètre interdisent de présenter les pourcentages comme une précision garantie.

Les [contrôles par insertion et les postes](VALIDATION_COUTS.md) étendent le registre à dix-huit opérations, sans introduire les montants de contrôle dans le réglage de la carte.

## Reproduction

Enregistrer les archives [fer](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/histo-validations-reseau-ferre/files/f23d8b3b613b51008b8419a33a47e0cf) et [surface](https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/histo-validations-reseau-surface/files/d984443cbae831798250dcfa132df405) sous sources/cal-ferre.zip et sources/cal-surface.zip. Depuis la racine du dépôt, ces commandes produisent les agrégats, les bassins puis les tests.

```sh
uv run --no-project --python 3.13 --with polars --with fastexcel python tools/prepare-beta-validations.py sources > observations.js
node tools/measure-beta-catchments.mjs
node --test tools/test-beta.mjs
```

Comparer observations.js à assets/beta-observed.js et la sortie du calcul des bassins aux constantes basins et employment de beta-calibration.js. Les champs sont sélectionnés par nom car l’ordre des colonnes change entre trimestres.
