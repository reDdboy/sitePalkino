import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { api, ApiError, assetUrl, errorMessage } from '../api';
import type { ActivityBlock, PageInput, PageItem } from '../types';
import { ArrowDown, ArrowUp, Trash2, AlertCircle } from 'lucide-react';

interface Props {
    onUnauthorized: () => void;
}

const SLUG = 'activities';

const emptyPage: PageInput = {
    title: 'Деятельность',
    content: '',
    image: null
};

function uid(): string {
    return `block-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseBlocks(content: string): ActivityBlock[] {
    const trimmed = content.trim();
    if (!trimmed) return [];
    try {
        const data: unknown = JSON.parse(trimmed);
        if (data && typeof data === 'object' && Array.isArray((data as { blocks?: unknown[] }).blocks)) {
            return (data as { blocks: unknown[] }).blocks.map((raw): ActivityBlock => {
                if (!raw || typeof raw !== 'object') {
                    return { id: uid(), title: '', text: '' };
                }
                const b = raw as Record<string, unknown>;
                return {
                    id: typeof b.id === 'string' ? b.id : uid(),
                    title: typeof b.title === 'string' ? b.title : '',
                    text: typeof b.text === 'string' ? b.text : '',
                    image: typeof b.image === 'string' ? b.image : undefined
                };
            });
        }
    } catch {
        // не JSON — трактуем весь текст как один блок без заголовка
    }
    return [{ id: 'legacy', title: '', text: trimmed }];
}

/** Сервер может вернуть блоки без id — добавляем их для ключей React. */
function withIds(list: ActivityBlock[]): ActivityBlock[] {
    return list.map((block, index) =>
        block.id ? block : { ...block, id: `block-${Date.now().toString(36)}-${index}` }
    );
}

export default function ActivityPanel({ onUnauthorized }: Props) {
    const [form, setForm] = useState<PageInput>(emptyPage);
    const [blocks, setBlocks] = useState<ActivityBlock[]>([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [validationError, setValidationError] = useState<Set<number>>(new Set());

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

    useEffect(() => {
        let active = true;

        api.getPage(SLUG)
            .then((page: PageItem) => {
                if (!active) return;
                setForm({
                    title: page.title,
                    content: page.content,
                    image: page.image
                });
                setBlocks(
                    withIds(page.blocks?.length ? page.blocks : parseBlocks(page.content))
                );
            })
            .catch((e: unknown) => {
                if (!active) return;
                if (e instanceof ApiError && e.status === 404) {
                    setForm(emptyPage);
                    setBlocks([]);
                    return;
                }
                fail(e);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [fail]);

    function update<K extends keyof PageInput>(key: K, value: PageInput[K]) {
        setSaved(false);
        setForm((prev) => ({ ...prev, [key]: value }));
    }

    function updateBlock(index: number, patch: Partial<ActivityBlock>) {
        setBlocks((prev) => prev.map((block, i) => (i === index ? { ...block, ...patch } : block)));
    }

    function addBlock() {
        setBlocks((prev) => [...prev, { id: uid(), title: '', text: '' }]);
    }

    function removeBlock(index: number) {
        setBlocks((prev) => prev.filter((_, i) => i !== index));
    }

    function moveBlock(index: number, direction: -1 | 1) {
        setBlocks((prev) => {
            const next = [...prev];
            const target = index + direction;
            if (target < 0 || target >= next.length) return prev;
            const [item] = next.splice(index, 1);
            next.splice(target, 0, item);
            return next;
        });
    }

    async function pickBlockImage(index: number, event: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (!files.length) return;

        setUploading(true);
        setError('');
        try {
            const [src] = await api.upload(files);
            if (src) updateBlock(index, { image: src });
        } catch (e) {
            fail(e);
        } finally {
            setUploading(false);
        }
    }

    async function pickImage(event: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (!files.length) return;

        setUploading(true);
        setError('');
        try {
            const [src] = await api.upload(files);
            if (src) update('image', src);
        } catch (e) {
            fail(e);
        } finally {
            setUploading(false);
        }
    }

    async function submit(event: FormEvent) {
        event.preventDefault();

        // Валидация: фильтруем пустые блоки
        const validBlocks = blocks.filter(
            (block) => block.title.trim() !== '' || block.text.trim() !== ''
        );
        const emptyBlocks = blocks.filter(
            (block) => block.title.trim() === '' && block.text.trim() === ''
        );

        if (emptyBlocks.length > 0) {
            const emptyIndices = blocks
                .map((block, index) => (block.title.trim() === '' && block.text.trim() === '' ? index : -1))
                .filter((i) => i !== -1);
            setValidationError(new Set(emptyIndices));
            setError('Заполните заголовок или текст пустых блоков.');
            return;
        }

        setValidationError(new Set());
        setBusy(true);
        setError('');
        setSaved(false);

        try {
            const page = await api.savePage(SLUG, {
                title: form.title,
                image: form.image,
                blocks: validBlocks
            });
            setForm({
                title: page.title,
                content: page.content,
                image: page.image
            });
            setBlocks(
                withIds(page.blocks?.length ? page.blocks : parseBlocks(page.content))
            );
            setSaved(true);
        } catch (e) {
            fail(e);
        } finally {
            setBusy(false);
        }
    }

    if (loading) {
        return <div className="muted">Загрузка…</div>;
    }

    return (
        <form className="card" onSubmit={submit}>
            <h2>Страница «Деятельность»</h2>
            <p className="muted activity-hint">
                Каждый блок отображается на сайте как отдельная карточка. Заголовок, текст и необязательная картинка.
            </p>

            <label className="field">
                <span>Заголовок</span>
                <input
                    value={form.title}
                    onChange={(e) => update('title', e.target.value)}
                    maxLength={255}
                    required
                />
            </label>

            <div className="field">
                <span>Блоки</span>
                {blocks.map((block, index) => {
                    const hasError = validationError.has(index);
                    return (
                        <div key={block.id} className="block-editor" style={{ position: 'relative' }}>
                            {hasError && (
                                <div
                                    className="absolute -top-2 -right-2 z-10 flex items-center gap-1 px-2 py-1 text-xs bg-danger-soft text-danger border border-danger rounded-full"
                                    style={{ fontSize: '11px', minWidth: '20px', justifyContent: 'center' }}
                                >
                                    <AlertCircle size={10} />
                                    Пустой блок
                                </div>
                            )}
                            <div className="row">
                                <label className="field" style={{ flex: '1 1 220px' }}>
                                    <span>Заголовок блока</span>
                                    <input
                                        value={block.title}
                                        onChange={(e) => {
                                            updateBlock(index, { title: e.target.value });
                                            if (validationError.has(index) && (e.target.value.trim() || block.text.trim())) {
                                                setValidationError((prev) => {
                                                    const next = new Set(prev);
                                                    next.delete(index);
                                                    return next;
                                                });
                                            }
                                        }}
                                        maxLength={255}
                                        placeholder="Например: Воскресная школа"
                                        className={hasError ? 'border-danger focus:border-danger focus:ring-danger/30' : ''}
                                    />
                                </label>
                                <div className="stack" style={{ flex: '1 1 220px' }}>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        onChange={(e) => pickBlockImage(index, e)}
                                    />
                                    <input
                                        placeholder="…или адрес картинки"
                                        value={block.image ?? ''}
                                        onChange={(e) => updateBlock(index, { image: e.target.value.trim() || undefined })}
                                    />
                                </div>
                            </div>
                            <label className="field" style={{ marginTop: '0' }}>
                                <span>Текст блока</span>
                                <textarea
                                    rows={4}
                                    value={block.text}
                                    onChange={(e) => {
                                        updateBlock(index, { text: e.target.value });
                                        if (validationError.has(index) && (block.title.trim() || e.target.value.trim())) {
                                            setValidationError((prev) => {
                                                const next = new Set(prev);
                                                next.delete(index);
                                                return next;
                                            });
                                        }
                                    }}
                                    className={hasError ? 'border-danger focus:border-danger focus:ring-danger/30' : ''}
                                />
                            </label>
                            <div className="row">
                                <button
                                    type="button"
                                    className="btn ghost small"
                                    onClick={() => moveBlock(index, -1)}
                                    disabled={index === 0}
                                    aria-label="Переместить блок вверх"
                                >
                                    <ArrowUp size={14} />
                                </button>
                                <button
                                    type="button"
                                    className="btn ghost small"
                                    onClick={() => moveBlock(index, 1)}
                                    disabled={index === blocks.length - 1}
                                    aria-label="Переместить блок вниз"
                                >
                                    <ArrowDown size={14} />
                                </button>
                                <button
                                    type="button"
                                    className="btn danger small"
                                    onClick={() => removeBlock(index)}
                                    aria-label="Удалить блок"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    );
                })}
                <button type="button" className="btn ghost small" onClick={addBlock}>
                    + Добавить блок
                </button>
            </div>

            <div className="field">
                <span>Изображение страницы (необязательно)</span>
                <div className="featured">
                    {form.image ? (
                        <img className="thumb" src={assetUrl(form.image)} alt="" />
                    ) : (
                        <div className="thumb empty" />
                    )}
                    <div className="stack">
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={pickImage}
                        />
                        <input
                            placeholder="…или адрес картинки, например /uploads/photo.jpg"
                            value={form.image ?? ''}
                            onChange={(e) => update('image', e.target.value.trim() || null)}
                        />
                        {form.image && (
                            <button
                                type="button"
                                className="btn ghost small"
                                onClick={() => update('image', null)}
                            >
                                Убрать картинку
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {uploading && <div className="muted">Загружаем файл…</div>}
            {error && <div className="alert error">{error}</div>}
            {saved && <div className="alert success">Страница сохранена. Обновите сайт, чтобы увидеть изменения.</div>}

            <div className="actions">
                <button type="submit" className="btn primary" disabled={busy || uploading}>
                    {busy ? 'Сохраняем…' : 'Сохранить'}
                </button>
            </div>
        </form>
    );
}
