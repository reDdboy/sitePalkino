import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Card from "./ui/Card";
import { formatNewsDate, type ApiNews } from "../lib/api";

type NewsCardProps = {
    items: ApiNews[];
    limit?: number;
    showLink?: boolean;
};

export default function NewsCard({ items, limit, showLink = false }: NewsCardProps) {
    const newsToShow = limit ? items.slice(0, limit) : items;

    return (
        <Card className="flex h-full flex-col">
            <div className="mb-4">
                <h3 className="font-serif text-[1.5rem] font-semibold text-foreground">
                    Новости
                </h3>
            </div>

            {newsToShow.length === 0 ? (
                <p className="font-sans text-sm text-foreground-muted">Новостей пока нет.</p>
            ) : (
                <ul>
                    {newsToShow.map((item) => (
                        <li key={item.id} className="border-b border-line py-4 last:border-0">
                            <div className="font-sans text-xs uppercase tracking-[0.08em] text-foreground-muted">
                                {formatNewsDate(item.date)}
                            </div>
                            <Link
                                href={`/news/${item.id}`}
                                className="mt-1 block font-sans text-base font-semibold text-foreground transition-colors hover:text-brand"
                            >
                                {item.title}
                            </Link>
                            <p className="mt-2 font-sans text-sm text-foreground-muted">
                                {item.excerpt}
                            </p>
                        </li>
                    ))}
                </ul>
            )}

            {showLink && (
                <Link
                    href="/news"
                    className="mt-auto inline-flex items-center gap-1 self-start pt-4 font-inter font-semibold text-brand hover:underline"
                >
                    Все новости
                    <ArrowUpRight className="h-4 w-4" />
                </Link>
            )}
        </Card>
    );
}
