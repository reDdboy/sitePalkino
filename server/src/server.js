const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const session = require('express-session');
const MemoryStore = require('memorystore')(session);
const MySQLStore = require('express-mysql-session')(session);
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const { notifyWeb } = require('./services/revalidate');

const config = require('./config');
const content = require('./services/contentService');
const audit = require('./services/auditService');
const userService = require('./services/userService');
const { getPool } = require('./db/mysql');
const { HttpError, badRequest, parseLimit } = require('./services/validators');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE', 'PATCH']);

const app = express();

app.disable('x-powered-by');
if (config.trustProxy) {
    app.set('trust proxy', config.trustProxy);
}

app.use(
    helmet({
        // Картинки из /uploads должны показываться и на основном сайте (другой домен)
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: {
            directives: {
                ...helmet.contentSecurityPolicy.getDefaultDirectives(),
                // Иначе при работе по http браузер пытается грузить файлы админки по https
                'upgrade-insecure-requests': null,
                'img-src': ["'self'", 'data:', 'blob:'],
                'script-src': ["'self'", "'sha256-bNGEeT6woqubOv7hdMKdush4MYtReAxOBRBsLbpbGB8='"]
            }
        }
    })
);

// Публичные методы: читать может любой сайт, cookie не нужны
app.use(['/api/health', '/api/info', '/api/news', '/api/schedule', '/api/pages', '/api/requests'], cors());

// Админские методы: только с указанных сайтов (CORS_ORIGIN) и с cookie
app.use(
    '/api/admin',
    cors({
        origin: config.corsOrigins.length ? config.corsOrigins : false,
        credentials: true
    })
);

app.use(express.json({ limit: '2mb' }));

// ---------- CSRF: Origin/Referer для всех мутирующих запросов ----------

const normalizeOrigin = (value) => {
    if (!value) return null;
    try {
        const url = new URL(value);
        return `${url.protocol}//${url.host}`.toLowerCase();
    } catch {
        return null;
    }
};

const allowedOrigins = new Set(
    [
        ...config.corsOrigins,
        ...config.siteOrigins,
        'https://serafimpalkino.cerkov.ru',
        'https://www.serafimpalkino.cerkov.ru',
        // Локальная разработка: сайт, API и Vite-админка
        ...(config.isProd
            ? []
            : [
                  'http://localhost:3000',
                  'http://127.0.0.1:3000',
                  'http://localhost:3001',
                  'http://127.0.0.1:3001',
                  'http://localhost:5173',
                  'http://127.0.0.1:5173'
              ])
    ]
        .map(normalizeOrigin)
        .filter(Boolean)
);

function isSameHost(origin, req) {
    try {
        const originHost = new URL(origin).host.toLowerCase();
        const requestHost = String(req.get('host') || '').toLowerCase();
        return Boolean(requestHost) && originHost === requestHost;
    } catch {
        return false;
    }
}

function csrfProtection(req, res, next) {
    if (!MUTATING_METHODS.has(req.method)) return next();
    if (config.isTest) return next();

    const originHeader = req.get('origin');
    const refererHeader = req.get('referer');
    const candidate = originHeader
        ? normalizeOrigin(originHeader)
        : normalizeOrigin(refererHeader);

    if (!candidate) {
        return res.status(403).json({ error: 'Запрос отклонён: не удалось определить источник' });
    }
    if (allowedOrigins.has(candidate) || isSameHost(candidate, req)) {
        return next();
    }
    return res.status(403).json({ error: 'Запрос с недопустимого источника' });
}

app.use('/api', csrfProtection);

// После любого успешного изменения контента в админке сбрасываем кеш сайта
const NON_CONTENT_PATHS = new Set(['/login', '/logout', '/upload']);

app.use('/api/admin', (req, res, next) => {
    if (MUTATING_METHODS.has(req.method) && !NON_CONTENT_PATHS.has(req.path)) {
        res.on('finish', () => {
            if (res.statusCode < 400) notifyWeb();
        });
    }
    next();
});

const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

// В production и при включённой БД сессии хранятся в MySQL и переживают рестарт.
// В тестах и локальном режиме без БД (DB_ENABLED=false) остаётся хранилище в памяти.
const sessionStore = config.db.enabled
    ? new MySQLStore({
          host: config.db.host,
          port: config.db.port,
          user: config.db.user,
          password: config.db.password,
          database: config.db.database,
          createDatabaseTable: true,
          clearExpired: true,
          checkExpirationInterval: 60 * 60 * 1000,
          expiration: SESSION_TTL_MS,
          schema: {
              tableName: 'sessions',
              columnNames: {
                  session_id: 'session_id',
                  expires: 'expires',
                  data: 'data'
              }
          }
      })
    : new MemoryStore({ checkPeriod: 60 * 60 * 1000 });

