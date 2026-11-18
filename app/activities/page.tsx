import type { Metadata } from "next";
import { getPage, mediaUrl } from "../lib/api";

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
        <div className="container mx-auto px-4 py-12">
            <div className="mx-auto max-w-4xl">
                <h1 className="mb-8 text-center font-serif text-3xl font-bold text-foreground sm:text-4xl">
                    {page?.title || "Деятельность"}
                </h1>

                {image && (
                    <div className="mb-8 overflow-hidden rounded-[12px] border border-church-gold/20">
                        <img
                            src={image}
                            alt={page?.title || "Деятельность прихода"}
                            className="h-auto max-h-[520px] w-full object-cover"
                        />
                    </div>
                )}

                {paragraphs.length > 0 ? (
                    <div className="space-y-5">
                        {paragraphs.map((paragraph, index) => (
                            <p
                                key={index}
                                className="whitespace-pre-line text-base leading-relaxed text-foreground/80 sm:text-lg"
                            >
                                {paragraph}
                            </p>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-foreground/70">
                        Информация о деятельности прихода скоро появится.
                    </p>
                )}
            </div>
        </div>
    );
}
