"use client";

import { useEffect, useRef } from "react";
import { signOutAction } from "@/components/shared/login-actions";

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;
const ACTIVITY_EVENTS: (keyof WindowEventMap)[] = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
];

type InactivityLogoutProps = {
  children: React.ReactNode;
};

export function InactivityLogout({ children }: InactivityLogoutProps) {
  const logoutFormRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let timeoutId: number;

    function logOut() {
      logoutFormRef.current?.requestSubmit();
    }

    function resetTimeout() {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(logOut, INACTIVITY_TIMEOUT_MS);
    }

    resetTimeout();
    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, resetTimeout, { passive: true });
    });

    return () => {
      window.clearTimeout(timeoutId);
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, resetTimeout);
      });
    };
  }, []);

  return (
    <>
      {children}
      <form
        ref={logoutFormRef}
        action={signOutAction}
        hidden
        aria-hidden="true"
      />
    </>
  );
}
