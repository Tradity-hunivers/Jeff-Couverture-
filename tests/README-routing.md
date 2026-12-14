# Routage Jeff Couverture

Exécuter depuis la racine du site, avec Node 22 ou plus récent :

```sh
node tests/routing.test.mjs
```

Aucune dépendance ni requête réseau. Le test charge le vrai middleware Pages, lui fournit des objets `Request` et vérifie ses réponses `Response`.

Il couvre les anciennes URL de l’offre drone (sans extension, `.html`, slash), les paramètres, l’hôte `www`, un hôte de prévisualisation, les redirections antérieures et le passage des pages/assets normaux vers `context.next()`. Il vérifie également le retrait de l’ancienne offre du sitemap et de `llms.txt`.

Après déploiement, vérifier les réponses HTTP 301 de `/inspection-drone-toiture-montauban`, `/inspection-drone-toiture-montauban.html` et `/inspection-drone-toiture-montauban/`, vers `/couverture`, avec conservation des paramètres. Les tests locaux ne prouvent pas le déploiement Cloudflare.
