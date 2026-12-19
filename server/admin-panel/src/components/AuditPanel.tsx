import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { api, ApiError, errorMessage } from '../api';
import type { AuditEntry } from '../types';

interface Props {
    onUnauthorized: () => void;
}

const ACTION_LABEL: Record<string, string> = {
    create: 'Создание',
    update: 'Изменение',
    delete: 'Удаление',
    import: 'Импорт',
    login: 'Вход',
    logout: 'Выход',
    upload: 'Загрузка',
    deactivate: 'Деактивация'
};

const ENTITY_LABEL: Record<string, string> = {
    news: 'Новость',
    schedule: 'Расписание',
    activity: 'Деятельность',
    page: 'Страница',
    request: 'Записка',
    auth: 'Авторизация',
    file: 'Файл',
    user: 'Пользователь'
};

const ENTITY_GENITIVE: Record<string, string> = {
    news: 'новости',
    schedule: 'расписания',
    activity: 'деятельности',
    page: 'страницы',
    request: 'записки',
    file: 'файла',
    user: 'пользователя'
};

function actionTitle(item: AuditEntry): string {
    if (item.action === 'login') return 'Вход';
    if (item.action === 'logout') return 'Выход';
    const action = ACTION_LABEL[item.action] ?? item.action;
    if (item.entity === 'file' && item.action === 'upload') return 'Загрузка файла';
    const entity = ENTITY_GENITIVE[item.entity];
    return entity ? `${action} ${entity}` : action;
}

function entityBadge(item: AuditEntry): string {
    const label = ENTITY_LABEL[item.entity] ?? item.entity;
    return item.entityId ? `${label} #${item.entityId}` : label;
}

const formatDateTime = (iso: string | null) => {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function formatValue(value: unknown): string {
    if (value === null) return 'null';
    if (typeof value === 'object') {
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }
    return String(value);
}

function formatPayload(payload: unknown): string {
    if (typeof payload === 'string') return JSON.stringify(payload, null, 2);
    try {
        return JSON.stringify(payload, null, 2) ?? String(payload);
    } catch {
        return String(payload);
    }
}

function PayloadView({ payload }: { payload: unknown }) {
    const [open, setOpen] = useState(false);

    if (payload === null || payload === undefined) return null;

    const entries = isPlainObject(payload) ? Object.entries(payload) : [];
    const compact = entries.length >= 1 && entries.length <= 3;

    if (compact) {
        return (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground-muted">
                {entries.map(([key, value]) => (
                    <span key={key} className="min-w-0 break-words">
                        <span className="font-medium">{key}:</span> {formatValue(value)}
                    </span>
                ))}
            </div>
        );
    }

    return (
        <div className="mt-3">
            <button
                type="button"
                className="btn ghost small w-full sm:w-auto min-h-[40px]"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
            >
                {open ? 'Скрыть детали' : 'Показать детали'}
                <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`transition-transform ${open ? 'rotate-180' : ''}`}
                />
            </button>
            {open && (
                <pre className="mt-2 w-full max-w-full text-xs bg-surface-muted rounded-xl p-3 overflow-x-auto max-h-64 whitespace-pre-wrap break-words text-foreground">
                    {formatPayload(payload)}
                </pre>
            )}
        </div>
    );
}

function AuditCard({ item }: { item: AuditEntry }) {
    return (
        <li className="w-full max-w-full bg-surface border border-line rounded-2xl p-4 md:p-6 text-left text-sm">
            <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground">{actionTitle(item)}</span>
                <span className="px-2 py-0.5 text-xs rounded-full bg-surface-muted text-foreground-muted max-w-full break-all">
                    {entityBadge(item)}
                </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-foreground-muted">
                <span>{formatDateTime(item.createdAt)}</span>
                <span aria-hidden="true" className="select-none">·</span>
                <span>пользователь #{item.adminId}</span>
            </div>

            <PayloadView payload={item.payload} />
        </li>
    );
}

export default function AuditPanel({ onUnauthorized }: Props) {
    const [items, setItems] = useState<AuditEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            setItems(await api.listAudit(100));
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                onUnauthorized();
                return;
            }
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    }, [onUnauthorized]);

    useEffect(() => {
        load();
    }, [load]);

    const visible = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return items;
        return items.filter((item) =>
            [
                item.action,
                ACTION_LABEL[item.action] ?? '',
                actionTitle(item),
                item.entity,
                ENTITY_LABEL[item.entity] ?? '',
                item.entityId ?? '',
                item.adminId ?? '',
                item.payload ? JSON.stringify(item.payload) : ''
            ]
                .join(' ')
                .toLowerCase()
                .includes(query)
        );
    }, [items, searchQuery]);

    return (
        <section className="max-w-4xl mx-auto">
            <div className="mb-4">
                <h2 className="text-2xl font-semibold text-foreground">Аудит действий</h2>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6 w-full">
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Поиск по журналу"
                    aria-label="Поиск по журналу"
                    className="w-full sm:max-w-md min-w-0 min-h-[44px] rounded-xl border border-line bg-surface px-4 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-brand transition-colors"
                />
                <button
                    type="button"
                    className="btn ghost small w-full sm:w-auto min-h-[44px]! shrink-0"
                    onClick={load}
                    disabled={loading}
                >
                    Обновить
                </button>
            </div>

            {error && <div className="alert error mb-4">{error}</div>}
            {loading && <div className="text-foreground-muted text-sm">Загрузка…</div>}

            {!loading && !error && items.length === 0 && (
                <div className="text-foreground-muted text-sm">Записей аудита пока нет</div>
            )}

            {!loading && !error && items.length > 0 && visible.length === 0 && (
                <div className="text-foreground-muted text-sm">
                    По запросу «{searchQuery}» ничего не найдено.
                </div>
            )}

            {visible.length > 0 && (
                <ul className="flex flex-col gap-3">
                    {visible.map((item) => (
                        <AuditCard key={item.id} item={item} />
                    ))}
                </ul>
            )}
        </section>
    );
}
