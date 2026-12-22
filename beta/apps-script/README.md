# Répondeur sur Google Apps Script

Remplace `OR V2 PROD` (n8n) : lit Gmail (lecture seule), transcrit, résume, publie dans l'application (Supabase : message, MP3, compteur) et envoie sur Telegram.

Deux projets Apps Script, un seul code :
- **test** (propriété `MODE` absente) : écrit dans la copie de test (`messages_test`, compteur `orange_voicemail_test`, MP3 dans `audio-files/test/`), lue par la version bêta ; Telegram avec l'en-tête « 🧪 TEST SCRIPT » ; journal « Répondeur Orange - journal du script de test ».
- **production** (`MODE` = `prod`) : vraie table, vrai compteur, sans en-tête ; journal « Répondeur Orange - journal » (le script basculé le 22/12 garde son journal d'origine).

Attention : avant de modifier les propriétés du script dans l'éditeur, recharger la page. Enregistrer depuis une page ouverte depuis longtemps remet les autres propriétés à leurs anciennes valeurs (heure du dernier passage, état des messages).

Veilleur : `doGet` renvoie un état minimal (mode, minutes depuis le dernier passage, ratés d'affilée, déclencheur, clé Supabase présente), sans donnée de message. Après un `clasp push`, mettre à jour le déploiement web (`clasp update-deployment <id>`).
- Sans `SUPABASE_SECRET_KEY`, rien n'est publié dans l'application (Telegram et journal seulement).
- `CONFIG.REJOUER_DEPUIS` (test seulement) : republie une fois dans la copie de test les messages reçus depuis ce jour, sans Telegram.

- `Repondeur.gs` : le script. `Config.gs` : réglages locaux, exclus de Git (modèle : `Config.exemple.gs`).
- Clés, à coller dans Apps Script > Paramètres du projet > Propriétés du script : `MISTRAL_API_KEY`, `OPENAI_API_KEY`, `TELEGRAM_BOT_TOKEN`.
- Pour publier : `SUPABASE_SECRET_KEY` (clé secrète Supabase, jamais dans le code). Production : `MODE` = `prod`.
- Facultatif : `TELEGRAM_ERREUR_TOKEN`, pour recevoir les alertes dans la conversation des erreurs.
- Erreurs : onglet « Erreurs » du journal, plus une alerte Telegram (au plus une toutes les 3 h par type de panne).
- Fonctions à lancer à la main : `installer`, `rejouerDerniers`, `arreter`, `testerAlerte`.
- Relevé : chaque minute du lundi au vendredi de 8 h à 20 h, sinon toutes les 15 minutes.
- Tests simulés : `node apps-script/tests/test.mjs`. Envoi du code : `clasp push` depuis ce dossier.

## Messages écartés

Un message écarté n'est ni publié dans l'application ni envoyé sur Telegram ; il est compté dans le compteur Orange et reste dans le journal (état « vide » ou « ecarte »).
- Vide aux deux transcriptions : toujours écarté, quelle que soit sa durée.
- Jugé sans contenu par l'IA : écarté seulement s'il dure 10 secondes au plus et compte 8 mots au plus.
- Durée inconnue, IA ou transcription en panne : toujours publié.

## Import des patients

1. Dans ClicRDV : Données > Exporter > Exporter toutes les fiches. Le fichier « Client file - ….xlsx » arrive dans Téléchargements.
2. `mac/import_patients.py`, réveillé par macOS, le vérifie et dépose `patients.json` dans le dossier Drive « IMPORT CLICRDV ».
3. Le script (au passage suivant) contrôle le fichier puis remplace LISTE PATIENTS, une ligne par numéro, et confirme sur Telegram. Un export incomplet est refusé et l'ancienne liste conservée.

Installer sur le Mac : `apps-script/mac/installer.sh` (retirer : `installer.sh retirer`). Chaque réinstallation redemande les autorisations macOS.
