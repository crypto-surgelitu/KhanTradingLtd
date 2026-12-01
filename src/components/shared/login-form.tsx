'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { AlertCircle, ArrowRight, Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/shared/password-input';
import { signInAction } from './login-actions';
import { initialLoginState } from './login-state';

const inputClasses =
  'h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

const labelClasses = 'font-body text-small font-medium text-ink';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" className="w-full" disabled={pending}>
      {pending ? (
        <Loader2
          aria-hidden="true"
          className="mr-2 size-5 animate-spin"
          strokeWidth={1.5}
        />
      ) : (
        <ArrowRight
          aria-hidden="true"
          className="ml-2 size-5"
          strokeWidth={1.5}
        />
      )}
      {pending ? 'Signing in…' : 'Sign in'}
    </Button>
  );
}

export function LoginForm() {
  const [state, formAction] = useFormState(signInAction, initialLoginState);

  return (
    <form action={formAction} className="flex flex-col gap-6 pt-6">
      {state.ok === false ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-sm bg-danger/10 p-3"
        >
          <AlertCircle
            aria-hidden="true"
            className="size-5 shrink-0 text-danger"
            strokeWidth={1.5}
          />
          <p className="font-body text-small text-danger">
            {state.error.message}
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="login-email" className={labelClasses}>
          Staff email address
        </label>
        <div className="relative">
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={`${inputClasses} pr-12`}
          />
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-mist"
            strokeWidth={1.5}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="login-password" className={labelClasses}>
          Password
        </label>
        <PasswordInput
          id="login-password"
          name="password"
          autoComplete="current-password"
        />
      </div>

      <SubmitButton />
    </form>
  );
}
