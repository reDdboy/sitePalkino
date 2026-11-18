import { FormEvent, useState } from 'react';
import { api, errorMessage } from '../api';
import ThemeToggle from './ThemeToggle';

interface Props {
    onSuccess: () => void;
}

export default function Login({ onSuccess }: Props) {
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            await api.login(password);
            onSuccess();
        } catch (e) {
            setError(errorMessage(e));
            setBusy(false);
        }
    }

    return (
        <div className="center login-page">
            <div className="login-page__theme">
                <ThemeToggle />
            </div>

            <form className="card login" onSubmit={submit}>
                <div className="login__brand">
                    <span className="brand__mark brand__mark--large" aria-hidden="true">
                        П
                    </span>
                    <div>
                        <p className="login__product">Палкино</p>
                        <p className="login__place">Храм Преподобного Серафима Саровского</p>
                    </div>
                </div>

                <h1 className="login__title">Вход</h1>
                <p className="muted login__hint">
                    Введите пароль администратора, чтобы управлять новостями и расписанием.
                </p>

                <label className="field">
                    <span>Пароль</span>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        autoFocus
                        required
                    />
                </label>

                {error && <div className="alert error">{error}</div>}

                <button type="submit" className="btn primary login__submit" disabled={busy || !password}>
                    {busy ? 'Входим…' : 'Войти'}
                </button>
            </form>
        </div>
    );
}
