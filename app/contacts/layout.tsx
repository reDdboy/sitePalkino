import type { Metadata } from 'next';
import { pageMetadata } from '../lib/seo';

export const metadata: Metadata = pageMetadata({
    title: 'Контакты — Храм Преподобного Серафима Саровского',
    description:
        'Адреса, телефоны, часы работы и карта проезда к храмам Преподобного Серафима Саровского и святителя Николая Чудотворца в селе Палкино.',
    path: '/contacts',
});

export default function ContactsLayout({ children }: { children: React.ReactNode }) {
    return children;
}
