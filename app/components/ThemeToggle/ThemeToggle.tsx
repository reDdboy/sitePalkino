
"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"

const themes = [
    { value: "light", label: "Светлая" },
    { value: "system", label: "Системная" },
    { value: "dark", label: "Тёмная" },
] as const

export default function ThemeToggle() {
    const [mounted, setMounted] = useState(false)
    const { theme, setTheme } = useTheme()

    useEffect(() => {
        setMounted(true)
    }, [])

    return (
        <div className="w-full max-w-[340px]">
            <div
                role="group"
                aria-label="Цветовая тема сайта"
                className="flex w-full items-center gap-1 rounded-[10px]
                    border border-line
                    bg-surface-muted p-[2px]"
            >
                {themes.map((item) => {
                    const active = mounted && theme === item.value

                    return (
                        <button
                            key={item.value}
                            type="button"
                            disabled={!mounted}
                            onClick={() => setTheme(item.value)}
                            aria-pressed={active}
                            style={{ fontSize: '12px' }}
                            className={`
                                flex-1 px-2.5 py-2 rounded-lg py-[6px]
                                sm:text-base font-medium
                                whitespace-nowrap
                                transition-colors duration-200
                                focus-visible:outline-none
                                focus-visible:ring-2
                                focus-visible:ring-brand
                                ${active
                                    ? "bg-brand text-on-accent"
                                    : "text-foreground-muted hover:bg-surface-muted"
                                }
                            `}
                        >
                            {item.label}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
