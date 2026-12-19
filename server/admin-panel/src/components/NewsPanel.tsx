import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, assetUrl, errorMessage } from '../api';
import { goBack, navigate, usePath } from '../router';
import { useScrollMemory } from '../persist';
import type { NewsItem } from '../types';
import NewsEditor from './NewsEditor';
import ConfirmDialog from './ConfirmDialog';
import SearchInput from './SearchInput';
import { ArrowUpRight, BookImage, Eye } from 'lucide-react';

interface Props {
    onUnauthorized: () => void;
    canDelete: boolean;
}

type NewsRoute =
    | { view: 'list' }
    | { view: 'new' }
    | { view: 'edit'; id: number }
    | { view: 'view'; id: number }
    | { view: 'delete'; id: number };

function parseNewsRoute(path: string): NewsRoute {
    const [section, second, third] = path.split('/').filter(Boolean);
    if (section !== 'news') return { view: 'list' };
    if (second === 'new') return { view: 'new' };

    const id = Number(second);
    if (!second || !Number.isInteger(id) || id <= 0) return { view: 'list' };
    if (third === 'delete') return { view: 'delete', id };
    if (third === 'view') return { view: 'view', id };
    return { view: 'edit', id };
}

const formatDate = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

export default function NewsPanel({ onUnauthorized, canDelete }: Props) {
    const path = usePath();
    const route = useMemo(() => parseNewsRoute(path), [path]);

    const [items, setItems] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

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
            setItems(await api.listNews());
        } catch (e) {
            fail(e);
        } finally {
            setLoading(false);
        }
    }, [fail]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        setSearchQuery('');
    }, [path]);

    const filteredItems = useMemo(() => {
        if (!searchQuery.trim()) return items;
        const query = searchQuery.toLowerCase();
        return items.filter(
            (item) =>
                item.title.toLowerCase().includes(query) ||
                item.excerpt?.toLowerCase().includes(query)
        );
    }, [items, searchQuery]);

    const targetId =
        route.view === 'edit' || route.view === 'view' || route.view === 'delete' ? route.id : null;
    const target = targetId === null ? null : (items.find((entry) => entry.id === targetId) ?? null);

    useEffect(() => {
        if (loading || error || targetId === null || target) return;
        setError('Новость не найдена. Возможно, её уже удалили.');
        navigate('/news', { replace: true });
    }, [loading, error, targetId, target]);

    const scrollKey =
        route.view === 'new'
            ? 'news:new'
            : route.view === 'edit'
                ? `news:edit:${route.id}`
                : 'news:list';
    useScrollMemory(scrollKey, !loading);

    function handleDeleted(item: NewsItem) {
        navigate('/news', { replace: true });
        setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    }

    if (route.view === 'new' || (route.view === 'edit' && target)) {
        return (
            <NewsEditor
                key={route.view === 'new' ? 'new' : `edit-${route.id}`}
                item={route.view === 'edit' ? target : null}
                onUnauthorized={onUnauthorized}
                onCancel={() => goBack('/news')}
                onSaved={() => {
                    goBack('/news');
                    load();
                }}
            />
        );
    }

    if (route.view === 'view' && target) {
        return <NewsPreview item={target} onClose={() => goBack('/news')} />;
    }

    if (route.view === 'view') {
        return (
            <section>
                {error && <div className="alert error">{error}</div>}
                {loading ? (
                    <div className="muted">Загрузка…</div>
                ) : (
                    <button type="button" className="btn ghost" onClick={() => navigate('/news', { replace: true })}>
                        К списку новостей
                    </button>
                )}
            </section>
        );
    }

    if (route.view === 'edit') {
        return (
            <section>
                {error && <div className="alert error">{error}</div>}
                {loading ? (
                    <div className="muted">Загрузка…</div>
                ) : (
                    <button type="button" className="btn ghost" onClick={() => navigate('/news', { replace: true })}>
                        К списку новостей
                    </button>
                )}
            </section>
        );
    }

    return (
        <section>
            <div className="toolbar flex flex-wrap items-center gap-3 w-full">
                <h2>Новости</h2>
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto sm:flex-1 sm:min-w-0">
                    <div className="w-full sm:w-auto sm:flex-1 min-w-0">
                        <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Поиск" />
                    </div>
                    <button type="button" className="btn primary w-full sm:w-auto shrink-0" onClick={() => navigate('/news/new')}>
                        + Добавить новость
                    </button>
                </div>
            </div>

            {error && <div className="alert error">{error}</div>}
            {loading && <div className="muted">Загрузка…</div>}
            {!loading && !error && filteredItems.length === 0 && items.length > 0 && (
                <div className="card muted">
                    <p>По запросу «{searchQuery}» ничего не найдено.</p>
                    <button type="button" className="btn ghost small" style={{ marginTop: '8px' }} onClick={() => setSearchQuery('')}>
                        Сбросить поиск
                    </button>
                </div>
            )}
            {!loading && !error && items.length === 0 && (
                <div className="card muted">Новостей пока нет.</div>
            )}

            <ul className="list">
                {filteredItems.map((item) => (
                    <li
                        key={item.id}
                        className="flex flex-row gap-4 items-start p-4 border border-line rounded-2xl bg-surface"
                    >
                        <div className="shrink-0 w-24 h-24 md:w-32 md:h-32">
                            {item.featuredImage ? (
                                <img
                                    className="w-full h-full object-cover rounded-xl"
                                    src={assetUrl(item.featuredImage)}
                                    alt=""
                                    onError={(e) => {
                                        e.currentTarget.style.visibility = 'hidden';
                                    }}
                                />
                            ) : (
                                <div className="w-full h-full bg-surface-muted rounded-xl flex flex-col items-center justify-center text-foreground-muted text-xs text-center p-2 border border-line border-dashed">
                                    <BookImage className='w-16 h-16' />
                                </div>
                            )}
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col gap-1">
                            <div className="title-row">
                                <strong>{item.title}</strong>
                            </div>
                            <div className="muted">{formatDate(item.date)}</div>
                            {item.excerpt && <p className="excerpt">{item.excerpt}</p>}
                            <div className="actions">
                                <button
                                    type="button"
                                    className="btn ghost small focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                                    onClick={() => navigate(`/news/${item.id}/view`)}
                                >
                                    <Eye size={14} aria-hidden="true" />
                                    Просмотреть
                                </button>
                                <button
                                    type="button"
                                    className="btn ghost small"
                                    onClick={() => navigate(`/news/${item.id}`)}
                                >
                                    Изменить
                                </button>
                                {canDelete && (
                                    <button
                                        type="button"
                                        className="btn danger small"
                                        onClick={() => navigate(`/news/${item.id}/delete`, { replace: true })}
                                    >
                                        Удалить
                                    </button>
                                )}
                            </div>
                        </div>
                    </li>
                ))}
            </ul>

            <DeleteNewsModal
                item={route.view === 'delete' && canDelete ? target : null}
                onClose={() => navigate('/news', { replace: true })}
                onDeleted={handleDeleted}
                onUnauthorized={onUnauthorized}
            />
        </section>
    );
}

