-- Retour arrière de 20261222140000_copie_de_test.sql
-- Les MP3 de test (dossier test/ du bucket audio-files) se suppriment depuis le stockage Supabase.
drop table if exists public.messages_test;
delete from public.app_mailbox_meter where mailbox_key = 'orange_voicemail_test';
