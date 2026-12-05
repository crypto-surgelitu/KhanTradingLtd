"use client";

import { showroomCoordinates } from "@/config/site";

const SPAN = 0.02;

export type LocationMapProps = {
  lat?: number;
  lon?: number;
  height?: string;
  title?: string;
};

export function LocationMap({
  lat = showroomCoordinates.latitude,
  lon = showroomCoordinates.longitude,
  title = "KHANS TRADING Ltd showroom location",
}: LocationMapProps) {
  const bbox = `${lon - SPAN},${lat - SPAN / 2},${lon + SPAN},${lat + SPAN / 2}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;

  return (
    <iframe
      title={title}
      src={src}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        border: 0,
      }}
    />
  );
}