// Обновляет данные (например, role) во всех сессиях пользователя.
async function updateUserSessions(userId, patch) {
    const numericId = Number(userId);
    if (!Number.isInteger(numericId)) return;

    if (!config.db.enabled) {
        await new Promise((resolve) => {
            if (!sessionStore || typeof sessionStore.all !== 'function') return resolve();
            sessionStore.all((error, sessions) => {
                if (error || !sessions) return resolve();
                const matching = Object.entries(sessions).filter(
                    ([, data]) => data && Number(data.userId) === numericId
                );
                if (!matching.length) return resolve();
                let pending = matching.length;
                const done = () => {
                    pending -= 1;
                    if (pending === 0) resolve();
                };
                for (const [sid, data] of matching) {
                    sessionStore.set(sid, { ...data, ...patch }, done);
                }
            });
        });
        return;
    }

    const [rows] = await getPool().query('SELECT session_id, data FROM sessions');
    for (const row of rows) {
        let data;
        try {
            data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
        } catch {
            continue;
        }
        if (!data || Number(data.userId) !== numericId) continue;
        const merged = { ...data, ...patch };
        await getPool().query('UPDATE sessions SET data = ? WHERE session_id = ?', [
            JSON.stringify(merged),
            row.session_id
        ]);
    }
}

// Удаляет все сессии пользователя (при деактивации).
async function invalidateUserSessions(userId) {
    const numericId = Number(userId);
    if (!Number.isInteger(numericId)) return;

    if (!config.db.enabled) {
        await new Promise((resolve) => {
            if (!sessionStore || typeof sessionStore.all !== 'function') return resolve();
            sessionStore.all((error, sessions) => {
                if (error || !sessions) return resolve();
                const sids = Object.entries(sessions)
                    .filter(([, data]) => data && Number(data.userId) === numericId)
                    .map(([sid]) => sid);
                if (!sids.length) return resolve();
                let pending = sids.length;
                const done = () => {
                    pending -= 1;
                    if (pending === 0) resolve();
                };
                for (const sid of sids) sessionStore.destroy(sid, done);
            });
        });
        return;
    }

    const [rows] = await getPool().query('SELECT session_id, data FROM sessions');
    const ids = [];
    for (const row of rows) {
        try {
            const data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
            if (data && Number(data.userId) === numericId) ids.push(row.session_id);
        } catch {
            // повреждённая запись сессии не мешает остальным
        }
    }
    if (ids.length) {
        await getPool().query('DELETE FROM sessions WHERE session_id IN (?)', [ids]);
    }
}

app.use(
    '/api/admin',
    session({
        name: 'palkino.sid',
        secret: config.sessionSecret,
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: 'lax',
            secure: 'auto', // Secure ставится сам при HTTPS (за прокси нужен TRUST_PROXY=1)
            maxAge: SESSION_TTL_MS
        }
    })
);

const wrap = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

function requireAdmin(req, res, next) {
    if (req.session && req.session.userId) {
        return next();
    }
    return res.status(401).json({ error: 'Требуется вход' });
}

function requireRole(role) {
    return (req, res, next) => {
        if (!req.session || !req.session.userId) {
            return res.status(401).json({ error: 'Требуется вход' });
        }
        if (req.session.role !== role) {
            return res.status(403).json({ error: 'Недостаточно прав' });
        }
        return next();
    };
}

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest();
const passwordMatches = (candidate) =>
    crypto.timingSafeEqual(sha256(candidate), sha256(config.adminPassword));

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res) =>
        res.status(429).json({ error: 'Слишком много попыток входа. Попробуйте через 15 минут.' })
});

const requestLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res) =>
        res.status(429).json({ error: 'Слишком много записок подряд. Попробуйте позже.' })
});

const adminMutationLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res) =>
        res.status(429).json({ error: 'Слишком много изменяющих запросов. Попробуйте через минуту.' })
});

const publicReadLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res) =>
        res.status(429).json({ error: 'Слишком много запросов. Попробуйте через минуту.' })
});

app.use('/api/admin', (req, res, next) =>
    MUTATING_METHODS.has(req.method) ? adminMutationLimiter(req, res, next) : next()
);

app.use(['/api/news', '/api/schedule', '/api/pages', '/api/info'], (req, res, next) =>
    req.method === 'GET' ? publicReadLimiter(req, res, next) : next()
);

// ---------- Загрузка картинок ----------

