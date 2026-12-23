# Plans

État : **Plan 1 basculé le 22/12/2026 à 19 h 45** (le script Google remplace n8n), à surveiller. Plan 2 en préparation.

## Plan 1 — Remplacer n8n par le script Google Apps Script

Décidé le 2026-12-22 après l'essai en parallèle du 15 au 22/12.

- [x] Copie de test dans Supabase : table `messages_test`, compteur `orange_voicemail_test`, MP3 dans `audio-files/test/` (migration `supabase/migrations/20261222140000_copie_de_test.sql`, retour arrière dans `supabase/retour-arriere/`).
- [x] Script : publie dans l'application (message, MP3, compteur, rappel au-delà de 40), sans doublon ; un message vide deux fois n'est jamais publié ni envoyé, quelle que soit sa durée ; il reste compté et noté au journal.
- [x] Un seul code pour deux scripts : propriété `MODE` = `prod` pour la production, sinon test (copie de test, en-tête « 🧪 TEST SCRIPT »).
- [x] Rejeu vers la copie de test des messages reçus depuis le 21/12, sans Telegram.
- [x] Bêta (`/beta`) : lit la copie de test, bandeau « Version bêta : copie de test ».
- [x] Bouton de remise à zéro : directement dans Supabase, plus par n8n (la notification Telegram « compteur réinitialisé » disparaît).
- [x] Bandeau d'information (texte de Damien, daté du 22/12) sous la barre des filtres jusqu'au 05/01/2027, fermable (v0.35).
- [x] Clé secrète Supabase créée et collée dans le script (`SUPABASE_SECRET_KEY`) ; rejeu des 12 messages des 21-22/12 vers la bêta.
- [x] Veilleur extérieur (`.github/workflows/veilleur.yml`) : toutes les heures jusqu'au 23/12 20 h, puis 8 h et 14 h ; alerte Telegram et fiche GitHub « veilleur ». Le script publie son état minimal en application web (`doGet`), adresse dans le secret `VEILLEUR_URL`.
- [x] Bascule le 22/12 à 19 h 45 : le script existant est passé en production (`MODE=prod`), `OR V2 PROD` dépublié sur le VPS (sauvegarde de la base dans `~/Documents/SAUVEGARDES/n8n-VPS/` et `/root/sauvegardes/`), `Next` fusionné dans `main` (v0.35).
- [ ] Recréer un script de test séparé (nouveau projet Apps Script, ses propres clés, sans `MODE`) pour les prochaines évolutions.
- [ ] Après bascule : garder n8n arrêté mais intact quelques semaines (retour arrière : republier `OR V2 PROD`), puis résilier le VPS.

## Plan 2 — En préparation

- Export ClicRDV hebdomadaire automatique (Claude dans Chrome, Mac allumé, session ClicRDV ouverte).
- Prévenir chaque kiné par mail quand un message lui est attribué (sans nom ni contenu), avec un réglage par kiné dans l'application.
- Sécurité Supabase : les fonctions du compteur (`mailbox_increment`, `mailbox_reset`, `mailbox_reset_with_prev`) sont appelables sans connexion ; les réserver au compte du cabinet et au script une fois n8n coupé.
- Supprimer la copie de test et le workflow n8n « RESET COMPTEUR » quand ils ne servent plus.
- Clés Supabase : l'application utilise encore l'ancienne clé publique (« legacy anon »), que Supabase retire début 2027 ; la remplacer par la nouvelle clé « publishable ».

## Idées en réflexion (pas encore dans un plan)

Décisions du 22/12/2026, à placer dans un plan plus tard.

