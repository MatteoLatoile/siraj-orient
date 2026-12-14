# V17 — Référencement Google

## Installation

1. Extraire le ZIP à la racine de siraj-orient.
2. Vérifier TypeScript : `npx tsc --noEmit --pretty false`.
3. `git add .`, `git commit -m "V17 - Referencement Google"`, `git push`.
4. Attendre le déploiement Ready dans Vercel.
5. Vérifier que l’adresse canonique retenue dans les versions précédentes (`https://www.siraj-orient.com`) est celle qui sert le site sans redirection. Si le domaine racine est la destination finale, harmoniser OFFICIAL_ORIGIN et le réglage Domains de Vercel avant de soumettre le sitemap. La vérification publique de l'hôte final n'a pas abouti depuis l'outil de recherche.
6. Vérifier `https://www.siraj-orient.com/sitemap.xml` et `https://www.siraj-orient.com/robots.txt`.
7. Dans Google Search Console, choisir la propriété Domaine siraj-orient.com. Dans Sitemaps, ajouter l'URL complète `https://www.siraj-orient.com/sitemap.xml`, puis cliquer sur Envoyer. Inspecter ensuite l'URL d'accueil et demander l'indexation.
8. Vérifier que les pages de destination affichent les offres réellement disponibles.

Aucune migration SQL, nouvelle variable d'environnement ou API payante.

## Fonctionnalités

- 15 pages publiques canoniques, avec titres et descriptions propres à chaque page.
- Liste des destinations et cinq pages pays. Les offres sont chargées par le composant existant PublicFlights, à partir de Supabase, sans données inventées. Les aéroports sont ceux déjà proposés par le site, pas des promesses de départ.
- Open Graph et Twitter Card, visuel de partage 1200 × 630.
- Données structurées Organization, WebSite et BreadcrumbList.
- Sitemap et robots.txt générés par Next.js sans dépendance à la session.
- Pages opérationnelles, QR, suivi, compte, panier, paiement, authentification et administration non indexables par défaut. Les règles d'accès Supabase de la V16 restent inchangées.
- Les pages de confidentialité et conditions d'utilisation restent publiques pour la validation Google OAuth.
- Les mentions obsolètes de phase pré-lancement dans la FAQ sont actualisées sans inventer de politique de remboursement.

## Vérifications locales

Build Next.js réussi avec variables publiques factices uniquement pour la compilation locale, sans interroger la base réelle. Les variables de production Vercel restent inchangées. Vérification des métadonnées HTML prérendues, du sitemap, des liens canoniques et des directives robots avec `node --test tests/v17-seo.test.mjs` après le build.

Les pages pays sont prérendues ; les départs en direct sont chargés dans le navigateur par le composant existant. Aucune garantie de position Google ou de délai d'indexation. Le portail Search Console doit être configuré après déploiement, pas avant.
