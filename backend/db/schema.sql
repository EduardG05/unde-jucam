-- Schema bazei de date MySQL pentru aplicatia "Unde jucam?"
-- Rulare: mysql -u <user> -p < db/schema.sql
--
-- Terenurile nu sunt in MySQL, ci in stratul "Terenuri" din ArcGIS Online.
-- id_teren din meciuri si recenzii e o legatura logica (fara cheie straina).

CREATE DATABASE IF NOT EXISTS unde_jucam
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE unde_jucam;

-- ---------------------------------------------------------------------
-- utilizatori: contul fiecarei persoane
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS utilizatori (
  id_utilizator  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nume           VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  parola_hash    CHAR(60)     NOT NULL,               -- hash bcrypt, niciodata parola in clar
  rol            ENUM('utilizator','administrator') NOT NULL DEFAULT 'utilizator',
  data_creare    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_utilizator),
  CONSTRAINT uq_utilizatori_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- meciuri: meciurile deschise create de un organizator la un teren
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS meciuri (
  id_meci         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_teren        INT          NOT NULL,              -- legatura logica spre stratul ArcGIS
  id_organizator  INT UNSIGNED NOT NULL,
  data_ora        DATETIME     NOT NULL,
  locuri_totale   TINYINT UNSIGNED NOT NULL,
  nivel           ENUM('incepator','mediu','avansat') NOT NULL DEFAULT 'mediu',
  descriere       VARCHAR(255) NULL,
  status          ENUM('deschis','anulat') NOT NULL DEFAULT 'deschis',
  data_creare     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_meci),
  CONSTRAINT ck_meciuri_locuri CHECK (locuri_totale BETWEEN 2 AND 22),
  CONSTRAINT fk_meciuri_organizator
    FOREIGN KEY (id_organizator) REFERENCES utilizatori (id_utilizator)
    ON DELETE CASCADE ON UPDATE CASCADE,
  -- GET /api/meciuri?id_teren=... cauta dupa teren si ordoneaza dupa data
  INDEX idx_meciuri_teren_data (id_teren, data_ora)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- participari: tabela de legatura utilizatori <-> meciuri
-- Cheia primara compusa impiedica inscrierea dubla la acelasi meci.
-- Locurile ocupate = COUNT(*) din participari (nu se salveaza separat).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS participari (
  id_meci         INT UNSIGNED NOT NULL,
  id_utilizator   INT UNSIGNED NOT NULL,
  data_inscriere  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_meci, id_utilizator),
  CONSTRAINT fk_participari_meci
    FOREIGN KEY (id_meci) REFERENCES meciuri (id_meci)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_participari_utilizator
    FOREIGN KEY (id_utilizator) REFERENCES utilizatori (id_utilizator)
    ON DELETE CASCADE ON UPDATE CASCADE,
  -- "Meciurile mele": cautare dupa utilizator
  INDEX idx_participari_utilizator (id_utilizator)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- recenzii: o singura recenzie per (teren, utilizator)
-- ascunsa = 1 -> recenzie moderata de administrator
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recenzii (
  id_recenzie    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_teren       INT          NOT NULL,               -- legatura logica spre stratul ArcGIS
  id_utilizator  INT UNSIGNED NOT NULL,
  nota           TINYINT UNSIGNED NOT NULL,
  comentariu     VARCHAR(500) NULL,
  ascunsa        BOOLEAN      NOT NULL DEFAULT FALSE,
  data_creare    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_recenzie),
  CONSTRAINT ck_recenzii_nota CHECK (nota BETWEEN 1 AND 5),
  CONSTRAINT uq_recenzii_teren_utilizator UNIQUE (id_teren, id_utilizator),
  CONSTRAINT fk_recenzii_utilizator
    FOREIGN KEY (id_utilizator) REFERENCES utilizatori (id_utilizator)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
