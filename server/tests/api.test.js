const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

// Окружение задаём до загрузки приложения
process.env.NODE_ENV = 'test';
process.env.DB_ENABLED = 'false';
process.env.ADMIN_PASSWORD = 'test-password';
process.env.SESSION_SECRET = 'test-secret';
process.env.EDITOR_PASSWORD = 'test-editor-password';
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'palkino-uploads-'));

const request = require('supertest');
const app = require('../src/server.js');

// Минимальный валидный PNG 1x1
const PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
);

async function adminAgent() {
    const agent = request.agent(app);
    const response = await agent
        .post('/api/admin/login')
        .send({ username: 'admin', password: 'test-password' });
    assert.equal(response.status, 200);
    return agent;
}

const validNews = (overrides = {}) => ({
    title: 'Тестовая новость',
    date: '2026-10-01',
    excerpt: 'Кратко',
    content: 'Полный текст',
    featuredImage: '/uploads/a.jpg',
    images: [{ src: '/uploads/b.jpg', alt: 'Фото' }],
    isFeatured: false,
    ...overrides
});

// ---------- Публичное API ----------

test('GET /api/health', async () => {
    const response = await request(app).get('/api/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
    assert.equal(response.body.service, 'palkino-api');
});

test('GET /api/info возвращает данные о храме', async () => {
    const response = await request(app).get('/api/info');
    assert.equal(response.status, 200);
    assert.ok(response.body.name);
    assert.ok(response.body.contacts);
});

test('GET /api/news: список, свежие первыми, limit и featured', async () => {
    const all = await request(app).get('/api/news');
    assert.equal(all.status, 200);
    assert.ok(all.body.length > 0);
    assert.ok(all.body[0].title);

    const dates = all.body.map((item) => item.publishedAt);
    assert.deepEqual(dates, [...dates].sort().reverse());

    const limited = await request(app).get('/api/news?limit=2');
    assert.equal(limited.body.length, 2);

    const featured = await request(app).get('/api/news?featured=true');
    assert.ok(featured.body.length > 0);
    assert.ok(featured.body.every((item) => item.isFeatured));
});

test('GET /api/news: некорректный limit -> 400', async () => {
    for (const bad of ['abc', '0', '-1', '101', '1.5']) {
        const response = await request(app).get(`/api/news?limit=${bad}`);
        assert.equal(response.status, 400, `limit=${bad}`);
    }
});

test('GET /api/news/:id: 200 и 404', async () => {
    const list = await request(app).get('/api/news');
    const found = await request(app).get(`/api/news/${list.body[0].id}`);
    assert.equal(found.status, 200);
    assert.equal(found.body.id, list.body[0].id);

    assert.equal((await request(app).get('/api/news/999999')).status, 404);
    assert.equal((await request(app).get('/api/news/abc')).status, 404);
});

test('публичный API разрешает чтение с других сайтов', async () => {
    const response = await request(app).get('/api/news').set('Origin', 'https://sitepalkino.ru');
    assert.equal(response.headers['access-control-allow-origin'], '*');
});

test('несуществующий маршрут -> JSON 404, кривой JSON -> JSON 400', async () => {
    const missing = await request(app).get('/api/nope');
    assert.equal(missing.status, 404);
    assert.ok(missing.body.error);

    const agent = await adminAgent();
    const broken = await agent
        .post('/api/admin/news')
        .set('Content-Type', 'application/json')
        .send('{"title": ');
    assert.equal(broken.status, 400);
    assert.ok(broken.body.error);
});

// ---------- Авторизация ----------

test('админские методы без входа -> 401', async () => {
    const checks = [
        request(app).get('/api/admin/news'),
        request(app).post('/api/admin/news').send(validNews()),
        request(app).put('/api/admin/news/1').send(validNews()),
        request(app).delete('/api/admin/news/1'),
        request(app).get('/api/admin/schedule'),
        request(app).post('/api/admin/schedule').send({ date: '2099-01-01' }),
        request(app).post('/api/admin/upload')
    ];
    for (const response of await Promise.all(checks)) {
        assert.equal(response.status, 401);
    }
});

test('вход: неверный пароль, успешный вход, сессия, выход', async () => {
    const wrong = await request(app)
        .post('/api/admin/login')
        .send({ username: 'admin', password: 'nope' });
    assert.equal(wrong.status, 401);

    const wrongLogin = await request(app)
        .post('/api/admin/login')
        .send({ username: 'nobody', password: 'test-password' });
    assert.equal(wrongLogin.status, 401);

    const missing = await request(app).post('/api/admin/login').send({});
    assert.equal(missing.status, 401);

    const agent = request.agent(app);
    assert.equal((await agent.get('/api/admin/session')).body.authenticated, false);

    const login = await agent
        .post('/api/admin/login')
        .send({ username: 'admin', password: 'test-password' });
    assert.equal(login.status, 200);
    assert.equal(login.body.username, 'admin');
    assert.equal(login.body.role, 'admin');

    const session = await agent.get('/api/admin/session');
    assert.equal(session.body.authenticated, true);
    assert.equal(session.body.username, 'admin');
    assert.equal(session.body.role, 'admin');
    assert.equal((await agent.get('/api/admin/news')).status, 200);

    assert.equal((await agent.post('/api/admin/logout')).status, 200);
    assert.equal((await agent.get('/api/admin/session')).body.authenticated, false);
    assert.equal((await agent.get('/api/admin/news')).status, 401);
});

test('роли: editor создаёт и редактирует, но не удаляет; admin удаляет; аудит пишет admin_id', async () => {
    const editor = request.agent(app);
    const admin = await adminAgent();

    const login = await editor
        .post('/api/admin/login')
        .send({ username: 'editor', password: 'test-editor-password' });
    assert.equal(login.status, 200);
    assert.equal(login.body.role, 'editor');

    const editorSession = await editor.get('/api/admin/session');
    assert.equal(editorSession.body.authenticated, true);
    assert.equal(editorSession.body.username, 'editor');
    assert.equal(editorSession.body.role, 'editor');

    const created = await editor.post('/api/admin/news').send(validNews({ title: 'Новость редактора' }));
    assert.equal(created.status, 201);
    assert.ok(created.body.id);

    const updated = await editor
        .put(`/api/admin/news/${created.body.id}`)
        .send({ title: 'Новость редактора (изм.)' });
    assert.equal(updated.status, 200);

    const denied = await editor.delete(`/api/admin/news/${created.body.id}`);
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error, 'Недостаточно прав');

    const stillThere = await request(app).get(`/api/news/${created.body.id}`);
    assert.equal(stillThere.status, 200);

    const deleted = await admin.delete(`/api/admin/news/${created.body.id}`);
    assert.equal(deleted.status, 200);

    const audit = await admin.get('/api/admin/audit?limit=20');
    assert.equal(audit.status, 200);
    const createEntry = audit.body.find(
        (entry) => entry.action === 'create' && entry.entity === 'news' && entry.entityId === String(created.body.id)
    );
    assert.ok(createEntry);
    assert.equal(createEntry.adminId, '2', 'create записан на editor (id=2)');
    const deleteEntry = audit.body.find(
        (entry) => entry.action === 'delete' && entry.entity === 'news' && entry.entityId === String(created.body.id)
    );
    assert.ok(deleteEntry);
    assert.equal(deleteEntry.adminId, '1', 'delete записан на admin (id=1)');

    assert.equal((await request(app).get('/api/admin/audit')).status, 401);
});

