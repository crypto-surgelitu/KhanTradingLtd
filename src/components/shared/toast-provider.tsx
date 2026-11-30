"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Heart, HeartOff } from "lucide-react";
import { cn } from "@/lib/utils";

// DESIGN.md Section 4 toast: ink surface, white text, top-right on desktop and
// bottom on mobile. It fades in, holds for three seconds and fades out
// (Section 3.4 motion, 200-300ms). Auto-dismiss only; no close button, no
// action, so the page below stays untouched. The icon mirrors the variant so
// adding and removing a saved vehicle never look identical.

const TOAST_VISIBLE_MS = 3000;
const TOAST_EXIT_MS = 200;
const MAX_TOASTS = 3;

type ToastVariant = "saved" | "removed";

type ToastMessage = {
  id: number;
  message: string;
  variant: ToastVariant;
};

type ToastContextValue = {
  showToast: (message: string, variant?: ToastVariant) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside a ToastProvider");
  }
  return context;
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: number) => void;
}) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => setLeaving(true), TOAST_VISIBLE_MS);
    const removeTimer = window.setTimeout(
      () => onDismiss(toast.id),
      TOAST_VISIBLE_MS + TOAST_EXIT_MS,
    );
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, [onDismiss, toast.id]);

  return (
    <div
      className={cn(
        "pointer-events-auto flex items-center gap-3 rounded-md border border-white/10 bg-ink px-4 py-3 font-body text-small text-white shadow-lg",
        leaving ? "animate-toast-out" : "animate-toast-in",
        "motion-reduce:animate-none",
      )}
    >
      {toast.variant === "removed" ? (
        <HeartOff
          aria-hidden="true"
          className="size-5 shrink-0 text-champagne"
          strokeWidth={1.5}
        />
      ) : (
        <Heart
          aria-hidden="true"
          className="size-5 shrink-0 fill-champagne text-champagne"
          strokeWidth={1.5}
        />
      )}
      <p>{toast.message}</p>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "saved") => {
      const id = nextId.current;
      nextId.current += 1;
      setToasts((current) => [
        ...current.slice(-(MAX_TOASTS - 1)),
        { id, message, variant },
      ]);
    },
    [],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-36 z-toast flex flex-col gap-2 sm:inset-x-auto sm:top-24 sm:right-6 sm:bottom-auto sm:w-auto sm:max-w-sm"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
