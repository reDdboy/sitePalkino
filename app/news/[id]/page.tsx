import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNewsDate, getNewsById, mediaUrl } from "../../lib/api";

type Props = {
    params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const item = await getNewsById(id);

    if (!item) return { title: "Новость не найдена" };

    return {
        title: `${item.title} — Храм Преподобного Серафима Саровского`,
        description: item.excerpt || undefined,
    };
}

export default async function NewsItemPage({ params }: Props) {
    const { id } = await params;
    const item = await getNewsById(id);

    if (!item) notFound();

    const cover = mediaUrl(item.featuredImage);
    const paragraphs = item.content.split(/\n{2,}/).filter((p) => p.trim());

    return (
        <article className="container mx-auto px-4 py-12 max-w-3xl">
            <Link href="/news" className="text-sm text-church-brown hover:underline">
                ← Все новости
            </Link>

            <time dateTime={item.date} className="block mt-6 text-sm text-church-brown">
                {formatNewsDate(item.date)}
            </time>

            <h1 className="font-serif text-3xl md:text-4xl font-bold text-foreground mt-2 mb-8">
                {item.title}
            </h1>

            {cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={cover}
                    alt={item.title}
                    className="w-full rounded-[12px] border border-church-gold/20 mb-8"
                />
            )}

            <div className="space-y-4 text-foreground/90 leading-relaxed">
                {paragraphs.length === 0 && item.excerpt && <p>{item.excerpt}</p>}
                {paragraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line">
                        {paragraph}
                    </p>
                ))}
            </div>

            {item.images.length > 0 && (
                <div className="grid grid-cols-2 gap-4 mt-10">
                    {item.images.map((image) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            key={image.src}
                            src={mediaUrl(image.src) ?? ""}
                            alt={image.alt || item.title}
                            className="w-full h-full object-cover rounded-[12px] border border-church-gold/20"
                        />
                    ))}
                </div>
            )}
        </article>
    );
}