// ---------- Новости ----------

test('пользователи: роли, деактивация, сессии и аудит', async () => {
    const admin = await adminAgent();

    const list = await admin.get('/api/admin/users');
    assert.equal(list.status, 200);
    const adminEntry = list.body.find((user) => user.username === 'admin');
    assert.ok(adminEntry);
    assert.equal(adminEntry.role, 'admin');
    assert.equal(adminEntry.is_active, true);
    assert.ok(adminEntry.created_at);

    const created = await admin
        .post('/api/admin/users')
        .send({ username: 'neweditor', password: 'EditorPass1', role: 'editor' });
    assert.equal(created.status, 201);
    assert.equal(created.body.username, 'neweditor');
    assert.equal(created.body.role, 'editor');
    assert.equal(created.body.is_active, true);
    const userId = created.body.id;

    const duplicate = await admin
        .post('/api/admin/users')
        .send({ username: 'neweditor', password: 'EditorPass1', role: 'editor' });
    assert.equal(duplicate.status, 409);

    const noDigit = await admin
        .post('/api/admin/users')
        .send({ username: 'weak1', password: 'abcdefgh', role: 'editor' });
    assert.equal(noDigit.status, 400);

    const tooShort = await admin
        .post('/api/admin/users')
        .send({ username: 'weak2', password: 'Ab1', role: 'editor' });
    assert.equal(tooShort.status, 400);

    const newEditor = request.agent(app);
    const editorLogin = await newEditor
        .post('/api/admin/login')
        .send({ username: 'neweditor', password: 'EditorPass1' });
    assert.equal(editorLogin.status, 200);
    assert.equal(editorLogin.body.role, 'editor');

    const editorCannotCreate = await newEditor
        .post('/api/admin/users')
        .send({ username: 'blocked', password: 'EditorPass1', role: 'editor' });
    assert.equal(editorCannotCreate.status, 403);
    assert.equal(editorCannotCreate.body.error, 'Недостаточно прав');

    const promoted = await admin.put(`/api/admin/users/${userId}`).send({ role: 'admin' });
    assert.equal(promoted.status, 200);
    assert.equal(promoted.body.role, 'admin');

    const promotedSession = await newEditor.get('/api/admin/session');
    assert.equal(promotedSession.status, 200);
    assert.equal(promotedSession.body.role, 'admin');
    assert.equal((await newEditor.get('/api/admin/users')).status, 200);

    const demoted = await admin.put(`/api/admin/users/${userId}`).send({ role: 'editor' });
    assert.equal(demoted.status, 200);
    assert.equal(demoted.body.role, 'editor');

    const lastAdmin = await admin.put('/api/admin/users/1').send({ role: 'editor' });
    assert.equal(lastAdmin.status, 400);

    const selfDeactivate = await admin.delete('/api/admin/users/1');
    assert.equal(selfDeactivate.status, 400);

    const passwordChanged = await admin
        .put(`/api/admin/users/${userId}`)
        .send({ password: 'NewPass456' });
    assert.equal(passwordChanged.status, 200);
    assert.equal(passwordChanged.body.role, 'editor');

    const oldPassword = await request(app)
        .post('/api/admin/login')
        .send({ username: 'neweditor', password: 'EditorPass1' });
    assert.equal(oldPassword.status, 401);
    const newPassword = await request(app)
        .post('/api/admin/login')
        .send({ username: 'neweditor', password: 'NewPass456' });
    assert.equal(newPassword.status, 200);

    const sessionBeforeDeactivate = await newEditor.get('/api/admin/session');
    assert.equal(sessionBeforeDeactivate.status, 200);

    const deactivated = await admin.delete(`/api/admin/users/${userId}`);
    assert.equal(deactivated.status, 200);
    assert.equal(deactivated.body.user.is_active, false);

    assert.equal((await newEditor.get('/api/admin/session')).status, 401);
    assert.equal((await newEditor.get('/api/admin/users')).status, 401);
    const inactiveLogin = await request(app)
        .post('/api/admin/login')
        .send({ username: 'neweditor', password: 'NewPass456' });
    assert.equal(inactiveLogin.status, 401);

    const audit = await admin.get('/api/admin/audit?limit=50');
    assert.equal(audit.status, 200);
    const userEntries = audit.body.filter((entry) => entry.entity === 'user');
    assert.ok(userEntries.some((entry) => entry.action === 'create' && entry.entityId === String(userId)));
    assert.ok(userEntries.some((entry) => entry.action === 'update' && entry.entityId === String(userId)));
    assert.ok(
        userEntries.some((entry) => entry.action === 'deactivate' && entry.entityId === String(userId))
    );
    assert.ok(userEntries.every((entry) => entry.adminId === '1'));
    assert.ok(!JSON.stringify(audit.body).includes('NewPass456'), 'пароли не попадают в аудит');
});

