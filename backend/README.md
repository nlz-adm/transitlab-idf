# API de TransitLab sur Cloudflare Workers

Le site reste sur GitHub Pages. L’adresse publique de l’API est `https://transitlab-idf-api.transitlab-idf.workers.dev`. Les visiteurs n’ont rien à saisir. L’origine de production autorisée est `https://nlz-adm.github.io`. Les appels venant d’autres origines ou sans origine, dont une ouverture directe dans la barre d’adresse, reçoivent un refus HTTP 403.

### Activer PRIM sur le Worker déployé

Dans **Workers & Pages → transitlab-idf-api → Settings → Variables and Secrets**, ajouter un **Secret** nommé `PRIM_API_KEY` et déployer. Utiliser une clé autorisée pour les requêtes unitaires de prochains passages. Pour le fond de plan, le Worker reconnaît le secret `TOMTOM_API_KEY` ou, à défaut, le nom `TomTom`. Aucun changement de nom n’est nécessaire. Une clé **Jeux de données** de PRIM sert aux [téléchargements de données restreints](https://prim.iledefrance-mobilites.fr/fr/aide-et-contact/documentation/donnees-disponibles/jeux-de-donnees/generer-un-jeton-pour-acceder-aux-jeux-de-donnees-restreints). Les deux services de la carte ne l’utilisent pas. Ne jamais copier un secret dans GitHub, une capture ou un fichier de la carte.

Tester depuis PowerShell avec la même origine que le site.

```powershell
$origin = @{ Origin = 'https://nlz-adm.github.io' }
Invoke-RestMethod -Headers $origin -Uri 'https://transitlab-idf-api.transitlab-idf.workers.dev/v1/status'
Invoke-RestMethod -Headers $origin -Uri 'https://transitlab-idf-api.transitlab-idf.workers.dev/v1/passages/42587'
```

Le premier appel indique les services configurés. Le second teste Châtelet (métro). Une liste vide peut indiquer qu’il n’y a pas de départ annoncé. Une réponse 503 indique un service non configuré, 429 une limite atteinte, 502 un échec du fournisseur ou une réponse inattendue.

## Redéployer ou créer une autre instance

1. Depuis le dossier backend avec Node.js 22 récent ou 24, lancer `node --test worker.test.mjs client.test.mjs`, puis `npx wrangler@4 login`. Vérifier le compte avec `npx wrangler@4 whoami`. Vérifier la disponibilité du nom et des identifiants de limite 90101 et 90102 avant le premier déploiement.
2. Exécuter `npx wrangler@4 deploy --keep-vars`. Noter l’adresse HTTPS workers.dev sans barre finale. Les routes payantes sont inactives sans leurs secrets.
3. Dans le tableau de bord Cloudflare, ouvrir **Workers & Pages → transitlab-idf-api → Settings → Variables and Secrets**. Choisir le type **Secret** pour chaque valeur. Autre possibilité, utiliser les invites masquées de `npx wrangler@4 secret put TOMTOM_API_KEY` et `npx wrangler@4 secret put PRIM_API_KEY`. Chaque service est indépendant. Restreindre les clés aux produits nécessaires et fixer des plafonds chez les fournisseurs.
4. Mettre l’adresse publique dans la valeur content de la balise transitlab-api de carte-interactive-ile-de-france.html et adapter l’adresse de carte-idf-propre.html. En cas de changement de domaine, ajuster également SITE_ORIGIN et les deux contrôles d’origine dans les cartes. Vérifier les tuiles et une gare depuis l’origine autorisée avant mise en production. Sans Worker actif, le réseau local reste affiché sans fond commercial. Aucune ancienne clé du navigateur n’est lue ni transférée.
5. Pour changer de clé, remplacer le secret côté Cloudflare. Révoquer les anciennes clés exposées que vous contrôlez. La suppression du code client ne les efface ni de l’historique Git ni des navigateurs.

## Contrat et limites

- GET /v1/reseau consulte le [flux global de PRIM](https://prim.iledefrance-mobilites.fr/jeux-de-donnees/idfm-ivtr-requete_globale) via l’objet partagé `RAIL`. Un seul objet SQLite sert tous les visiteurs, sur demande. Le verrou est enregistré avant l’appel, y compris si PRIM échoue. La lecture en flux conserve seulement les passages ferroviaires utiles entre −8 et +18 minutes. La dernière réponse filtrée remplace la précédente. Le point d’accès partage le contrôle d’origine et la limite par visiteur de PASSAGES. Conserver la migration `rail-v1` et les secrets lors du déploiement.
- GET /v1/rames/{zone} sert le suivi facultatif sur la carte complète. Même liste de zones, même secret et même limite que pour les passages. Renvoie jusqu’à 80 annonces triées avec identifiant de ligne, destination, heure attendue, heure prévue si fournie et indicateur d’arrivée. La carte ne demande que deux zones toutes les 61 secondes pour la ligne ouverte, uniquement en mode actuel et dans un onglet visible. La limite du serveur reste partagée entre les deux routes PRIM.
- GET /v1/status signale la présence des secrets, sans vérifier les abonnements.
- GET /v1/tiles/{z}/{x}/{y}.png utilise [TomTom Map Display](https://developer.tomtom.com/map-display-api/documentation/raster/tile). Vérifier que le contrat permet l’usage via serveur et les exports.
- GET /v1/passages/{zone} interroge [PRIM Prochains passages, requête unitaire](https://prim.iledefrance-mobilites.fr/fr/apis/idfm-ivtr-requete_unitaire) sous Licence Mobilité, sur demande. Huit passages à venir maximum, toutes lignes de la zone. Le Worker ignore les annulations et les heures déjà passées à la réception de la réponse. Aucun suivi GPS. Vérifier les conditions de diffusion du compte avant activation.
- [Gares et stations par ligne](https://prim.iledefrance-mobilites.fr/fr/jeux-de-donnees/emplacement-des-gares-idf), Île-de-France Mobilités, mise à jour du 21 décembre 2026, Licence Ouverte 2.0. Depuis la racine, `node tools/build-prim-index.cjs gares.geojson` génère l’index public à partir de l’export IDFM. Correspondance exacte par ligne, nom et coordonnées à six décimales. Priorité à la zone d’arrêt puis à la zone de correspondance. Redéployer après modification.
- Origine autorisée https://nlz-adm.github.io, partagée par les sites de ce compte. CORS ne constitue pas une authentification. Une requête hors navigateur peut imiter cette origine. Destinations fixes, aucun paramètre libre, délai de huit secondes, réponses sans stockage et limites par IP et par centre Cloudflare de 300 tuiles et 15 demandes de passages par minute. Ces seuils indicatifs ne garantissent pas un plafond global de facturation. Ne pas journaliser les requêtes sortantes.
- [Secrets](https://developers.cloudflare.com/workers/configuration/secrets/) et [limites Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

Le champ facultatif `recent` contient uniquement des départs prévus par PRIM dans les deux minutes écoulées sur les lignes urbaines T1 à T8. Il est séparé des annonces actives et sert au seul calcul de la fin de course. Aucune consultation complémentaire.
