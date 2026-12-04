const SHOWROOM_LAT = -4.0435;
const SHOWROOM_LON = 39.6682;
const SPAN = 0.02;

type LocationMapProps = {
  lat?: number;
  lon?: number;
  height?: string;
  title?: string;
};

export function LocationMap({
  lat = SHOWROOM_LAT,
  lon = SHOWROOM_LON,
  height = "100%",
  title = "KHANS TRADING Ltd showroom location",
}: LocationMapProps) {
  const bbox = `${lon - SPAN},${lat - SPAN / 2},${lon + SPAN},${lat + SPAN / 2}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;

  return (
    <figure className="overflow-hidden rounded-lg border border-stone bg-white">
      <div className="relative w-full overflow-hidden" style={{ height }}>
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