test('новости: создать, прочитать, изменить, удалить', async () => {
    const agent = await adminAgent();

    const created = await agent.post('/api/admin/news').send(validNews({ title: '  Заголовок  ' }));
    assert.equal(created.status, 201);
    assert.equal(created.body.title, 'Заголовок');
    assert.equal(created.body.images.length, 1);
    assert.ok(created.body.id);

    const publicView = await request(app).get(`/api/news/${created.body.id}`);
    assert.equal(publicView.status, 200);

    const updated = await agent
        .put(`/api/admin/news/${created.body.id}`)
        .send({ title: 'Новый заголовок', isFeatured: true });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.title, 'Новый заголовок');
    assert.equal(updated.body.isFeatured, true);
    assert.equal(updated.body.content, 'Полный текст', 'нетронутые поля сохраняются');
    assert.equal(updated.body.publishedAt, created.body.publishedAt);

    assert.equal((await agent.delete(`/api/admin/news/${created.body.id}`)).status, 200);
    assert.equal((await agent.delete(`/api/admin/news/${created.body.id}`)).status, 404);
    assert.equal((await request(app).get(`/api/news/${created.body.id}`)).status, 404);
});

test('новости: валидация', async () => {
    const agent = await adminAgent();
    const bad = [
        validNews({ title: '   ' }),
        validNews({ title: 'x'.repeat(256) }),
        validNews({ date: '01.10.2026' }),
        validNews({ date: '2026-02-31' }),
        validNews({ featuredImage: 'javascript:alert(1)' }),
        validNews({ featuredImage: '//evil.example/x.jpg' }),
        validNews({ images: 'not-array' }),
        validNews({ images: [{ src: 'data:image/png;base64,AAAA' }] }),
        validNews({ isFeatured: 'yes' }),
        validNews({ publishedAt: 'вчера' })
    ];
    for (const payload of bad) {
        const response = await agent.post('/api/admin/news').send(payload);
        assert.equal(response.status, 400, JSON.stringify(payload).slice(0, 80));
        assert.ok(response.body.error);
    }

    assert.equal((await agent.put('/api/admin/news/999999').send(validNews())).status, 404);
});

