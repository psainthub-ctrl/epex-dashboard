# Volt — Prix Day-Ahead en Europe

Comparez les prix de livraison en France, Allemagne-Luxembourg, Suisse, Belgique et aux Pays-Bas. Sélectionnez plusieurs marchés pour superposer les courbes. Cliquez sur une date du tableau pour remonter dans le temps. Survolez ou touchez le graphique, ou utilisez les flèches du clavier après lui avoir donné le focus.

## Développement

Depuis la racine du dépôt, avec Node.js 24.5 ou supérieur dans la série 24 et npm, aucune installation de paquet ni clé API n’est nécessaire.

- `npm run dev` démarre le serveur sur le port 3000.
- `npm test` vérifie les calculs, les dates, les réponses simulées et les erreurs hors ligne.
- `npm run live` interroge les cinq marchés du 24 février au 2 mars 2026 et échoue si une journée manque. Il nécessite un accès HTTPS à api.energy-charts.info.

Pour vérifier l’interface hors ligne, activez **Mode démo**. Les courbes synthétiques sont signalées et ne remplacent jamais automatiquement les données réelles.

## Architecture

- `public/index.html`, `style.css` et `app.js` composent une page responsive en JavaScript natif avec un graphique Canvas. Chaque marché est chargé indépendamment lors des changements de sélection et toutes les 15 minutes quand la page est visible.
- `api/prices.js` est une fonction Node.js Vercel. Exemple de requête `GET /api/prices?market=DE-LU&date=2026-03-02`. Elle valide le marché et la date, interroge [Energy-Charts de Fraunhofer ISE](https://api.energy-charts.info/) sur sept jours en un appel et renvoie les statistiques et la courbe du jour sélectionné. Cache partagé de 15 minutes, sans base de données. Une requête invalide produit une erreur 400, une panne fournisseur une erreur 502.
- `public/model.js` regroupe le calendrier Europe/Paris et les calculs partagés. Une journée contient 92, 96 ou 100 quarts d’heure. La moyenne arithmétique pondère chaque quart d’heure également. Une série horaire complète est affichée par paliers de quatre quarts d’heure avec la mention 60 min. Une journée incomplète apparaît sans statistiques.
- `scripts/dev.js` sert les fichiers publics et réutilise la fonction en local.

## Publication

Importez le dépôt dans Vercel avec le préréglage Other, la racine du dépôt et Node.js 24.x. Aucun build requis. `vercel.json` désigne le dossier public. Vérifiez la route API sur le déploiement avant la mise en production.

La source publique Energy-Charts évite de gérer une clé ENTSO-E. La couverture, le pas et les conditions de réutilisation dépendent du fournisseur. Consultez la documentation de l’API et la licence renvoyée avant redistribution, en particulier pour un usage commercial. Les prix sont exprimés en €/MWh.

### Vérifier le routage Vercel

Conserver `"framework": null` dans `vercel.json` et le serveur local dans `scripts/dev.js`. Un fichier `server.js` à la racine peut déclencher le préréglage Node et conduire Vercel à exécuter le code navigateur côté serveur (`document is not defined`).

Après `vercel build`, lancer `npm run check:build` depuis la racine. Le contrôle vérifie les fichiers statiques, l’absence de fonction racine et les réponses HTTP de la fonction compilée avec un fournisseur simulé. Le message HTTP 429 est attendu pendant le test du refus fournisseur.
