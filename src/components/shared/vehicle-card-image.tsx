"use client";

import Image from "next/image";
import { Car } from "lucide-react";
import { useState } from "react";

type VehicleCardImageProps = {
  src: string;
  alt: string;
  priority: boolean;
};

export function VehicleCardImage({
  src,
  alt,
  priority,
}: VehicleCardImageProps) {
  const [failed, setFailed] = useState(!src);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} (photo unavailable)`}
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-stone/40 px-4 text-center text-slate"
      >
        <Car aria-hidden="true" className="size-8" strokeWidth={1.5} />
        <span className="font-body text-caption">Photo unavailable</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes="(min-width: 1280px) 296px, (min-width: 768px) 45vw, calc(100vw - 32px)"
      className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-design motion-safe:group-hover:scale-105"
      onError={() => setFailed(true)}
    />
  );
}
