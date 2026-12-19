"use client";

import { FormEvent, useState } from "react";
import { submitRequest, type RequestKind } from "../lib/api";

const KINDS: { value: RequestKind; label: string }[] = [
    { value: "health", label: "О здравии" },
    { value: "repose", label: "За упокой" },
];

const inputClass =
    "w-full rounded-[8px] border border-line bg-background px-3 py-2 text-foreground " +
    "placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-brand/50";

export default function RequestForm() {
    const [kind, setKind] = useState<RequestKind>("health");
    const [names, setNames] = useState("");
    const [senderName, setSenderName] = useState("");
    const [contact, setContact] = useState("");
    const [website, setWebsite] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [sent, setSent] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            await submitRequest({
                kind,
                names: names.split("\n"),
                senderName,
                contact,
                website,
            });
            setSent(true);
            setNames("");
        } catch (e) {
            const message = e instanceof Error ? e.message.trim() : "";
            const isNetworkError = /failed to fetch|networkerror|load failed/i.test(message);
            setError(
                isNetworkError
                    ? "Не удалось отправить. Проверьте соединение и попробуйте ещё раз."
                    : message || "Произошла ошибка. Попробуйте ещё раз."
            );
        } finally {
            setBusy(false);
        }
    }

    if (sent) {
        return (
            <div className="rounded-[12px] border border-line bg-surface p-8 text-center">
                <p className="font-serif text-2xl font-bold text-foreground mb-2">Записка принята</p>
                <p className="text-foreground-muted mb-6">Имена будут помянуты на богослужении.</p>
                <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="text-brand hover:underline"
                >
                    Подать ещё одну записку
                </button>
            </div>
        );
    }

    return (
        <form
            onSubmit={submit}
            className="rounded-[12px] border border-line bg-surface p-6 space-y-5"
        >
            <div role="group" aria-label="Тип записки" className="grid grid-cols-2 gap-2">
                {KINDS.map((item) => (
                    <button
                        key={item.value}
                        type="button"
                        aria-pressed={kind === item.value}
                        onClick={() => setKind(item.value)}
                        className={
                            "inline-flex min-h-[40px] items-center justify-center rounded-[8px] border px-4 py-2 font-medium transition-colors " +
                            (kind === item.value
                                ? "border-brand bg-brand text-on-accent"
                                : "border-line text-foreground hover:border-brand")
                        }
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            <div>
                <label htmlFor="request-names" className="block font-medium mb-1">
                    Имена
                </label>
                <textarea
                    id="request-names"
                    className={inputClass}
                    rows={6}
                    value={names}
                    onChange={(e) => setNames(e.target.value)}
                    placeholder={"Иоанн\nМария\nПётр"}
                    required
                />
                <p className="text-sm text-foreground-muted mt-1">
                    По одному имени в строке, в родительном падеже (кого?). Не более 30 имён.
                </p>
            </div>

            <div>
                <label htmlFor="request-sender" className="block font-medium mb-1">
                    Ваше имя <span className="text-foreground-muted font-normal">(необязательно)</span>
                </label>
                <input
                    id="request-sender"
                    className={inputClass}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    maxLength={100}
                />
            </div>

            <div>
                <label htmlFor="request-contact" className="block font-medium mb-1">
                    Телефон или почта <span className="text-foreground-muted font-normal">(необязательно)</span>
                </label>
                <input
                    id="request-contact"
                    className={inputClass}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    maxLength={100}
                />
            </div>

            {/* Ловушка для ботов: людям не видна и в фокус не попадает */}
            <div className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0" aria-hidden="true">
                <label htmlFor="request-website">Сайт</label>
                <input
                    id="request-website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                />
            </div>

            {error && (
                <div role="alert" className="rounded-[8px] border border-danger/40 bg-danger-soft px-3 py-2 text-danger">
                    {error}
                </div>
            )}

            <button
                type="submit"
                disabled={busy || !names.trim()}
                className="w-full rounded-[8px] bg-brand px-4 py-3 font-medium text-on-accent transition-opacity hover:opacity-90 disabled:opacity-50"
            >
                {busy ? "Отправляем…" : "Подать записку"}
            </button>
        </form>
    );
}
