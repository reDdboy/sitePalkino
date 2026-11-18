import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { api, ApiError, assetUrl, errorMessage } from '../api';
import type { PageInput, PageItem } from '../types';

interface Props {
    onUnauthorized: () => void;
}

const SLUG = 'activities';

const emptyPage: PageInput = {
    title: 'Деятельность',
    content: '',
    image: null
};

export default function ActivityPanel({ onUnauthorized }: Props) {
    const [form, setForm] = useState<PageInput>(emptyPage);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);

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
            })
            .catch((e: unknown) => {
                if (!active) return;
                if (e instanceof ApiError && e.status === 404) {
                    setForm(emptyPage);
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
        setBusy(true);
        setError('');
        setSaved(false);

        try {
            const page = await api.savePage(SLUG, form);
            setForm({
                title: page.title,
                content: page.content,
                image: page.image
            });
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
                Этот текст показывается на странице «Деятельность» в разделе сайта.
                Абзацы разделяйте пустой строкой.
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

            <label className="field">
                <span>Текст страницы</span>
                <textarea
                    rows={14}
                    value={form.content}
                    onChange={(e) => update('content', e.target.value)}
                    placeholder="Расскажите о деятельности прихода…"
                />
            </label>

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
