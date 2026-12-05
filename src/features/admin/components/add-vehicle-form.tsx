"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import {
  Bold,
  Car,
  ChevronDown,
  CheckCircle,
  Eraser,
  Eye,
  GripVertical,
  Images,
  Italic,
  List,
  LoaderCircle,
  PenLine,
  Plus,
  AlertCircle,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createVehicle } from "@/features/admin/actions";
import { deletePhoto, uploadPhoto } from "@/features/documents/actions";

// DESIGN.md Section 8 Admin Screen D — Add Vehicle form. The single client
// leaf for this screen. Photo uploads use the staff upload action and the
// publish form submits fields supported by createVehicle.

const inputClasses =
  "h-12 w-full rounded-sm border border-stone bg-white px-4 font-body text-body text-ink shadow-sm transition-colors placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const labelClasses = "font-body text-small font-medium text-ink";

function Field({
  label,
  htmlFor,
  required = false,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={htmlFor} className={labelClasses}>
        {label}
        {required ? <span aria-hidden="true" className="text-danger"> *</span> : null}
      </label>
      {children}
    </div>
  );
}

function SelectField({
  label,
  id,
  options,
  required = false,
  defaultValue,
  className = "",
  name = id,
  errors,
}: {
  label: string;
  id: string;
  options: readonly (string | { value: string; label: string })[];
  required?: boolean;
  defaultValue?: string;
  className?: string;
  name?: string;
  errors?: FieldErrors;
}) {
  const fieldMessages = errors?.[name];
  const errorId = `${id}-error`;

  return (
    <Field label={label} htmlFor={id} required={required} className={className}>
      <div className="relative">
        <select
          id={id}
          name={name}
          required={required}
          defaultValue={
            defaultValue ??
            (typeof options[0] === "string" ? options[0] : options[0]?.value)
          }
          aria-required={required}
          aria-invalid={fieldMessages?.length ? true : undefined}
          aria-describedby={fieldMessages?.length ? errorId : undefined}
          className={`${inputClasses} appearance-none pr-10${fieldMessages?.length ? " border-danger" : ""}`}
        >
          {options.map((option) => (
            <option
              key={typeof option === "string" ? option : option.value}
              value={typeof option === "string" ? option : option.value}
            >
              {typeof option === "string" ? option : option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate"
          strokeWidth={1.5}
        />
      </div>
      {renderFieldErrors(fieldMessages, errorId)}
    </Field>
  );
}

function ToggleRow({
  id,
  title,
  description,
  icon: Icon,
  defaultChecked = false,
  name = id,
  errors,
}: {
  id: string;
  title: string;
  description: string;
  icon?: React.ElementType;
  defaultChecked?: boolean;
  name?: string;
  errors?: FieldErrors;
}) {
  const fieldMessages = errors?.[name];
  const errorId = `${id}-error`;

  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-stone bg-white p-4">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="flex items-center gap-2 font-body text-small font-medium text-ink">
          {Icon ? <Icon aria-hidden="true" className="size-5 text-champagne" strokeWidth={1.5} /> : null}
          {title}
        </label>
        <p className="font-body text-caption text-slate">{description}</p>
      </div>
      <input
        id={id}
        name={name}
        type="checkbox"
        role="switch"
        defaultChecked={defaultChecked}
        aria-invalid={fieldMessages?.length ? true : undefined}
        aria-describedby={fieldMessages?.length ? errorId : undefined}
        className="mt-1 size-5 shrink-0 rounded-full border-stone accent-ink"
      />
      {renderFieldErrors(fieldMessages, errorId)}
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  description,
  aside,
  children,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6 rounded-md border border-stone bg-white p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Icon aria-hidden="true" className="size-6 shrink-0 text-champagne" strokeWidth={1.5} />
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-h3 lg:text-h3-lg">{title}</h2>
            <p className="font-body text-small text-slate">{description}</p>
          </div>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

const MAX_VEHICLE_PHOTO_BYTES = 8 * 1024 * 1024;
const ACCEPTED_VEHICLE_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  cover: boolean;
  fileName: string;
  fileSize: string;
  status?: "uploading" | "uploaded" | "error" | "deleting";
  error?: string;
  path?: string;
  previewUrl?: string;
};

type FieldErrors = Record<string, string[]>;

function renderFieldErrors(messages: string[] | undefined, id: string) {
  if (!messages?.length) return null;

  return messages.map((message, index) => (
    <p
      key={`${id}-${index}`}
      id={index === 0 ? id : `${id}-${index}`}
      className="font-body text-small text-danger"
    >
      {message}
    </p>
  ));
}

function fieldClass(field: string, errors: FieldErrors) {
  return `${inputClasses}${errors[field]?.length ? " border-danger" : ""}`;
}

export function AddVehicleForm() {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [features, setFeatures] = useState<string[]>([]);
  const [featureEntry, setFeatureEntry] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploadPending, setUploadPending] = useState(false);
  const [submitPending, setSubmitPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formSuccess, setFormSuccess] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());

  function addFeature() {
    const feature = featureEntry.trim();
    if (!feature) return;

    if (features.length >= 50) {
      setFieldErrors((current) => ({
        ...current,
        features: ["A vehicle can list up to 50 features."],
      }));
      return;
    }

    setFeatures((current) => [...current, feature]);
    setFeatureEntry("");
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.features;
      return next;
    });
  }

  useEffect(
    () => () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    },
    [],
  );

  function handlePhotoSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    void uploadPhotos(files).catch(() =>
      setUploadError("Could not upload these photos. Please try again."),
    );
  }

  async function uploadPhotos(files: File[]) {
    if (files.length === 0) return;

    const availableSlots = Math.max(0, 12 - photos.length);
    if (availableSlots === 0) {
      setUploadError("The gallery is full. Remove a photo before adding another.");
      return;
    }

    setUploadError(
      files.length > availableSlots
        ? `Only ${availableSlots} more photo${availableSlots === 1 ? "" : "s"} fit in this gallery.`
        : "",
    );
    setUploadPending(true);

    try {
      for (const file of files.slice(0, availableSlots)) {
        const id = crypto.randomUUID();
        const hasAllowedType = ACCEPTED_VEHICLE_PHOTO_TYPES.includes(file.type);
        const previewUrl = hasAllowedType ? URL.createObjectURL(file) : "";

        if (previewUrl) previewUrls.current.add(previewUrl);

        const validationMessage = !hasAllowedType
          ? "Choose a JPG, PNG, or WebP image."
          : file.size > MAX_VEHICLE_PHOTO_BYTES
            ? "Choose an image smaller than 8 MB."
            : null;

        const photo: GalleryPhoto = {
          id,
          src: previewUrl,
          previewUrl,
          alt: `Vehicle photo: ${file.name}`,
          cover: false,
          fileName: file.name,
          fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
          status: validationMessage ? "error" : "uploading",
          ...(validationMessage ? { error: validationMessage } : {}),
        };
        setPhotos((current) => [...current, photo]);

        if (validationMessage) continue;

        try {
          const result = await uploadPhoto({
            file,
            purpose: "vehicle_photo",
          });

          if (!result.ok) {
            setPhotos((current) =>
              current.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      status: "error",
                      error:
                        result.error.fieldErrors?.file?.[0] ??
                        result.error.message,
                    }
                  : item,
              ),
            );
          } else {
            if (previewUrl && result.data.url) {
              URL.revokeObjectURL(previewUrl);
              previewUrls.current.delete(previewUrl);
            }
            setPhotos((current) =>
              current.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      src: result.data.url ?? item.src,
                      previewUrl: result.data.url ? "" : item.previewUrl,
                      path: result.data.path,
                      status: "uploaded",
                    }
                  : item,
              ),
            );
          }
        } catch {
          setPhotos((current) =>
            current.map((item) =>
              item.id === id
                ? {
                    ...item,
                    status: "error",
                    error: "Could not upload this photo. Please try again.",
                  }
                : item,
            ),
          );
        }
      }
    } finally {
      setUploadPending(false);
    }
  }

  function handlePhotoDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    void uploadPhotos(Array.from(event.dataTransfer.files)).catch(() =>
      setUploadError("Could not upload these photos. Please try again."),
    );
  }

  async function removePhoto(photo: GalleryPhoto) {
    if (photo.status === "uploading" || photo.status === "deleting") return;

    if (photo.path) {
      setPhotos((current) =>
        current.map((item) =>
          item.id === photo.id ? { ...item, status: "deleting" } : item,
        ),
      );
      try {
        const result = await deletePhoto({
          path: photo.path,
          purpose: "vehicle_photo",
        });
        if (!result.ok) {
          setPhotos((current) =>
            current.map((item) =>
              item.id === photo.id
                ? { ...item, status: "error", error: result.error.message }
                : item,
            ),
          );
          return;
        }
      } catch {
        setPhotos((current) =>
          current.map((item) =>
            item.id === photo.id
              ? {
                  ...item,
                  status: "error",
                  error: "Could not remove this photo. Please try again.",
                }
              : item,
          ),
        );
        return;
      }
    }

    if (photo.previewUrl) {
      URL.revokeObjectURL(photo.previewUrl);
      previewUrls.current.delete(photo.previewUrl);
    }
    setPhotos((current) => current.filter((item) => item.id !== photo.id));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitPending || uploadPending) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    setSubmitPending(true);
    setFormError("");
    setFormSuccess("");
    setFieldErrors({});

    try {
      const result = await createVehicle({
        make: String(data.get("make") ?? ""),
        model: String(data.get("model") ?? ""),
        trim: String(data.get("trim") ?? ""),
        year: String(data.get("year") ?? ""),
        price:
          data.get("vehicle-price-on-request") === "on"
            ? undefined
            : String(data.get("price") ?? ""),
        mileage: String(data.get("mileage") ?? ""),
        engineSize: String(data.get("engineSize") ?? ""),
        drivetrain: String(data.get("drivetrain") ?? ""),
        colour: String(data.get("colour") ?? ""),
        seats: String(data.get("seats") ?? ""),
        doors: String(data.get("doors") ?? ""),
        fuelType: String(data.get("fuelType") ?? ""),
        transmission: String(data.get("transmission") ?? ""),
        bodyType: String(data.get("bodyType") ?? ""),
        status: String(data.get("status") ?? ""),
        vin: String(data.get("vin") ?? ""),
        description: String(data.get("description") ?? ""),
        images: photos
          .filter((photo) => photo.status === "uploaded" && photo.path)
          .sort((left, right) => Number(right.cover) - Number(left.cover))
          .map((photo) => photo.src),
        features,
        featured: data.get("featured") === "on",
        negotiable: data.get("negotiable") === "on",
        newArrival: data.get("newArrival") === "on",
      });

      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setFormError(
          result.error.code === "VALIDATION"
            ? result.error.message
            : "Failed to add vehicle. Please try again.",
        );
        return;
      }

      form.reset();
      setPhotos([]);
      setFeatures([]);
      setFeatureEntry("");
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
      setFieldErrors({});
      setFormSuccess("Vehicle added successfully.");
    } catch {
      setFormError("Failed to add vehicle. Please try again.");
    } finally {
      setSubmitPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={submitPending}
      className="flex flex-col gap-8"
      noValidate
    >
      {formError ? (
        <div role="alert" className="flex items-start gap-2 rounded-sm bg-danger/10 p-3">
          <AlertCircle
            aria-hidden="true"
            className="size-5 shrink-0 text-danger"
            strokeWidth={1.5}
          />
          <p className="font-body text-small text-danger">{formError}</p>
        </div>
      ) : null}
      {formSuccess ? (
        <p role="status" className="flex items-center gap-2 rounded-sm bg-success/10 p-3 font-body text-small text-ink">
          <CheckCircle aria-hidden="true" className="size-5 text-success" strokeWidth={1.5} />
          {formSuccess}
        </p>
      ) : null}

      <SectionCard
        icon={Car}
        title="Basic Information"
        description="Core identity, naming, and customer-facing pricing."
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <SelectField
            label="Make"
            id="vehicle-make"
            name="make"
            required
            options={["Toyota", "Land Rover", "Mercedes-Benz", "BMW", "Porsche", "Audi", "Lexus"]}
            errors={fieldErrors}
          />
          <Field label="Model" htmlFor="vehicle-model" required>
            <input
              id="vehicle-model"
              name="model"
              type="text"
              required
              aria-required="true"
              aria-invalid={fieldErrors.model?.length ? true : undefined}
              aria-describedby={fieldErrors.model?.length ? "vehicle-model-error" : undefined}
              className={fieldClass("model", fieldErrors)}
            />
            {renderFieldErrors(fieldErrors.model, "vehicle-model-error")}
          </Field>
          <Field label="Trim / Edition" htmlFor="vehicle-trim">
            <input
              id="vehicle-trim"
              name="trim"
              type="text"
              aria-invalid={fieldErrors.trim?.length ? true : undefined}
              aria-describedby={fieldErrors.trim?.length ? "vehicle-trim-error" : undefined}
              className={fieldClass("trim", fieldErrors)}
            />
            {renderFieldErrors(fieldErrors.trim, "vehicle-trim-error")}
          </Field>
          <SelectField
            label="Year of Manufacture"
            id="vehicle-year"
            name="year"
            required
            options={["2024", "2023", "2022", "2021", "2020", "2019", "2018"]}
            errors={fieldErrors}
          />
          <SelectField
            label="Body Type"
            id="vehicle-body-type"
            name="bodyType"
            required
            options={[
              { value: "SUV", label: "SUV" },
              { value: "SEDAN", label: "Sedan" },
              { value: "HATCHBACK", label: "Hatchback" },
              { value: "PICKUP", label: "Pickup" },
              { value: "VAN", label: "Van" },
              { value: "LUXURY", label: "Luxury Saloon" },
            ]}
            errors={fieldErrors}
          />
          <Field label="Asking Price (KSh)" htmlFor="vehicle-price">
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute left-4 top-1/2 -translate-y-1/2 font-body text-body text-slate"
              >
                KSh
              </span>
              <input
                id="vehicle-price"
                name="price"
                type="text"
                inputMode="numeric"
                aria-invalid={fieldErrors.price?.length ? true : undefined}
                aria-describedby={fieldErrors.price?.length ? "vehicle-price-error" : undefined}
                className={`${fieldClass("price", fieldErrors)} pl-14`}
              />
            </div>
            {renderFieldErrors(fieldErrors.price, "vehicle-price-error")}
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ToggleRow
            id="vehicle-price-on-request"
            title="Price on request"
            description="Hides numeric price and displays 'Ask for price' to customers"
          />
          <ToggleRow
            id="vehicle-negotiable"
            name="negotiable"
            title="Price is negotiable"
            description="Let customers know the asking price can be discussed"
            errors={fieldErrors}
          />
        </div>
      </SectionCard>

      <SectionCard
        icon={SlidersHorizontal}
        title="Technical Specifications"
        description="Verified mechanical parameters and physical configuration."
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field label="Mileage (km)" htmlFor="vehicle-mileage">
            <input
              id="vehicle-mileage"
              name="mileage"
              type="text"
              inputMode="numeric"
              aria-invalid={fieldErrors.mileage?.length ? true : undefined}
              aria-describedby={fieldErrors.mileage?.length ? "vehicle-mileage-error" : undefined}
              className={fieldClass("mileage", fieldErrors)}
            />
            {renderFieldErrors(fieldErrors.mileage, "vehicle-mileage-error")}
          </Field>
          <Field label="Engine Size" htmlFor="vehicle-engine-size">
            <input
              id="vehicle-engine-size"
              name="engineSize"
              type="text"
              placeholder="e.g., 2.0L"
              aria-invalid={fieldErrors.engineSize?.length ? true : undefined}
              aria-describedby={fieldErrors.engineSize?.length ? "vehicle-engine-size-error" : undefined}
              className={fieldClass("engineSize", fieldErrors)}
            />
            {renderFieldErrors(fieldErrors.engineSize, "vehicle-engine-size-error")}
          </Field>
          <SelectField
            label="Drivetrain"
            id="vehicle-drivetrain"
            name="drivetrain"
            defaultValue=""
            options={[
              { value: "", label: "Select drivetrain" },
              { value: "4WD", label: "4WD" },
              { value: "AWD", label: "AWD" },
              { value: "FWD", label: "FWD" },
              { value: "RWD", label: "RWD" },
            ]}
            errors={fieldErrors}
          />
          <Field label="Colour" htmlFor="vehicle-colour">
            <input
              id="vehicle-colour"
              name="colour"
              type="text"
              placeholder="e.g., White"
              aria-invalid={fieldErrors.colour?.length ? true : undefined}
              aria-describedby={fieldErrors.colour?.length ? "vehicle-colour-error" : undefined}
              className={fieldClass("colour", fieldErrors)}
            />
            {renderFieldErrors(fieldErrors.colour, "vehicle-colour-error")}
          </Field>
          <div className="md:col-span-2">
            <h3 className="font-body text-small font-medium text-ink">Capacity</h3>
          </div>
          <Field label="Seats" htmlFor="vehicle-seats">
            <input
              id="vehicle-seats"
              name="seats"
              type="number"
              min={1}
              max={20}
              step={1}
              aria-invalid={fieldErrors.seats?.length ? true : undefined}
              aria-describedby={fieldErrors.seats?.length ? "vehicle-seats-error" : undefined}
              className={fieldClass("seats", fieldErrors)}
            />
            {renderFieldErrors(fieldErrors.seats, "vehicle-seats-error")}
          </Field>
          <Field label="Doors" htmlFor="vehicle-doors">
            <input
              id="vehicle-doors"
              name="doors"
              type="number"
              min={1}
              max={10}
              step={1}
              aria-invalid={fieldErrors.doors?.length ? true : undefined}
              aria-describedby={fieldErrors.doors?.length ? "vehicle-doors-error" : undefined}
              className={fieldClass("doors", fieldErrors)}
            />
            {renderFieldErrors(fieldErrors.doors, "vehicle-doors-error")}
          </Field>
          <SelectField
            label="Transmission"
            id="vehicle-transmission"
            name="transmission"
            options={[
              { value: "AUTOMATIC", label: "Automatic" },
              { value: "MANUAL", label: "Manual" },
              { value: "SEMI_AUTO", label: "Semi-automatic" },
            ]}
            errors={fieldErrors}
          />
          <SelectField
            label="Fuel Type"
            id="vehicle-fuel"
            name="fuelType"
            options={[
              { value: "DIESEL", label: "Diesel" },
              { value: "PETROL", label: "Petrol" },
              { value: "HYBRID", label: "Hybrid" },
              { value: "ELECTRIC", label: "Electric" },
              { value: "LPG", label: "LPG" },
            ]}
            errors={fieldErrors}
          />
          <Field label="VIN" htmlFor="vehicle-vin">
            <input
              id="vehicle-vin"
              name="vin"
              type="text"
              aria-invalid={fieldErrors.vin?.length ? true : undefined}
              aria-describedby={fieldErrors.vin?.length ? "vehicle-vin-error" : undefined}
              className={fieldClass("vin", fieldErrors)}
            />
            {renderFieldErrors(fieldErrors.vin, "vehicle-vin-error")}
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        icon={Eye}
        title="Status & Public Visibility"
        description="Set inventory status and homepage visibility."
      >
        <SelectField
          label="Listing Status"
          id="vehicle-status"
          name="status"
          options={[
            { value: "AVAILABLE", label: "In Stock (Available for Viewing & Sale)" },
            { value: "RESERVED", label: "Reserved (Deposit Received)" },
            { value: "SOLD", label: "Sold (Archived Deal)" },
            { value: "PENDING", label: "Incoming (In Transit / High Seas)" },
          ]}
          errors={fieldErrors}
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ToggleRow
            id="vehicle-featured"
            name="featured"
            icon={Star}
            title="Featured on Homepage"
            description="Showcase in the curated 8-vehicle carousel on the main landing page"
            errors={fieldErrors}
          />
          <ToggleRow
            id="vehicle-new-arrival"
            name="newArrival"
            title="Mark as new arrival"
            description="Show this vehicle in the new arrivals collection"
            errors={fieldErrors}
          />
        </div>
      </SectionCard>

      <SectionCard
        icon={Images}
        title="Photos & Documentation"
        description="High-resolution 4:3 exterior, interior, and detail shots. Minimum 12 photos recommended."
        aside={
          <span className="inline-flex items-center rounded-full bg-stone/40 px-2.5 py-1 font-body text-caption text-slate">
            {photos.length} of 12 photos
          </span>
        }
      >
        <div
          onDragOver={(event) => event.preventDefault()}
          onDrop={handlePhotoDrop}
          className="flex flex-col items-center gap-2 rounded-md border-2 border-dashed border-stone px-6 py-10 text-center"
        >
          <UploadCloud aria-hidden="true" className="size-8 text-mist" strokeWidth={1.5} />
          <p className="font-body text-body text-ink">
            Drag &amp; drop high-res photos here, or{" "}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="font-body text-body font-medium text-ink underline decoration-champagne decoration-1 underline-offset-4 transition-colors hover:text-champagne-dark"
            >
              browse files
            </button>
          </p>
          <p className="font-body text-caption text-slate">
            Supports JPG, PNG, WebP up to 8 MB each. First photo will be
            assigned as primary cover.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            aria-label="Upload vehicle photos"
            disabled={uploadPending || photos.length >= 12}
            onChange={handlePhotoSelection}
            className="sr-only"
          />
        </div>

        {uploadError ? (
          <p role="alert" className="font-body text-small text-danger">
            {uploadError}
          </p>
        ) : null}
        {renderFieldErrors(fieldErrors.images, "vehicle-images-error")}

        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {photos.map((photo) => (
            <li key={photo.id} className="relative overflow-hidden rounded-md border border-stone">
              <div className="relative aspect-card">
                {photo.src ? (
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(min-width: 768px) 25vw, 50vw"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-ivory text-mist">
                    <UploadCloud aria-hidden="true" className="size-8" strokeWidth={1.5} />
                  </div>
                )}
                <span
                  aria-hidden="true"
                  className="absolute left-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/90 text-slate"
                >
                  <GripVertical className="size-4" strokeWidth={1.5} />
                </span>
                {photo.status === "uploading" ? (
                  <span
                    role="status"
                    className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-ink/80 p-2 font-body text-caption text-white"
                  >
                    <LoaderCircle aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.5} />
                    Uploading…
                  </span>
                ) : null}
                <button
                  type="button"
                  aria-label={`Remove ${photo.fileName}`}
                  disabled={photo.status === "uploading" || photo.status === "deleting"}
                  onClick={() => void removePhoto(photo)}
                  className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/90 text-slate transition-colors hover:text-danger disabled:cursor-not-allowed disabled:text-mist"
                >
                  {photo.status === "deleting" ? (
                    <LoaderCircle aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.5} />
                  ) : (
                    <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
              <div className="p-2">
                {photo.cover ? (
                  <span className="inline-flex items-center rounded-full bg-ink px-2.5 py-1 font-body text-caption text-white">
                    Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((current) =>
                        current.map((item) => ({
                          ...item,
                          cover: item.id === photo.id,
                        })),
                      )
                    }
                    className="min-h-11 rounded-sm border border-ink px-3 font-body text-caption font-medium text-ink transition-colors hover:bg-ink hover:text-white"
                  >
                    Set as cover
                  </button>
                )}
                <p className="mt-1 truncate font-body text-caption text-slate">
                  {photo.fileName} · {photo.fileSize}
                </p>
                {photo.status === "error" && photo.error ? (
                  <p role="alert" className="mt-1 font-body text-caption text-danger">
                    {photo.error}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>

        <Button
          type="button"
          variant="secondary"
          className="self-start"
          disabled={uploadPending || photos.length >= 12}
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus aria-hidden="true" className="mr-2 size-5" strokeWidth={1.5} />
          Add photos
        </Button>
      </SectionCard>

      <SectionCard
        icon={PenLine}
        title="Description & Features"
        description="Add a customer-facing description and key vehicle features."
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="vehicle-overview" className={labelClasses}>
            Vehicle Overview &amp; Highlights
          </label>
          <div className="flex items-center gap-1 rounded-sm border border-stone bg-ivory p-1">
            {[
              { icon: Bold, label: "Bold" },
              { icon: Italic, label: "Italic" },
              { icon: List, label: "Bulleted list" },
              { icon: Eraser, label: "Clear formatting" },
            ].map((tool) => (
              <button
                key={tool.label}
                type="button"
                aria-label={tool.label}
                className="flex size-11 items-center justify-center rounded-sm text-slate transition-colors hover:bg-white hover:text-ink lg:size-10"
              >
                <tool.icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
              </button>
            ))}
          </div>
          <textarea
            id="vehicle-overview"
            name="description"
            rows={8}
            aria-invalid={fieldErrors.description?.length ? true : undefined}
            aria-describedby={fieldErrors.description?.length ? "vehicle-description-error" : undefined}
          className={`w-full rounded-sm border border-stone bg-white px-4 py-3 font-body text-body text-ink shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink${fieldErrors.description?.length ? " border-danger" : ""}`}
          />
          {renderFieldErrors(fieldErrors.description, "vehicle-description-error")}
        </div>
        <Field label="Features" htmlFor="vehicle-feature-entry">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="vehicle-feature-entry"
                type="text"
                value={featureEntry}
                maxLength={120}
                placeholder="e.g., Sunroof"
                aria-invalid={fieldErrors.features?.length ? true : undefined}
                aria-describedby={fieldErrors.features?.length ? "vehicle-features-error" : undefined}
                onChange={(event) => setFeatureEntry(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addFeature();
                  }
                }}
                className={fieldClass("features", fieldErrors)}
              />
              <Button type="button" variant="secondary" onClick={addFeature}>
                Add feature
              </Button>
            </div>
            {features.length ? (
              <ul className="flex flex-wrap gap-2" aria-label="Vehicle features">
                {features.map((feature, index) => (
                  <li
                    key={`${feature}-${index}`}
                    className="inline-flex items-center gap-2 rounded-full border border-stone bg-ivory px-3 py-2 font-body text-small text-ink"
                  >
                    {feature}
                    <button
                      type="button"
                      aria-label={`Remove ${feature}`}
                      onClick={() => {
                        setFeatures((current) =>
                          current.filter((_, featureIndex) => featureIndex !== index),
                        );
                        setFieldErrors((current) => {
                          const next = { ...current };
                          delete next.features;
                          return next;
                        });
                      }}
                      className="flex size-6 items-center justify-center rounded-full text-slate transition-colors hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    </button>
                    <input type="hidden" name="features" value={feature} />
                  </li>
                ))}
              </ul>
            ) : null}
            {renderFieldErrors(fieldErrors.features, "vehicle-features-error")}
          </div>
        </Field>
      </SectionCard>

      <div className="sticky bottom-0 z-30 flex flex-wrap items-center justify-between gap-3 border-t border-stone bg-white px-6 py-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" disabled={submitPending || uploadPending}>
            {submitPending ? (
              <LoaderCircle
                aria-hidden="true"
                className="mr-2 size-5 animate-spin"
                strokeWidth={1.5}
              />
            ) : (
              <Upload aria-hidden="true" className="mr-2 size-5" strokeWidth={1.5} />
            )}
            {submitPending ? "Adding vehicle…" : "Publish vehicle"}
          </Button>
        </div>
      </div>
    </form>
  );
}
