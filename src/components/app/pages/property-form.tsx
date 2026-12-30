"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { SelectField, Stepper, TextField } from "@/components/app/controls";
import { propertyTypes, regions } from "@/content/onboarding";
import type { Country, Property } from "@/lib/app-store";
import { btnGold, btnOutline, cn, focusRing } from "@/lib/ui";

/**
 * One form to add a property or change its details (used by "Add property" and "Edit details").
 * Short on purpose: address, type, rooms and an optional value. Everything else is added later, section by section.
 */
export function PropertyForm({
  initial,
  submitLabel,
  onSave,
  onCancel,
}: {
  initial?: Property | null;
  submitLabel: string;
  onSave: (p: Property) => void;
  onCancel: () => void;
}) {
  const [p, setP] = useState<Property>(
    initial ?? { country: "AU", street: "", suburb: "", state: regions.AU.regions[0], postcode: "", type: "House", beds: 3, baths: 2, cars: 1, value: null },
  );
  const [errors, setErrors] = useState<Partial<Record<"street" | "suburb" | "postcode", string>>>({});
  const region = regions[p.country];
  const set = <K extends keyof Property>(k: K, v: Property[K]) => {
    setP((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const next: typeof errors = {};
        if (!p.street.trim()) next.street = "Enter the street address.";
        if (!p.suburb.trim()) next.suburb = "Enter the suburb or city.";
        if (!p.postcode.trim()) next.postcode = `Enter the ${region.postLabel.toLowerCase()}.`;
        setErrors(next);
        if (Object.keys(next).length) return;
        onSave({ ...p, street: p.street.trim(), suburb: p.suburb.trim(), postcode: p.postcode.trim() });
      }}
      className="space-y-5"
    >
      <div role="radiogroup" aria-label="Country" className="inline-flex gap-1 rounded-[var(--radius)] bg-card p-1">
        {(["AU", "US"] as Country[]).map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={p.country === c}
            onClick={() => setP((x) => ({ ...x, country: c, state: regions[c].regions[0] }))}
            className={cn("h-9 rounded-[var(--radius)] px-4 text-sm", focusRing, p.country === c ? "bg-white font-semibold text-ink" : "text-body")}
          >
            {regions[c].label}
          </button>
        ))}
      </div>

      <TextField label="Street address" value={p.street} error={errors.street} placeholder="e.g. 25 Military Road" autoFocus onChange={(e) => set("street", e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Suburb" value={p.suburb} error={errors.suburb} onChange={(e) => set("suburb", e.target.value)} />
        <SelectField label={region.regionLabel} value={p.state} onChange={(v) => set("state", v)} options={region.regions} />
        <TextField label={region.postLabel} value={p.postcode} error={errors.postcode} inputMode="numeric" onChange={(e) => set("postcode", e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Property type" value={p.type} onChange={(v) => set("type", v)} options={[...propertyTypes]} />
        <TextField
          label="Your estimate of its value"
          optional
          inputMode="numeric"
          value={p.value == null ? "" : String(p.value)}
          placeholder="e.g. 850000"
          onChange={(e) => {
            const n = parseInt(e.target.value.replace(/[^\d]/g, ""), 10);
            set("value", Number.isNaN(n) ? null : n);
          }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stepper label="Bedrooms" value={p.beds} onChange={(v) => set("beds", v)} />
        <Stepper label="Bathrooms" value={p.baths} onChange={(v) => set("baths", v)} />
        <Stepper label="Car spaces" value={p.cars} onChange={(v) => set("cars", v)} />
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button type="submit" className={btnGold("md")}>
          <Check aria-hidden="true" className="size-4" /> {submitLabel}
        </button>
        <button type="button" className={btnOutline("md")} onClick={onCancel}>
          <X aria-hidden="true" className="size-4" /> Cancel
        </button>
      </div>
    </form>
  );
}
