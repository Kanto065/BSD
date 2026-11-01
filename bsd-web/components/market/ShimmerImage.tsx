"use client";

import { useEffect, useRef, useState } from "react";

// A listing photo with a grey shimmer behind it until it has loaded, instead of an empty box. The box keeps its
// shape from the parent (aspect ratio), so nothing jumps when the picture arrives. The shimmer is still, not moving,
// when the visitor asks for reduced motion.
export default function ShimmerImage({ src, width, height, alt = "", className = "" }: { src: string; width?: number; height?: number; alt?: string; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  // A picture that finished loading before the page became interactive never fires onLoad, so check it once.
  useEffect(() => {
    if (ref.current?.complete) setLoaded(true);
  }, []);

  return (
    <>
      {!loaded && (
        <span aria-hidden="true" className="absolute inset-0 overflow-hidden bg-slate-200">
          <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent motion-safe:animate-shimmer" />
        </span>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading="lazy"
        width={width}
        height={height}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`${className} ${loaded ? "opacity-100" : "opacity-0"} motion-safe:transition-opacity motion-safe:duration-200`}
      />
    </>
  );
}
