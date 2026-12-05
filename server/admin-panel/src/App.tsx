import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import ActivityPanel from './components/ActivityPanel';
import Login from './components/Login';
import NewsPanel from './components/NewsPanel';
import RequestsPanel from './components/RequestsPanel';
import SchedulePanel from './components/SchedulePanel';
import ThemeToggle from './components/ThemeToggle';
import { navigate, usePath } from './router';

type AuthState = 'loading' | 'in' | 'out';

const SITE_URL = import.meta.env.VITE_SITE_URL ?? 'http://localhost:3000';

export default function App() {
    const [auth, setAuth] = useState<AuthState>('loading');

    const path = usePath();
    const tab = path.startsWith('/schedule')
        ? 'schedule'
        : path.startsWith('/activities')
            ? 'activities'
            : path.startsWith('/requests')
                ? 'requests'
                : 'news';

    useEffect(() => {
        api.session()
            .then((result) => setAuth(result.authenticated ? 'in' : 'out'))
            .catch(() => setAuth('out'));
    }, []);

    // Сессия истекла или сервер перезапущен -> экран входа. Адрес не трогаем,
    // поэтому после входа вы окажетесь на том же месте.
    const handleUnauthorized = useCallback(() => setAuth('out'), []);

    async function logout() {
        try {
            await api.logout();
        } finally {
            setAuth('out');
        }
    }

    if (auth === 'loading') {
        return <div className="center muted">Загрузка…</div>;
    }

    if (auth === 'out') {
        return <Login onSuccess={() => setAuth('in')} />;
    }

    return (
        <div className="shell">
            <header className="topbar">
                <div className="brand">
                    {/* <span className="brand__mark" aria-hidden="true">
                    </span> */}
                    <div className="brand__text">
                        <h1 className="brand__title">Панель управления сайтом</h1>
                    </div>
                </div>

                <nav className="tabs" aria-label="Разделы админ-панели">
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
                </nav>

                <div className="topbar__actions">
                    <ThemeToggle />
                    <button type="button" className="btn ghost small topbar__logout" onClick={logout}>
                        Выйти
                    </button>
                </div>
            </header>

            <main className="content">
                {tab === 'news' && <NewsPanel onUnauthorized={handleUnauthorized} />}
                {tab === 'schedule' && <SchedulePanel onUnauthorized={handleUnauthorized} />}
                {tab === 'activities' && <ActivityPanel onUnauthorized={handleUnauthorized} />}
                {tab === 'requests' && <RequestsPanel onUnauthorized={handleUnauthorized} />}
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
