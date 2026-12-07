"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { Img } from "@/lib/products";

/** Chevron pointing left; turned around for "next". */
function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      width="7"
      height="11"
      viewBox="0 0 7 11"
      aria-hidden="true"
      focusable="false"
      style={flip ? { transform: "rotate(180deg)" } : undefined}
    >
      <path d="M6 1L1.5 5.5L6 10" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

const arrow =
  "absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center border border-line bg-bone/90 p-0 text-ink transition-colors duration-300 hover:bg-ink hover:text-bone";

/**
 * Large image with a row of thumbnails that swap it. Arrows on the large
 * image step through the gallery.
 */
export default function ProductGallery({ images }: { images: Img[] }) {
  const [sel, setSel] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReduceMotion(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  const main = images[sel];
  // No photograph uploaded yet: a bordered space keeps the column's shape,
  // as an image-less cart row does.
  if (!main) return <div className="border border-line bg-paper" style={{ aspectRatio: "4/5" }} />;

  const many = images.length > 1;
  const step = (by: number) => {
    setSel((i) => (i + by + images.length) % images.length);
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div
        className="frame max-w-full"
        style={{ aspectRatio: "4/5" }}
        onKeyDown={(e) => {
          if (!many) return;
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        {/* Every image stays mounted, stacked, so switching only fades
            between already-loaded photographs. Remounting one per switch
            left the dark plate showing while the new file loaded. */}
        {images.map((im, i) => {
          const on = i === sel;
          return (
            <Image
              key={im.src}
              src={im.src}
              alt={on ? im.alt : ""}
              aria-hidden={on ? undefined : true}
              fill
              priority={i === 0}
              loading={i === 0 ? undefined : "eager"}
              sizes="(max-width: 860px) 100vw, 55vw"
              style={{
                objectPosition: "50% 25%",
                opacity: on ? 1 : 0,
                transition: reduceMotion ? "none" : "opacity 0.3s ease",
              }}
            />
          );
        })}
        {many && (
          <>
            <button type="button" aria-label="Previous image" onClick={() => step(-1)} className={`${arrow} left-3 sm:left-4`}>
              <Chevron />
            </button>
            <button type="button" aria-label="Next image" onClick={() => step(1)} className={`${arrow} right-3 sm:right-4`}>
              <Chevron flip />
            </button>
          </>
        )}
      </div>
      <div className="grid gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${images.length}, minmax(0, 1fr))` }}>
        {images.map((im, i) => (
          <button
            key={im.src}
            type="button"
            aria-label={im.alt}
            aria-pressed={i === sel}
            onClick={() => setSel(i)}
            className={`relative aspect-square cursor-pointer overflow-hidden border bg-plate p-0 transition ${
              i === sel ? "border-ink opacity-100" : "border-ink/20 opacity-60 hover:opacity-90"
            }`}
          >
            <Image src={im.src} alt="" fill sizes="96px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
