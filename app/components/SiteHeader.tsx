"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown, Menu, X } from "lucide-react"

const navLinks = [
    { name: "Расписание", href: "/schedule" },
    { name: "Новости", href: "/news" },
    { name: "Требы", href: "/requests" },
    { name: "Деятельность", href: "/activities" },
    { name: "Помочь храму", href: "/donate" },
]

const aboutLinks = [
    { name: "Духовенство", href: "/clergy" },
    { name: "Таинства и требы", href: "/sacraments" },
    { name: "История прихода", href: "/history" },
    { name: "Контакты", href: "/contacts" },
]

const navLinkClass = (isActive: boolean) =>
    isActive
        ? "inline-flex items-center min-h-[44px] text-brand text-[15px] font-medium transition-colors"
        : "inline-flex items-center min-h-[44px] text-foreground-muted text-[15px] font-medium hover:text-foreground transition-colors"

export default function SiteHeader() {
    const pathname = usePathname()
    const [isAboutOpen, setIsAboutOpen] = useState(false)
    const [isMobileOpen, setIsMobileOpen] = useState(false)
    const headerRef = useRef<HTMLElement>(null)

    const isAboutActive = aboutLinks.some((link) => link.href === pathname)

    useEffect(() => {
        setIsAboutOpen(false)
        setIsMobileOpen(false)
    }, [pathname])

    useEffect(() => {
        if (!isAboutOpen && !isMobileOpen) return

        const handlePointerDown = (event: MouseEvent) => {
            if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
                setIsAboutOpen(false)
                setIsMobileOpen(false)
            }
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsAboutOpen(false)
                setIsMobileOpen(false)
            }
        }

        document.addEventListener("mousedown", handlePointerDown)
        document.addEventListener("keydown", handleKeyDown)
        return () => {
            document.removeEventListener("mousedown", handlePointerDown)
            document.removeEventListener("keydown", handleKeyDown)
        }
    }, [isAboutOpen, isMobileOpen])

    return (
        <header
            ref={headerRef}
            className="sticky top-0 z-50 w-full bg-background/80 border-b border-line backdrop-blur-md"
        >
            <div className="max-w-[1200px] mx-auto px-4 md:px-8 h-[72px] flex items-center justify-between gap-4">
                <Link
                    href="/"
                    onClick={() => setIsMobileOpen(false)}
                    className="inline-flex items-center min-h-[44px] text-foreground font-cormorant text-[15px] font-semibold leading-tight shrink-0"
                >
                    ХРАМ ПРЕПОДОБНОГО
                    <br />
                    СЕРАФИМА САРОВСКОГО
                </Link>

                <nav className="hidden lg:flex items-center gap-6">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={navLinkClass(pathname === link.href)}
                        >
                            {link.name}
                        </Link>
                    ))}

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setIsAboutOpen((value) => !value)}
                            aria-expanded={isAboutOpen}
                            aria-haspopup="true"
                            className={`inline-flex items-center gap-1 ${navLinkClass(isAboutActive)}`}
                        >
                            О Храме
                            <ChevronDown
                                size={16}
                                className={`transition-transform duration-200 ${isAboutOpen ? "rotate-180" : ""}`}
                            />
                        </button>

                        {isAboutOpen && (
                            <div className="absolute top-full right-0 mt-2 w-64 bg-surface border border-line rounded-2xl shadow-lg p-2 z-50">
                                {aboutLinks.map((link) => (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        onClick={() => setIsAboutOpen(false)}
                                        className="flex items-center min-h-[40px] px-4 py-2 text-sm text-foreground-muted hover:bg-surface-muted hover:text-foreground rounded-lg transition-colors"
                                    >
                                        {link.name}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </nav>

                <button
                    type="button"
                    onClick={() => setIsMobileOpen((value) => !value)}
                    aria-expanded={isMobileOpen}
                    aria-controls="mobile-nav"
                    aria-label={isMobileOpen ? "Закрыть меню" : "Открыть меню"}
                    className="lg:hidden inline-flex min-w-[44px] min-h-[44px] items-center justify-center p-2 rounded-lg text-foreground hover:bg-surface-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
                >
                    {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
            </div>

            {isMobileOpen && (
                <nav
                    id="mobile-nav"
                    className="lg:hidden absolute top-full inset-x-0 bg-surface border-b border-line shadow-lg max-h-[calc(100svh-72px)] overflow-y-auto"
                >
                    <div className="max-w-[1200px] mx-auto px-4 py-4 flex flex-col gap-1">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                onClick={() => setIsMobileOpen(false)}
                                className={`rounded-lg px-4 py-3 text-base transition-colors ${pathname === link.href
                                    ? "bg-accent-soft text-brand font-medium"
                                    : "text-foreground-muted hover:bg-surface-muted hover:text-foreground"
                                    }`}
                            >
                                {link.name}
                            </Link>
                        ))}

                        <div className="mt-2 border-t border-line pt-2">
                            <p className="px-4 py-2 text-xs uppercase tracking-[0.12em] text-foreground-muted">
                                О Храме
                            </p>
                            {aboutLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setIsMobileOpen(false)}
                                    className={`block rounded-lg px-4 py-3 text-base transition-colors ${pathname === link.href
                                        ? "bg-accent-soft text-brand font-medium"
                                        : "text-foreground-muted hover:bg-surface-muted hover:text-foreground"
                                        }`}
                                >
                                    {link.name}
                                </Link>
                            ))}
                        </div>
                    </div>
                </nav>
            )}
        </header>
    )
}
