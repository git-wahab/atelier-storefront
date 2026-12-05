"use client";

import Image from "next/image";
import { useEffect, useState, type PointerEvent } from "react";
import type { Img } from "@/lib/products";

/** How far the main image is magnified under the cursor. */
const ZOOM = 2.2;
/** Share of the width on the left and on the right where the image does not
 * zoom, so the arrows and the edges of the photo can be reached calmly. */
const EDGE = 0.125;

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
 * image step through the gallery, and a mouse over it magnifies the spot
 * under the cursor.
 */
export default function ProductGallery({ images }: { images: Img[] }) {
  const [sel, setSel] = useState(0);
  // Where the cursor sits over the large image, in percent; null when it is
  // not over it, or not a mouse.
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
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
    setZoom(null);
    setSel((i) => (i + by + images.length) % images.length);
  };

  const follow = (e: PointerEvent<HTMLDivElement>) => {
    // Touch and pen get no zoom: there is no hover to end it.
    if (e.pointerType !== "mouse") return;
    // Over an arrow the image stays still, so the next one does not open zoomed.
    if ((e.target as HTMLElement).closest("button")) return setZoom(null);
    const r = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    if (fx < EDGE || fx > 1 - EDGE) return setZoom(null);
    setZoom({
      x: Math.min(100, Math.max(0, fx * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div
        className={`frame max-w-full ${zoom ? "cursor-zoom-in" : ""}`}
        style={{ aspectRatio: "4/5" }}
        onPointerMove={follow}
        onPointerLeave={() => setZoom(null)}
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
                transformOrigin: on && zoom ? `${zoom.x}% ${zoom.y}%` : undefined,
                transform: on && zoom ? `scale(${ZOOM})` : undefined,
                transition: reduceMotion
                  ? "none"
                  : "opacity 0.3s ease, transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1)",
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
