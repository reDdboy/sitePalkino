import type { Metadata } from "next";
import { getSchedule } from "../lib/api";
import ScheduleView from "./ScheduleView";

import { pageMetadata } from "../lib/seo";

export const metadata: Metadata = pageMetadata({
    title: "Расписание — Храм Преподобного Серафима Саровского",
    description:
        "Расписание богослужений храма Преподобного Серафима Саровского в селе Палкино: литургии, вечерние и утренние службы.",
    path: "/schedule",
});

export default async function Schedule() {
    const entries = await getSchedule();

    return (
        <main className="bg-background font-sans pt-8 md:pt-12 pb-24">
            <div className="max-w-[1200px] mx-auto px-4 md:px-8">
                <header className="mb-8">
                    <p className="font-sans text-xs uppercase tracking-[0.12em] text-foreground-muted">
                        Расписание
                    </p>
                    <h1 className="mt-3 font-serif text-[clamp(2rem,4.5vw,3.25rem)] font-semibold text-foreground">
                        Расписание богослужений
                    </h1>
                </header>

                <ScheduleView entries={entries} />
            </div>
        </main>
    );
}
