import { siteConfig } from "@/config/site";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";

// DESIGN.md Section 5.3: 56px circular ink button, bottom-right. The official
// WhatsApp mark is filled with `champagne`, the DESIGN.md Section 3.1 accent
// for dark surfaces, so the brand shape stays recognisable without introducing
// the brand green as an off-palette colour.
export function WhatsAppFloat() {
  return (
    <a
      href={siteConfig.links.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-ink text-champagne shadow-lg transition-colors hover:bg-graphite"
    >
      <WhatsAppIcon className="size-6" />
    </a>
  );
}
