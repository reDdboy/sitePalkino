import Link from "next/link";
import Container from "../components/ui/Container";
import PageHeader from "../components/PageHeader";

import { pageMetadata } from "../lib/seo";

export const metadata = pageMetadata({
    title: "Таинства и требы — Храм Преподобного Серафима Саровского",
    description:
        "Таинства, совершаемые в храме преподобного Серафима Саровского в селе Палкино, и порядок их совершения.",
    path: "/sacraments",
});

const sacraments = [
    {
        name: "Крещение",
        text: "Таинство вхождения человека в Церковь. Совершается над взрослыми и детьми; о подготовке и записи лучше договориться с настоятелем заранее.",
    },
    {
        name: "Исповедь",
        text: "Таинство покаяния, в котором верующий примиряется с Богом и Церковью. Совершается перед Причастием и по необходимости в любое время.",
    },
    {
        name: "Причастие",
        text: "Центральное таинство Церкви — принятие Тела и Крови Христовых. К нему готовятся постом, молитвой и исповедью.",
    },
    {
        name: "Венчание",
        text: "Таинство брака, в котором супруги получают благословение на совместную жизнь. О дате и подготовке нужно договориться заранее.",
    },
    {
        name: "Соборование",
        text: "Таинство елеосвящения, совершаемое над болящими для исцеления души и тела. Проводится во время постов и по просьбе болящих.",
    },
];

export default function SacramentsPage() {
    return (
        <main className="bg-background font-sans pt-8 md:pt-12 pb-24">
            <Container>
                <PageHeader
                    kicker="О храме"
                    title="Таинства и требы"
                    lede="Таинства, совершаемые в храме преподобного Серафима Саровского"
                />

                <div className="mx-auto max-w-4xl">
                    <div className="grid gap-4 md:grid-cols-2">
                        {sacraments.map((item) => (
                            <article
                                key={item.name}
                                className="rounded-2xl border border-line bg-surface p-6"
                            >
                                <h2 className="font-serif text-2xl font-semibold text-foreground">
                                    {item.name}
                                </h2>
                                <p className="mt-2 text-foreground leading-relaxed">{item.text}</p>
                            </article>
                        ))}
                    </div>

                    <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
                        <p className="text-foreground leading-relaxed">
                            О времени совершения таинств и треб, а также о необходимой подготовке
                            можно узнать по телефону храма или в разделе{" "}
                            <Link href="/contacts" className="text-brand hover:underline">
                                «Контакты»
                            </Link>
                            . Подробное описание порядка совершения таинств скоро будет дополнено.
                        </p>
                    </div>
                </div>
            </Container>
        </main>
    );
}
