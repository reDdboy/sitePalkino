"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import Card from "./ui/Card"
import type { ApiScheduleDay } from "../lib/api"

type ScheduleCardProps = {
    entries: ApiScheduleDay[];
    limit?: number;
    showLink?: boolean;
};

function formatDate(dateString: string) {
    const [year, month, day] = dateString.split("-").map(Number);

    return new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "long",
    }).format(new Date(year, month - 1, day));
}

function getTodayDate() {
    const now = new Date();

    return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
    ].join("-");
}

export default function ScheduleCard({ entries, limit, showLink = false }: ScheduleCardProps) {
    const [today, setToday] = useState(getTodayDate);

    useEffect(() => {
        setToday(getTodayDate());
    }, []);

    const grouped = new Map<string, ApiScheduleDay>();

    for (const item of entries) {
        if (item.isoDate < today) continue;

        const existing = grouped.get(item.isoDate);

        if (existing) {
            existing.services.push(...item.services);
            if (item.saints?.trim()) existing.saints = item.saints;
            if (item.note?.trim()) existing.note = item.note;
        } else {
            grouped.set(item.isoDate, {
                ...item,
                services: [...item.services],
            });
        }
    }

    const upcoming = [...grouped.values()]
        .sort((a, b) => a.isoDate.localeCompare(b.isoDate))
        .slice(0, limit);

    return (
        <Card className="flex h-full flex-col">
            <div className="mb-6">
                <h3 className="font-serif text-[1.5rem] font-semibold text-foreground">
                    Ближайшие богослужения
                </h3>
            </div>

            {upcoming.length === 0 ? (
                <p className="font-sans text-sm text-foreground-muted">
                    Ближайшее расписание пока не опубликовано. Пожалуйста, уточните информацию по телефону храма.
                </p>
            ) : (
                <ul className="divide-y divide-line">
                    {upcoming.map((entry) => (
                        <li key={entry.id} className="py-4 first:pt-0">
                            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <h4 className="font-serif text-2xl font-bold text-foreground">{entry.day}</h4>
                                <time dateTime={entry.isoDate} className="font-sans text-sm capitalize text-foreground-muted">
                                    {formatDate(entry.isoDate)}
                                </time>
                            </div>

                            {entry.saints && (
                                <p className="mb-3 font-sans text-sm italic text-foreground-muted">
                                    {entry.saints}
                                </p>
                            )}

                            {entry.note && (
                                <p className="mb-3 rounded-xl bg-surface-muted p-3 font-sans text-sm text-foreground">
                                    {entry.note}
                                </p>
                            )}

                            {entry.services.length > 0 ? (
                                <ul className="space-y-3">
                                    {entry.services.map((service) => (
                                        <li
                                            key={service.time}
                                            className="flex flex-col gap-1 sm:flex-row sm:gap-4"
                                        >
                                            <time className="shrink-0 font-sans text-base font-semibold tabular-nums text-brand">
                                                {service.time}
                                            </time>
                                            <span className="font-sans text-sm text-foreground">
                                                {service.description}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="font-sans text-sm text-foreground-muted">
                                    Время богослужений не указано.
                                </p>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {showLink && (
                <Link
                    href="/schedule"
                    className="mt-auto inline-flex items-center gap-1 self-start pt-4 font-inter font-semibold text-brand hover:underline"
                >
                    Полное расписание
                    <ArrowUpRight className="w-4 h-4" />
                </Link>
            )}
        </Card>
    )
}
