import { createPageMetadata } from "@/lib/seo";
import { ContactDetails } from "@/features/contact/components/contact-details";
import { ContactFaq } from "@/features/contact/components/contact-faq";
import { ContactForm } from "@/features/contact/components/contact-form";
import { ContactHero } from "@/features/contact/components/contact-hero";

export const metadata = createPageMetadata(
  "Contact Our Mombasa Showroom",
  "Contact KHANS TRADING Ltd in Mombasa, Kenya, about available cars, vehicle viewings, financing, or trade-ins.",
  "/contact",
);

// DESIGN.md Screen 5 — Contact Us. Server Component (the only interactive leaf
// is the shared ConsentGate); the <main> landmark comes from the (public)
// layout. Sections: hero, form + contact details and map, quick FAQs.

export default function ContactPage() {
  return (
    <>
      <ContactHero />

      <section className="bg-ivory py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          <ContactForm />
          <ContactDetails />
        </div>
      </section>

      <ContactFaq />
    </>
  );
}
