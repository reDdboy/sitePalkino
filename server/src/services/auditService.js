const config = require('../config');
const { getPool } = require('../db/mysql');

const MAX_MEMORY_ENTRIES = 500;
const memoryLog = [];
let nextMemoryId = 1;

const toSqlDateTime = (value) =>
    new Date(value).toISOString().slice(0, 19).replace('T', ' ');

function serializePayload(payload) {
    if (payload === undefined || payload === null) return null;
    try {
        const raw = JSON.stringify(payload);
        if (raw === undefined) return null;
        return raw.length > 20000 ? `${raw.slice(0, 20000)}…` : raw;
    } catch {
        return null;
    }
}

function parsePayload(value) {
    if (!value) return null;
    if (typeof value !== 'string') return value;
    try {
        return JSON.parse(value);
    } catch {
        return value;
    }
}

async function logAction({ adminId, action, entity, entityId = null, payload = null }) {
    const createdAt = new Date().toISOString();
    const serialized = serializePayload(payload);

    if (!config.db.enabled) {
        memoryLog.unshift({
            id: nextMemoryId++,
            adminId: adminId ? String(adminId).slice(0, 128) : 'admin',
            action,
            entity,
            entityId: entityId === null || entityId === undefined ? null : String(entityId).slice(0, 255),
            payload: parsePayload(serialized),
            createdAt
        });
        if (memoryLog.length > MAX_MEMORY_ENTRIES) memoryLog.length = MAX_MEMORY_ENTRIES;
        return;
    }

    try {
        await getPool().query(
            `INSERT INTO audit_log (admin_id, action, entity, entity_id, payload, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                adminId ? String(adminId).slice(0, 128) : 'admin',
                action,
                entity,
                entityId === null || entityId === undefined ? null : String(entityId).slice(0, 255),
                serialized,
                toSqlDateTime(createdAt)
            ]
        );
    } catch (error) {
        // Аудит не должен ломать основную операцию
        console.error('[audit] Не удалось записать действие:', error.message);
    }
}

async function listAudit({ limit = 100 } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 100);

    if (!config.db.enabled) {
        return memoryLog.slice(0, safeLimit).map((item) => ({ ...item }));
    }

    const [rows] = await getPool().query(
        `SELECT id, admin_id, action, entity, entity_id, payload, created_at
           FROM audit_log
          ORDER BY id DESC
          LIMIT ?`,
        [safeLimit]
    );
    return rows.map((row) => ({
        id: row.id,
        adminId: row.admin_id,
        action: row.action,
        entity: row.entity,
        entityId: row.entity_id,
        payload: parsePayload(row.payload),
        createdAt: row.created_at
            ? `${String(row.created_at).replace(' ', 'T')}Z`
            : null
    }));
}

module.exports = { logAction, listAudit };
