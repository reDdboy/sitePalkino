import type { ReactNode } from 'react';
import { useTheme, type Theme } from '../theme';

const options: { value: Theme; label: string; icon: ReactNode }[] = [
    {
        value: 'system',
        label: 'Системная тема',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="4" width="18" height="13" rx="2" />
                <path d="M8 21h8M12 17v4" />
            </svg>
        )
    },
    {
        value: 'light',
        label: 'Светлая тема',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
            </svg>
        )
    },
    {
        value: 'dark',
        label: 'Тёмная тема',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
            </svg>
        )
    }
];

export default function ThemeToggle() {
    const { theme, setTheme } = useTheme();

    return (
        <div className="theme-switch" role="group" aria-label="Тема оформления">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    className="theme-switch__btn"
                    onClick={() => setTheme(option.value)}
                    aria-pressed={theme === option.value}
                    aria-label={option.label}
                    title={option.label}
                >
                    {option.icon}
                </button>
            ))}
        </div>
    );
}
