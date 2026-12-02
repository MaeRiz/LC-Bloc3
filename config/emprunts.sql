-- Ajout de la table "emprunts" (cahier des charges 4.3)
-- A exécuter une seule fois sur la base existante :
--   mysql -u libr -p library < ./config/emprunts.sql

USE library;

CREATE TABLE IF NOT EXISTS `emprunts` (
  `id_emprunt` int NOT NULL AUTO_INCREMENT,
  `id_utilisateur` int NOT NULL,
  `id_livre` int NOT NULL,
  `date_emprunt` date NOT NULL,
  `date_retour_prevue` date NOT NULL,
  `date_retour_effective` date NULL DEFAULT NULL,
  PRIMARY KEY (`id_emprunt`),
  FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateurs` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`id_livre`) REFERENCES `livres` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Aucun emprunt n'existe encore : tous les livres repartent "disponible"
UPDATE `livres` SET `statut` = 'disponible';
