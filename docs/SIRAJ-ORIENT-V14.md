# Siraj Orient – V14 : finalisation du parcours client

## 1. Déploiement
Télécharger l'archive V14 dans Téléchargements, l'extraire à la racine du projet
`$HOME\siraj-orient` (elle contient uniquement les fichiers modifiés), puis :
```powershell
cd "$HOME\siraj-orient"
Expand-Archive "$HOME\Downloads\siraj-orient-v14-priorite-1.zip" -DestinationPath . -Force
npx tsc --noEmit --pretty false
if ($LASTEXITCODE -ne 0) { throw "Verification TypeScript echouee" }
git add .
git commit -m "V14 - Authentification et domaine officiel"
git push
```

Attendre que le nouveau déploiement soit Ready dans Vercel. Les clés de production
et les tâches cron existantes ne sont pas modifiées. Les routes Stripe et cron
restent joignables sur siraj-orient.vercel.app. Les sessions de paiement conservent
leur domaine d'origine. Les nouveaux liens d'e-mails et QR publics utilisent
www.siraj-orient.com. Les visiteurs de l'ancienne adresse peuvent devoir se reconnecter.

## 2. Supabase – configuration à faire après déploiement
Dans Authentication > URL Configuration :
- Site URL : https://www.siraj-orient.com
- Ajouter aux Redirect URLs, sans supprimer les anciennes entrées :
  - https://www.siraj-orient.com/auth/callback
  - https://www.siraj-orient.com/auth/callback?flow=recovery
  - http://localhost:3000/auth/callback
  - http://localhost:3000/auth/callback?flow=recovery

Dans Authentication > Providers : vérifier Email et Google, et confirmer que
l'adresse e-mail doit être confirmée pour l'inscription Email. La connexion Google
nécessite un client OAuth Google de type Web configuré dans Supabase. Dans Google Cloud,
l'URI de redirection autorisée est exactement l'URL de callback affichée par Supabase
(du type https://<project-ref>.supabase.co/auth/v1/callback) ; ajouter l'origine JavaScript
https://www.siraj-orient.com si nécessaire. Ne pas supprimer les anciennes origines/URI.
Si l'application Google est restreinte aux utilisateurs autorisés, la publier une fois
le consentement et les exigences Google validés par le propriétaire.

Dans Resend :
- Créer une clé API dédiée à Supabase Auth, permission Sending access, domaine
  siraj-orient.com. Ne pas révoquer la clé utilisée par les notifications V13.
- Désactiver le suivi des clics sur les liens d'authentification si activé.

Dans Supabase > Authentication > SMTP Settings :
- Enable Custom SMTP : activé
- Sender email address : contact@siraj-orient.com
- Sender name : Siraj Orient
- Host : smtp.resend.com
- Port : 465 (SSL)
- Username : resend
- Password : la nouvelle clé API Resend (ne jamais la partager dans un message)

Dans Authentication > Email > Templates :
- Confirm signup : sujet « Confirmez votre adresse e-mail – Siraj Orient »
  Coller le HTML de supabase/templates/confirm-signup.html.
- Reset password : sujet « Réinitialisez votre mot de passe – Siraj Orient »
  Coller le HTML de supabase/templates/reset-password.html.
- Garder les autres modèles intacts.

PowerShell pour copier chaque modèle (après extraction) :
```powershell
Get-Content supabase/templates/confirm-signup.html -Raw -Encoding UTF8 | Set-Clipboard
```
```powershell
Get-Content supabase/templates/reset-password.html -Raw -Encoding UTF8 | Set-Clipboard
```

Les liens affichent un écran de confirmation avant de consommer le token, afin
qu'un robot de messagerie qui consulte les liens ne les utilise pas à la place du client.
Ne pas activer ces deux modèles avant que /auth/confirm soit déployé.

Références officielles :
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/auth/redirect-urls
- https://supabase.com/docs/guides/auth/social-login/auth-google
- https://resend.com/docs/send-with-smtp

## 3. Réponses aux clients
Les adresses contact@ et support@ sont redirigées vers la boîte Gmail du responsable.
Dans eForward, utiliser « Write from an address », choisir l'adresse d'expédition et
le destinataire, puis envoyer via l'adresse de relais affichée. Répondre au mail via le
relais permet d'utiliser l'alias. Les messages transactionnels V13 définissent
support@siraj-orient.com comme Reply-To. Vérifier l'expéditeur visible en envoyant
un message à une adresse que tu contrôles. Il ne s'agit pas de deux boîtes Gmail
indépendantes. Ne pas mettre de clé Resend dans Gmail.

## 4. Recette avant ouverture aux clients
Conserver Stripe en mode sandbox pour ces vérifications. Utiliser un compte et une
réservation réservés à la validation, sans client réel et sans affichage d'annotations
de développement sur les pages publiques.

1. Ouvrir https://www.siraj-orient.com/inscription depuis une fenêtre privée et une
   adresse e-mail contrôlée ; recevoir et ouvrir le mail de confirmation, cliquer
   Confirmer, vérifier l'accès au compte. Renvoyer un lien expiré si besoin.
2. Se déconnecter, utiliser Mot de passe oublié, ouvrir le mail sur un autre appareil
   si possible, choisir un nouveau mot de passe puis se reconnecter.
3. Se déconnecter, cliquer Continuer avec Google, vérifier le compte connecté.
4. Ouvrir /contact, vérifier les deux adresses, envoyer puis répondre par l'alias
   professionnel depuis eForward. Vérifier l'adresse d'expédition à la réception.
5. Choisir un départ et une quantité (ou un forfait), vérifier les kg disponibles,
   le total du panier et la déclaration obligatoire, puis payer uniquement dans
   Stripe sandbox. Vérifier le paiement succeeded dans Stripe puis la commande paid
   dans Supabase ; vérifier que le client reçoit le mail.
6. Ouvrir Mon compte, vérifier la commande, le suivi, le bon QR et le téléchargement
   PDF. Comparer le stock avant/après, vérifier les heures du vol.
7. Scanner le QR avec un téléphone sans compte connecté ; vérifier le nom du
   destinataire, la confirmation de remise, puis empêcher une seconde utilisation.
   Vérifier le statut delivered en base et l'e-mail de remise.
8. Vérifier l'expiration d'une réservation non payée et la restitution du stock.
   Vérifier une entrée existante dans le dashboard sans modifier un colis réel.

Le passage aux paiements réels, les règles de remboursement, les responsabilités
de transport et le traitement des données restent à valider avec le propriétaire.
