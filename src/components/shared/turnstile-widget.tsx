"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

// Cloudflare Turnstile, explicit rendering (docs/TASKS.md Phase 5b handoff).
// Script URL, API shape (render / reset / remove, callback options) and the
// ?render=explicit query follow Cloudflare's client-side rendering docs.
//
// With no NEXT_PUBLIC_TURNSTILE_SITE_KEY configured the component renders
// nothing and never emits a token, so a development checkout without keys
// behaves exactly as it did before the widget existed (the backend skips
// verification when TURNSTILE_SECRET_KEY is unset).

const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

// `NEXT_PUBLIC_` values are inlined into the client bundle at build time.
// Reading it in this client leaf is the one place docs/TASKS.md and AGENTS.md
// Section 7 permit a direct process.env read — src/lib/env.ts is server-only.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;

type TurnstileRenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "error-callback"?: (errorCode: string) => void;
  "expired-callback"?: () => void;
};

// Minimal surface of the Cloudflare global, declared locally because no
// Turnstile type package is installed (adding one needs owner approval).
declare global {
  interface Window {
    turnstile?: {
      render: (target: HTMLElement, options: TurnstileRenderOptions) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export type TurnstileWidgetHandle = {
  /** Clears the challenge and emits `null` so a stale token is never reused. */
  reset: () => void;
};

type TurnstileWidgetProps = {
  /** Receives the fresh token on success and `null` on expiry or error. */
  onChange: (token: string | null) => void;
};

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();

  const existing = document.querySelector<HTMLScriptElement>(
    `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
  );
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("turnstile")), {
        once: true,
      });
      if (window.turnstile) resolve();
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("turnstile"));
    document.head.appendChild(script);
  });
}

export const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ onChange }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);
    const onChangeRef = useRef(onChange);
    const renderedRef = useRef(false);
    const [failed, setFailed] = useState(false);

    const reportFailure = (detail: string) => {
      // Surfaced deliberately: an invalid site key for the current domain
      // renders nothing silently, which is undebuggable without this.
      console.error(
        `[turnstile] Verification widget failed to render (${detail}). ` +
          "Check NEXT_PUBLIC_TURNSTILE_SITE_KEY for this domain.",
      );
      setFailed(true);
    };

    useEffect(() => {
      onChangeRef.current = onChange;
    }, [onChange]);

    useImperativeHandle(ref, () => ({
      reset() {
        onChangeRef.current(null);
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
        }
      },
    }));

    useEffect(() => {
      if (!SITE_KEY) return;
      const container = containerRef.current;
      if (!container) return;

      let cancelled = false;

      // Watchdog: if the script or render hangs past 5 seconds the visitor
      // gets the failure banner instead of a silently missing widget.
      const watchdog = window.setTimeout(() => {
        if (!cancelled && !renderedRef.current) {
          reportFailure("timed out after 5s");
        }
      }, 5000);

      loadTurnstileScript()
        .then(() => {
          if (cancelled || !containerRef.current || !window.turnstile) return;
          try {
            widgetIdRef.current = window.turnstile.render(containerRef.current, {
              sitekey: SITE_KEY,
              callback: (token) => {
                if (!cancelled) onChangeRef.current(token);
              },
              "error-callback": (errorCode) => {
                reportFailure(`widget error ${errorCode}`);
                if (!cancelled) onChangeRef.current(null);
              },
              "expired-callback": () => {
                if (!cancelled) onChangeRef.current(null);
              },
            });
            renderedRef.current = true;
            setFailed(false);
          } catch {
            reportFailure("turnstile.render threw");
          }
        })
        .catch(() => {
          // Script blocked or offline: the banner tells the visitor to
          // refresh; the form still submits and the server decides whether a
          // token is required.
          reportFailure("script failed to load");
        });

      return () => {
        cancelled = true;
        window.clearTimeout(watchdog);
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
        }
        widgetIdRef.current = null;
      };
    }, []);

    if (!SITE_KEY) return null;

    return (
      <div>
        <div ref={containerRef} />
        {failed ? (
          <p role="alert" className="mt-2 rounded-sm bg-danger/10 p-3 font-body text-small text-danger">
            Verification widget failed to load. Please refresh the page.
          </p>
        ) : null}
      </div>
    );
  },
);

TurnstileWidget.displayName = "TurnstileWidget";
