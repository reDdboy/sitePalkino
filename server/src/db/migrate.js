// Применяет неприменённые SQL-миграции из server/src/db/migrations.
// Запуск: npm run db:migrate
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function applyMigrations(connection, { logger = console } = {}) {
    await connection.query(fs.readFileSync(path.join(MIGRATIONS_DIR, 'migrations.sql'), 'utf8'));
    const [rows] = await connection.query('SELECT name FROM migrations');
    const applied = new Set(rows.map((row) => row.name));
    const names = fs
        .readdirSync(MIGRATIONS_DIR)
        .filter((name) => name.endsWith('.sql') && name !== 'migrations.sql')
        .sort();

    const newlyApplied = [];
    for (const name of names) {
        if (applied.has(name)) continue;
        const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8');
        try {
            await connection.query(sql);
            await connection.query('INSERT INTO migrations (name) VALUES (?)', [name]);
            newlyApplied.push(name);
            logger.log(`Применена миграция: ${name}`);
        } catch (error) {
            throw new Error(`Миграция ${name} не применена: ${error.message}`);
        }
    }
    if (!newlyApplied.length) logger.log('Новых миграций нет.');
    return newlyApplied;
}

async function main() {
    const { host, port, user, password, database } = config.db;
    if (!/^[\w$]+$/.test(database)) {
        throw new Error('DB_NAME может содержать только буквы, цифры, _ и $');
    }
    const connection = await mysql.createConnection({
        host,
        port,
        user,
        password,
        allowPublicKeyRetrieval: true,
        charset: 'utf8mb4',
        multipleStatements: true
    });
    try {
        if (process.env.DB_SKIP_CREATE !== 'true') {
            await connection.query(
                `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
            );
        }
        await connection.query(`USE \`${database}\``);
        await applyMigrations(connection);
    } finally {
        await connection.end();
    }
}

if (require.main === module) {
    main().catch((error) => {
        console.error('Не удалось выполнить миграции:', error.message);
        process.exit(1);
    });
}

module.exports = { applyMigrations };
