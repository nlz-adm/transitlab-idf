# Faisabilité · deuxième audit scientifique

[Ouvrir la bêta 9](https://nlz-adm.github.io/transitlab-idf/beta/?v=9) · [Premier audit](AUDIT_SCIENTIFIQUE.md) · [Référence logicielle de la bêta 8](https://github.com/nlz-adm/transitlab-idf/tree/fc214b4666a710f282b6f18174b4e84af80df376) · [Protocole](PROTOCOLE_BETA9.md)

**Le résultat principal est la persistance d’une sous-estimation sur plusieurs prolongements.** Les contrôles ne permettent pas de promettre une meilleure précision du métro à 800 m, un trafic de projet suburbain ou un rendement collectif. La bêta distingue maintenant les véhicules-km réellement retirés de la route des voyageurs changeant de mode et sépare le prix du carbone du taux d’actualisation. Les calculs de fréquentation restent des simulations volontaires.

## Lecture des résultats

L’erreur signée vaut simulation moins observation. Une valeur négative indique une sous-estimation. MAE est la moyenne des erreurs absolues, en unité de la cible. MdAPE est la médiane de 100 × erreur absolue / observation positive. Le biais est la moyenne des erreurs signées. Les extrêmes sont les erreurs signées minimale et maximale. La couverture dénombre les observations comprises entre les deux limites incluses parmi les cas disposant d’une bande. Le taux de couverture ne mesure ni la largeur ni une probabilité garantie. Les absences et refus ne sont pas imputés à zéro. Les jours répétés, phases d’une même ligne et gares voisines ne sont pas des projets indépendants.

| Question | Rapport et sources | Résultats détaillés |
| --- | --- | --- |
| Les densités et le recouvrement expliquent-ils les erreurs du métro ? | [Six candidats et diagnostic de chaque phase](VALIDATION_METRO.md) | [Métro](validation-metro.json) |
| Les mêmes méthodes s’appliquent-elles en banlieue ? | [RER et Transilien](VALIDATION_SUBURBAIN.md) | [Gares et modèles](validation-suburban.json) |
| Les progrès du tram résistent-ils à un changement de territoire ? | [Protocole](PROTOCOLE_TRAM.md) et [résultats](VALIDATION_TRAM.md) | [Tramway](validation-tram.json) |
| Les budgets sont-ils comparables ? | [Dix-huit opérations et périmètres](VALIDATION_COUTS.md) | [Lots et écarts](validation-costs.json) |
| Les gains, les émissions et les avantages sont-ils vérifiables ? | [Formules, référentiels et sensibilités](SOCIO_ECO.md) | [Charges, temps et bilan](validation-balance.json) |

### Métro · entrées directes par jour de semaine à 800 m

| Cas | n | MAE | MdAPE | Biais | Extrêmes signés | Dans la bande |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| M5, M7 et M10 · V8 | 5 | 9 051 | 37,1 % | -9 051 | -20 880 à -141 | 2/5 |
| M5, M7 et M10 · V9 | 5 | 9 051 | 37,1 % | -9 051 | -20 880 à -141 | 2/5 |
| M3 et M9 · V8 | 3 | 12 351 | 31,2 % | -7 064 | -16 109 à 7 931 | 1/3 |
| M3 et M9 · V9 | 3 | 12 351 | 31,2 % | -7 064 | -16 109 à 7 931 | 1/3 |

Les deux jeux de contrôle sont distincts. **Il serait erroné d’annoncer un progrès de 37 à 31 %.** Sur le premier, les phases de Bobigny, Villejuif et La Courneuve concentrent 99,3 % de l’erreur absolue. La présence d’un tram peut indiquer à la fois un recouvrement de desserte et un apport par correspondance. Les comptages agrégés ne séparent pas ces effets. Un bonus unitaire par bus ou correspondance n’est pas défendable.

Les coefficients et le choix des variantes reposent exclusivement sur huit opérations de six autres lignes. À 800 m le modèle historique reste premier sur la moyenne des MAE par ligne de développement. Les sensibilités à 500 et 1 000 m suivent la même règle de choix. La sélection imbriquée est instable et ne justifie aucun changement du rayon principal. Le nouveau contrôle inclut trois phases recevables sur quatre. Les trois proviennent de deux lignes ouvertes depuis des décennies. Elles testent une analogie avec des comptages contemporains. Elles ne constituent ni une évaluation avant et après ouverture, ni un test de création d’une ligne.

### RER, Transilien et tramway

Sur 279 gares monolignes, 181 sont affectées au développement et 98 au contrôle. À périmètre fixe face à la médiane constante du mode, la MAE passe de 4 091 à 2 440 validations sur le RER D et de 1 866 à 1 443 sur les lignes J et N. Les erreurs médianes relatives restent de 60,42 % et 55,72 %. Une bande de ±12 120 explique la couverture de 44/44 sur le RER D. Celle du Transilien couvre 41/54. Aucune validation d'une nouvelle infrastructure ne peut être déduite des résultats sur les gares existantes. Ces expériences restent hors du calcul de projet.

Sur sept lignes de tram, l’erreur médiane interne de 5,7 % en 2025 et de 3,0 % au premier semestre 2026 concerne les mêmes lignes. T2 représente plus des trois quarts du gain de MAE. Les contrôles de retrait de ligne, de voisinage et de département ne révèlent pas de réutilisation directe de la cible. Ils n’écartent ni les biais de millésime ni un surapprentissage du choix des variables. Le test forcé sur T1 en 2024 surestime le trafic de 34,4 %. Ce témoin hors domaine ne valide aucune nouvelle ligne éligible. Aucun coefficient revu sur ces résultats.

### Travaux et bilan

Les budgets prévisionnels sont isolés des coûts historiques. Les deux contrôles antérieurs de surface donnent une MAE de 99,07 M€ et une couverture de 1/2. Les données aériennes et les tunnels ne fournissent pas de série indépendante homogène. Les barèmes n’ont pas été recalés sur ces écarts.

Les deux contrôles des charges donnent une surestimation moyenne de 3,03 M€/an. Les 45 durées GTFS sont des horaires, les gains de temps exigent une référence sans projet. Aucun couple complet de scénarios observés ne permet de publier une erreur empirique de rentabilité ou de carbone sur le cycle de vie. Les 31 simulations vérifient les identités et la sensibilité aux hypothèses. Le prix de la tonne ne modifie ni les tonnes physiques ni leur délai de compensation. Une entrée manquante suspend le résultat concerné.

## Reproduction et préservation des contrôles

Les fichiers agrégés se trouvent dans [les entrées des tests](../tools/fixtures). Les rapports thématiques indiquent comment les reconstruire depuis les sources, les exclusions et les conventions d’unité. Les extractions GTFS sont descriptives, postérieures aux validations étudiées. Les instantanés bruts externes peuvent évoluer. Les simulations hors ligne à partir des agrégats n’utilisent ni clé API ni données de trafic en direct.

```sh
node tools/research-beta-metro.mjs --json --final
node tools/research-beta-suburban.mjs --json --final
node tools/research-beta-tram.mjs --json --final
node tools/research-beta-costs.mjs --json
node tools/research-beta-balance.mjs --json
node --test tools/test-beta.mjs tools/test-beta-mobility.mjs tools/test-beta-socioeco.mjs
```

Le test [de reproduction](../tools/test-beta-audit9.mjs) compare les cinq sorties aux JSON publiés, clés et valeurs, à la précision d’export. Les tests spécialisés contrôlent aussi les jeux disjoints, le masquage de cibles et les refus. Les anciens résultats du [premier audit](audit-beta.json) restent une référence figée. L’option `--final` ouvre les lignes réservées dans le script suburbain. Elle n’est pas nécessaire aux autres scripts.

**Ces témoins ont maintenant été examinés.** Les utiliser pour modifier une formule les ferait passer dans le développement. Il faudrait alors une cohorte ultérieure, idéalement avec densités, flux, offre de transport et accessibilité antérieurs à l’ouverture, ainsi que des coûts clôturés et des mesures de circulation avec scénario de référence. Une seconde année des mêmes lignes ne fournit pas cette indépendance.
