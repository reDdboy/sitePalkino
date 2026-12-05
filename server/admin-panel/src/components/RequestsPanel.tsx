import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, errorMessage } from '../api';
import type { PrayerRequest, RequestStatus } from '../types';
import ConfirmDialog from './ConfirmDialog';

interface Props {
    onUnauthorized: () => void;
}

type Filter = 'all' | RequestStatus;

const FILTERS: { value: Filter; label: string }[] = [
    { value: 'new', label: 'Новые' },
    { value: 'done', label: 'Обработанные' },
    { value: 'all', label: 'Все' }
];

const KIND_LABEL = { health: 'О здравии', repose: 'За упокой' } as const;

const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit'
    });

export default function RequestsPanel({ onUnauthorized }: Props) {
    const [items, setItems] = useState<PrayerRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState<Filter>('new');
    const [busyId, setBusyId] = useState<number | null>(null);

    const [toDelete, setToDelete] = useState<PrayerRequest | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const fail = useCallback(
        (e: unknown) => {
            if (e instanceof ApiError && e.status === 401) {
                onUnauthorized();
                return;
            }
            setError(errorMessage(e));
        },
        [onUnauthorized]
    );

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            setItems(await api.listRequests());
        } catch (e) {
            fail(e);
        } finally {
            setLoading(false);
        }
    }, [fail]);

    useEffect(() => {
        load();
    }, [load]);

    const visible = useMemo(
        () => items.filter((item) => filter === 'all' || item.status === filter),
        [items, filter]
    );
    const newCount = useMemo(() => items.filter((item) => item.status === 'new').length, [items]);

    async function toggleStatus(item: PrayerRequest) {
        const next: RequestStatus = item.status === 'new' ? 'done' : 'new';
        setBusyId(item.id);
        setError('');
        try {
            const updated = await api.setRequestStatus(item.id, next);
            setItems((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
        } catch (e) {
            fail(e);
        } finally {
            setBusyId(null);
        }
    }

    async function confirmDelete() {
        if (!toDelete) return;
        setDeleting(true);
        setDeleteError('');
        try {
            await api.deleteRequest(toDelete.id);
            setItems((prev) => prev.filter((entry) => entry.id !== toDelete.id));
            setToDelete(null);
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                onUnauthorized();
            } else if (e instanceof ApiError && e.status === 404) {
                setItems((prev) => prev.filter((entry) => entry.id !== toDelete.id));
                setToDelete(null);
            } else {
                setDeleteError(errorMessage(e));
            }
        } finally {
            setDeleting(false);
        }
    }

    return (
        <section>
            <div className="toolbar">
                <h2>Записки{newCount > 0 ? ` (новых: ${newCount})` : ''}</h2>
                <div className="actions">
                    {FILTERS.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            className={filter === item.value ? 'btn primary small' : 'btn ghost small'}
                            onClick={() => setFilter(item.value)}
                        >
                            {item.label}
                        </button>
                    ))}
                    <button type="button" className="btn ghost small" onClick={load} disabled={loading}>
                        Обновить
                    </button>
                </div>
            </div>

            {error && <div className="alert error">{error}</div>}
            {loading && <div className="muted">Загрузка…</div>}
            {!loading && !error && visible.length === 0 && (
                <div className="card muted">
                    {filter === 'new' ? 'Новых записок нет.' : 'Записок пока нет.'}
                </div>
            )}

            <ul className="list">
                {visible.map((item) => (
                    <li key={item.id} className="card item">
                        <div className="grow">
                            <div className="title-row">
                                <strong>{KIND_LABEL[item.kind]}</strong>
                                {item.status === 'new' && <span className="badge">Новая</span>}
                            </div>
                            <div className="muted">
                                {formatDateTime(item.createdAt)}
                                {item.senderName && ` · ${item.senderName}`}
                                {item.contact && ` · ${item.contact}`}
                            </div>
                            <p className="excerpt" style={{ whiteSpace: 'pre-line' }}>
                                {item.names.join('\n')}
                            </p>
                        </div>
                        <div className="actions">
                            <button
                                type="button"
                                className="btn ghost small"
                                disabled={busyId === item.id}
                                onClick={() => toggleStatus(item)}
                            >
                                {item.status === 'new' ? 'Отметить обработанной' : 'Вернуть в новые'}
                            </button>
                            <button
                                type="button"
                                className="btn danger small"
                                onClick={() => {
                                    setDeleteError('');
                                    setToDelete(item);
                                }}
                            >
                                Удалить
                            </button>
                        </div>
                    </li>
                ))}
            </ul>

            <ConfirmDialog
                open={toDelete !== null}
                title="Удалить записку?"
                description="Записка будет удалена навсегда. Это действие нельзя отменить."
                confirmLabel={deleteError ? 'Повторить' : 'Удалить'}
                busy={deleting}
                error={deleteError}
                danger
                onCancel={() => setToDelete(null)}
                onConfirm={confirmDelete}
            />
        </section>
    );
}
