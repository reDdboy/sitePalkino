import type { Metadata } from 'next';
import { SITE } from './site';

type PageSeo = {
    title: string;
    description: string;
    /** Путь маршрута, '' для главной */
    path?: string;
    image?: string;
};

/** Базовый набор metadata страницы: title, description, canonical и Open Graph. */
export function pageMetadata({
    title,
    description,
    path = '',
    image = '/hram.jpg',
}: PageSeo): Metadata {
    const url = `${SITE}${path}`;

    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: {
            title,
            description,
            url,
            siteName: 'Храм Преподобного Серафима Саровского',
            images: [{ url: image }],
            type: 'website',
            locale: 'ru_RU',
        },
    };
}