// ---------- Расписание ----------

test('расписание: ближайшие службы', async () => {
    const agent = await adminAgent();
    const date = '2099-12-31';

    await agent.delete(`/api/admin/schedule/${date}`);
    const created = await agent.post('/api/admin/schedule').send({
        date,
        saints: 'Тест',
        services: [
            { time: '08:30', description: 'Литургия' },
            { time: '07:00', description: 'Молебен' }
        ]
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.date, '31 декабря 2099');
    assert.equal(created.body.day, 'ЧТ');
    assert.deepEqual(
        created.body.services.map((item) => item.time),
        ['07:00', '08:30'],
        'службы сортируются по времени'
    );

    const upcoming = await request(app).get('/api/schedule/upcoming?limit=100');
    assert.equal(upcoming.status, 200);
    assert.ok(upcoming.body.some((item) => item.id === date));

    const limited = await request(app).get('/api/schedule/upcoming?limit=1');
    assert.equal(limited.body.length, 1);

    await agent.delete(`/api/admin/schedule/${date}`);
});

test('расписание: прошедшие дни не попадают в upcoming, но есть в админке', async () => {
    const agent = await adminAgent();
    const date = '2000-01-01';

    await agent.delete(`/api/admin/schedule/${date}`);
    await agent.post('/api/admin/schedule').send({ date, services: [] });

    const upcoming = await request(app).get('/api/schedule?limit=100');
    assert.ok(!upcoming.body.some((item) => item.id === date));

    const admin = await agent.get('/api/admin/schedule?limit=100');
    assert.ok(admin.body.some((item) => item.id === date));

    await agent.delete(`/api/admin/schedule/${date}`);
});

test('расписание: дубль даты -> 409, изменение, удаление, валидация', async () => {
    const agent = await adminAgent();
    const date = '2098-05-05';

    await agent.delete(`/api/admin/schedule/${date}`);
    const first = await agent.post('/api/admin/schedule').send({
        date,
        saints: 'Первое',
        services: [{ time: '09:00', description: 'Литургия' }]
    });
    assert.equal(first.status, 201);

    const duplicate = await agent.post('/api/admin/schedule').send({ date, services: [] });
    assert.equal(duplicate.status, 409);

    const updated = await agent.put(`/api/admin/schedule/${date}`).send({ saints: 'Второе' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.saints, 'Второе');
    assert.equal(updated.body.services.length, 1, 'службы сохранились');

    assert.equal((await agent.put('/api/admin/schedule/2097-01-01').send({})).status, 404);
    assert.equal((await agent.put('/api/admin/schedule/not-a-date').send({})).status, 404);

    const badTime = await agent
        .post('/api/admin/schedule')
        .send({ date: '2098-06-06', services: [{ time: '25:99', description: 'Литургия' }] });
    assert.equal(badTime.status, 400);

    const badDate = await agent.post('/api/admin/schedule').send({ date: '2098-13-01', services: [] });
    assert.equal(badDate.status, 400);

    assert.equal((await agent.delete(`/api/admin/schedule/${date}`)).status, 200);
    assert.equal((await agent.delete(`/api/admin/schedule/${date}`)).status, 404);
});


// ---------- Редактируемые страницы ----------

test('страницы: чтение activities, сохранение из админки и валидация', async () => {
    const publicPage = await request(app).get('/api/pages/activities');
    assert.equal(publicPage.status, 200);
    assert.equal(publicPage.body.slug, 'activities');
    assert.ok(publicPage.body.title);

    const agent = await adminAgent();
    const updated = await agent.put('/api/admin/pages/activities').send({
        title: 'Деятельность прихода',
        content: 'Первое направление.\n\nВторое направление.',
        image: '/uploads/activity.jpg'
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.title, 'Деятельность прихода');
    assert.equal(updated.body.image, '/uploads/activity.jpg');

    const after = await request(app).get('/api/pages/activities');
    assert.equal(after.body.content, 'Первое направление.\n\nВторое направление.');

    const partial = await agent.put('/api/admin/pages/activities').send({ title: 'Только заголовок' });
    assert.equal(partial.status, 200);
    assert.equal(partial.body.title, 'Только заголовок');
    assert.equal(partial.body.content, after.body.content, 'текст сохраняется при частичном обновлении');

    assert.equal((await agent.put('/api/admin/pages/Bad-Slug').send({ title: 'x' })).status, 400);
    assert.equal((await agent.put('/api/admin/pages/activities').send({ title: '' })).status, 400);
    assert.equal((await request(app).get('/api/pages/not-found')).status, 404);
    assert.equal((await request(app).get('/api/admin/pages/activities')).status, 401);
});

// ---------- Записки ----------

test('записки: отправка с сайта, просмотр и управление в админке', async () => {
    const created = await request(app)
        .post('/api/requests')
        .set('Origin', 'https://sitepalkino.ru')
        .send({ kind: 'health', names: ['  Иоанн ', 'Мария', ''], senderName: 'Тест-записка' });
    assert.equal(created.status, 201);
    assert.equal(created.headers['access-control-allow-origin'], '*');

    assert.equal((await request(app).get('/api/admin/requests')).status, 401);

    const agent = await adminAgent();
    const list = await agent.get('/api/admin/requests');
    assert.equal(list.status, 200);
    const item = list.body.find((entry) => entry.senderName === 'Тест-записка');
    assert.ok(item);
    assert.deepEqual(item.names, ['Иоанн', 'Мария']);
    assert.equal(item.status, 'new');

    const done = await agent.put(`/api/admin/requests/${item.id}`).send({ status: 'done' });
    assert.equal(done.status, 200);
    assert.equal(done.body.status, 'done');

    assert.equal((await agent.put(`/api/admin/requests/${item.id}`).send({ status: 'x' })).status, 400);
    assert.equal((await agent.put('/api/admin/requests/999999').send({ status: 'done' })).status, 404);

    assert.equal((await agent.delete(`/api/admin/requests/${item.id}`)).status, 200);
    assert.equal((await agent.delete(`/api/admin/requests/${item.id}`)).status, 404);
});

test('записки: валидация и защита от ботов', async () => {
    const bad = [
        { names: ['Иван'] },
        { kind: 'other', names: ['Иван'] },
        { kind: 'health', names: [] },
        { kind: 'health', names: ['  '] },
        { kind: 'health', names: Array.from({ length: 31 }, (_, i) => `Имя${i}`) },
        { kind: 'health', names: ['x'.repeat(101)] }
    ];
    for (const payload of bad) {
        const response = await request(app).post('/api/requests').send(payload);
        assert.equal(response.status, 400, JSON.stringify(payload).slice(0, 60));
        assert.ok(response.body.error);
    }

    const bot = await request(app)
        .post('/api/requests')
        .send({ kind: 'health', names: ['Иван'], senderName: 'Тест-бот', website: 'http://spam' });
    assert.equal(bot.status, 201);

    const agent = await adminAgent();
    const list = await agent.get('/api/admin/requests');
    assert.ok(!list.body.some((entry) => entry.senderName === 'Тест-бот'), 'записка бота не сохраняется');
});

// ---------- Загрузка файлов ----------


test('загрузка: картинка сохраняется и отдаётся по /uploads', async () => {
    const agent = await adminAgent();

    const response = await agent
        .post('/api/admin/upload')
        .attach('files', PNG, { filename: 'фото с пробелом.png', contentType: 'image/png' });
    assert.equal(response.status, 201);
    assert.equal(response.body.length, 1);
    assert.match(response.body[0].src, /^\/uploads\/[0-9a-f]{24}\.png$/);

    const file = await request(app).get(response.body[0].src);
    assert.equal(file.status, 200);
    assert.equal(file.headers['content-type'], 'image/png');
    assert.equal(file.headers['cross-origin-resource-policy'], 'cross-origin');
});

test('загрузка: не картинки и пустой запрос отклоняются', async () => {
    const agent = await adminAgent();

    const html = await agent
        .post('/api/admin/upload')
        .attach('files', Buffer.from('<script>alert(1)</script>'), {
            filename: 'x.html',
            contentType: 'text/html'
        });
    assert.equal(html.status, 400);

    const empty = await agent.post('/api/admin/upload');
    assert.equal(empty.status, 400);
});
