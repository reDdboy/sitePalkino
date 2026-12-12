const config = require('../config');
const { describeDate, todayISO } = require('../utils/dates');
const {
    HttpError,
    normalizeNews,
    normalizeSchedule,
    normalizePage,
    parseBlocks,
    isRealDate,
    isSlug,
    normalizeRequest,
    isRequestStatus
} = require('./validators');

// DB_ENABLED=true -> только MySQL (при ошибках БД API отвечает 503, данные не теряются «тихо»).
// Иначе -> память (для разработки и тестов).
const store = config.db.enabled ? require('./mysqlStore') : require('./memoryStore');

function parseNewsId(id) {
    const value = Number(id);
    return Number.isInteger(value) && value > 0 ? value : null;
}

function toScheduleDto(entry) {
    const { day, label } = describeDate(entry.id);
    return {
        id: entry.id,
        isoDate: entry.id,
        day,
        date: label,
        saints: entry.saints,
        note: entry.note,
        services: entry.services
    };
}

// ---------- Новости ----------

function getNews({ limit, featuredOnly } = {}) {
    return store.listNews({ limit, featuredOnly });
}

async function getNewsById(id) {
    const numericId = parseNewsId(id);
    return numericId ? store.getNews(numericId) : null;
}

function createNews(body) {
    return store.createNews(normalizeNews(body));
}

async function updateNews(id, body) {
    const existing = await getNewsById(id);
    if (!existing) return null;

    const { id: _ignored, ...current } = existing;
    const incoming = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
    return store.updateNews(existing.id, normalizeNews({ ...current, ...incoming }));
}

async function deleteNews(id) {
    const numericId = parseNewsId(id);
    return numericId ? store.deleteNews(numericId) : false;
}

// ---------- Расписание ----------

async function getSchedule({ limit, upcomingOnly = true } = {}) {
    const entries = await store.listSchedule({
        limit,
        fromDate: upcomingOnly ? todayISO(config.timezone) : undefined
    });
    return entries.map(toScheduleDto);
}

async function createScheduleEntry(body) {
    const data = normalizeSchedule(body);
    if (await store.getScheduleEntry(data.id)) {
        throw new HttpError(409, 'Расписание на эту дату уже существует. Отредактируйте его.');
    }
    return toScheduleDto(await store.saveScheduleEntry(data));
}

async function updateScheduleEntry(date, body) {
    if (!isRealDate(date)) return null;
    const existing = await store.getScheduleEntry(date);
    if (!existing) return null;

    const incoming = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
    const data = normalizeSchedule({ ...existing, ...incoming, date });
    return toScheduleDto(await store.saveScheduleEntry(data));
}

async function deleteScheduleEntry(date) {
    return isRealDate(date) ? store.deleteScheduleEntry(date) : false;
}

/**
 * Массовый импорт расписания.
 * Даты, которые уже есть в базе, обновляются, новые — добавляются.
 * Если в присланном массиве одна и та же дата встречается дважды — это ошибка.
 */
async function importScheduleEntries(entries) {
    if (!Array.isArray(entries) || entries.length === 0) {
        throw new HttpError(400, 'Передайте непустой массив дней расписания');
    }
    if (entries.length > 500) {
        throw new HttpError(400, 'За один раз можно импортировать не более 500 дней');
    }

    const seen = new Set();
    const normalized = entries.map((entry, index) => {
        let data;
        try {
            data = normalizeSchedule(entry);
        } catch (error) {
            if (error instanceof HttpError) {
                throw new HttpError(error.status, `День ${index + 1}: ${error.message}`);
            }
            throw error;
        }

        if (!data.services.length) {
            throw new HttpError(400, `День ${index + 1} (${data.id}): добавьте хотя бы одну службу`);
        }
        if (seen.has(data.id)) {
            throw new HttpError(400, `День ${index + 1}: дата ${data.id} указана несколько раз`);
        }
        seen.add(data.id);
        return data;
    });

    let created = 0;
    let updated = 0;

    for (const data of normalized) {
        const existing = await store.getScheduleEntry(data.id);
        await store.saveScheduleEntry(data);
        if (existing) updated += 1;
        else created += 1;
    }

    return { created, updated, total: normalized.length };
}

// ---------- Редактируемые страницы ----------

async function getPage(slug) {
    const page = isSlug(slug) ? await store.getPage(slug) : null;
    // API отдаёт массив блоков рядом с content (content хранит JSON с blocks)
    return page ? { ...page, blocks: parseBlocks(page.content) } : null;
}

async function savePage(slug, body) {
    if (!isSlug(slug)) {
        throw new HttpError(400, 'Некорректный адрес страницы');
    }

    const existing = await store.getPage(slug);
    const current = existing ?? { title: '', content: '', image: null };
    const incoming = body && typeof body === 'object' && !Array.isArray(body) ? body : {};

    const saved = await store.savePage(slug, normalizePage({ ...current, ...incoming }));
    return { ...saved, blocks: parseBlocks(saved.content) };
}

// ---------- Записки ----------

function createRequest(body) {
    return store.createRequest(normalizeRequest(body));
}

function getRequests({ limit, status } = {}) {
    return store.listRequests({ limit, status: isRequestStatus(status) ? status : undefined });
}

async function updateRequestStatus(id, status) {
    const numericId = parseNewsId(id);
    if (!numericId) return null;
    if (!isRequestStatus(status)) {
        throw new HttpError(400, 'Статус должен быть «new» или «done»');
    }
    return store.setRequestStatus(numericId, status);
}

async function deleteRequest(id) {
    const numericId = parseNewsId(id);
    return numericId ? store.deleteRequest(numericId) : false;
}

// ---------- Прочее ----------

function getTempleInfo() {
    return store.getInfo();
}

async function storageStatus() {
    return { mode: store.mode, ok: await store.ping() };
}

function closeStorage() {
    return store.close();
}

module.exports = {
    getNews,
    getNewsById,
    createNews,
    updateNews,
    deleteNews,
    getSchedule,
    createScheduleEntry,
    updateScheduleEntry,
    deleteScheduleEntry,
    importScheduleEntries,
    getPage,
    savePage,
    getTempleInfo,
    storageStatus,
    closeStorage,
    createRequest,
    getRequests,
    updateRequestStatus,
    deleteRequest
};
