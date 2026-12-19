"use client";

import { useMemo, useState } from "react";
import { Calendar } from "@heroui/react";
import { I18nProvider } from "react-aria-components";
import { parseDate, today, getLocalTimeZone } from "@internationalized/date";
import type { ApiScheduleDay } from "../lib/api";

type ViewMode = "list" | "calendar";

function pad(value: number) {
    return String(value).padStart(2, "0");
}

function toIso(year: number, monthIndex: number, day: number) {
    return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function formatHeading(dateString: string) {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    const dayMonth = new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "long",
    }).format(date);
    const weekday = new Intl.DateTimeFormat("ru-RU", { weekday: "long" }).format(date);
    return `${dayMonth}, ${weekday}`;
}

const focusRing =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6f4328] focus-visible:outline-offset-2";

export default function ScheduleView({ entries }: { entries: ApiScheduleDay[] }) {
    const [view, setView] = useState<ViewMode>("list");

    const now = new Date();
    const todayIso = toIso(now.getFullYear(), now.getMonth(), now.getDate());
    const [selectedDate, setSelectedDate] = useState<string | null>(null);

    const eventDates = useMemo(
        () => new Set(entries.map((entry) => entry.isoDate)),
        [entries]
    );

    const sorted = useMemo(
        () => [...entries].sort((a, b) => a.isoDate.localeCompare(b.isoDate)),
        [entries]
    );

    const nearest =
        sorted.find((entry) => entry.isoDate >= todayIso) ?? sorted[sorted.length - 1];

    const activeDate = selectedDate ?? todayIso;
    const activeEntry = entries.find((entry) => entry.isoDate === activeDate);

    const segmentClass = `inline-flex min-h-[40px] items-center justify-center px-6 py-2 rounded-full text-sm font-semibold transition-colors ${focusRing}`;
    const activeSegment = "bg-brand text-on-accent";
    const inactiveSegment = "text-foreground-muted hover:text-foreground";

    return (
        <div>
            <div className="flex justify-center">
                <div className="inline-flex bg-surface-muted rounded-full p-1 mb-8">
                    <button
                        type="button"
                        onClick={() => setView("list")}
                        aria-pressed={view === "list"}
                        className={`${segmentClass} ${view === "list" ? activeSegment : inactiveSegment}`}
                    >
                        Список
                    </button>
                    <button
                        type="button"
                        onClick={() => setView("calendar")}
                        aria-pressed={view === "calendar"}
                        className={`${segmentClass} ${view === "calendar" ? activeSegment : inactiveSegment}`}
                    >
                        Календарь
                    </button>
                </div>
            </div>

            {view === "list" ? (
                <div className="max-w-2xl mx-auto rounded-2xl border border-line bg-surface p-6 md:p-8">
                    {!nearest ? (
                        <p className="text-sm text-foreground-muted">
                            Ближайшее расписание пока не опубликовано
                        </p>
                    ) : (
                        <>
                            <div className="flex items-baseline gap-3">
                                <h3 className="font-cormorant text-2xl font-bold text-brand">
                                    {nearest.day}
                                </h3>
                                <time
                                    dateTime={nearest.isoDate}
                                    className="font-sans text-sm text-foreground-muted"
                                >
                                    {nearest.date}
                                </time>
                            </div>
                            {nearest.saints && (
                                <p className="mt-2 font-sans text-sm italic text-foreground-muted">
                                    {nearest.saints}
                                </p>
                            )}
                            {nearest.services.length > 0 ? (
                                nearest.services.map((service, index) => (
                                    <div
                                        key={`${nearest.isoDate}-${index}`}
                                        className="mt-3 flex flex-col gap-1 border-t border-line/60 pt-3 first:mt-0 first:border-0 first:pt-0 sm:flex-row sm:gap-4"
                                    >
                                        <time className="shrink-0 font-sans text-sm font-semibold tabular-nums text-brand">
                                            {service.time}
                                        </time>
                                        <span className="text-foreground">{service.description}</span>
                                    </div>
                                ))
                            ) : (
                                <p className="mt-3 font-sans text-sm text-foreground-muted">
                                    Время богослужений не указано.
                                </p>
                            )}
                        </>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 items-start">
                    <div className="bg-surface border border-line rounded-2xl p-2 sm:p-4 md:p-6 w-full max-w-lg mx-auto lg:mx-0">
                        <I18nProvider locale="ru-RU">
                            <Calendar
                                aria-label="Расписание богослужений"
                                className="w-full"
                                style={{ width: '100%', maxWidth: '300px', marginInline: 'auto' }}
                                value={selectedDate ? parseDate(selectedDate) : null}
                                onChange={(date) => setSelectedDate(date ? date.toString() : null)}
                            >
                                <Calendar.Header className="flex justify-between items-center mb-4 text-foreground font-cormorant text-xl">
                                    <Calendar.NavButton
                                        slot="previous"
                                        className={`p-2 w-10 h-10 text-foreground-muted hover:bg-accent-soft hover:text-foreground rounded-lg transition-colors ${focusRing}`}
                                    />
                                    <Calendar.Heading className="capitalize text-center text-2xl" />
                                    <Calendar.NavButton
                                        slot="next"
                                        className={`p-2 w-10 h-10 text-foreground-muted hover:bg-accent-soft hover:text-foreground rounded-lg transition-colors ${focusRing}`}
                                    />
                                </Calendar.Header>
                                <Calendar.Grid className="w-full gap-0.5">
                                    <Calendar.GridHeader>
                                        {(day) => (
                                            <Calendar.HeaderCell className="pb-2 text-center text-xs font-normal uppercase text-foreground-muted">
                                                {day}
                                            </Calendar.HeaderCell>
                                        )}
                                    </Calendar.GridHeader>
                                    <Calendar.GridBody className="w-full">
                                        {(date) => {
                                            const isToday = date.compare(today(getLocalTimeZone())) === 0;
                                            return (
                                                <Calendar.Cell
                                                    date={date}
                                                    className={({ isSelected, isOutsideMonth }) =>
                                                        `relative m-0 mx-auto flex h-9 w-9 min-w-[36px] scale-100 items-center justify-center rounded-lg border text-sm outline-none ring-0 shadow-none transition-colors cursor-pointer data-[hovered]:scale-100 data-[pressed]:scale-100 data-[focused]:outline-none data-[focused]:ring-0 data-[focus-visible]:outline data-[focus-visible]:outline-2 data-[focus-visible]:outline-[#6f4328] data-[focus-visible]:outline-offset-2 ${isOutsideMonth
                                                            ? "invisible border-transparent"
                                                            : isSelected
                                                                ? "border-transparent bg-accent-soft font-bold text-brand"
                                                                : isToday
                                                                    ? "border-accent bg-transparent font-semibold text-brand hover:bg-accent-soft"
                                                                    : "border-transparent bg-transparent text-foreground hover:bg-accent-soft"
                                                        }`
                                                    }
                                                >
                                                    {({ formattedDate }) => (
                                                        <>
                                                            <span className="leading-none">{formattedDate}</span>
                                                            {eventDates.has(date.toString()) && (
                                                                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-accent" />
                                                            )}
                                                        </>
                                                    )}
                                                </Calendar.Cell>
                                            );
                                        }}
                                    </Calendar.GridBody>
                                </Calendar.Grid>
                            </Calendar>
                        </I18nProvider>
                    </div>

                    <div className="bg-surface border border-line rounded-2xl p-4 md:p-6 w-full max-w-md mx-auto lg:mx-0">
                        <h3 className="font-cormorant text-xl font-semibold text-foreground mb-4">
                            {formatHeading(activeDate)}
                        </h3>
                        {activeEntry && activeEntry.services.length > 0 ? (
                            <div>
                                {activeEntry.services.map((service, index) => (
                                    <div
                                        key={`${activeEntry.isoDate}-${index}`}
                                        className="flex gap-4 py-3 border-b border-line last:border-0"
                                    >
                                        <time className="tabular-nums font-semibold text-brand w-16 shrink-0">
                                            {service.time}
                                        </time>
                                        <span className="text-foreground">{service.description}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-foreground-muted text-sm">
                                На этот день расписание не опубликовано
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
