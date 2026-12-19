import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LightboxGallery, { LightboxImageButton } from "../../components/LightboxGallery";
import { formatNewsDate, getNewsById, mediaUrl } from "../../lib/api";
import { pageMetadata } from "../../lib/seo";

type Props = {
    params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const item = await getNewsById(id);

    if (!item) return { title: "Новость не найдена" };

    return pageMetadata({
        title: `${item.title} — Храм Преподобного Серафима Саровского`,
        description:
            item.excerpt ||
            "Новость храма Преподобного Серафима Саровского в селе Палкино.",
        path: `/news/${id}`,
        image: mediaUrl(item.featuredImage) ?? "/hram.jpg",
    });
}

export default async function NewsItemPage({ params }: Props) {
    const { id } = await params;
    const item = await getNewsById(id);

    if (!item) notFound();

    const cover = mediaUrl(item.featuredImage);
    const gallery = item.images.map((image) => ({
        src: mediaUrl(image.src) ?? "",
        alt: image.alt || "Фото новости",
    }));
    // Обложка первой, галерея следом — один общий лайтбокс
    const slides = [...(cover ? [{ src: cover, alt: item.title }] : []), ...gallery];
    const paragraphs = item.content.split(/\n{2,}/).filter((p) => p.trim());

    return (
        <article className="container mx-auto px-4 pt-8 md:pt-12 pb-16 max-w-3xl">
            <Link href="/news" className="text-sm text-brand hover:underline">
                ← Все новости
            </Link>

            <time dateTime={item.date} className="block mt-6 text-sm text-brand">
                {formatNewsDate(item.date)}
            </time>

            <h1 className="font-serif text-3xl md:text-4xl font-bold text-foreground mt-2 mb-8">
                {item.title}
            </h1>

            {cover && (
                <LightboxImageButton
                    images={slides}
                    label={`Открыть обложку: ${item.title}`}
                    className="mb-8"
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={cover}
                        alt={item.title}
                        loading="eager"
                        decoding="async"
                        className="w-full rounded-xl border border-line"
                    />
                </LightboxImageButton>
            )}

            <div className="space-y-4 text-foreground leading-relaxed">
                {paragraphs.length === 0 && item.excerpt && <p>{item.excerpt}</p>}
                {paragraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line">
                        {paragraph}
                    </p>
                ))}
            </div>

            {gallery.length > 0 && (
                <LightboxGallery
                    className="grid grid-cols-2 gap-4 mt-10"
                    images={gallery}
                    slides={slides}
                    offset={cover ? 1 : 0}
                />
            )}
        </article>
    );
}
