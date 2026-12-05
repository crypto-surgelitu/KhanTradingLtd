import type { Metadata } from 'next';
import Image from 'next/image';
import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { isStaffAuthenticated } from '@/components/shared/login-actions';
import {
  GATE_COOKIE,
  staffLoginPath,
  verifyGateToken,
} from '@/server/security/staff-gate';
import { LoginForm } from '@/components/shared/login-form';
import { PinForm } from '@/components/shared/pin-form';

export async function generateMetadata({
  params,
}: {
  params: { staffPath: string[] };
}): Promise<Metadata> {
  const isLoginPath = `/${params.staffPath.join('/')}` === staffLoginPath();

  return {
    title: isLoginPath
      ? 'Staff Access'
      : { absolute: 'Page Not Found | KHANS TRADING Ltd' },
    description: isLoginPath
      ? 'Internal staff portal for KHANS TRADING Ltd dealership operations.'
      : 'The page you requested could not be found.',
    robots: { index: false, follow: false },
  };
}

export default async function StaffAccessPage({
  params,
}: {
  params: { staffPath: string[] };
}) {
  if (`/${params.staffPath.join('/')}` !== staffLoginPath()) {
    notFound();
  }

  // An already-authenticated staff member goes straight to the dashboard
  // instead of being asked to sign in again (QA finding S3d-3); the admin
  // guard re-checks the role there.
  if (await isStaffAuthenticated()) {
    redirect('/staff/dashboard');
  }

  // The middleware stamps the client IP it used (never trust a
  // client-supplied value for this header).
  const ip = headers().get('x-staff-client-ip') ?? 'unknown';
  const gateVerified = await verifyGateToken(cookies().get(GATE_COOKIE)?.value, ip);

  return (
    <main id="main-content" className="flex min-h-screen flex-col bg-ivory">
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
          <span className="font-body text-eyebrow uppercase text-champagne-dark">Internal Portal</span>
          <h1 className="pt-2 font-heading text-h2 lg:text-h2-lg">
            {gateVerified ? 'Sign in to your dashboard' : 'Staff access'}
          </h1>
          <p className="pt-2 font-body text-body text-slate">
            {gateVerified
              ? 'Access inventory, sales pipeline, and dealership operations.'
              : 'Enter the staff access PIN to continue.'}
          </p>
          {gateVerified ? <LoginForm /> : <PinForm />}
        </div>
      </div>
      <footer className="px-4 pb-8 sm:px-6">
        <p className="pt-4 text-center font-body text-small text-slate">
          KHANS TRADING <span aria-hidden="true">•</span> Dealership Management
          System <span aria-hidden="true">•</span> Support: {siteConfig.supportEmail}
        </p>
        <p className="pt-2 text-center font-body text-caption text-mist">
          © 2025 KHANS TRADING Ltd. All rights reserved. Authorized staff only.
        </p>
      </footer>
    </main>
  );
}
