"use client";

import { FormEvent, useState } from "react";
import { submitRequest, type RequestKind } from "../lib/api";

const KINDS: { value: RequestKind; label: string }[] = [
    { value: "health", label: "О здравии" },
    { value: "repose", label: "За упокой" },
];

const inputClass =
    "w-full rounded-[8px] border border-church-gold/30 bg-background px-3 py-2 text-foreground " +
    "placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-church-gold/50";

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
            setError(e instanceof Error ? e.message : "Не удалось отправить записку");
        } finally {
            setBusy(false);
        }
    }

    if (sent) {
        return (
            <div className="rounded-[12px] border border-church-gold/30 bg-church-gold/5 p-8 text-center">
                <p className="font-serif text-2xl font-bold text-foreground mb-2">Записка принята</p>
                <p className="text-foreground/70 mb-6">Имена будут помянуты на богослужении.</p>
                <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="text-church-brown hover:underline"
                >
                    Подать ещё одну записку
                </button>
            </div>
        );
    }

    return (
        <form
            onSubmit={submit}
            className="rounded-[12px] border border-church-gold/20 bg-church-gold/5 p-6 space-y-5"
        >
            <div role="group" aria-label="Тип записки" className="grid grid-cols-2 gap-2">
                {KINDS.map((item) => (
                    <button
                        key={item.value}
                        type="button"
                        aria-pressed={kind === item.value}
                        onClick={() => setKind(item.value)}
                        className={
                            "rounded-[8px] border px-4 py-2 font-medium transition-colors " +
                            (kind === item.value
                                ? "border-church-brown bg-church-brown text-church-light"
                                : "border-church-gold/30 text-foreground hover:border-church-brown")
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
                <p className="text-sm text-foreground/60 mt-1">
                    По одному имени в строке, в родительном падеже (кого?). Не более 30 имён.
                </p>
            </div>

            <div>
                <label htmlFor="request-sender" className="block font-medium mb-1">
                    Ваше имя <span className="text-foreground/50 font-normal">(необязательно)</span>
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
                    Телефон или почта <span className="text-foreground/50 font-normal">(необязательно)</span>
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
            <div className="absolute -left-[9999px]" aria-hidden="true">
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
                <div role="alert" className="rounded-[8px] border border-church-red/40 bg-church-red/10 px-3 py-2 text-church-red">
                    {error}
                </div>
            )}

            <button
                type="submit"
                disabled={busy || !names.trim()}
                className="w-full rounded-[8px] bg-church-brown px-4 py-3 font-medium text-church-light transition-opacity hover:opacity-90 disabled:opacity-50"
            >
                {busy ? "Отправляем…" : "Подать записку"}
            </button>
        </form>
    );
}
