"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import Lightbox, { type SlotStyles } from "yet-another-react-lightbox";
import { Counter, Thumbnails, Zoom } from "yet-another-react-lightbox/plugins";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import "yet-another-react-lightbox/plugins/counter.css";

export type LightboxImage = {
    src: string;
    alt?: string;
    width?: number;
    height?: number;
};

const labels = {
    Previous: "Предыдущее фото",
    Next: "Следующее фото",
    Close: "Закрыть",
    Lightbox: "Просмотр фотографий",
    Carousel: "Фотографии",
    Slide: "Фотография",
    "Photo gallery": "Фотографии",
    Thumbnails: "Миниатюры",
    "Zoom in": "Увеличить",
    "Zoom out": "Уменьшить",
    "{index} of {total}": "{index} из {total}",
};

/** Токены темы вместо дефолтного чёрного фона и белых кнопок. */
const lightboxStyles: SlotStyles = {
    container: {
        background: "var(--color-background)",
        "--yarl__container_background_color": "var(--color-background)",
        "--yarl__color_backdrop": "var(--color-background)",
        "--yarl__color_button": "var(--color-foreground)",
        "--yarl__color_button_active": "var(--color-brand)",
        "--yarl__color_button_disabled": "var(--color-foreground-muted)",
        "--yarl__button_background_color": "color-mix(in srgb, var(--color-surface) 80%, transparent)",
        "--yarl__button_border": "1px solid var(--color-line)",
        "--yarl__button_filter": "none",
        "--yarl__button_padding": "11px",
        "--yarl__icon_size": "20px",
        "--yarl__navigation_button_padding": "11px",
        "--yarl__toolbar_padding": "16px",
    },
    button: {
        borderRadius: "9999px",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        transition: "background-color 150ms ease, color 150ms ease",
    },
};

/** Счётчик — pill в левом верхнем углу, 1rem от края. */
const counterStyle: CSSProperties = {
    backgroundColor: "color-mix(in srgb, var(--color-surface) 80%, transparent)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    borderRadius: "9999px",
    color: "var(--color-foreground-muted)",
    filter: "none",
    fontSize: "0.875rem",
    lineHeight: "20px",
    margin: "16px",
    padding: "4px 12px",
};

const thumbnailsSettings = {
    width: 64,
    height: 64,
    border: 2,
    borderRadius: 8,
    padding: 0,
    gap: 8,
    vignette: false,
};

function ThemeLightbox({
    open,
    index,
    close,
    slides,
}: {
    open: boolean;
    index: number;
    close: () => void;
    slides: LightboxImage[];
}) {
    return (
        <Lightbox
            open={open}
            index={index}
            close={close}
            slides={slides}
            plugins={slides.length > 1 ? [Thumbnails, Zoom, Counter] : [Zoom]}
            labels={labels}
            styles={lightboxStyles}
            animation={{ fade: 200, swipe: 300 }}
            controller={{ closeOnBackdropClick: true }}
            thumbnails={thumbnailsSettings}
            counter={{ container: { style: counterStyle } }}
        />
    );
}

interface LightboxGalleryProps {
    images: LightboxImage[];
    /** Полный список слайдов лайтбокса, если галерея — часть общего списка (обложка + галерея). */
    slides?: LightboxImage[];
    /** Сколько слайдов идёт перед галереей в общем списке (обложка). */
    offset?: number;
    className?: string;
}

export default function LightboxGallery({ images, slides, offset = 0, className }: LightboxGalleryProps) {
    const [index, setIndex] = useState(0);
    const [open, setOpen] = useState(false);

    if (images.length === 0) return null;

    return (
        <>
            <div className={className ?? "grid grid-cols-2 gap-4"}>
                {images.map((image, i) => (
                    <button
                        key={`${image.src}-${i}`}
                        type="button"
                        onClick={() => {
                            setIndex(offset + i);
                            setOpen(true);
                        }}
                        aria-label={`Открыть фото ${i + 1} из ${images.length}`}
                        className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-surface-muted cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={image.src}
                            alt={image.alt ?? "Фото"}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                    </button>
                ))}
            </div>

            <ThemeLightbox open={open} index={index} close={() => setOpen(false)} slides={slides ?? images} />
        </>
    );
}

interface LightboxImageButtonProps {
    images: LightboxImage[];
    label?: string;
    className?: string;
    children: ReactNode;
}

/** Оборачивает готовую картинку и открывает лайтбокс по клику на неё. */
export function LightboxImageButton({ images, label, className, children }: LightboxImageButtonProps) {
    const [open, setOpen] = useState(false);

    return (
        <div className={className}>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label={label ?? "Открыть фото"}
                className="block w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 rounded-2xl"
            >
                {children}
            </button>

            <ThemeLightbox open={open} index={0} close={() => setOpen(false)} slides={images} />
        </div>
    );
}
