import type { MetadataRoute } from 'next';
import { getNews } from './lib/api';
import { SITE } from './lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const now = new Date();

    const pages: MetadataRoute.Sitemap = [
        { url: SITE, lastModified: now, changeFrequency: 'daily', priority: 1 },
        { url: `${SITE}/news`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
        { url: `${SITE}/schedule`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
        { url: `${SITE}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
        { url: `${SITE}/history`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
        { url: `${SITE}/clergy`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
        { url: `${SITE}/activities`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
        { url: `${SITE}/sacraments`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
        { url: `${SITE}/contacts`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
        { url: `${SITE}/donate`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
        { url: `${SITE}/requests`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    ];

    const news = await getNews();
    const newsItems: MetadataRoute.Sitemap = news.map((item) => ({
        url: `${SITE}/news/${item.id}`,
        lastModified: new Date(item.date),
        changeFrequency: 'weekly',
        priority: 0.6,
    }));

    return [...pages, ...newsItems];
}
