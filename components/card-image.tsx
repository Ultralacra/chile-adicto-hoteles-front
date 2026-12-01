"use client";

import { useState } from "react";
import {
  getResizedImageSrcSet,
  getResizedImageUrl,
} from "@/lib/supabase-storage";

type CardImageProps = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  draggable?: boolean;
};

/**
 * Imagen de tarjeta que ocupa todo su contenedor (equivale a next/image con `fill`).
 * Usa versiones reducidas cacheadas en el CDN y, si fallan, vuelve a la original.
 */
export function CardImage({
  src,
  alt,
  sizes,
  className = "",
  priority = false,
  draggable,
}: CardImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const original = src || "/placeholder.svg";
  const srcSet = failedSrc === src ? undefined : getResizedImageSrcSet(src);
  const resizedSrc = srcSet ? getResizedImageUrl(src, 800) : null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resizedSrc || original}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      draggable={draggable}
      onError={() => {
        if (srcSet) setFailedSrc(src);
      }}
      className={`absolute inset-0 h-full w-full ${className}`}
    />
  );
}
