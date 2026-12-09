import Link from "next/link";

export default function NotFound() {
    return (
        <div className="container mx-auto px-4 pt-8 md:pt-12 pb-24 text-center">
            <h1 className="font-serif text-4xl font-bold text-foreground mb-4">
                Страница не найдена
            </h1>
            <p className="text-foreground-muted mb-8">
                Возможно, ссылка устарела или страница была удалена.
            </p>
            <Link href="/" className="text-brand hover:underline">
                ← На главную
            </Link>
        </div>
    );
}
