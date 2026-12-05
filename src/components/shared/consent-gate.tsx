"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// DESIGN.md Section 4 consent line: the submit button stays disabled until the
// visitor opts in. This is the single interactive leaf for the contact form;
// the form itself stays a Server Component.

export function ConsentGate({
  children,
  error,
}: {
  children?: ReactNode;
  error?: string;
}) {
  const [agreed, setAgreed] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <label
        htmlFor="contact-consent"
        className="flex min-h-11 cursor-pointer items-start gap-2 font-body text-small text-slate"
      >
        <input
          id="contact-consent"
          name="consent"
          type="checkbox"
          required
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "contact-consent-error" : undefined}
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          className="mt-1 size-4 rounded border-stone accent-ink"
        />
        <span>
          I agree to the processing of my details as described in the{" "}
          <Link
            href="/privacy"
            className="text-ink underline decoration-champagne decoration-1 underline-offset-4"
          >
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      {error ? (
        <p id="contact-consent-error" className="font-body text-small text-danger">
          {error}
        </p>
      ) : null}
      {children}
      <Button
        type="submit"
        variant="primary"
        disabled={!agreed}
        className="w-full transition-colors duration-200 hover:bg-ink/90 disabled:cursor-not-allowed disabled:bg-stone disabled:text-mist disabled:opacity-100 sm:w-auto sm:self-start"
      >
        Send message
      </Button>
    </div>
  );
}
