-- Журнал действий администраторов.
CREATE TABLE IF NOT EXISTS audit_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  admin_id VARCHAR(128) NOT NULL,
  action VARCHAR(32) NOT NULL,
  entity VARCHAR(64) NOT NULL,
  entity_id VARCHAR(255) NULL,
  payload LONGTEXT NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_audit_created (created_at),
  INDEX idx_audit_entity (entity, entity_id),
  INDEX idx_audit_admin (admin_id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
