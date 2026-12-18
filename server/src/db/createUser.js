// Создание пользователя админ-панели из командной строки.
// Запуск: npm run user:create -- <username> <password> <admin|editor>
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');
const config = require('../config');

async function main() {
    const [username, password, role = 'editor'] = process.argv.slice(2);
    if (!username || !password) {
        throw new Error('Использование: npm run user:create -- <username> <password> <admin|editor>');
    }
    if (!/^[A-Za-z0-9._-]{2,64}$/.test(username)) {
        throw new Error('Логин: 2–64 символа, латиница, цифры, точка, дефис или подчёркивание');
    }
    if (password.length < 8 || password.length > 128) {
        throw new Error('Пароль должен быть от 8 до 128 символов');
    }
    if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
        throw new Error('Пароль должен содержать хотя бы одну букву и одну цифру');
    }
    if (!['admin', 'editor'].includes(role)) {
        throw new Error('Роль должна быть admin или editor');
    }

    const hash = await bcrypt.hash(password, 12);
    const connection = await mysql.createConnection({
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        database: config.db.database,
        allowPublicKeyRetrieval: true,
        charset: 'utf8mb4'
    });
    try {
        await connection.query(
            'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
            [username, hash, role]
        );
        console.log(`Пользователь «${username}» создан с ролью ${role}.`);
    } catch (error) {
        if (error && error.code === 'ER_DUP_ENTRY') {
            throw new Error(`Пользователь «${username}» уже существует`);
        }
        throw error;
    } finally {
        await connection.end();
    }
}

main().catch((error) => {
    console.error('Не удалось создать пользователя:', error.message);
    process.exit(1);
});
