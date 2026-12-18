const bcrypt = require('bcrypt');
const config = require('../config');
const { getPool } = require('../db/mysql');
const { HttpError, badRequest } = require('./validators');

const ROLES = ['admin', 'editor'];
const USERNAME_RE = /^[A-Za-z0-9._-]{2,64}$/;

let memoryUsers = null;
let memoryNextId = 1;

const toIso = (value) => {
    if (!value) return null;
    if (typeof value === 'string' && !value.includes('T')) {
        return `${value.replace(' ', 'T')}Z`;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

function isUserActive(row) {
    return row.is_active === undefined || row.is_active === null ? true : Boolean(row.is_active);
}

function toPublicUser(row) {
    return {
        id: row.id,
        username: row.username,
        role: row.role,
        is_active: isUserActive(row),
        created_at: toIso(row.created_at)
    };
}

function normalizeId(id) {
    const value = Number(id);
    return Number.isInteger(value) && value > 0 ? value : null;
}

function validatePassword(password) {
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        throw badRequest('Пароль должен быть от 8 до 128 символов');
    }
    if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
        throw badRequest('Пароль должен содержать хотя бы одну букву и одну цифру');
    }
}

function validateNewUser({ username, password, role }) {
    const name = typeof username === 'string' ? username.trim() : '';
    if (!USERNAME_RE.test(name)) {
        throw badRequest('Логин: 2–64 символа, латиница, цифры, точка, дефис или подчёркивание');
    }
    validatePassword(password);
    if (!ROLES.includes(role)) {
        throw badRequest('Роль должна быть admin или editor');
    }
    return { username: name, password, role };
}

async function ensureMemoryUsers() {
    if (memoryUsers) return memoryUsers;
    memoryUsers = [];
    const now = new Date().toISOString();
    const adminHash = await bcrypt.hash(config.adminPassword, 12);
    memoryUsers.push({
        id: memoryNextId++,
        username: 'admin',
        password_hash: adminHash,
        role: 'admin',
        is_active: true,
        created_at: now
    });
    if (process.env.EDITOR_PASSWORD) {
        const editorHash = await bcrypt.hash(process.env.EDITOR_PASSWORD, 12);
        memoryUsers.push({
            id: memoryNextId++,
            username: 'editor',
            password_hash: editorHash,
            role: 'editor',
            is_active: true,
            created_at: now
        });
    }
    return memoryUsers;
}

async function findUserByUsername(username) {
    if (typeof username !== 'string' || !username.trim()) return null;
    const name = username.trim();
    if (!config.db.enabled) {
        const users = await ensureMemoryUsers();
        return users.find((user) => user.username === name) ?? null;
    }
    const [rows] = await getPool().query(
        'SELECT id, username, password_hash, role, is_active, created_at FROM users WHERE username = ? LIMIT 1',
        [name]
    );
    return rows[0] ?? null;
}

async function findUserById(id) {
    if (!config.db.enabled) {
        const users = await ensureMemoryUsers();
        return users.find((user) => user.id === id) ?? null;
    }
    const [rows] = await getPool().query(
        'SELECT id, username, password_hash, role, is_active, created_at FROM users WHERE id = ? LIMIT 1',
        [id]
    );
    return rows[0] ?? null;
}

async function verifyCredentials(username, password) {
    if (typeof username !== 'string' || typeof password !== 'string') return null;
    if (!username.trim() || !password) return null;
    const user = await findUserByUsername(username);
    if (!user || !isUserActive(user)) return null;
    const ok = await bcrypt.compare(password, user.password_hash);
    return ok ? toPublicUser(user) : null;
}

async function listUsers() {
    if (!config.db.enabled) {
        const users = await ensureMemoryUsers();
        return users
            .slice()
            .sort((a, b) => a.id - b.id)
            .map(toPublicUser);
    }
    const [rows] = await getPool().query(
        'SELECT id, username, role, is_active, created_at FROM users ORDER BY id ASC'
    );
    return rows.map(toPublicUser);
}

