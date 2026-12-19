"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

const themes = [
    { value: "light", label: "Светлая" },
    { value: "system", label: "Системная" },
    { value: "dark", label: "Тёмная" },
] as const;

export default function Footer() {
    const year = new Date().getFullYear();
    const [mounted, setMounted] = useState(false);
    const { theme, setTheme } = useTheme();

    useEffect(() => {
        setMounted(true);
    }, []);

    const navLinks = [
        { name: "О храме", link: "/about" },
        { name: "Расписание богослужений", link: "/schedule" },
        { name: "Новости", link: "/news" },
        { name: "Помочь храму", link: "/donate" },
    ];

    const contactItems = [
        { name: "Настоятель Храма o. Александр", phone: "+7 (926) 490-48-19", href: "tel:+79264904819" },
        { name: "Матушка Наталия", phone: "+7 (999) 904-04-03", href: "tel:+79999040403" },
    ];

    const socialItems = [
        { name: "ВКонтакте", href: "https://vk.com/hrampalkino", description: "Храм Преподобного Серафима Саровского" },
        { name: "ВКонтакте", href: "https://vk.ru/id871231747", description: "Церковь Николая Чудотворца на Дору" },
    ];

    return (
        <footer className="border-t border-line bg-background">
            <div className="mx-auto max-w-[1200px] px-4 py-12 md:px-8">
                <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                        <h3 className="font-serif text-[1.25rem] font-semibold text-foreground">ХРАМ ПРЕПОДОБНОГО СЕРАФИМА САРОВСКОГО</h3>
                        <p className="mt-2 font-sans text-sm text-foreground-muted">Храм Преподобного Серафима Саровского в селе Палкино</p>
                    </div>

                    <nav aria-label="Разделы сайта">
                        <h4 className="mb-4 font-sans text-lg font-semibold text-foreground">Разделы сайта</h4>
                        <ul className="space-y-3">
                            {navLinks.map((link) => (
                                <li key={link.link}>
                                    <Link href={link.link} className="inline-flex min-h-[40px] items-center py-2 font-sans text-sm text-foreground-muted transition-colors hover:text-foreground">
                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div>
                        <h4 className="mb-4 font-sans text-lg font-semibold text-foreground">Контакты</h4>
                        <ul className="space-y-4">
                            {contactItems.map((item) => (
                                <li key={item.href} className="flex items-start gap-3">
                                    <div>
                                        <div className="font-sans text-sm font-medium text-foreground">{item.name}</div>
                                        <a href={item.href} className="inline-flex min-h-[40px] items-center py-2 font-sans text-sm text-foreground-muted transition-colors hover:text-foreground">
                                            {item.phone}
                                        </a>
                                    </div>
                                </li>
                            ))}
                            <li className="font-sans text-sm text-foreground-muted">Адрес: Село Палкино, Антроповский район</li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="mb-4 font-sans text-lg font-semibold text-foreground">Соцсети</h4>
                        <ul className="space-y-4">
                            {socialItems.map((item) => (
                                <li key={item.href}>
                                    <a href={item.href} target="_blank" rel="noopener noreferrer" className="flex min-h-[40px] items-center gap-3 py-2">
                                        <Image src="/vk_logo.svg" alt="Логотип ВКонтакте" width={24} height={24} className="h-6 w-6" />
                                        <span className="font-sans text-sm font-medium text-foreground">{item.name}</span>
                                    </a>
                                    <p className="mt-1 font-sans text-sm text-foreground-muted">{item.description}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="mt-10 flex flex-col items-start gap-4 border-t border-line pt-6 font-sans text-sm text-foreground-muted sm:flex-row sm:items-center sm:justify-between">
                    <p>© {year} Храм Преподобного Серафима Саровского</p>
                    <div
                        role="group"
                        aria-label="Цветовая тема сайта"
                        className="inline-flex items-center bg-surface-muted border border-line rounded-full p-1"
                    >
                        {themes.map((item) => {
                            const active = mounted && theme === item.value;
                            return (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => setTheme(item.value)}
                                    aria-pressed={active}
                                    className={`inline-flex min-h-[40px] items-center justify-center rounded-full px-3 text-xs font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 ${
                                        active
                                            ? "bg-brand text-on-accent"
                                            : "text-foreground-muted hover:text-foreground"
                                    }`}
                                >
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </footer>
    );
}
