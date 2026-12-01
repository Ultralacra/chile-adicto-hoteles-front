"use client";

import Link from "next/link";
import { CardImage } from "@/components/card-image";
import { ReactNode, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getStorageImageUrl } from "@/lib/supabase-storage";

interface HotelCardProps {
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  image: string;
  images?: string[];
  imageVariant?: "default" | "tall" | "square";
  externalUrl?: string;
  voteElement?: ReactNode;
  onVoteClick?: () => void;
  asDiv?: boolean;
  hideDescription?: boolean;
  voteIconSize?: "default" | "large";
  votePosition?: "left" | "right";
}

export function HotelCard({
  slug,
  name,
  subtitle,
  description,
  image,
  images,
  imageVariant = "default",
  externalUrl,
  voteElement,
  onVoteClick,
  asDiv = false,
  hideDescription = false,
  voteIconSize = "default",
  votePosition = "left",
}: HotelCardProps) {
  const imageContainerClass =
    imageVariant === "tall"
      ? "h-[500px]"
      : imageVariant === "square"
        ? "aspect-[1/1]"
        : "aspect-[386/264]";

  const allImages =
    images && images.length > 0 ? images.filter(Boolean) : image ? [image] : [];
  const hasCarousel = allImages.length > 1;

  const href = externalUrl || `/${slug}`;
  const isExternal = Boolean(externalUrl);

  const content = (
    <article className="group cursor-pointer flex flex-col h-full gap-3">
      {/* Image Container */}
      <div className={`relative ${imageContainerClass} overflow-hidden`}>
        {hasCarousel ? (
          <CardCarousel images={allImages} alt={name} />
        ) : (
          <CardImage
            src={getStorageImageUrl(allImages[0], 1200) || "/placeholder.svg"}
            alt={name}
            sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>

      {/* Content */}
      <div className="space-y-3 flex-1">
        {/* Heart Icon and Title */}
        <div
          className="flex items-start gap-[10px]"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onVoteClick?.();
          }}
        >
          <div
            className={`flex-shrink-0 ${votePosition === "right" ? "order-2 ml-auto mr-4" : ""}`}
          >
            {voteElement ? (
              <div
                className="flex items-center justify-center"
                style={{
                  width: voteIconSize === "large" ? 60 : 50,
                  height: voteIconSize === "large" ? 72 : 60,
                }}
              >
                {voteElement}
              </div>
            ) : (
              <div
                className="flex items-center justify-center"
                style={{
                  width: voteIconSize === "large" ? 49 : 41,
                  height: voteIconSize === "large" ? 60 : 50,
                }}
              >
                <img
                  src="/favicon.svg"
                  alt="icon"
                  loading="lazy"
                  decoding="async"
                  style={{
                    width: voteIconSize === "large" ? 49 : 41,
                    height: voteIconSize === "large" ? 60 : 50,
                  }}
                />
              </div>
            )}
          </div>

          <div className="flex-1">
            <h2 className="font-neutra text-[15px] font-normal text-black leading-[19px] mb-0 first-line:font-[600]">
              {name}
            </h2>
            <p className="font-neutra text-[15px] font-normal text-black uppercase leading-[19px]">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Description */}
        {!hideDescription && (
          <p className="font-neutra text-[15px] text-black leading-[22px] font-normal line-clamp-5 min-h-[110px]">
            {description}
          </p>
        )}
      </div>

      {/* Elegant divider pushed to bottom so all cards align */}
      {!hideDescription && (
        <div className="mt-auto pt-2 pb-5">
          <div className="mx-auto h-[1px] w-3/4 bg-[#b4b4b8]" />
        </div>
      )}
    </article>
  );

  if (asDiv) {
    return content;
  }

  return (
    <Link
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      onClick={() => {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("scroll:position", String(window.scrollY));
          sessionStorage.setItem("scroll:path", window.location.pathname);
        }
      }}
    >
      {content}
    </Link>
  );
}

function CardCarousel({ images, alt }: { images: string[]; alt: string }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    watchDrag: false,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    onSelect();
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  return (
    <div className="relative h-full w-full">
      <div ref={emblaRef} className="h-full overflow-hidden">
        <div className="flex h-full">
          {images.map((src, idx) => (
            <div key={idx} className="relative min-w-full h-full flex-shrink-0">
              <CardImage
                src={getStorageImageUrl(src, 1200) || "/placeholder.svg"}
                alt={`${alt} ${idx + 1}`}
                sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Flechas */}
      <button
        type="button"
        aria-label="Imagen previa"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          emblaApi?.scrollPrev();
        }}
        className="absolute left-1 top-1/2 -translate-y-1/2 z-10 text-white bg-black/40 hover:bg-black/60 backdrop-blur-[2px] p-2 rounded-full transition-opacity"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        aria-label="Imagen siguiente"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          emblaApi?.scrollNext();
        }}
        className="absolute right-1 top-1/2 -translate-y-1/2 z-10 text-white bg-black/40 hover:bg-black/60 backdrop-blur-[2px] p-2 rounded-full transition-opacity"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Dots */}
      {images.length > 1 && (
        <div className="absolute bottom-1 left-0 right-0 flex justify-center gap-1">
          {images.map((_, dotIdx) => (
            <span
              key={dotIdx}
              className={`rounded-full transition-all ${
                dotIdx === selectedIndex
                  ? "bg-[#E40E36] w-2 h-2"
                  : "bg-white/70 w-1.5 h-1.5"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
