import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: { absolute: "Cookie Policy | KHANS TRADING Ltd" },
  description: "Cookie Policy information for KHANS TRADING Ltd.",
};

export default function CookiesPage() {
  return (
    <section className="mx-auto flex min-h-96 max-w-7xl flex-col justify-center gap-4 px-4 py-14 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="font-body text-small text-slate">
        <Link href="/" className="underline underline-offset-4">
          Home
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="font-medium text-ink">Cookie Policy</span>
      </nav>
      <h1 className="font-heading text-h1 text-ink lg:text-h1-lg">
        Cookie Policy
      </h1>
      <p className="max-w-2xl font-body text-body text-slate">
        Cookie Policy content coming soon.
      </p>
    </section>
  );
}
