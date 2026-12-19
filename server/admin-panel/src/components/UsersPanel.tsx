import { FormEvent, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api, ApiError, errorMessage } from '../api';
import type { AdminRole, UserItem } from '../types';
import ConfirmDialog from './ConfirmDialog';

interface Props {
    onUnauthorized: () => void;
    currentUsername: string;
}

const ROLE_LABEL: Record<AdminRole, string> = {
    admin: 'Администратор',
    editor: 'Редактор'
};

const USERNAME_RE = /^[A-Za-z0-9._-]{2,64}$/;

function validateUsername(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) return 'Введите логин';
    if (!USERNAME_RE.test(trimmed)) {
        return 'Логин: 2–64 символа, латиница, цифры, точка, дефис или подчёркивание';
    }
    return '';
}

function validatePassword(value: string): string {
    if (!value) return 'Введите пароль';
    if (value.length < 8) return 'Минимум 8 символов';
    if (value.length > 128) return 'Не длиннее 128 символов';
    if (!/\p{L}/u.test(value) || !/\d/.test(value)) {
        return 'Пароль должен содержать хотя бы одну букву и одну цифру';
    }
    return '';
}

const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
};

type ModalState = { mode: 'create' } | { mode: 'edit'; user: UserItem } | null;

interface UserModalProps {
    state: ModalState;
    onClose: () => void;
    onSaved: () => void;
    onUnauthorized: () => void;
}

function UserModal({ state, onClose, onSaved, onUnauthorized }: UserModalProps) {
    const mode = state?.mode ?? 'create';
    const editing = state?.mode === 'edit' ? state.user : null;

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<AdminRole>('editor');
    const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
    const [serverError, setServerError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!state) return;
        setUsername(editing ? editing.username : '');
        setPassword('');
        setRole(editing ? editing.role : 'editor');
        setFieldErrors({});
        setServerError('');
        setBusy(false);
    }, [state, editing]);

    useEffect(() => {
        if (!state) return undefined;
        document.body.classList.add('modal-open');
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !busy) onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.classList.remove('modal-open');
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [state, busy, onClose]);

    if (!state) return null;

    async function submit(event: FormEvent) {
        event.preventDefault();

        const errors: { username?: string; password?: string } = {};
        if (mode === 'create') {
            errors.username = validateUsername(username);
        }
        if (mode === 'create' || password) {
            errors.password = validatePassword(password);
        }
        if (errors.username || errors.password) {
            setFieldErrors(errors);
            return;
        }

        setBusy(true);
        setServerError('');
        try {
            if (mode === 'create') {
                await api.createUser({ username: username.trim(), password, role });
            } else if (editing) {
                await api.updateUser(editing.id, password ? { role, password } : { role });
            }
            onSaved();
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                onUnauthorized();
            } else if (error instanceof ApiError && error.status === 409) {
                setFieldErrors({ username: error.message });
            } else {
                setServerError(errorMessage(error));
            }
        } finally {
            setBusy(false);
        }
    }

    return createPortal(
        <div
            className="modal-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !busy) onClose();
            }}
        >
            <form className="modal" onSubmit={submit}>
                <div className="modal__head">
                    <h2 className="modal__title">
                        {mode === 'create' ? 'Добавить пользователя' : 'Изменить пользователя'}
                    </h2>
                </div>

                <div className="modal__body">
                    <label className="field">
                        <span>Логин</span>
                        <input
                            type="text"
                            name="username"
                            value={username}
                            onChange={(event) => {
                                setUsername(event.target.value);
                                if (fieldErrors.username) {
                                    setFieldErrors((prev) => ({ ...prev, username: undefined }));
                                }
                            }}
                            disabled={mode === 'edit' || busy}
                            autoComplete="off"
                            autoFocus={mode === 'create'}
                        />
                        {fieldErrors.username && (
                            <span className="text-danger text-xs">{fieldErrors.username}</span>
                        )}
                    </label>

                    <label className="field">
                        <span>Пароль</span>
                        <input
                            type="password"
                            name="password"
                            value={password}
                            onChange={(event) => {
                                setPassword(event.target.value);
                                if (fieldErrors.password) {
                                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                                }
                            }}
                            placeholder={
                                mode === 'edit'
                                    ? 'Оставьте пустым, чтобы не менять'
                                    : 'Минимум 8 символов, буква и цифра'
                            }
                            autoComplete="new-password"
                            disabled={busy}
                        />
                        {fieldErrors.password && (
                            <span className="text-danger text-xs">{fieldErrors.password}</span>
                        )}
                    </label>

                    <label className="field">
                        <span>Роль</span>
                        <select
                            name="role"
                            value={role}
                            onChange={(event) => setRole(event.target.value as AdminRole)}
                            disabled={busy}
                            className="w-full min-h-[40px] rounded-[10px] border border-line bg-surface px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
                        >
                            <option value="editor">Редактор</option>
                            <option value="admin">Администратор</option>
                        </select>
                    </label>

                    {serverError && <div className="alert error">{serverError}</div>}
                </div>

                <div className="modal__footer">
                    <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>
                        Отмена
                    </button>
                    <button type="submit" className="btn primary" disabled={busy}>
                        {busy ? 'Сохраняем…' : 'Сохранить'}
                    </button>
                </div>
            </form>
        </div>,
        document.body
    );
}