interface PreviewProps {
    item: NewsItem;
    onClose: () => void;
}

function NewsPreview({ item, onClose }: PreviewProps) {
    return (
        <section className="card">
            <div className="flex flex-col gap-3">
                <h2 className="font-cormorant text-2xl font-bold text-foreground">{item.title}</h2>
                <div className="text-sm text-foreground-muted">{formatDate(item.date)}</div>

                {item.featuredImage && (
                    <img
                        className="w-full aspect-[16/9] object-cover rounded-2xl border border-line"
                        src={assetUrl(item.featuredImage)}
                        alt=""
                        onError={(event) => {
                            event.currentTarget.style.display = 'none';
                        }}
                    />
                )}

                {item.excerpt && (
                    <p className="text-foreground-muted leading-relaxed whitespace-pre-line">
                        {item.excerpt}
                    </p>
                )}

                <div className="text-foreground leading-relaxed whitespace-pre-line">
                    {item.content || 'Текст новости отсутствует.'}
                </div>
            </div>

            <div className="actions mt-8">
                <button
                    type="button"
                    className="btn ghost focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                    onClick={onClose}
                >
                    Закрыть
                </button>
            </div>
        </section>
    );
}

interface DeleteModalProps {
    item: NewsItem | null;
    onClose: () => void;
    onDeleted: (item: NewsItem) => void;
    onUnauthorized: () => void;
}

function DeleteNewsModal({ item, onClose, onDeleted, onUnauthorized }: DeleteModalProps) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const lastItem = useRef<NewsItem | null>(null);
    if (item) lastItem.current = item;
    const shown = lastItem.current;

    const openId = item?.id;
    useEffect(() => {
        setError('');
    }, [openId]);

    async function confirm() {
        if (!item) return;

        setBusy(true);
        setError('');
        try {
            await api.deleteNews(item.id);
            onDeleted(item);
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                onUnauthorized();
            } else if (e instanceof ApiError && e.status === 404) {
                onDeleted(item);
            } else {
                setError(errorMessage(e));
            }
        } finally {
            setBusy(false);
        }
    }

    return (
        <ConfirmDialog
            open={item !== null}
            title="Удалить новость?"
            description="Новость будет удалена навсегда. Это действие нельзя отменить."
            confirmLabel={error ? 'Повторить' : 'Удалить'}
            busy={busy}
            error={error}
            danger
            onCancel={onClose}
            onConfirm={confirm}
        >
            {shown && (
                <div className="modal__preview">
                    {shown.featuredImage ? (
                        <img
                            className="modal__preview-thumb"
                            src={assetUrl(shown.featuredImage)}
                            alt=""
                            onError={(event) => {
                                event.currentTarget.style.visibility = 'hidden';
                            }}
                        />
                    ) : (
                        <div className="modal__preview-thumb modal__preview-thumb--empty" />
                    )}
                    <div className="modal__preview-text">
                        <div className="modal__preview-title">{shown.title}</div>
                        <div className="modal__preview-meta">{formatDate(shown.date)}</div>
                    </div>
                </div>
            )}
        </ConfirmDialog>
    );
}
