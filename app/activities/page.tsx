import type { Metadata } from "next";
import FallbackImage from "../components/FallbackImage";
import { LightboxImageButton } from "../components/LightboxGallery";
import { getPage, mediaUrl } from "../lib/api";
import { pageMetadata } from "../lib/seo";
import Container from "../components/ui/Container";

export const metadata: Metadata = pageMetadata({
    title: "Деятельность — Храм Преподобного Серафима Саровского",
    description:
        "Деятельность прихода храма Преподобного Серафима Саровского в селе Палкино: воскресная школа, просветительская и социальная жизнь общины.",
    path: "/activities",
});

type ActivityBlock = {
    id?: string;
    title: string;
    text: string;
    image?: string;
};

function isBlocksDocument(content: string): boolean {
    try {
        const data: unknown = JSON.parse(content);
        return Boolean(data) && typeof data === 'object' && Array.isArray((data as { blocks?: unknown[] }).blocks);
    } catch {
        return false;
    }
}

function parseBlocks(content: string): ActivityBlock[] {
    const trimmed = content.trim();
    if (!trimmed || !isBlocksDocument(trimmed)) return [];
    const data = JSON.parse(trimmed) as { blocks: unknown[] };
    return data.blocks
        .filter((raw): raw is Record<string, unknown> => !!raw && typeof raw === 'object')
        .map((raw) => ({
            id: typeof raw.id === 'string' ? raw.id : '',
            title: typeof raw.title === 'string' ? raw.title : '',
            text: typeof raw.text === 'string' ? raw.text : '',
            image: typeof raw.image === 'string' ? raw.image : undefined
        }));
}

function ActivityBlockCard({ block, reverse }: { block: ActivityBlock; reverse: boolean }) {
    const imageUrl = block.image ? mediaUrl(block.image) : null;

    return (
        <article className="rounded-2xl border border-line bg-surface p-6">
            <div className={reverse ? "flex flex-col md:flex-row-reverse" : "flex flex-col md:flex-row"}>
                {imageUrl ? (
                    <LightboxImageButton
                        images={[{ src: imageUrl, alt: block.title || "Блок деятельности" }]}
                        label={`Открыть фото: ${block.title || "блок деятельности"}`}
                        className="w-full md:w-1/2"
                    >
                        <div className="relative w-full aspect-[4/3] overflow-hidden rounded-2xl border border-line">
                            <FallbackImage
                                src={imageUrl}
                                alt={block.title || "Блок деятельности"}
                                fill
                                unoptimized
                                className="object-cover"
                            />
                        </div>
                    </LightboxImageButton>
                ) : null}
                <div className="flex-1 min-w-0">
                    {block.title ? (
                        <h2 className="text-2xl font-serif font-semibold text-foreground">{block.title}</h2>
                    ) : null}
                    <p className="mt-2 text-foreground leading-relaxed whitespace-pre-line">{block.text}</p>
                </div>
            </div>
        </article>
    );
}

export default async function Activities() {
    const page = await getPage("activities");
    const rawContent = page?.content ?? "";
    const image = mediaUrl(page?.image);
    // API отдаёт готовый массив блоков; parseBlocks — запасной путь для старых данных
    const blocks = page?.blocks?.length ? page.blocks : parseBlocks(rawContent);
    // Абзацы — только если content до сих пор обычный текст, а не JSON с blocks
    const paragraphs = isBlocksDocument(rawContent)
        ? []
        : rawContent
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
                            <FallbackImage src={image} alt={page?.title || "Деятельность прихода"} fill unoptimized className="object-cover" />
                        </div>
                    )}

                    {blocks.length > 0 ? (
                        <div className="flex flex-col gap-6">
                            {blocks.map((block, index) => (
                                <ActivityBlockCard key={block.id || index} block={block} reverse={index % 2 === 1} />
                            ))}
                        </div>
                    ) : paragraphs.length > 0 ? (
                        paragraphs.map((paragraph, index) => (
                            <p key={index} className="mb-4 text-foreground leading-relaxed">
                                {paragraph}
                            </p>
                        ))
                    ) : (
                        <p className="text-foreground-muted text-sm">Информация о деятельности скоро появится</p>
                    )}
                </div>
            </Container>
        </main>
    );
}
