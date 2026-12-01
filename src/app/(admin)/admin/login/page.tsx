import type { Metadata } from 'next';
import Image from 'next/image';
import { siteConfig } from '@/config/site';
import { LoginForm } from './login-form';

export const metadata: Metadata = {
  title: 'Admin Login',
  description:
    'Internal staff portal for KHANS TRADING Ltd dealership operations.',
  robots: { index: false, follow: false },
};

// DESIGN.md Section 8 Admin Screen A — Login. Centred card on ivory with the
// logo and the credentials form. Server Component; the interactive leaf is
// LoginForm (client), which submits through the signInAction server action.

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen flex-col bg-ivory">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        <Image
          src="/brand/logo-black.png"
          alt="KHANS TRADING Ltd."
          width={1600}
          height={537}
          className="h-10 w-auto object-contain sm:h-12"
          priority
        />

        <div className="mt-8 w-full max-w-md rounded-md border border-stone bg-white p-6 shadow-md lg:p-8">
          <span className="font-body text-eyebrow uppercase text-champagne-dark">
            Internal Portal
          </span>
          <h1 className="pt-2 font-heading text-h2 lg:text-h2-lg">
            Sign in to your dashboard
          </h1>
          <p className="pt-2 font-body text-body text-slate">
            Access inventory, sales pipeline, and dealership operations.
          </p>

          <LoginForm />
        </div>
      </div>

      <footer className="px-4 pb-8 sm:px-6">
        <p className="pt-4 text-center font-body text-small text-slate">
          KHANS TRADING <span aria-hidden="true">•</span> Dealership Management
          System <span aria-hidden="true">•</span> Support:{' '}
          {siteConfig.supportEmail}
        </p>
        <p className="pt-2 text-center font-body text-caption text-mist">
          © 2025 KHANS TRADING Ltd. All rights reserved. Authorized staff only.
        </p>
      </footer>
    </main>
  );
}
