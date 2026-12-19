import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import ActivityPanel from './components/ActivityPanel';
import AuditPanel from './components/AuditPanel';
import Login from './components/Login';
import NewsPanel from './components/NewsPanel';
import RequestsPanel from './components/RequestsPanel';
import SchedulePanel from './components/SchedulePanel';
import ThemeToggle from './components/ThemeToggle';
import UsersPanel from './components/UsersPanel';
import { navigate, usePath } from './router';
import type { AuthUser } from './types';

type AuthState = 'loading' | 'in' | 'out';

const SITE_URL = import.meta.env.VITE_SITE_URL ?? 'http://localhost:3000';

export default function App() {
    const [auth, setAuth] = useState<AuthState>('loading');
    const [user, setUser] = useState<AuthUser | null>(null);
    const tabsRef = useRef<HTMLElement>(null);

    const path = usePath();
    const tab = path.startsWith('/schedule')
        ? 'schedule'
        : path.startsWith('/activities')
            ? 'activities'
            : path.startsWith('/requests')
                ? 'requests'
                : path.startsWith('/users') && user?.role === 'admin'
                    ? 'users'
                    : path.startsWith('/audit')
                        ? 'audit'
                        : 'news';

    useEffect(() => {
        api.session()
            .then((result) => {
                if (result.authenticated && result.username && result.role) {
                    setUser({ username: result.username, role: result.role });
                    setAuth('in');
                } else {
                    setUser(null);
                    setAuth('out');
                }
            })
            .catch(() => {
                setUser(null);
                setAuth('out');
            });
    }, []);

    useEffect(() => {
        const nav = tabsRef.current;
        const active = nav?.querySelector<HTMLElement>('.tab.active');
        if (!nav || !active) return;
        const navRect = nav.getBoundingClientRect();
        const rect = active.getBoundingClientRect();
        if (rect.left < navRect.left) {
            nav.scrollLeft += rect.left - navRect.left - 8;
        } else if (rect.right > navRect.right) {
            nav.scrollLeft += rect.right - navRect.right + 8;
        }
    }, [tab, auth]);

    // Сессия истекла или сервер перезапущен -> экран входа. Адрес не трогаем.
    const handleUnauthorized = useCallback(() => {
        setUser(null);
        setAuth('out');
    }, []);

    async function logout() {
        try {
            await api.logout();
        } finally {
            setUser(null);
            setAuth('out');
        }
    }

    if (auth === 'loading') {
        return <div className="center muted">Загрузка…</div>;
    }

    if (auth === 'out') {
        return (
            <Login
                onSuccess={(loggedIn) => {
                    setUser(loggedIn);
                    setAuth('in');
                }}
            />
        );
    }

    const canDelete = user?.role === 'admin';

    return (
        <div className="shell">
            <header className="topbar">
                <div className="brand">
                    <div className="brand__text">
                        <h1 className="brand__title">Панель управления сайтом</h1>
                    </div>
                </div>

                <nav className="tabs" ref={tabsRef} aria-label="Разделы админ-панели">
                    <button
                        type="button"
                        className={tab === 'news' ? 'tab active' : 'tab'}
                        onClick={() => navigate('/news')}
                    >
                        Новости
                    </button>
                    <button
                        type="button"
                        className={tab === 'schedule' ? 'tab active' : 'tab'}
                        onClick={() => navigate('/schedule')}
                    >
                        Расписание
                    </button>
                    <button
                        type="button"
                        className={tab === 'activities' ? 'tab active' : 'tab'}
                        onClick={() => navigate('/activities')}
                    >
                        Деятельность
                    </button>
                    <button
                        type="button"
                        className={tab === 'requests' ? 'tab active' : 'tab'}
                        onClick={() => navigate('/requests')}
                    >
                        Записки
                    </button>
                    <button
                        type="button"
                        className={tab === 'audit' ? 'tab active' : 'tab'}
                        onClick={() => navigate('/audit')}
                    >
                        Аудит
                    </button>
                    {user?.role === 'admin' && (
                        <button
                            type="button"
                            className={tab === 'users' ? 'tab active' : 'tab'}
                            onClick={() => navigate('/users')}
                        >
                            Пользователи
                        </button>
                    )}
                </nav>

                <div className="topbar__actions">
                    {user && (
                        <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                            {user.username} · {user.role === 'admin' ? 'Администратор' : 'Редактор'}
                        </span>
                    )}
                    <ThemeToggle />
                    <button type="button" className="btn ghost small topbar__logout" onClick={logout}>
                        Выйти
                    </button>
                </div>
            </header>

            <main className="content">
                {tab === 'news' && <NewsPanel onUnauthorized={handleUnauthorized} canDelete={canDelete} />}
                {tab === 'schedule' && (
                    <SchedulePanel onUnauthorized={handleUnauthorized} canDelete={canDelete} />
                )}
                {tab === 'activities' && <ActivityPanel onUnauthorized={handleUnauthorized} />}
                {tab === 'requests' && (
                    <RequestsPanel onUnauthorized={handleUnauthorized} canDelete={canDelete} />
                )}
                {tab === 'audit' && <AuditPanel onUnauthorized={handleUnauthorized} />}
                {tab === 'users' && user?.role === 'admin' && (
                    <UsersPanel
                        onUnauthorized={handleUnauthorized}
                        currentUsername={user.username}
                    />
                )}
            </main>

            <footer className="
                flex items-center justify-center gap-3 w-full max-w-[1040px] mx-auto py-5 px-7 border-t border-(--line) text-(--muted) text-[12.5px]
            ">
                <span>Храм Преподобного Серафима Саровского · село Палкино</span>
                {/* ссылка на сайт */}
                {/* <a href={SITE_URL} target="_blank" rel="noreferrer">
                    Открыть сайт →
                </a> */}
            </footer>
        </div>
    );
}
