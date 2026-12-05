"use client";

import dynamic from "next/dynamic";
import type { LocationMapProps } from "@/components/map/location-map";

const DynamicLocationMap = dynamic(
  () =>
    import("@/components/map/location-map").then((module) => ({
      default: module.LocationMap,
    })),
  { ssr: false },
);

export function LazyLocationMap(props: LocationMapProps) {
  return (
    <figure className="overflow-hidden rounded-lg border border-stone bg-white">
      <div
        className="relative w-full overflow-hidden"
        style={{ height: props.height ?? "100%" }}
      >
        <DynamicLocationMap {...props} />
      </div>
      <figcaption className="mt-1 px-4 pb-2 font-body text-caption text-slate">
        Map data ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          OpenStreetMap contributors
        </a>
      </figcaption>
    </figure>
  );
}