const IMAGE_EXTENSIONS = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif'
};

fs.mkdirSync(config.uploadDir, { recursive: true });

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.maxUploadBytes, files: 10 },
    fileFilter: (req, file, cb) => {
        if (IMAGE_EXTENSIONS[file.mimetype]) return cb(null, true);
        return cb(badRequest('Недопустимый тип файла'));
    }
});

let fileTypePromise;
const loadFileType = () => {
    if (!fileTypePromise) fileTypePromise = import('file-type');
    return fileTypePromise;
};

const logAudit = (req, action, entity, entityId = null, payload = null) =>
    audit.logAction({
        adminId: (req.session && req.session.userId) || 'unknown',
        action,
        entity,
        entityId,
        payload
    });

app.use('/uploads', express.static(config.uploadDir, { index: false, maxAge: '7d' }));

// ---------- Публичное API ----------

app.get(
    '/api/health',
    wrap(async (req, res) => {
        const storage = await content.storageStatus();
        res.status(storage.ok ? 200 : 503).json({
            status: storage.ok ? 'ok' : 'degraded',
            service: 'palkino-api',
            database: storage.mode,
            databaseOk: storage.ok,
            timestamp: new Date().toISOString()
        });
    })
);

app.get(
    '/api/info',
    wrap(async (req, res) => {
        res.json(await content.getTempleInfo());
    })
);

app.get(
    '/api/news',
    wrap(async (req, res) => {
        res.json(
            await content.getNews({
                limit: parseLimit(req.query.limit),
                featuredOnly: req.query.featured === 'true'
            })
        );
    })
);

app.get(
    '/api/news/:id',
    wrap(async (req, res) => {
        const item = await content.getNewsById(req.params.id);
        if (!item) throw new HttpError(404, 'Новость не найдена');
        res.json(item);
    })
);

app.get(
    '/api/schedule',
    wrap(async (req, res) => {
        res.json(
            await content.getSchedule({
                limit: parseLimit(req.query.limit),
                upcomingOnly: req.query.upcoming !== 'false'
            })
        );
    })
);

app.get(
    '/api/schedule/upcoming',
    wrap(async (req, res) => {
        res.json(await content.getSchedule({ limit: parseLimit(req.query.limit), upcomingOnly: true }));
    })
);

app.get(
    '/api/pages/:slug',
    wrap(async (req, res) => {
        const page = await content.getPage(req.params.slug);
        if (!page) throw new HttpError(404, 'Страница не найдена');
        res.json(page);
    })
);

app.post(
    '/api/requests',
    requestLimiter,
    wrap(async (req, res) => {
        // Скрытое поле-ловушка: человек его не видит, бот заполняет
        if (req.body && typeof req.body.website === 'string' && req.body.website.trim()) {
            return res.status(201).json({ ok: true });
        }
        await content.createRequest(req.body);
        return res.status(201).json({ ok: true });
    })
);

// ---------- Админское API ----------

app.post(
    '/api/admin/login',
    loginLimiter,
    wrap(async (req, res) => {
        const username = req.body && req.body.username;
        const password = req.body && req.body.password;
        const user = await userService.verifyCredentials(username, password);

        if (!user) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }

        // Новая сессия после входа защищает от подмены идентификатора сессии
        await new Promise((resolve, reject) => {
            req.session.regenerate((error) => (error ? reject(error) : resolve()));
        });
        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.role = user.role;
        await logAudit(req, 'login', 'auth', 'admin', {
            username: user.username,
            role: user.role
        });
        return res.json({ ok: true, username: user.username, role: user.role });
    })
);

app.post('/api/admin/logout', (req, res, next) => {
    const authenticatedUserId = req.session && req.session.userId;
    req.session.destroy(async (error) => {
        if (error) return next(error);
        if (authenticatedUserId) {
            await audit.logAction({
                adminId: authenticatedUserId,
                action: 'logout',
                entity: 'auth',
                entityId: 'admin'
            });
        }
        res.clearCookie('palkino.sid');
        return res.json({ ok: true });
    });
});

app.get('/api/admin/session', (req, res) => {
    if (req.session && req.session.userId) {
        return res.json({
            authenticated: true,
            username: req.session.username,
            role: req.session.role
        });
    }
    return res.status(401).json({ authenticated: false, error: 'Требуется вход' });
});

app.get(
    '/api/admin/audit',
    requireAdmin,
    wrap(async (req, res) => {
        res.json(await audit.listAudit({ limit: parseLimit(req.query.limit) ?? 100 }));
    })
);

