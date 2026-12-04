import { FormEvent, useState } from 'react';
import { api, errorMessage } from '../api';
import ThemeToggle from './ThemeToggle';
import { Button, Input, Label, TextField } from '@heroui/react';
import { Eye, EyeOff } from 'lucide-react';

interface Props {
    onSuccess: () => void;
}

export default function Login({ onSuccess }: Props) {
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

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

                <TextField
                    name="password"
                    value={password}
                    onChange={setPassword}
                    isRequired
                    autoFocus
                    style={{ width: '100%' }}
                >
                    <Label>Пароль</Label>

                    <div style={{ position: 'relative', width: '100%' }}>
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
                            }}
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </Button>
                    </div>
                </TextField>

                {error && <div className="alert error">{error}</div>}

                <button type="submit" className="btn primary login__submit" disabled={busy || !password}>
                    {busy ? 'Входим…' : 'Войти'}
                </button>
            </form>
        </div>
    );
}
