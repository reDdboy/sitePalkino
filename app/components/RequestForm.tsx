'use client'

import { useState, type FormEvent } from 'react'
import { CheckCircle } from 'lucide-react'
import { submitRequest, type RequestKind } from '../lib/api'

const KINDS: { value: RequestKind; label: string }[] = [
    { value: 'health', label: 'О здравии' },
    { value: 'repose', label: 'За упокой' },
]

export default function RequestForm() {
    const [kind, setKind] = useState<RequestKind>('health')
    const [names, setNames] = useState('')
    const [senderName, setSenderName] = useState('')
    const [contact, setContact] = useState('')
    const [website, setWebsite] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [sent, setSent] = useState(false)
    const [namesError, setNamesError] = useState('')

    async function handleSubmit(event: FormEvent) {
        event.preventDefault()

        if (!names.trim()) {
            setNamesError('Укажите имена, которым будет адресована записка.')
            return
        }

        setNamesError('')
        setBusy(true)
        setError('')

        try {
            await submitRequest({
                kind,
                names: names
                    .split('\n')
                    .map((n) => n.trim())
                    .filter(Boolean),
                senderName,
                contact,
                website,
            })
            setSent(true)
            setNames('')
        } catch (e) {
            const message = e instanceof Error ? e.message.trim() : ''
            const isNetworkError = /failed to fetch|networkerror|load failed/i.test(message)
            setError(
                isNetworkError
                    ? 'Не удалось отправить. Проверьте соединение и попробуйте ещё раз.'
                    : message || 'Произошла ошибка. Попробуйте ещё раз.'
            )
        } finally {
            setBusy(false)
        }
    }

    if (sent) {
        return (
            <div className="mx-auto max-w-2xl rounded-xl border border-line bg-surface p-6 text-center sm:p-8">
                <CheckCircle className="mx-auto mb-4 h-10 w-10 text-brand" size={40} />
                <p className="font-serif text-2xl font-bold text-foreground">
                    Записка принята
                </p>
                <p className="mt-2 font-sans text-sm text-foreground-muted">
                    Имена будут помянуты на богослужении.
                </p>
                <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-6 inline-flex min-h-[40px] items-center font-sans text-sm text-brand underline-offset-4 hover:underline"
                >
                    Подать ещё одну записку
                </button>
            </div>
        )
    }

    return (
        <div className="mx-auto max-w-2xl rounded-xl border border-line bg-surface p-6">
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div
                    role="group"
                    aria-label="Тип записки"
                    className="grid w-full grid-cols-2 gap-1 rounded-full bg-surface-muted p-1"
                >
                    {KINDS.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            aria-pressed={kind === item.value}
                            onClick={() => setKind(item.value)}
                            className={`inline-flex min-h-[40px] items-center justify-center rounded-full px-3 py-2 font-sans text-sm transition-colors ${kind === item.value
                                ? 'bg-brand text-on-accent'
                                : 'text-foreground-muted hover:text-foreground'
                                }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div>
                    <label
                        htmlFor="request-names"
                        className="mb-1 block font-sans text-base font-medium text-foreground"
                    >
                        Имена
                    </label>
                    <textarea
                        id="request-names"
                        name="names"
                        className="w-full rounded-[12px] border border-line bg-background px-4 py-3 font-sans text-base text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-brand/50"
                        rows={6}
                        value={names}
                        onChange={(e) => setNames(e.target.value)}
                        placeholder={'Иоанна\nМарии\nПетра'}
                    />
                    {namesError ? (
                        <p
                            role="alert"
                            className="mt-2 rounded-[12px] bg-danger-soft px-4 py-3 font-sans text-sm text-danger"
                        >
                            {namesError}
                        </p>
                    ) : (
                        <p className="mt-2 font-sans text-sm text-foreground-muted">
                            По одному имени в строке, в родительном падеже (кого?). Не более
                            30 имён.
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="request-sender"
                        className="mb-1 block font-sans text-base font-medium text-foreground"
                    >
                        Ваше имя{' '}
                        <span className="font-sans text-sm font-normal text-foreground-muted">
                            (необязательно)
                        </span>
                    </label>
                    <input
                        id="request-sender"
                        name="senderName"
                        className="w-full rounded-[12px] border border-line bg-background px-4 py-3 font-sans text-base text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-brand/50"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        maxLength={100}
                    />
                </div>

                <div>
                    <label
                        htmlFor="request-contact"
                        className="mb-1 block font-sans text-base font-medium text-foreground"
                    >
                        Телефон или почта{' '}
                        <span className="font-sans text-sm font-normal text-foreground-muted">
                            (необязательно)
                        </span>
                    </label>
                    <input
                        id="request-contact"
                        name="contact"
                        className="w-full rounded-[12px] border border-line bg-background px-4 py-3 font-sans text-base text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-brand/50"
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        maxLength={100}
                    />
                </div>

                <div className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0" aria-hidden="true">
                    <label htmlFor="request-website">Сайт</label>
                    <input
                        id="request-website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        className="w-full"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                    />
                </div>

                {error && (
                    <div
                        role="alert"
                        className="rounded-[12px] bg-danger-soft px-4 py-3 font-sans text-sm text-danger"
                    >
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={busy}
                    className="h-12 w-full rounded-xl bg-brand font-sans text-base font-medium text-on-accent transition-colors hover:bg-brand-hover disabled:opacity-50"
                >
                    {busy ? 'Отправляем...' : 'Подать записку'}
                </button>
            </form>
        </div>
    )
}
