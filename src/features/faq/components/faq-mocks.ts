// DESIGN.md Section 6, Screen 10 — FAQ and How to Buy.
// Presentational SAMPLE content transcribed from the Stitch export
// (docs/design/faq.json). The eight "Buying & Reservation" entries and every
// figure in them are the export's own copy; the remaining category items are
// placeholder copy in the same voice under the export's five category tabs.
// MOCK: replace with backend FAQ content when the content model exists.

export type FaqItem = {
  question: string;
  answer: string;
  note: string;
};

export type FaqCategory = {
  id: string;
  label: string;
  items: FaqItem[];
};

export const faqCategories: FaqCategory[] = [
  {
    id: "buying-reservation",
    label: "Buying & Reservation",
    items: [
      {
        question: "Can I reserve a vehicle before visiting the Nairobi showroom?",
        answer:
          'Yes. Any vehicle in stock or incoming can be reserved online or over the counter with a commitment deposit of KSh 100,000. This places a verified hold on the vehicle for five (5) business days, during which the vehicle is marked as "Reserved" and cannot be viewed or purchased by other clients. If you inspect the vehicle and choose not to proceed, your deposit is 100% refundable via RTGS bank transfer within 24 hours.',
        note: "5-day exclusivity hold · 100% refund guarantee · RTGS bank reversal",
      },
      {
        question:
          "How does Khans Trading verify vehicle condition, mileage, and provenance?",
        answer:
          "Every vehicle imported and retailed undergoes a mandatory three-tier verification protocol: First, authentic Japanese (JEVIC / QISJ) or UK export deregistration certificates certifying genuine odometer readings. Second, our in-house 160-point mechanical, structural, and electronic diagnostic audit. Third, legal provenance and duty clearance verification through the Kenya Revenue Authority (KRA) Simba system and NTSA TIMS database to guarantee clean ownership title.",
        note: "Certified genuine odometer · Clean title guarantee · 160-point inspection dossier",
      },
      {
        question: "What payment methods are accepted for final vehicle settlement?",
        answer:
          "Final settlement can be completed via direct RTGS bank wire transfer into our corporate bank accounts, approved bank/Sacco asset finance disbursement, certified banker's draft, or trade-in equity credit. Cash deposits over statutory AML thresholds must be banked directly with our partner bank branches. We provide an official stamped tax receipt and invoice immediately upon payment verification.",
        note: "RTGS wire · Bank asset finance · Banker's cheque · Trade-in credit",
      },
      {
        question:
          "What documents are required to complete vehicle registration in my name?",
        answer:
          "To execute the NTSA logbook transfer into individual or corporate ownership, you will need to provide: a copy of your Kenyan National ID or Passport, your KRA PIN certificate, an active NTSA TIMS account profile, and a certified passport photograph. For corporate entities, we require the Certificate of Incorporation, Company KRA PIN, and appointed director resolutions.",
        note: "Individual ID & PIN · TIMS digital transfer · Corporate resolution support",
      },
      {
        question:
          "Can you source a specific vehicle model from Japan or the UK if it is not in your current inventory?",
        answer:
          "Yes. Our Direct Import Desk provides end-to-end bespoke sourcing across premier auction houses and dealerships in Japan (USS, CAA, TAA) and the United Kingdom. We handle bidding, live physical inspections in Tokyo/London, roll-on/roll-off ocean freight, Port of Mombasa customs clearance, KRA duty assessment, and final Nairobi delivery within 45 to 60 days.",
        note: "Live auction bidding · Guaranteed grade 4.5+ · Mombasa Port clearing handled",
      },
      {
        question:
          "Are your vehicles covered by any post-sale warranty or mechanical guarantee?",
        answer:
          "All showroom vehicles include our standard 6-month / 10,000 km powertrain warranty covering engine internals, automatic gearbox assemblies, and drive shafts. Extended 12-month and 24-month comprehensive mechanical warranties are also available in partnership with our approved automotive workshop network across Nairobi.",
        note: "6-month powertrain warranty · Extended coverage available · Approved Nairobi centres",
      },
      {
        question:
          "How long does the NTSA logbook transfer process take after full settlement?",
        answer:
          "Once full payment is received and your TIMS account profile is linked, our dedicated liaison initiates the transfer immediately. NTSA typically approves digital ownership transfer within 24 to 48 hours. The physical duplicate logbook is dispatched by NTSA headquarters and typically ready for showroom collection or secure courier dispatch within 5 to 7 business days.",
        note: "24h digital TIMS transfer · Official paper logbook tracking · Verified custody",
      },
      {
        question: "How do I book a viewing or test drive?",
        answer:
          "You can book a private viewing or test drive by submitting our contact form, calling our showroom directly, or messaging us on WhatsApp. Please bring a valid Kenyan driving licence for test drives.",
        note: "Private showroom appointments · Accompanied test drives",
      },
    ],
  },
  {
    id: "asset-financing",
    label: "Asset Financing",
    items: [
      {
        question: "Can I finance a vehicle purchase through a bank or Sacco?",
        answer:
          "Yes. Vehicle purchases are mostly settled by bank transfer, approved asset finance or cash. You can choose your preferred bank or Sacco, or ask our team to introduce financing partners. Final approval always rests with the financier.",
        note: "Bank and Sacco asset finance · Trade-in credit accepted",
      },
      {
        question: "What documents do I need for a finance application?",
        answer:
          "For bank or asset-finance applications, you will typically need your National ID or Passport, KRA PIN certificate, 6 months of certified bank statements, and proof of income (payslips or business registration).",
        note: "ID or Passport · KRA PIN · Proof of income",
      },
      {
        question: "Do you handle the finance paperwork for me?",
        answer:
          "Our team prepares the pro-forma invoice, vehicle documents and valuation support your financier needs, and we coordinate the vehicle inspection and disbursement with them so you do not have to chase both sides.",
        note: "Pro-forma invoice support · Financier coordination",
      },
      {
        question: "How much deposit do financiers usually require?",
        answer:
          "The deposit and repayment terms are set by your financier and confirmed in your approval letter. Our team explains the expected deposit for your chosen vehicle before you commit.",
        note: "Terms confirmed in your approval",
      },
      {
        question: "Can I use my current vehicle as part of a finance purchase?",
        answer:
          "Yes. Trade-in equity can be applied toward the deposit, and we coordinate settlement and lien clearance with your current lender where the vehicle is still financed.",
        note: "Trade-in credit toward deposit",
      },
      {
        question: "How long does finance approval take?",
        answer:
          "Timelines depend on the financier and your application. We follow up on your behalf and post every update to your Track Your Purchase page, so you always know the current stage.",
        note: "Progress visible in Track Your Purchase",
      },
    ],
  },
  {
    id: "trade-in-valuation",
    label: "Trade-In & Valuation",
    items: [
      {
        question: "Do you accept trade-ins?",
        answer:
          "Yes. We accept well-maintained trade-ins subject to a physical inspection and logbook verification at our Nairobi showroom. Share your current vehicle's make, model, year, and mileage with our team for an initial valuation.",
        note: "Inspection and logbook verification",
      },
      {
        question: "How is my current vehicle valued?",
        answer:
          "Our appraisal desk considers make, model, year, mileage, condition, service history and current Kenyan market demand, then confirms the figure after a physical inspection of the vehicle and its documents.",
        note: "Transparent market-based appraisal",
      },
      {
        question: "Can I sell my vehicle outright without buying one from you?",
        answer:
          "Yes. We purchase verified vehicles outright as well as accepting trade-ins. Choose a direct bank settlement or apply the value as credit toward any vehicle in our showroom stock.",
        note: "Cash sale or trade-in credit",
      },
      {
        question: "What happens if my vehicle still has an outstanding loan?",
        answer:
          "We coordinate directly with your lender for the settlement and lien clearance, so the outstanding balance is cleared before ownership transfer and you receive only the agreed equity.",
        note: "Lien clearance coordination",
      },
      {
        question: "How long is a trade-in valuation valid?",
        answer:
          "Valuations follow current market conditions and are confirmed after physical inspection. The validity period of your written offer is stated in the offer itself, and our team can re-confirm it at any time.",
        note: "Validity stated in your written offer",
      },
    ],
  },
  {
    id: "documents-ntsa",
    label: "Documents & NTSA Transfer",
    items: [
      {
        question: "What personal documents do I need to provide when buying a vehicle?",
        answer:
          "Individuals provide a National ID or Passport and KRA PIN certificate. Corporate buyers provide the Certificate of Incorporation, company KRA PIN and a signed resolution authorising the purchase.",
        note: "ID or Passport · KRA PIN · Corporate resolution",
      },
      {
        question: "How do you protect my personal documents?",
        answer:
          "Documents are stored securely with role-based access and are handled in line with the Kenya Data Protection Act, 2019. We collect only what the purchase requires and never share your documents beyond the parties involved in the transfer.",
        note: "Kenya Data Protection Act, 2019",
      },
      {
        question: "What is an NTSA TIMS account, and do I need one?",
        answer:
          "TIMS is the NTSA digital platform used to transfer logbook ownership. An active TIMS profile linked to your ID is needed for the digital transfer, and our liaison guides you through creating or linking it.",
        note: "Digital logbook transfer on TIMS",
      },
      {
        question: "Do I need to visit the NTSA offices in person?",
        answer:
          "In most cases, no. Ownership transfer is initiated digitally through TIMS once payment and documents are verified, and our team handles the process on your behalf.",
        note: "Transfer handled by our liaison",
      },
      {
        question: "Can a company or organisation buy a vehicle?",
        answer:
          "Yes. We regularly transact with companies, fleets and institutions. Alongside the company documents, we need the authorised signatory's identification and a signed resolution or letter authorising the purchase.",
        note: "Corporate and fleet purchases supported",
      },
      {
        question: "Will I receive official proof of payment and receipts?",
        answer:
          "Yes. An official stamped receipt and invoice are issued as soon as a payment is verified, and copies remain available on your Track Your Purchase page.",
        note: "Stamped receipt and invoice",
      },
      {
        question: "Can someone else collect the vehicle and documents on my behalf?",
        answer:
          "Yes, with a signed authorisation letter from you and copies of both parties' identification. Our team confirms the arrangement with you before handover.",
        note: "Authorised collection supported",
      },
    ],
  },
  {
    id: "delivery-handover",
    label: "Delivery & Showroom Handover",
    items: [
      {
        question: "Where do I collect my vehicle?",
        answer:
          "Vehicles are handed over at our showroom in Nairobi, where our team completes the final inspection with you. The address and opening hours are listed on our Contact page and in your booking confirmation.",
        note: "Showroom handover in Nairobi",
      },
      {
        question: "Can the vehicle be delivered to me?",
        answer:
          "Yes, delivery can be arranged for completed purchases. Contact the showroom team with your location and we confirm the arrangement and any transport cost before dispatch.",
        note: "Delivery arranged on request",
      },
      {
        question: "What happens at handover?",
        answer:
          "We complete a final inspection with you, hand over the keys and documents, and confirm the ownership transfer status. Showroom vehicles are valeted before handover at no extra charge.",
        note: "Final inspection with your advisor",
      },
      {
        question: "Can my own mechanic inspect the vehicle before I take it?",
        answer:
          "Yes. You are welcome to bring your own mechanic or inspection service to the showroom, or to view the inspection notes we hold for the vehicle, before you complete the purchase.",
        note: "Independent inspection welcome",
      },
    ],
  },
];

// Zero-JS server-side search over the static content: an item matches when any
// search term appears in its question, answer or note.
export function searchFaq(
  categories: readonly FaqCategory[],
  query: string,
): FaqCategory[] {
  const normalised = query.trim().toLowerCase();
  const terms =
    normalised.length === 0
      ? []
      : normalised.split(/\s+/).filter((term) => term.length >= 3);
  const effectiveTerms = terms.length > 0 ? terms : normalised ? [normalised] : [];

  return categories.map((category) => ({
    ...category,
    items:
      effectiveTerms.length === 0
        ? category.items
        : category.items.filter((item) => {
            const haystack =
              `${item.question} ${item.answer} ${item.note}`.toLowerCase();
            return effectiveTerms.some((term) => haystack.includes(term));
          }),
  }));
}
