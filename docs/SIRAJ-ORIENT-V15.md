# Siraj Orient — V15 : confidentialité et conditions d’utilisation

Routes publiques :
- https://www.siraj-orient.com/politique-confidentialite
- https://www.siraj-orient.com/conditions-utilisation

Ce correctif ajoute les deux pages, un composant partagé et des liens dans le pied de page ainsi que dans le formulaire de connexion/inscription. Il ne change ni Google OAuth, ni Stripe, ni les règles Supabase, ni les conditions de remboursement.

## Avant publication définitive

Le contenu juridique est une proposition basée sur le code de la V14. Il n'est pas une validation de conformité et doit être validé par l'exploitant réel du service. Ne pas présenter le nom commercial comme une identité juridique si ce n'est pas le cas.

Dans Vercel → Settings → Environment Variables, indiquer pour Production :
- SIRAJ_LEGAL_OPERATOR : nom légal complet de l'exploitant (personne physique ou morale).
- SIRAJ_LEGAL_ADDRESS : adresse professionnelle ou siège officiel.

Ces variables contiennent des informations qui seront **publiques**. Les ajouter comme configuration normale, pas comme clés secrètes. Elles seront lues au prochain déploiement. Ne pas inventer d'adresse. Sans ces valeurs, seul le nom commercial s'affichera.

Le propriétaire doit aussi :
- confirmer le responsable, ses coordonnées et, lorsqu'ils sont nécessaires, son représentant/délégué à la protection des données ;
- confirmer la durée effective de conservation par catégorie (ou les critères précis effectivement appliqués), les procédures de suppression, les destinataires, les régions d'hébergement et les garanties de transfert applicables ; adapter la page et les procédures opérationnelles ;
- confirmer les accès Google et que l'utilisation décrite correspond réellement aux traitements, y compris le contenu de l'e-mail, les cookies des prestataires et les accès du transporteur ;
- vérifier les obligations locales, notamment la loi saoudienne de protection des données et le RGPD s'il est applicable aux personnes concernées ; compléter les coordonnées de l'autorité compétente et les mentions légales si nécessaire ;
- traiter séparément les conditions commerciales, prix, annulation, remboursement, litiges, médiation et obligations transport ; cette page de conditions d'utilisation du site ne remplace pas des CGV validées.
- tester la réception de contact@siraj-orient.com et support@siraj-orient.com et la procédure de demande d'effacement.

Références à consulter :
- Google API Services User Data Policy : https://developers.google.com/terms/api-services-user-data-policy
- RGPD, articles 12–14 : https://eur-lex.europa.eu/eli/reg/2016/679/oj
- CNIL : https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3

## Google Auth Platform

Après validation et déploiement, vérifier les deux pages en navigation privée, sans connexion. Dans Branding du projet siraj-orient, indiquer :
- Page d'accueil : https://www.siraj-orient.com
- Confidentialité : https://www.siraj-orient.com/politique-confidentialite
- Conditions : https://www.siraj-orient.com/conditions-utilisation
- Domaine : siraj-orient.com
- Nom : Siraj Orient
- E-mail d'assistance vérifié.

Enregistrer, puis consulter Audience et le Centre de validation. Google peut demander une vérification de domaine ou de branding. Ne pas publier avant validation du contenu et contrôle du nouveau secret OAuth.
