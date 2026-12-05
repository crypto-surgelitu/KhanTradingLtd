import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Track Your Purchase",
  description:
    "Purchase details are unavailable until secure purchase lookup is connected.",
  robots: { index: false, follow: false },
};

export default function TrackDetailPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-24">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <h1 className="font-heading text-h1 text-ink lg:text-h1-lg">
          Purchase details unavailable
        </h1>
        <p className="font-body text-body text-slate">
          Secure purchase lookup is not connected yet. No purchase information
          can be verified or displayed here.
        </p>
        <Link
          href="/track"
          className="inline-flex min-h-11 w-fit items-center font-body text-small font-medium text-ink underline decoration-champagne decoration-1 underline-offset-4"
        >
          Return to purchase lookup
        </Link>
      </div>
    </div>
  );
}
