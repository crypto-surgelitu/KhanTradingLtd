'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';

const inputClasses =
  'h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

const labelClasses = 'font-body text-small font-medium text-ink';

export function PinForm() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/staff-gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: { message?: string } };
      if (response.ok) {
        router.refresh();
      } else {
        setError(body.error?.message ?? 'Could not verify the PIN. Please try again.');
        setPin('');
      }
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 pt-6">
      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-sm bg-danger/10 p-3">
          <AlertCircle aria-hidden="true" className="size-5 shrink-0 text-danger" strokeWidth={1.5} />
          <p className="font-body text-small text-danger">{error}</p>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <label htmlFor="staff-gate-pin" className={labelClasses}>
          Staff access PIN
        </label>
        <div className="relative">
          <input
            id="staff-gate-pin"
            name="pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            required
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            className={`${inputClasses} pr-12`}
          />
          <LockKeyhole
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-mist"
            strokeWidth={1.5}
          />
        </div>
      </div>
      <Button type="submit" variant="primary" className="w-full" disabled={pending}>
        {pending ? (
          <Loader2 aria-hidden="true" className="mr-2 size-5 animate-spin" strokeWidth={1.5} />
        ) : (
          <ArrowRight aria-hidden="true" className="ml-2 size-5" strokeWidth={1.5} />
        )}
        {pending ? 'Checking…' : 'Continue'}
      </Button>
    </form>
  );
}
