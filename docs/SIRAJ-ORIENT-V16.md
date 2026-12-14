# Siraj Orient — V16 Sécurité

## Installation
1. Extraire le ZIP dans la racine du projet.
2. Dans Supabase SQL Editor, exécuter **avant le déploiement** le fichier `supabase/migrations/20261214_v16_security.sql`.
3. Exécuter ensuite `supabase/audits/v16_permissions.sql` et vérifier les résultats.
4. Lancer `npx tsc --noEmit --pretty false`, puis `git add .`, `git commit -m "V16 - Securite"`, `git push`.
5. Vérifier sur Vercel que le déploiement est Ready. Contrôler la connexion Google, les e-mails, la création d'un paiement et le suivi. Effectuer une transaction de vérification uniquement dans un environnement Stripe de test.

## Audit réalisé
- RLS active sur les tables publiques contrôlées, y compris tracking_events.
- Le rôle administrateur du profil ne peut pas être inséré/modifié directement par les clients.
- Les RPC critiques de préparation et confirmation du paiement ne sont pas accessibles aux utilisateurs authentifiés ordinaires. La confirmation verrouille la commande et le paiement, compare l'identifiant Stripe, le montant et la devise.
- Le retrait public vérifie le paiement, verrouille les lignes avant confirmation, refuse les bons déjà consommés et ne modifie rien au simple scan.
- Le suivi public renvoie des statuts et informations de vol, pas le nom ni le téléphone des clients.

## Renforcement
- Limite persistante de 30 préparations de paiement par client sur cinq minutes. Si le limiteur SQL est indisponible, la préparation refuse proprement de continuer.
- Contrôle de l'origine pour les appels de paiement et récupération ; seuls le domaine officiel, l'adresse Vercel connue, les URL Vercel propres au déploiement et le localhost en développement sont autorisés.
- Limite du corps des requêtes JSON et du webhook signé, validation des données reçues et des montants, réduction des journaux sensibles.
- Le webhook et les cron ne dépendent plus du rafraîchissement de session navigateur.
- En-têtes HTTP anti-framing, anti-MIME sniffing, protection partielle CSP (pas de CSP complète script-src), no-referrer/noindex sur les pages sensibles.
- QR : lecture stricte, compatibilité des formats token/code, verrou côté navigateur, le serveur demeure l'autorité. Le token reste dans le fragment de l'URL.

## Limites
Le QR public reste un secret au porteur : quiconque possède le code valide peut déclarer la remise. Cela ne constitue pas une preuve d'identité ou de livraison physique.
Le suivi et le QR continuent à appeler les RPC publiques ; la limite par client ne s'applique pas à ces RPC ni aux appels directs Supabase, et ne protège pas contre un DDoS distribué. Une protection renforcée nécessite une passerelle serveur et des quotas cohérents entre toutes les routes.
L'audit ne constitue pas une certification ni un test d'intrusion exhaustif. Ne pas diffuser les secrets ; remplacer tout secret précédemment partagé (notamment le secret OAuth Google s'il n'a pas déjà été remplacé).
Aucune commande, aucun paiement et aucun QR réel n'ont été modifiés lors de l'audit. La migration doit être exécutée par l'exploitant avant le déploiement.
