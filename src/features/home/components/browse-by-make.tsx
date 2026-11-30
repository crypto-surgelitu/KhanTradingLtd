import Link from "next/link";

// MOCK: sample makes shown on the Home screen (design sample content).
// Replace with real stock makes when the backend query exists.
const makes = [
  { label: "Toyota", slug: "toyota" },
  { label: "Lexus", slug: "lexus" },
  { label: "Mercedes-Benz", slug: "mercedes-benz" },
  { label: "Land Rover", slug: "land-rover" },
  { label: "BMW", slug: "bmw" },
  { label: "Mazda", slug: "mazda" },
  { label: "Volkswagen", slug: "volkswagen" },
];

// DESIGN.md Screen 1 section 6: a row of make names in muted grey,
// centred and wrapping on small screens.
export function BrowseByMake() {
  return (
    <section className="border-y border-stone bg-white py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-center font-body text-eyebrow uppercase text-champagne-dark">
          Browse by make
        </h2>
        <ul className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
          {makes.map((make) => (
            <li key={make.slug} className="group">
              <Link
                href={`/vehicles?make=${make.slug}`}
                data-reveal
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-stone/10 bg-ivory px-6 py-3 font-body text-body font-medium text-slate transition-all duration-300 ease-design group-hover:scale-105 group-hover:border-champagne/30 group-hover:bg-white group-hover:text-ink group-hover:shadow-lg motion-reduce:transition-none motion-reduce:group-hover:scale-100 lg:text-body-l"
              >
                {make.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
