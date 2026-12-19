import { Search, X } from 'lucide-react';
import { ChangeEvent, useRef } from 'react';

interface Props {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    onClear?: () => void;
}

export default function SearchInput({ value, onChange, placeholder = 'Поиск…', onClear }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        onChange(event.target.value);
    }

    function handleClear() {
        onChange('');
        onClear?.();
        inputRef.current?.focus();
    }

    return (
        <div className="relative w-full max-w-md min-w-0">
            <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted pointer-events-none"
                aria-hidden="true"
            />
            <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={handleChange}
                placeholder={placeholder}
                className="w-full pl-10! pr-10! py-2 border border-line rounded-xl bg-surface text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-brand transition-colors"
                aria-label="Поиск"
            />

            {value.length > 0 && (
                <button
                    type="button"
                    onClick={handleClear}
                    className="absolute right-0 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-foreground-muted hover:text-foreground cursor-pointer"
                    aria-label="Очистить поиск"
                >
                    <X className="w-4 h-4" />
                </button>
            )}
        </div>
    );
}
