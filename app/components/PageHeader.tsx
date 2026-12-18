type PageHeaderProps = {
    kicker?: string;
    title: string;
    lede?: string;
};

export default function PageHeader({ kicker, title, lede }: PageHeaderProps) {
    return (
        <header className="mb-8">
            {kicker ? (
                <p className="font-sans text-xs uppercase tracking-[0.12em] text-foreground-muted">
                    {kicker}
                </p>
            ) : null}
            <h1 className="mt-3 font-serif text-[clamp(2rem,4.5vw,3.25rem)] font-semibold text-foreground">
                {title}
            </h1>
            {lede ? (
                <p className="mt-4 max-w-2xl font-sans text-lg text-foreground-muted">{lede}</p>
            ) : null}
        </header>
    );
}
