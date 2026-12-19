import Image from "next/image";
import Link from "next/link";
import { getNews, getSchedule } from "./lib/api";
import { pageMetadata } from "./lib/seo";
import Container from "./components/ui/Container";
import Hero from "./components/Hero";
import NewsCard from "./components/NewsCard";
import ScheduleCard from "./components/ScheduleCard";
import Widget from "./components/Widget/Widget";
import { ArrowUpRight } from "lucide-react";

export const metadata = pageMetadata({
    title: "Храм Преподобного Серафима Саровского в селе Палкино",
    description:
        "Официальный сайт храма Преподобного Серафима Саровского в селе Палкино: расписание богослужений, новости, жизнь прихода и помощь храму.",
});

export default async function Home() {
    const [news, schedule] = await Promise.all([getNews(), getSchedule()]);

    return (
        <>
            <Hero />

            <section className="py-24 bg-surface">
                <div className="max-w-[1200px] mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    <div>
                        <h2 className="font-cormorant text-3xl md:text-4xl font-semibold mb-6">О храме</h2>
                        <p className="font-inter text-foreground leading-relaxed max-w-prose">
                            Храм Преподобного Серафима Саровского в селе Палкино Антроповского района РО «Галичская Епархия РПЦ (МП)».
                        </p>
                        <Link href="/about" className="mt-4 inline-flex items-center gap-1 font-inter font-semibold text-brand hover:underline">
                            Подробнее о храме
                            <ArrowUpRight className="w-4 h-4" />
                        </Link>
                    </div>
                    <div className="relative w-full aspect-[4/3] overflow-hidden rounded-2xl border border-line shadow-sm">
                        <Image
                            src="/hram.webp"
                            alt="Храм Преподобного Серафима Саровского"
                            fill
                            priority
                            className="object-cover object-center"
                        />
                    </div>
                </div>
            </section>

            <section className="py-16 md:py-24">
                <Container>
                    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_420px]">
                        <div className="grid gap-10">
                            <ScheduleCard entries={schedule} showLink />
                            <NewsCard items={news} showLink />
                        </div>
                        <div className="lg:sticky lg:top-24">
                            <div className="bg-surface border border-line rounded-2xl p-4">
                                <div className="border border-line rounded-2xl overflow-hidden">
                                    <Widget />
                                </div>
                            </div>
                        </div>
                    </div>
                </Container>
            </section>
        </>
    );
}
