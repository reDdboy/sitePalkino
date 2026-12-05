// Сообщает основному сайту, что контент изменился и кеш пора сбросить.
// Ошибки не пробрасываем: сохранение в админке не должно ломаться из-за сайта.

const WEB_URL = (process.env.WEB_REVALIDATE_URL || '').replace(/\/+$/, '');
const SECRET = process.env.REVALIDATE_SECRET || '';

async function notifyWeb() {
    if (!WEB_URL || !SECRET) return;

    try {
        const response = await fetch(`${WEB_URL}/api/revalidate`, {
            method: 'POST',
            headers: { 'x-revalidate-secret': SECRET },
            signal: AbortSignal.timeout(5000)
        });
        if (!response.ok) {
            console.warn(`[revalidate] Сайт ответил ${response.status}`);
        }
    } catch (error) {
        console.warn('[revalidate] Не удалось уведомить сайт:', error.message);
    }
}

module.exports = { notifyWeb };
