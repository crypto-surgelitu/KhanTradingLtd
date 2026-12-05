"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle, Save } from "lucide-react";
import { saveSettings } from "@/features/admin/actions";
import type { SaveSettingsInput } from "@/features/admin/schemas";
import { siteConfig } from "@/config/site";

type SettingsRecord = {
  businessName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  country: string;
  currency: string;
  timezone: string;
  dateFormat: SaveSettingsInput["dateFormat"];
  notifyEnquiries: boolean;
  notifyBookings: boolean;
  notifyReservations: boolean;
};

type FieldErrors = Record<string, string[]>;
type TextFieldName =
  | "businessName"
  | "phone"
  | "whatsapp"
  | "email"
  | "address"
  | "city"
  | "country"
  | "currency"
  | "timezone";

const DEFAULT_SETTINGS: SettingsRecord = {
  businessName: siteConfig.name,
  phone: siteConfig.phone,
  whatsapp: siteConfig.whatsapp,
  email: siteConfig.email,
  address: siteConfig.address,
  city: "Mombasa",
  country: "Kenya",
  currency: "KES",
  timezone: "Africa/Nairobi",
  dateFormat: "DD/MM/YYYY",
  notifyEnquiries: true,
  notifyBookings: true,
  notifyReservations: true,
};

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-small text-ink shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const labelClasses = "font-body text-small font-medium text-ink";
const textFields: { name: TextFieldName; label: string; type?: "email" | "tel" }[] = [
  { name: "businessName", label: "Business name" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "whatsapp", label: "WhatsApp", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "address", label: "Address" },
  { name: "city", label: "City" },
  { name: "country", label: "Country" },
  { name: "currency", label: "Currency code" },
  { name: "timezone", label: "Time zone" },
];

function getInitialValues(
  settings: (Partial<Omit<SettingsRecord, "dateFormat">> & { dateFormat?: string }) | null,
): SettingsRecord {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  const dateFormat = settings?.dateFormat;

  return {
    ...merged,
    dateFormat:
      dateFormat === "DD/MM/YYYY" ||
      dateFormat === "MM/DD/YYYY" ||
      dateFormat === "YYYY-MM-DD"
        ? dateFormat
        : DEFAULT_SETTINGS.dateFormat,
  };
}

function FieldError({ messages, id }: { messages?: string[]; id: string }) {
  if (!messages?.length) return null;

  return (
    <p id={id} className="font-body text-caption text-danger">
      {messages[0]}
    </p>
  );
}

function TextField({
  name,
  label,
  value,
  error,
  onChange,
  type = "text",
  required = false,
}: {
  name: TextFieldName;
  label: string;
  value: string;
  error?: string[];
  onChange: (value: string) => void;
  type?: "text" | "email" | "tel";
  required?: boolean;
}) {
  const id = `settings-${name}`;
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={labelClasses}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error?.length ? true : undefined}
        aria-describedby={error?.length ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={error?.length ? `${inputClasses} border-danger` : inputClasses}
      />
      <FieldError id={errorId} messages={error} />
    </div>
  );
}

export function BusinessSettingsForm({
  settings,
}: {
  settings: (Partial<Omit<SettingsRecord, "dateFormat">> & { dateFormat?: string }) | null;
}) {
  const router = useRouter();
  const [values, setValues] = useState(() => getInitialValues(settings));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  function updateField<K extends keyof SettingsRecord>(
    key: K,
    value: SettingsRecord[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: [] }));
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setSaved(false);
    setFormError("");
    setFieldErrors({});

    try {
      const result = await saveSettings(values);

      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setFormError(result.error.message);
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setFormError("Settings could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6" noValidate>
      {formError ? (
        <div role="alert" className="flex items-start gap-2 rounded-sm bg-danger/10 p-4">
          <AlertCircle aria-hidden="true" className="size-5 shrink-0 text-danger" strokeWidth={1.5} />
          <p className="font-body text-small text-danger">{formError}</p>
        </div>
      ) : null}

      <fieldset className="grid gap-5 border-0 p-0 md:grid-cols-2">
        <legend className="sr-only">Business details</legend>
        {textFields.map((field) => (
          <TextField
            key={field.name}
            {...field}
            value={values[field.name]}
            error={fieldErrors[field.name]}
            required
            onChange={(value) => updateField(field.name, value)}
          />
        ))}
        <div className="flex flex-col gap-2">
          <label htmlFor="settings-dateFormat" className={labelClasses}>
            Date format
          </label>
          <select
            id="settings-dateFormat"
            name="dateFormat"
            value={values.dateFormat}
            aria-invalid={fieldErrors.dateFormat?.length ? true : undefined}
            aria-describedby={fieldErrors.dateFormat?.length ? "settings-dateFormat-error" : undefined}
            onChange={(event) => {
              const value = event.target.value;
              if (
                value === "DD/MM/YYYY" ||
                value === "MM/DD/YYYY" ||
                value === "YYYY-MM-DD"
              ) {
                updateField("dateFormat", value);
              }
            }}
            className={inputClasses}
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
          </select>
          <FieldError id="settings-dateFormat-error" messages={fieldErrors.dateFormat} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 border-0 p-0">
        <legend className={labelClasses}>Notifications</legend>
        {(
          [
            ["notifyEnquiries", "Notify staff about enquiries"],
            ["notifyBookings", "Notify staff about viewing bookings"],
            ["notifyReservations", "Notify staff about reservations"],
          ] as const
        ).map(([name, label]) => (
          <label key={name} className="flex min-h-11 items-center gap-3 font-body text-small text-ink">
            <input
              type="checkbox"
              name={name}
              checked={values[name]}
              onChange={(event) => updateField(name, event.target.checked)}
              className="size-5 rounded border-stone accent-ink"
            />
            {label}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-wrap items-center gap-4 border-t border-stone pt-5">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-ink px-5 font-body text-button text-white transition-colors hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save aria-hidden="true" className="size-5" strokeWidth={1.5} />
          {saving ? "Saving..." : "Save Settings"}
        </button>
        {saved ? (
          <p role="status" className="inline-flex items-center gap-2 font-body text-small text-success">
            <CheckCircle aria-hidden="true" className="size-5" strokeWidth={1.5} />
            Settings saved.
          </p>
        ) : null}
      </div>
    </form>
  );
}
