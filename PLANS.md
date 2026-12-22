# Plans

État : **Plan 1 en cours d'exécution** (remplacement de n8n par le script Google). Plan 2 en préparation.

## Plan 1 — Remplacer n8n par le script Google Apps Script

Décidé le 2026-12-22 après l'essai en parallèle du 15 au 22/12.

- [x] Copie de test dans Supabase : table `messages_test`, compteur `orange_voicemail_test`, MP3 dans `audio-files/test/` (migration `supabase/migrations/20261222140000_copie_de_test.sql`, retour arrière dans `supabase/retour-arriere/`).
- [x] Script : publie dans l'application (message, MP3, compteur, rappel au-delà de 40), sans doublon ; un message vide deux fois n'est jamais publié ni envoyé, quelle que soit sa durée ; il reste compté et noté au journal.
- [x] Un seul code pour deux scripts : propriété `MODE` = `prod` pour la production, sinon test (copie de test, en-tête « 🧪 TEST SCRIPT »).
- [x] Rejeu vers la copie de test des messages reçus depuis le 21/12, sans Telegram.
- [x] Bêta (`/beta`) : lit la copie de test, bandeau « Version bêta : copie de test ».
- [x] Bouton de remise à zéro : directement dans Supabase, plus par n8n (la notification Telegram « compteur réinitialisé » disparaît).
- [x] Bandeau d'information (texte de Damien) au-dessus de la liste jusqu'au 05/01/2027, fermable.
- [ ] Damien : créer une clé secrète Supabase et la coller dans le script de test (`SUPABASE_SECRET_KEY`).
- [ ] Veilleur extérieur : Action GitHub à 8 h et 14 h, alerte Telegram et fiche GitHub si le script ne tourne plus ou a des erreurs.
- [ ] Bascule : créer le script de production (clés, `MODE=prod`, `installer`), désactiver `OR V2 PROD` dans la même minute, fusionner `Next` dans `main` (bandeau, remise à zéro directe, version 0.34).
- [ ] Après bascule : garder n8n arrêté mais intact quelques semaines, puis résilier le VPS.

## Plan 2 — En préparation

- Export ClicRDV hebdomadaire automatique (Claude dans Chrome, Mac allumé, session ClicRDV ouverte).
- Prévenir chaque kiné par mail quand un message lui est attribué (sans nom ni contenu), avec un réglage par kiné dans l'application.
- Sécurité Supabase : les fonctions du compteur (`mailbox_increment`, `mailbox_reset`, `mailbox_reset_with_prev`) sont appelables sans connexion ; les réserver au compte du cabinet et au script une fois n8n coupé.
- Supprimer la copie de test et le workflow n8n « RESET COMPTEUR » quand ils ne servent plus.
- Clés Supabase : l'application utilise encore l'ancienne clé publique (« legacy anon »), que Supabase retire début 2027 ; la remplacer par la nouvelle clé « publishable ».

## Tests à valider

- **Bêta** (https://daamhaam.github.io/Orange-Repondeur/beta/) : les messages du 21 et du 22/12 apparaissent, avec nom, kiné, type, résumé ; l'écoute du MP3 marche ; la suppression retire le message ; le message vide de 9 h 39 le 21/12 n'apparaît pas.
- **Bêta** : le compteur de test monte à chaque message ; le bouton de remise à zéro le remet à 0.
- **Bêta** : le bandeau s'affiche au-dessus de la liste et se ferme d'un clic.
- **Telegram** : un nouveau message arrive une fois avec « 🧪 TEST SCRIPT » (script) et une fois sans (n8n) ; un message vide n'arrive plus du script.
