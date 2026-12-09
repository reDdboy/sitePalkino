import type { Metadata } from "next";
import Image from "next/image";
import { getPage, mediaUrl } from "../lib/api";
import Container from "../components/ui/Container";

export const metadata: Metadata = {
    title: "Деятельность — Храм Преподобного Серафима Саровского",
    description: "Деятельность прихода храма Преподобного Серафима Саровского в селе Палкино.",
};

export default async function Activities() {
    const page = await getPage("activities");
    const image = mediaUrl(page?.image);
    const paragraphs = (page?.content ?? "")
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);

    return (
        <main className="bg-background font-sans pt-8 md:pt-12 pb-24">
            <Container>
                <header className="mb-8">
                    <p className="font-sans text-xs uppercase tracking-[0.12em] text-foreground-muted">Приход</p>
                    <h1 className="mt-3 font-serif text-[clamp(2rem,4.5vw,3.25rem)] font-semibold text-foreground">Деятельность</h1>
                    <p className="mt-4 max-w-2xl font-sans text-lg text-foreground-muted">Духовно-просветительская и социальная жизнь прихода</p>
                </header>

                <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-surface p-6 md:p-8">
                    {image && (
                        <div className="relative mb-8 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-line">
                            <Image src={image} alt={page?.title || "Деятельность прихода"} fill unoptimized className="object-cover" />
                        </div>
                    )}

                    {paragraphs.length > 0 ? (
                        paragraphs.map((paragraph, index) => (
                            <p key={index} className="mb-4 text-foreground leading-relaxed">
                                {paragraph}
                            </p>
                        ))
                    ) : (
                        <p className="text-foreground-muted text-sm">Информация о деятельности прихода скоро появится. Следите за обновлениями</p>
                    )}
                </div>
            </Container>
        </main>
    );
}