app.get(
    '/api/admin/users',
    requireRole('admin'),
    wrap(async (req, res) => {
        res.json(await userService.listUsers());
    })
);

app.post(
    '/api/admin/users',
    requireRole('admin'),
    wrap(async (req, res) => {
        const created = await userService.createUser(req.body);
        await logAudit(req, 'create', 'user', created.id, {
            username: created.username,
            role: created.role
        });
        res.status(201).json(created);
    })
);

app.put(
    '/api/admin/users/:id',
    requireRole('admin'),
    wrap(async (req, res) => {
        const updated = await userService.updateUser(req.params.id, req.body);
        if (!updated) throw new HttpError(404, 'Пользователь не найден');
        await updateUserSessions(updated.id, { role: updated.role });
        await logAudit(req, 'update', 'user', updated.id, {
            username: updated.username,
            role: updated.role,
            passwordChanged: Boolean(req.body && req.body.password)
        });
        res.json(updated);
    })
);

app.delete(
    '/api/admin/users/:id',
    requireRole('admin'),
    wrap(async (req, res) => {
        const updated = await userService.deactivateUser(req.params.id, req.session.userId);
        if (!updated) throw new HttpError(404, 'Пользователь не найден');
        await invalidateUserSessions(updated.id);
        await logAudit(req, 'deactivate', 'user', updated.id, {
            username: updated.username
        });
        res.json({ deactivated: true, user: updated });
    })
);

app.get(
    '/api/admin/news',
    requireAdmin,
    wrap(async (req, res) => {
        res.json(await content.getNews({ limit: parseLimit(req.query.limit) }));
    })
);

app.post(
    '/api/admin/news',
    requireAdmin,
    wrap(async (req, res) => {
        const item = await content.createNews(req.body);
        await logAudit(req, 'create', 'news', item.id, { title: item.title, date: item.date });
        res.status(201).json(item);
    })
);

app.put(
    '/api/admin/news/:id',
    requireAdmin,
    wrap(async (req, res) => {
        const item = await content.updateNews(req.params.id, req.body);
        if (!item) throw new HttpError(404, 'Новость не найдена');
        await logAudit(req, 'update', 'news', item.id, { title: item.title, date: item.date });
        res.json(item);
    })
);

app.delete(
    '/api/admin/news/:id',
    requireRole('admin'),
    wrap(async (req, res) => {
        const deleted = await content.deleteNews(req.params.id);
        if (!deleted) throw new HttpError(404, 'Новость не найдена');
        await logAudit(req, 'delete', 'news', req.params.id);
        res.json({ deleted: true });
    })
);

app.get(
    '/api/admin/schedule',
    requireAdmin,
    wrap(async (req, res) => {
        res.json(await content.getSchedule({ limit: parseLimit(req.query.limit), upcomingOnly: false }));
    })
);

app.post(
    '/api/admin/schedule',
    requireAdmin,
    wrap(async (req, res) => {
        const item = await content.createScheduleEntry(req.body);
        await logAudit(req, 'create', 'schedule', item.id, { saints: item.saints });
        res.status(201).json(item);
    })
);

app.post(
    '/api/admin/schedule/import',
    requireAdmin,
    wrap(async (req, res) => {
        const result = await content.importScheduleEntries(req.body);
        await logAudit(req, 'import', 'schedule', 'import', result);
        res.status(201).json(result);
    })
);

app.put(
    '/api/admin/schedule/:date',
    requireAdmin,
    wrap(async (req, res) => {
        const item = await content.updateScheduleEntry(req.params.date, req.body);
        if (!item) throw new HttpError(404, 'Запись расписания не найдена');
        await logAudit(req, 'update', 'schedule', item.id, { saints: item.saints });
        res.json(item);
    })
);

app.delete(
    '/api/admin/schedule/:date',
    requireRole('admin'),
    wrap(async (req, res) => {
        const deleted = await content.deleteScheduleEntry(req.params.date);
        if (!deleted) throw new HttpError(404, 'Запись расписания не найдена');
        await logAudit(req, 'delete', 'schedule', req.params.date);
        res.json({ deleted: true });
    })
);

app.get(
    '/api/admin/pages/:slug',
    requireAdmin,
    wrap(async (req, res) => {
        const page = await content.getPage(req.params.slug);
        if (!page) throw new HttpError(404, 'Страница не найдена');
        res.json(page);
    })
);

app.put(
    '/api/admin/pages/:slug',
    requireAdmin,
    wrap(async (req, res) => {
        const saved = await content.savePage(req.params.slug, req.body);
        await logAudit(
            req,
            'update',
            req.params.slug === 'activities' ? 'activity' : 'page',
            req.params.slug,
            { title: saved.title, blocks: Array.isArray(saved.blocks) ? saved.blocks.length : undefined }
        );
        res.json(saved);
    })
);

