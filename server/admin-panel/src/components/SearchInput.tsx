import { Search, X } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';

interface Props {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    onClear?: () => void;
}

export default function SearchInput({ value, onChange, placeholder = 'Поиск…', onClear }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [focused, setFocused] = useState(false);

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        onChange(event.target.value);
    }

    function handleClear() {
        onChange('');
        onClear?.();
        inputRef.current?.focus();
    }

    return (
        <div className="relative w-full max-w-md">
            <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none"
                size={18}
                aria-hidden="true"
            />
            <input
                ref={inputRef}
                type="search"
                value={value}
                onChange={handleChange}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={placeholder}
                className="w-full px-4 py-2 pl-10 pr-10 border border-line rounded-xl bg-surface text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand transition-shadow"
                aria-label="Поиск"
            />
            {value && (
                <button
                    type="button"
                    onClick={handleClear}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground transition-colors"
                    aria-label="Очистить поиск"
                >
                    <X size={16} />
                </button>
            )}
        </div>
    );
}
