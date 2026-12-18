-- Индекс по admin_id для существующей таблицы audit_log (если его ещё нет).
SET @idx_exists = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'audit_log' AND index_name = 'idx_audit_admin'
);
SET @sql = IF(@idx_exists = 0, 'CREATE INDEX idx_audit_admin ON audit_log (admin_id)', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
