// Клиент публичного API храма.
// Адрес API задаётся в .env.local:
//   NEXT_PUBLIC_API_URL=http://localhost:3001  (браузер)
//   API_URL=http://127.0.0.1:3001              (серверная часть Next)
// Если оба не заданы, используется локальный API на порту 3001.

const SERVER_API = (
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:3001'
).replace(/\/+$/, '');

const publicApi = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(
    /\/+$/,
    ''
);

const isDev = process.env.NODE_ENV === 'development';

// Запасной интервал: даже если уведомление от API не дошло,
// данные обновятся сами не позже чем через 5 минут.
const FALLBACK_REVALIDATE_SECONDS = 300;

export type ApiNewsImage = {
    src: string;
    alt: string;
};

export type ApiNews = {
    id: number;
    title: string;
    /** Дата события в формате ГГГГ-ММ-ДД */
    date: string;
    /** Дата публикации, ISO */
    publishedAt: string;
    excerpt: string;
    content: string;
    featuredImage: string | null;
    images: ApiNewsImage[];
};

export type ApiActivityBlock = {
    id?: string;
    title: string;
    text: string;
    image?: string;
};

export type ApiPage = {
    slug: string;
    title: string;
    content: string;
    image: string | null;
    updatedAt: string | null;
    /** Структурированные блоки страницы (например, «Деятельность») */
    blocks?: ApiActivityBlock[];
};

export type ApiScheduleDay = {
    /** Совпадает с isoDate: ГГГГ-ММ-ДД */
    id: string;
    isoDate: string;
    day: string;
    /** Готовая подпись от API, например «8 ноября 2026» */
    date: string;
    saints: string;
    note: string;
    services: { time: string; description: string }[];
};

async function request<T>(path: string): Promise<T | null> {
    try {
        const response = await fetch(`${SERVER_API}${path}`, {
            // dev: без кеша. prod: кеш Next, который сбрасывается из админки
            // через /api/revalidate или по таймеру.
            ...(isDev
                ? { cache: 'no-store' as const }
                : { next: { revalidate: FALLBACK_REVALIDATE_SECONDS } }),
            signal: AbortSignal.timeout(5000),
        });

        if (!response.ok) {
            throw new Error(`API ${response.status}: ${path}`);
        }

        return (await response.json()) as T;
    } catch (error) {
        console.warn(
            `[api] Не удалось загрузить ${path}. Проверьте, что сервер запущен: npm run dev`,
            error
        );
        return null;
    }
}

export async function getNews(limit?: number): Promise<ApiNews[]> {
    const query = limit ? `?limit=${limit}` : '';
    return (await request<ApiNews[]>(`/api/news${query}`)) ?? [];
}

export async function getNewsById(id: string): Promise<ApiNews | null> {
    return request<ApiNews>(`/api/news/${encodeURIComponent(id)}`);
}

export async function getPage(slug: string): Promise<ApiPage | null> {
    return request<ApiPage>(`/api/pages/${encodeURIComponent(slug)}`);
}

export async function getSchedule(): Promise<ApiScheduleDay[]> {
    return (
        (await request<ApiScheduleDay[]>(
            '/api/schedule?upcoming=false&limit=100'
        )) ?? []
    );
}

/** Путь к загруженной картинке. Файлы из /uploads лежат на сервере API. */
export function mediaUrl(src: string | null | undefined): string | null {
    if (!src) return null;
    if (src.startsWith('/uploads/')) return `${publicApi}${src}`;
    return src;
}

/** «2026-08-29» → «29.08.2026» для карточек новостей. */
export function formatNewsDate(isoDate: string): string {
    const [year, month, day] = isoDate.split('-');
    if (!year || !month || !day) return isoDate;
    return `${day}.${month}.${year}`;
}

export type RequestKind = 'health' | 'repose';

export type RequestPayload = {
    kind: RequestKind;
    names: string[];
    senderName: string;
    contact: string;
    /** Скрытое поле-ловушка для ботов: всегда пустое у людей */
    website: string;
};

/** Отправка записки из браузера напрямую на API. */
export async function submitRequest(payload: RequestPayload): Promise<void> {
    const response = await fetch(`${publicApi}/api/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        let message = 'Не удалось отправить записку. Попробуйте позже.';
        try {
            const data = await response.json();
            if (typeof data.error === 'string') message = data.error;
        } catch {
            // ответ без JSON: остаётся общее сообщение
        }
        throw new Error(message);
    }
}