async function createUser(input) {
    const { username, password, role } = validateNewUser(input ?? {});
    const passwordHash = await bcrypt.hash(password, 12);

    if (!config.db.enabled) {
        const users = await ensureMemoryUsers();
        if (users.some((user) => user.username === username)) {
            throw new HttpError(409, 'Пользователь с таким логином уже существует');
        }
        const user = {
            id: memoryNextId++,
            username,
            password_hash: passwordHash,
            role,
            is_active: true,
            created_at: new Date().toISOString()
        };
        users.push(user);
        return toPublicUser(user);
    }

    try {
        const [result] = await getPool().query(
            'INSERT INTO users (username, password_hash, role, is_active) VALUES (?, ?, ?, 1)',
            [username, passwordHash, role]
        );
        const created = await findUserById(result.insertId);
        return toPublicUser(created);
    } catch (error) {
        if (error && error.code === 'ER_DUP_ENTRY') {
            throw new HttpError(409, 'Пользователь с таким логином уже существует');
        }
        throw error;
    }
}

async function countActiveAdmins() {
    if (!config.db.enabled) {
        const users = await ensureMemoryUsers();
        return users.filter((user) => user.role === 'admin' && isUserActive(user)).length;
    }
    const [rows] = await getPool().query(
        "SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND is_active = 1"
    );
    return Number(rows[0]?.total ?? 0);
}

async function updateUser(id, input) {
    const numericId = normalizeId(id);
    if (!numericId) return null;
    const existing = await findUserById(numericId);
    if (!existing) return null;

    const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const hasRole = body.role !== undefined;
    const hasPasswordInput = body.password !== undefined && body.password !== null && body.password !== '';
    if (!hasRole && !hasPasswordInput) {
        throw badRequest('Укажите новую роль или новый пароль');
    }

    let nextRole = existing.role;
    if (hasRole) {
        if (!ROLES.includes(body.role)) {
            throw badRequest('Роль должна быть admin или editor');
        }
        nextRole = body.role;
    }

    let nextHash = existing.password_hash;
    if (hasPasswordInput) {
        if (typeof body.password !== 'string') {
            throw badRequest('Пароль должен быть строкой');
        }
        validatePassword(body.password);
        nextHash = await bcrypt.hash(body.password, 12);
    }

    if (existing.role === 'admin' && isUserActive(existing) && nextRole !== 'admin') {
        const activeAdmins = await countActiveAdmins();
        if (activeAdmins <= 1) {
            throw badRequest('Нельзя понизить последнего администратора');
        }
    }

    if (!config.db.enabled) {
        const users = await ensureMemoryUsers();
        const target = users.find((user) => user.id === numericId);
        target.role = nextRole;
        target.password_hash = nextHash;
        return toPublicUser(target);
    }

    await getPool().query(
        'UPDATE users SET role = ?, password_hash = ? WHERE id = ?',
        [nextRole, nextHash, numericId]
    );
    const updated = await findUserById(numericId);
    return toPublicUser(updated);
}

async function deactivateUser(id, currentUserId) {
    const numericId = normalizeId(id);
    if (!numericId) return null;
    if (normalizeId(currentUserId) === numericId) {
        throw badRequest('Нельзя деактивировать самого себя');
    }
    const existing = await findUserById(numericId);
    if (!existing) return null;

    if (!config.db.enabled) {
        const users = await ensureMemoryUsers();
        const target = users.find((user) => user.id === numericId);
        target.is_active = false;
        return toPublicUser(target);
    }

    await getPool().query('UPDATE users SET is_active = 0 WHERE id = ?', [numericId]);
    const updated = await findUserById(numericId);
    return toPublicUser(updated);
}

module.exports = {
    ROLES,
    validatePassword,
    verifyCredentials,
    createUser,
    listUsers,
    updateUser,
    deactivateUser,
    findUserByUsername
};
