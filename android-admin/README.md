# Siraj Orient Admin Android

Application réservée à l'administration. Android 8.0 et versions ultérieures.
Le site de production doit avoir reçu les fichiers Next.js de cette version.

- Accueil, chiffres en direct, navigation, écran de démarrage et scanner QR natifs.
- Les écrans opérationnels utilisent le dashboard sécurisé dans une WebView dédiée, avec une présentation mobile en cartes et les formulaires existants. Le site public est bloqué dans l'application.
- Connexion e-mail et mot de passe (même compte administrateur); pour un compte créé avec Google, définir un mot de passe via la récupération sur le site. Google OAuth ne fonctionne pas dans une WebView intégrée.
- Scanner : lit le lien ou le code du bon, ouvre la vérification administrateur; il ne valide jamais la remise automatiquement.
- Les documents/exports et l'impression sont à effectuer dans le navigateur si la WebView ne les prend pas en charge.
- Aucun nouveau SQL, aucun secret client, pas de nouvelle base.

## Compiler l'APK

Pousser l'ensemble de la mise à jour dans le dépôt GitHub. Le workflow
**Siraj Orient Admin - APK** se lance automatiquement pour cette mise à jour;
il peut également être lancé manuellement dans Actions. Après réussite,
ouvrir l'exécution puis télécharger l'artefact **SirajOrient-Admin-APK**,
décompresser le ZIP et installer **SirajOrient-Admin.apk**.
Attendre également le déploiement Vercel avant d'ouvrir l'application.

Une clé temporaire est utilisée si les secrets de signature permanente ne sont
pas configurés. La première installation fonctionne, mais changer de clé oblige
à désinstaller l'ancienne application pour installer la suivante.
Pour garder les mises à jour sans désinstallation, créer et conserver hors Git
une clé PKCS12 (alias siraj-admin), puis renseigner les secrets Actions
SIRAJ_ANDROID_KEYSTORE_BASE64 et SIRAJ_ANDROID_KEYSTORE_PASSWORD.
L'application est assemblée en release non débogable.

Vérification effectuée : build Next.js, TypeScript, ESLint ciblé, parsing Java 17,
XML et YAML. Le SDK Android n'était pas présent dans l'environnement de travail :
la compilation Android réelle et la vérification sur téléphone doivent être
effectuées par le workflow et sur l'appareil.