export default function UsersPanel({ onUnauthorized, currentUsername }: Props) {
    const [items, setItems] = useState<UserItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modal, setModal] = useState<ModalState>(null);
    const [toDeactivate, setToDeactivate] = useState<UserItem | null>(null);
    const [deactivating, setDeactivating] = useState(false);
    const [deactivateError, setDeactivateError] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            setItems(await api.listUsers());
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

    async function confirmDeactivate() {
        if (!toDeactivate) return;
        setDeactivating(true);
        setDeactivateError('');
        try {
            await api.deactivateUser(toDeactivate.id);
            setToDeactivate(null);
            await load();
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                onUnauthorized();
            } else {
                setDeactivateError(errorMessage(e));
            }
        } finally {
            setDeactivating(false);
        }
    }

    return (
        <section className="max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <h2 className="text-2xl font-semibold text-foreground">Пользователи</h2>
                <button
                    type="button"
                    className="btn primary w-full sm:w-auto"
                    onClick={() => setModal({ mode: 'create' })}
                >
                    + Добавить пользователя
                </button>
            </div>

            {error && <div className="alert error mb-4">{error}</div>}
            {loading && <div className="text-foreground-muted text-sm">Загрузка…</div>}
            {!loading && !error && items.length === 0 && (
                <div className="text-foreground-muted text-sm">Пользователей пока нет</div>
            )}

            <ul className="flex flex-col gap-3">
                {items.map((item) => (
                    <li
                        key={item.id}
                        className="w-full max-w-full bg-surface border border-line rounded-2xl p-4 md:p-6 text-left"
                    >
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="font-semibold text-foreground">{item.username}</span>
                            <span className="px-2 py-0.5 text-xs rounded-full bg-surface-muted text-foreground-muted">
                                {ROLE_LABEL[item.role]}
                            </span>
                            <span
                                className={`px-2 py-0.5 text-xs rounded-full bg-surface-muted ${
                                    item.is_active ? 'text-foreground-muted' : 'text-danger'
                                }`}
                            >
                                {item.is_active ? 'Активен' : 'Деактивирован'}
                            </span>
                        </div>

                        <div className="mt-1 text-sm text-foreground-muted">
                            Создан: {formatDate(item.created_at)}
                        </div>

                        <div className="actions mt-3 flex flex-wrap gap-2">
                            <button
                                type="button"
                                className="btn ghost small"
                                onClick={() => setModal({ mode: 'edit', user: item })}
                            >
                                Изменить
                            </button>
                            <button
                                type="button"
                                className="btn danger small"
                                disabled={!item.is_active || item.username === currentUsername}
                                onClick={() => {
                                    setDeactivateError('');
                                    setToDeactivate(item);
                                }}
                            >
                                Деактивировать
                            </button>
                        </div>
                    </li>
                ))}
            </ul>

            <UserModal
                state={modal}
                onClose={() => setModal(null)}
                onSaved={() => {
                    setModal(null);
                    load();
                }}
                onUnauthorized={onUnauthorized}
            />

            <ConfirmDialog
                open={toDeactivate !== null}
                title="Деактивировать пользователя?"
                description={
                    toDeactivate
                        ? `Пользователь ${toDeactivate.username} потеряет доступ в админ-панель, все его сессии будут завершены.`
                        : ''
                }
                confirmLabel={deactivateError ? 'Повторить' : 'Деактивировать'}
                busyLabel="Деактивируем…"
                busy={deactivating}
                error={deactivateError}
                danger
                onCancel={() => setToDeactivate(null)}
                onConfirm={confirmDeactivate}
            />
        </section>
    );
}
