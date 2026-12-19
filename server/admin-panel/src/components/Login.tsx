import { FormEvent, useState } from 'react';
import { api, errorMessage } from '../api';
import type { AuthUser } from '../types';
import ThemeToggle from './ThemeToggle';
import { Button, Input, Label, TextField } from '@heroui/react';
import { Eye, EyeOff } from 'lucide-react';

interface Props {
    onSuccess: (user: AuthUser) => void;
}

export default function Login({ onSuccess }: Props) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            const result = await api.login(username.trim(), password);
            onSuccess({ username: result.username, role: result.role });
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
                <h1 className="login__title">Вход</h1>
                <p className="muted login__hint">
                    Введите логин и пароль, чтобы войти в панель управления сайтом.
                </p>

                <TextField
                    name="username"
                    value={username}
                    onChange={setUsername}
                    isRequired
                    autoFocus
                    style={{
                        width: '100%',
                        marginTop: 16,
                        marginBottom: 8,
                        gap: 4
                    }}
                >
                    <Label>Логин</Label>
                    <Input
                        placeholder="Введите логин"
                        autoComplete="username"
                        style={{ width: '100%' }}
                    />
                </TextField>

                <TextField
                    name="password"
                    value={password}
                    onChange={setPassword}
                    isRequired
                    style={{
                        width: '100%',
                        marginTop: 8,
                        marginBottom: 16,
                        gap: 4
                    }}
                >
                    <Label>Пароль</Label>

                    <div style={{ position: 'relative', width: '100%', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Input
                            placeholder="Введите пароль"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            style={{ width: '100%', paddingRight: 48 }}
                        />

                        <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            type="button"
                            aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                            onMouseDown={(e) => e.preventDefault()}
                            onPress={() => setShowPassword((v) => !v)}
                            style={{
                                position: 'absolute',
                                top: '50%',
                                right: 8,
                                transform: 'translateY(-50%)',
                                minWidth: 40,
                                minHeight: 40,
                            }}
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </Button>
                    </div>
                </TextField>

                {error && <div className="alert error">{error}</div>}

                <button
                    type="submit"
                    className="btn primary login__submit"
                    disabled={busy || !username.trim() || !password}
                >
                    {busy ? 'Входим…' : 'Войти'}
                </button>
            </form>
        </div >
    );
}