- **Mail au kiné** : réglages où l'on choisit qui l'on est (initiales et couleurs Vega, capture à fournir par Damien), son adresse mail, mail désactivé par défaut ; question-sondage « Souhaiteriez-vous être prévenu par une autre messagerie (Slack, Telegram…) ? ». Le mail contient, comme Telegram, le nom du patient s'il est connu et le texte du message. Un mail à chaque attribution (IA ou personne), au nouveau kiné seulement, rien à l'ancien. Sous le champ mail, en petit et en gris : « Données de santé : utiliser une boîte professionnelle. »
- **Messages récemment supprimés** : suppression « douce », message visible 24 h dans un onglet à part (aspect différent), texte seulement : l'audio est supprimé tout de suite.
- **Messages d'un même numéro** : repère « 2 messages de ce numéro » sur les cartes, avec l'heure de chacun.
- **Statistiques (page réservée à Damien)** : messages par jour et par semaine, heures d'appel, part vestibulaire et annulations, kinés demandés, délai de traitement (arrivée → suppression), graphiques lisibles. Garder durablement des données anonymes (date, type, kiné, heure de suppression) ; reprendre l'historique de la feuille n8n.
- **Prochain rendez-vous ClicRDV** : export « rendez-vous » de ClicRDV sur 2 mois (manuel chaque semaine, puis téléchargement automatique régulier des 2 mois à venir ; l'application compare avec cette base, pas de requête patient par patient). Pistes à tester : agent Node, Claude sur le Mac via Claude in Chrome, son navigateur intégré, un petit skill ou API, ou Playwright, importé comme la liste des patients ; afficher sur tous les messages d'un patient connu « ClicRDV : prochain rendez-vous le … avec … (mise à jour du JJ/MM à HH h MM) », en précisant la date de l'export ; objectif : export automatique par Playwright sur le Mac (sans IA, gratuit) toutes les 2 heures en semaine, de 7 h à 19 h, avec alerte Telegram en cas d'échec ou de session ClicRDV expirée ; ClicRDV n'a jamais répondu sur une API ou un export automatique ; attention, le 22/12 la connexion ClicRDV (sso.solocal.com) a bloqué le navigateur intégré de Claude (protection anti-robots Cloudflare), donc Playwright risque d'être bloqué aussi : à tester d'abord par un export guidé dans le vrai Chrome (Claude in Chrome), sinon agent Node ou export manuel hebdomadaire. Mention à afficher pour éviter les malentendus (annulation ou nouveau rendez-vous pas encore exporté). Doctolib : l'« export programmé » (historique de RDV, avec téléphone, mail, statut ; quotidien possible, CSV ou XLSX) fonctionne dans la durée une fois configuré ; seul l'administrateur du cabinet peut le demander au support (structure, statut, accord des statuts), puis le configurer dans les 10 jours.
- **Bêta « miroir 24 h »** : chaque message publié aussi dans la copie de test, effacée au bout de 24 h, pour essayer les nouveautés (prochain rendez-vous…) sur de vrais messages sans toucher la production.
- **Téléphonie** : piste principale pour Damien, un combiné sans fil compatible avec la base actuelle, avec Bluetooth ou prise casque (mains libres, numéro du cabinet). Demander à Orange Pro si la ligne (fibre, offre Pro) peut servir en VoIP sur ordinateur. Standard en ligne (même numéro, menu vocal, agents IA) : à étudier plus tard pour tout le cabinet.
- Mises de côté : « se dit pressé » (le résumé le dit déjà), messages « traités » (on garde la suppression), résumé du matin, personne de permanence.

## Tests à valider

- **Production** : un nouveau message arrive une seule fois sur Telegram, sans « 🧪 TEST SCRIPT », et apparaît dans l'application avec nom, kiné, type, résumé et MP3 écoutable ; un message vide n'apparaît nulle part (vérification automatique le 23/12 à 8 h).
- **Production** : le compteur monte à chaque message ; « Marquer comme vidé » le remet à 0 (seulement après avoir vraiment vidé la messagerie Orange).
- **Production** : le bandeau daté du 22/12 s'affiche sous la barre foncée et se ferme d'un clic.
- **Bêta** : suppression d'un message et remise à zéro du compteur de test (non encore essayées).
