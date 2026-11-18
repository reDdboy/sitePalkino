// Локальная разработка: MySQL в Docker, API и сайт — на хосте.
// Запускается командой `npm run dev` из корня проекта.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { dockerCompose, root } from './db-compose.mjs';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = new Set();
let shuttingDown = false;

function readEnv(file, key) {
    if (!existsSync(file)) return undefined;

    for (const line of readFileSync(file, 'utf8').split('\n')) {
        const trimmed = line.trim();
        if (trimmed.startsWith('#') || !trimmed.includes('=')) continue;
        const [name, ...rest] = trimmed.split('=');
        if (name === key) return rest.join('=').trim();
    }

    return undefined;
}

function start(label, args, cwd, { fatal = true } = {}) {
    const child = spawn(npm, args, {
        cwd,
        stdio: 'inherit',
        env: process.env,
    });

    children.add(child);
    child.on('exit', (code, signal) => {
        children.delete(child);
        if (shuttingDown) return;

        console.error(`\n[dev] ${label} остановился (code=${code}, signal=${signal}).`);
        if (fatal) {
            shutdown(code ?? 1);
        }
    });

    return child;
}

function shutdown(code = 0) {
    if (shuttingDown) return;
    shuttingDown = true;

    for (const child of children) {
        child.kill('SIGTERM');
    }

    setTimeout(() => process.exit(code), 300);
}

async function waitForApi(url, timeoutMs = 30_000) {
    const started = Date.now();

    while (Date.now() - started < timeoutMs) {
        try {
            const response = await fetch(url);
            if (response.ok || response.status === 503) return true;
        } catch {
            // API ещё запускается
        }
        await new Promise((resolve) => setTimeout(resolve, 400));
    }

    return false;
}

function waitForDatabase(timeoutMs = 90_000) {
    return new Promise((resolve) => {
        const started = Date.now();

        const tick = () => {
            const ps = dockerCompose(['ps', '-q', 'db'], { encoding: 'utf8' });
            const id = ps.status === 0 ? ps.stdout.trim().split('\n')[0] : '';

            if (id) {
                const inspect = spawnSync(
                    'docker',
                    [
                        'inspect',
                        '--format',
                        '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}',
                        id,
                    ],
                    { encoding: 'utf8' }
                );
                const status = inspect.status === 0 ? inspect.stdout.trim() : 'unknown';

                if (status === 'healthy') {
                    resolve(true);
                    return;
                }
            }

            if (Date.now() - started > timeoutMs) {
                resolve(false);
                return;
            }

            setTimeout(tick, 1000);
        };

        tick();
    });
}

async function ensureDatabase() {
    const dbEnabled =
        (process.env.DB_ENABLED ?? readEnv(path.join(root, 'server/.env'), 'DB_ENABLED')) === 'true';

    if (!dbEnabled) {
        console.log('[dev] DB_ENABLED=false: API будет хранить данные в памяти.');
        return true;
    }

    const dockerVersion = spawnSync('docker', ['--version'], { stdio: 'ignore' });
    if (dockerVersion.status !== 0) {
        console.error(
            '[dev] Docker не найден. Запустите MySQL вручную и выполните `npm run db:init`,\n' +
                '      либо установите Docker Desktop и повторите `npm run dev`.'
        );
        return false;
    }

    console.log('[dev] Поднимаю MySQL в Docker на порту 3307...');
    const up = dockerCompose(['up', '-d'], { stdio: 'inherit' });
    if (up.status !== 0) {
        console.error(
            '[dev] Не удалось запустить MySQL. Проверьте, не занят ли порт 3307:\n' +
                '      `docker compose -f docker-compose.db.yml ps` и `npm run db:logs`.'
        );
        return false;
    }

    const ready = await waitForDatabase();
    if (!ready) {
        console.error(
            '[dev] MySQL не стала healthy за 90 секунд. Посмотрите логи: `npm run db:logs`.'
        );
        return false;
    }

    console.log('[dev] MySQL готова. Проверяю таблицы и демонстрационные данные...');
    const init = spawnSync(npm, ['--prefix', 'server', 'run', 'db:init'], {
        cwd: root,
        stdio: 'inherit',
        env: process.env,
    });

    if (init.status !== 0) {
        console.error(
            '[dev] Не удалось инициализировать базу. Проверьте DB_* в server/.env:\n' +
                '      пароль должен совпадать с MYSQL_PASSWORD из .env.docker.'
        );
        return false;
    }

    return true;
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const databaseReady = await ensureDatabase();
if (!databaseReady) {
    process.exit(1);
}

const adminDir = path.join(root, 'server/admin-panel');
const adminVite = path.join(adminDir, 'node_modules/.bin/vite');
const adminDist = path.join(adminDir, 'dist/index.html');

if (existsSync(adminVite)) {
    console.log('[dev] Запускаю автоматическую сборку админки (watch)...');
    start('админка (watch)', ['--prefix', 'server', 'run', 'admin:watch'], root, { fatal: false });
} else {
    console.warn(
        '[dev] Зависимости админки не установлены. Исходники админки не будут собираться автоматически.\n' +
            '      Выполните `npm run setup:admin`, если нужно менять панель.'
    );
}

if (!existsSync(adminDist)) {
    console.warn(
        '[dev] Админка ещё не собрана. Выполните `npm run setup:admin`, иначе /admin вернёт 503.'
    );
}

console.log('[dev] Запускаю API на http://localhost:3001 ...');
start('API', ['--prefix', 'server', 'run', 'dev'], root);

const apiReady = await waitForApi('http://127.0.0.1:3001/api/health');
if (!apiReady) {
    console.warn('[dev] API не ответил за 30 секунд. Сайт всё равно запускаю, но данные могут быть пустыми.');
}

console.log('[dev] Запускаю сайт на http://localhost:3000 ...');
start('сайт', ['run', 'dev:web'], root);

console.log('');
console.log('  Сайт:       http://localhost:3000');
console.log('  API:        http://localhost:3001/api/health');
console.log('  Админка:    http://localhost:3001/admin (сборка обновляется автоматически)');
console.log('  MySQL:      localhost:3307 (контейнер в Docker)');
console.log('');
console.log('  Остановить сайт/API: Ctrl+C (MySQL продолжит работать)');
console.log('  Остановить MySQL:    npm run db:down');
console.log('');