app.get(
    '/api/admin/requests',
    requireAdmin,
    wrap(async (req, res) => {
        res.json(
            await content.getRequests({
                limit: parseLimit(req.query.limit),
                status: req.query.status
            })
        );
    })
);

app.put(
    '/api/admin/requests/:id',
    requireAdmin,
    wrap(async (req, res) => {
        const item = await content.updateRequestStatus(req.params.id, req.body && req.body.status);
        if (!item) throw new HttpError(404, 'Записка не найдена');
        await logAudit(req, 'update', 'request', item.id, { status: item.status });
        res.json(item);
    })
);

app.delete(
    '/api/admin/requests/:id',
    requireRole('admin'),
    wrap(async (req, res) => {
        const deleted = await content.deleteRequest(req.params.id);
        if (!deleted) throw new HttpError(404, 'Записка не найдена');
        await logAudit(req, 'delete', 'request', req.params.id);
        res.json({ deleted: true });
    })
);

app.post(
    '/api/admin/upload',
    requireAdmin,
    upload.array('files', 10),
    wrap(async (req, res) => {
        if (!req.files || !req.files.length) {
            throw badRequest('Выберите хотя бы один файл');
        }

        // Проверяем сигнатуру файла, а не только Content-Type от клиента
        const { fileTypeFromBuffer } = await loadFileType();
        const checked = [];
        for (const file of req.files) {
            const detected = await fileTypeFromBuffer(file.buffer);
            if (!detected || !IMAGE_EXTENSIONS[detected.mime]) {
                throw badRequest('Недопустимый тип файла');
            }
            checked.push({ file, extension: IMAGE_EXTENSIONS[detected.mime] });
        }

        const saved = [];
        for (const { file, extension } of checked) {
            const filename = crypto.randomBytes(12).toString('hex') + extension;
            await fs.promises.writeFile(path.join(config.uploadDir, filename), file.buffer);
            saved.push({ src: `/uploads/${filename}`, size: file.size });
        }

        await logAudit(req, 'upload', 'file', null, { count: saved.length });
        res.status(201).json(saved);
    })
);

// ---------- Админ-панель (собранный React) ----------

const adminIndex = path.join(config.adminDist, 'index.html');
const serveAdminAssets = express.static(config.adminDist, {
    index: false,
    // В dev-режиме админка пересобирается на лету — не даём браузеру кешировать старые файлы.
    setHeaders: (res) => {
        if (!config.isProd) res.setHeader('Cache-Control', 'no-store');
    }
});

app.use('/admin', (req, res, next) => {
    if (!fs.existsSync(adminIndex)) {
        return res
            .status(503)
            .type('text/plain; charset=utf-8')
            .send('Админ-панель не собрана. Выполните: npm run build');
    }
    return serveAdminAssets(req, res, next);
});

app.get(/^\/admin(\/.*)?$/, (req, res) => {
    res.sendFile(adminIndex, config.isProd ? undefined : { headers: { 'Cache-Control': 'no-store' } });
});

// ---------- 404 и ошибки ----------

app.use((req, res) => {
    res.status(404).json({ error: 'Не найдено' });
});

// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
    }
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Слишком большой запрос' });
    }
    if (error instanceof multer.MulterError) {
        const message =
            error.code === 'LIMIT_FILE_SIZE'
                ? `Файл больше ${Math.round(config.maxUploadBytes / 1024 / 1024)} МБ`
                : 'Не удалось принять файлы (не более 10 штук за раз)';
        return res.status(400).json({ error: message });
    }
    if (error instanceof HttpError) {
        return res.status(error.status).json({ error: error.message });
    }

    console.error(error);
    // Ошибки MySQL и сети: клиенту подробности не показываем
    const dbDown = config.db.enabled && /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|PROTOCOL_|ER_/.test(
        `${error.code || ''}`
    );
    return res
        .status(dbDown ? 503 : 500)
        .json({ error: dbDown ? 'База данных недоступна' : 'Внутренняя ошибка сервера' });
});

if (require.main === module) {
    const server = app.listen(config.port, () => {
        console.log(`API запущен: http://localhost:${config.port}  (хранилище: ${config.db.enabled ? 'MySQL' : 'память'})`);
        console.log(`Админка: http://localhost:${config.port}/admin`);
    });

    const shutdown = () => {
        server.close(() => content.closeStorage().finally(() => process.exit(0)));
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}

module.exports = app;
