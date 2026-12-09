const config = {
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "var(--color-background)",
                surface: "var(--color-surface)",
                "surface-muted": "var(--color-surface-muted)",
                foreground: "var(--color-foreground)",
                "foreground-muted": "var(--color-foreground-muted)",
                line: "var(--color-line)",
                brand: "var(--color-brand)",
                "brand-hover": "var(--color-brand-hover)",
                accent: "var(--color-accent)",
                "accent-soft": "var(--color-accent-soft)",
                danger: "var(--color-danger)",
                "danger-soft": "var(--color-danger-soft)",
                "on-accent": "var(--color-on-accent)",
            },
            fontFamily: {
                sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
                serif: ["var(--font-cormorant)", "ui-serif", "Georgia", "serif"],
            },
            borderRadius: {
                xl: "1rem",
            },
        },
    },
    boxShadow: {
        sm: "0 1px 2px rgba(33, 26, 20, 0.06)",
        md: "0 4px 16px rgba(33, 26, 20, 0.08)",
        lg: "0 12px 32px rgba(33, 26, 20, 0.12)",
    },
    plugins: [],
};

export default config;
