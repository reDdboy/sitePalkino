-- Таблицы сайта. База создаётся командой `npm run db:init`
-- (или вручную: CREATE DATABASE palkino_site CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--  и затем выполните этот файл внутри неё).
-- Все DATETIME хранятся в UTC.

CREATE TABLE IF NOT EXISTS news (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  excerpt TEXT,
  content LONGTEXT,
  date DATE NOT NULL,
  published_at DATETIME NOT NULL,
  featured_image VARCHAR(500),
  images LONGTEXT,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_news_published (published_at),
  INDEX idx_news_featured (is_featured, published_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Один день расписания = одна строка; дата служит ключом.
CREATE TABLE IF NOT EXISTS schedule_entries (
  service_date DATE PRIMARY KEY,
  saints VARCHAR(255),
  services LONGTEXT,
  note TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS temple_info (
  id INT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  short_name VARCHAR(255),
  location VARCHAR(255),
  description TEXT,
  phone VARCHAR(50),
  email VARCHAR(100),
  website VARCHAR(255),
  social LONGTEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Служебные отметки: например, что демонстрационные данные уже добавлены.
CREATE TABLE IF NOT EXISTS app_meta (
  `key` VARCHAR(50) PRIMARY KEY,
  `value` TEXT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Редактируемые страницы сайта (например, «Деятельность»).
CREATE TABLE IF NOT EXISTS pages (
  slug VARCHAR(64) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content LONGTEXT,
  image VARCHAR(500),
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Записки, поданные через сайт.
CREATE TABLE IF NOT EXISTS prayer_requests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  kind VARCHAR(16) NOT NULL,
  names LONGTEXT NOT NULL,
  sender_name VARCHAR(100),
  contact VARCHAR(100),
  status VARCHAR(16) NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL,
  INDEX idx_requests_status (status, created_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Журнал действий администратора (аудит изменений в админ-панели).
CREATE TABLE IF NOT EXISTS audit_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  admin_id VARCHAR(128) NOT NULL,
  action VARCHAR(32) NOT NULL,
  entity VARCHAR(64) NOT NULL,
  entity_id VARCHAR(255) NULL,
  payload LONGTEXT NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_audit_created (created_at),
  INDEX idx_audit_entity (entity, entity_id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Учётные записи админ-панели с ролями (см. также migrations/002_users.sql).
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(64) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','editor') NOT NULL DEFAULT 'editor',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_username (username)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
