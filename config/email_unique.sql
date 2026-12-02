-- Un email ne peut être utilisé que par un seul compte
-- A exécuter une seule fois sur la base existante (après avoir supprimé les doublons éventuels) :
--   mysql -u libr -p library < ./config/email_unique.sql

USE library;

ALTER TABLE `utilisateurs` ADD UNIQUE (`email`);
