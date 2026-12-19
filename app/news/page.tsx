import { getNews } from "../lib/api";
import { pageMetadata } from "../lib/seo";
import Container from "../components/ui/Container";
import NewsCard from "../components/NewsCard";

export const metadata = pageMetadata({
    title: "Новости — Храм Преподобного Серафима Саровского",
    description:
        "Новости храма Преподобного Серафима Саровского в селе Палкино: богослужения, праздники, события прихода и приходская жизнь.",
    path: "/news",
});

export default async function NewsPage() {
    const news = await getNews();

    return (
        <main className="bg-background font-sans pt-8 md:pt-12 pb-24">
            <Container>
                <header className="mb-8">
                    <p className="font-sans text-xs uppercase tracking-[0.12em] text-foreground-muted">
                        Храм Преподобного Серафима Саровского
                    </p>
                    <h1 className="mt-3 font-serif text-[clamp(2rem,4.5vw,3.25rem)] font-semibold text-foreground">
                        Новости
                    </h1>
                </header>
                <NewsCard items={news} />
            </Container>
        </main>
    )
}
