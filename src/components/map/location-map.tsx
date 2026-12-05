"use client";

const SHOWROOM_LAT = -4.0435;
const SHOWROOM_LON = 39.6682;
const SPAN = 0.02;

export type LocationMapProps = {
  lat?: number;
  lon?: number;
  height?: string;
  title?: string;
};

export function LocationMap({
  lat = SHOWROOM_LAT,
  lon = SHOWROOM_LON,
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
