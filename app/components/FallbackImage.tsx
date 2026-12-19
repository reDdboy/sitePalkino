"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type FallbackImageProps = Omit<ImageProps, "src" | "onError"> & {
    src: string;
    fallbackSrc?: string;
};

export default function FallbackImage({
    src,
    fallbackSrc = "/hram.webp",
    alt,
    ...props
}: FallbackImageProps) {
    const [currentSrc, setCurrentSrc] = useState(src);
    const [failed, setFailed] = useState(false);

    return (
        <Image
            {...props}
            src={failed ? fallbackSrc : currentSrc}
            alt={alt}
            onError={() => {
                if (!failed && currentSrc !== fallbackSrc) {
                    setCurrentSrc(fallbackSrc);
                    setFailed(true);
                }
            }}
        />
    );
}
