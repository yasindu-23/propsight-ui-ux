"use client";

import { useMemo, useRef, useState } from "react";
import {
  BellRing,
  Building,
  Building2,
  Calculator,
  Check,
  Ellipsis,
  FileText,
  FolderOpen,
  Landmark,
  MapPinned,
  Newspaper,
  Receipt,
  Share2,
  TrendingUp,
  Wrench,
  Columns2,
  DoorOpen,
  HandCoins,
  Handshake,
  Home,
  HouseCog,
  HouseHeart,
  Houses,
  LandPlot,
  MapPin,
  Search,
  Store,
  Trees,
  User,
  Users,
} from "lucide-react";
import { ChoiceCard, Dropdown, Stepper, Switch, TextField } from "@/components/app/controls";
import { useWizard, WizardShell } from "@/components/app/wizard-shell";
import { addressBook, goals, heardFrom, intentions, propertyTypes, regions } from "@/content/onboarding";
import { initials, update, type AppState, type Country, type Intention, type Property } from "@/lib/app-store";
import { cn, focusRing, label as labelCls } from "@/lib/ui";

const intentionIcons: Record<Intention, React.ReactNode> = {
  // Each icon shows what the person does with property, not a generic building.
  "owner-occupier": <HouseHeart aria-hidden="true" className="size-5" />,
  investor: <HandCoins aria-hidden="true" className="size-5" />,
  portfolio: <Houses aria-hidden="true" className="size-5" />,
  agent: <Handshake aria-hidden="true" className="size-5" />,
  manager: <HouseCog aria-hidden="true" className="size-5" />,
};

/* ---------- 1. Set your intention ---------- */

export function StepIntention({ s }: { s: AppState }) {
  const { next } = useWizard(1);
  const [value, setValue] = useState<Intention | null>(s.intention);
  const [error, setError] = useState("");

  return (
    <WizardShell
      n={1}
      error={error}
      onContinue={() => {
        if (!value) return setError("Choose the option that fits you best to continue.");
        update({ intention: value });
        next();
      }}
    >
      <div role="radiogroup" aria-label="What brings you to Propsights?" className="grid gap-3 sm:grid-cols-2">
        {intentions.map((o, i) => (
          <ChoiceCard
            key={o.id}
            large
            className={cn("h-full", i === intentions.length - 1 && intentions.length % 2 === 1 && "sm:col-span-2")}
            role="radio"
            checked={value === o.id}
            onToggle={() => {
              setValue(o.id);
              setError("");
            }}
            title={o.title}
            text={o.text}
            icon={intentionIcons[o.id]}
          />
        ))}
      </div>
    </WizardShell>
  );
}

/* ---------- 2. What you're after ---------- */

// One icon and a short label per goal: each card fits on one line, so all 8 and the question below
// fit on one screen with no scrolling. The saved value stays the full goal text.
const goalUI: Record<string, { label: string; icon: React.ReactNode }> = {
  "Collect and organise expenses": { label: "Track expenses", icon: <Receipt aria-hidden="true" className="size-5" /> },
  "Remind me about tasks and renewals": { label: "Reminders and renewals", icon: <BellRing aria-hidden="true" className="size-5" /> },
  "Research suburbs for investment": { label: "Research suburbs", icon: <MapPinned aria-hidden="true" className="size-5" /> },
  "Prepare accountant-ready reports": { label: "Reports for my accountant", icon: <FileText aria-hidden="true" className="size-5" /> },
  "Track my property's value": { label: "Property value", icon: <TrendingUp aria-hidden="true" className="size-5" /> },
  "Manage repairs and maintenance": { label: "Repairs and maintenance", icon: <Wrench aria-hidden="true" className="size-5" /> },
  "Keep documents in one place": { label: "Documents in one place", icon: <FolderOpen aria-hidden="true" className="size-5" /> },
  "Work with my agent or manager": { label: "Work with my agent", icon: <Handshake aria-hidden="true" className="size-5" /> },
};

const heardIcons: Record<string, React.ReactNode> = {
  "Google search": <Search aria-hidden="true" className="size-4" />,
  "Social media": <Share2 aria-hidden="true" className="size-4" />,
  "A friend or family member": <Users aria-hidden="true" className="size-4" />,
  "My accountant": <Calculator aria-hidden="true" className="size-4" />,
  "My mortgage broker": <Landmark aria-hidden="true" className="size-4" />,
  "News or podcast": <Newspaper aria-hidden="true" className="size-4" />,
  Other: <Ellipsis aria-hidden="true" className="size-4" />,
};

export function StepGoals({ s }: { s: AppState }) {
  const { next } = useWizard(2);
  const [picked, setPicked] = useState<string[]>(s.goals);
  const [source, setSource] = useState(s.heardFrom);
  const [error, setError] = useState("");

  const toggle = (g: string) => {
    setError("");
    setPicked((p) => (p.includes(g) ? p.filter((x) => x !== g) : [...p, g]));
  };

  return (
    <WizardShell
      n={2}
      error={error}
      onContinue={() => {
        if (!picked.length) return setError("Pick at least one thing you'd like help with.");
        update({ goals: picked, heardFrom: source });
        next();
      }}
    >
      <fieldset>
        <legend className="sr-only">What do you want Propsights to do for you?</legend>
        {/* Compact cards so all 8 goals and the question below fit on one screen, no scrolling. */}
        <div className="grid gap-2 sm:grid-cols-2">
          {goals.map((g) => (
            <ChoiceCard
              key={g}
              role="checkbox"
              checked={picked.includes(g)}
              onToggle={() => toggle(g)}
              title={goalUI[g]?.label ?? g}
              icon={goalUI[g]?.icon}
              compact
              className="h-full"
            />
          ))}
        </div>
      </fieldset>

      {/* Full width, so it lines up with the card grid above. */}
      <div className="mt-4">
        <Dropdown label="How did you hear about us?" optional value={source} onChange={setSource} options={heardFrom} icons={heardIcons} />
      </div>
    </WizardShell>
  );
}

/* ---------- 3. Add your property ---------- */

const typeIcons: Record<string, React.ReactNode> = {
  House: <Home aria-hidden="true" className="size-5" />,
  Apartment: <Building2 aria-hidden="true" className="size-5" />,
  Townhouse: <Building aria-hidden="true" className="size-5" />,
  Unit: <DoorOpen aria-hidden="true" className="size-5" />,
  Villa: <Trees aria-hidden="true" className="size-5" />,
  Duplex: <Columns2 aria-hidden="true" className="size-5" />,
  Land: <LandPlot aria-hidden="true" className="size-5" />,
  Commercial: <Store aria-hidden="true" className="size-5" />,
};

const blankProperty = (country: Country): Property => ({
  country,
  street: "",
  suburb: "",
  state: "",
  postcode: "",
  type: "",
  beds: 3,
  baths: 2,
  cars: 1,
  value: null,
});

type PropErrors = Partial<Record<"street" | "suburb" | "state" | "postcode" | "type", string>>;

export function StepProperty({ s }: { s: AppState }) {
  const { next } = useWizard(3);
  const [p, setP] = useState<Property>(s.property ?? blankProperty("AU"));
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [errors, setErrors] = useState<PropErrors>({});
  const [busy, setBusy] = useState(false);
  const region = regions[p.country];
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return addressBook.filter((a) => a.country === p.country && `${a.street} ${a.suburb} ${a.state} ${a.postcode}`.toLowerCase().includes(q)).slice(0, 5);
  }, [query, p.country]);

  const set = <K extends keyof Property>(k: K, v: Property[K]) => {
    setP((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function pick(a: (typeof addressBook)[number]) {
    setP((x) => ({ ...x, street: a.street, suburb: a.suburb, state: a.state, postcode: a.postcode }));
    setErrors({});
    setQuery(`${a.street}, ${a.suburb} ${a.state}`);
    setOpen(false);
  }

  function submit() {
    const e: PropErrors = {};
    if (!p.street.trim()) e.street = "Enter the street address.";
    if (!p.suburb.trim()) e.suburb = p.country === "AU" ? "Enter the suburb." : "Enter the city.";
    if (!p.state) e.state = "Choose a state.";
    if (!/^\d{4,5}$/.test(p.postcode.trim())) e.postcode = p.country === "AU" ? "Enter a 4-digit postcode." : "Enter a 5-digit ZIP code.";
    if (!p.type) e.type = "Choose the property type.";
    setErrors(e);
    if (Object.keys(e).length) return;
    // One click saves and moves on (staging needed two clicks).
    setBusy(true);
    setTimeout(() => {
      update((st) => ({ property: p, profile: { ...st.profile, dial: st.profile.phone ? st.profile.dial : regions[p.country].dial } }));
      next();
    }, 450);
  }

  const missing = Object.values(errors).filter(Boolean).length;

  return (
    <WizardShell n={3} busy={busy} continueLabel={busy ? "Saving property…" : undefined} error={missing ? "Check the highlighted fields." : undefined} onContinue={submit}>
      {/* Owner: this step is long, so it scrolls in a clear top-to-bottom order instead of being
          squeezed onto one screen. One topic per row, with room between them. */}
      <div className="space-y-7">
        <div>
          <span className={labelCls}>Country</span>
          <div role="radiogroup" aria-label="Country" className="inline-flex rounded-[var(--radius)] border border-line bg-card p-1">
            {(Object.keys(regions) as Country[]).map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={p.country === c}
                onClick={() => {
                  if (c === p.country) return;
                  setP((x) => ({ ...blankProperty(c), type: x.type, beds: x.beds, baths: x.baths, cars: x.cars, value: x.value }));
                  setQuery("");
                }}
                className={cn("h-9 rounded-[var(--radius)] px-4 text-sm transition-colors", focusRing, p.country === c ? "bg-white text-ink ring-1 ring-line" : "text-muted hover:text-ink")}
              >
                {regions[c].label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <label htmlFor="address-search" className={labelCls}>
            Find the address
          </label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="address-search"
              role="combobox"
              aria-expanded={open && results.length > 0}
              aria-controls="address-results"
              aria-autocomplete="list"
              aria-activedescendant={open && results[active] ? `addr-${active}` : undefined}
              autoComplete="off"
              placeholder="Start typing, e.g. 25 Military Road…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
                setActive(0);
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 120)}
              onKeyDown={(e) => {
                if (!results.length) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((i) => (i + 1) % results.length);
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((i) => (i - 1 + results.length) % results.length);
                } else if (e.key === "Enter" && open) {
                  e.preventDefault();
                  pick(results[active]);
                } else if (e.key === "Escape") setOpen(false);
              }}
              className="h-11 w-full rounded-[var(--radius)] border border-line bg-white pl-10 pr-3.5 text-base text-ink placeholder:text-muted/70 focus-visible:border-rule focus-visible:outline-none sm:text-[15px]"
            />
          </div>
          {open && results.length ? (
            <ul id="address-results" ref={listRef} role="listbox" className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-[var(--radius)] border border-line bg-white py-1">
              {results.map((a, i) => (
                <li
                  key={a.street}
                  id={`addr-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(a);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={cn("flex cursor-pointer items-center gap-3 px-3.5 py-2.5 text-[15px]", i === active && "bg-card")}
                >
                  <MapPin aria-hidden="true" className="size-4 shrink-0 text-gold-text" />
                  <span>
                    <span className="font-semibold">{a.street}</span>
                    <span className="text-muted">
                      , {a.suburb} {a.state} {a.postcode}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-1.5 text-sm text-muted">Pick a match to fill in the fields below, or type them yourself.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-12">
          <TextField className="sm:col-span-12" label="Street address" value={p.street} onChange={(e) => set("street", e.target.value)} error={errors.street} autoComplete="address-line1" />
          <TextField
            className="sm:col-span-6"
            label={p.country === "AU" ? "Suburb" : "City"}
            value={p.suburb}
            onChange={(e) => set("suburb", e.target.value)}
            error={errors.suburb}
            autoComplete="address-level2"
          />
          <div className="sm:col-span-3">
            <Dropdown label={region.regionLabel} value={p.state} onChange={(v) => set("state", v)} options={region.regions} placeholder="–" error={errors.state} />
          </div>
          <TextField
            className="sm:col-span-3"
            label={region.postLabel}
            inputMode="numeric"
            maxLength={p.country === "AU" ? 4 : 5}
            value={p.postcode}
            onChange={(e) => set("postcode", e.target.value.replace(/\D/g, ""))}
            error={errors.postcode}
            autoComplete="postal-code"
          />
        </div>

        <fieldset>
          <legend className={labelCls}>Property type</legend>
          <div role="radiogroup" aria-label="Property type" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {propertyTypes.map((t) => {
              const on = p.type === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set("type", t)}
                  className={cn(
                    "ps-press flex h-12 items-center gap-2.5 rounded-[var(--radius)] border bg-white px-3 text-[15px]",
                    focusRing,
                    on ? "border-line bg-peach/70 text-ink" : "border-line text-ink hover:border-rule",
                  )}
                >
                  {/* Owner: the icon turns orange when picked; every other icon stays ink. */}
                  <span className={cn("transition-colors", on ? "text-gold-text" : "text-ink")}>{typeIcons[t]}</span>
                  <span className="min-w-0 flex-1 text-left">{t}</span>
                  {on ? <Check aria-hidden="true" className="size-4 shrink-0 text-gold-text" strokeWidth={3} /> : null}
                </button>
              );
            })}
          </div>
          {errors.type ? <p className="mt-1.5 text-xs font-medium text-danger">{errors.type}</p> : null}
        </fieldset>

        <div className="flex flex-wrap gap-x-10 gap-y-5">
          <Stepper label="Bedrooms" value={p.beds} onChange={(v) => set("beds", v)} />
          <Stepper label="Bathrooms" value={p.baths} onChange={(v) => set("baths", v)} />
          <Stepper label="Car spaces" value={p.cars} onChange={(v) => set("cars", v)} />
        </div>

        <div className="max-w-xs">
          <label htmlFor="value" className={labelCls}>
            What do you think it&apos;s worth? <span className="font-normal text-muted">(optional)</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-muted">{p.country === "AU" ? "A$" : "US$"}</span>
            <input
              id="value"
              inputMode="numeric"
              autoComplete="off"
              placeholder="1,250,000"
              value={p.value == null ? "" : p.value.toLocaleString("en-AU")}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                set("value", digits ? Number(digits) : null);
              }}
              className="h-11 w-full rounded-[var(--radius)] border border-line bg-white pl-12 pr-3.5 text-base tabular-nums text-ink placeholder:text-muted/60 focus-visible:border-rule focus-visible:outline-none sm:text-[15px]"
            />
          </div>
          <p className="mt-1.5 text-sm text-muted">Shown as &quot;Your estimate&quot;. We never replace it with a guess.</p>
        </div>
      </div>
    </WizardShell>
  );
}

/* ---------- 4. Build your profile ---------- */

export function StepProfile({ s }: { s: AppState }) {
  const { next } = useWizard(4);
  // Name starts empty: staging pre-filled the email here and then never saved the real name.
  const [name, setName] = useState(s.profile.name);
  const [dial, setDial] = useState(s.profile.dial);
  const [phone, setPhone] = useState(s.profile.phone);
  const [whatsapp, setWhatsapp] = useState(s.profile.whatsapp);
  const [photo, setPhoto] = useState(s.profile.photo);
  const [error, setError] = useState("");

  async function onPhoto(file?: File) {
    if (!file) return;
    setPhoto(await shrinkImage(file, 240));
  }

  return (
    <WizardShell
      n={4}
      error={error}
      onContinue={() => {
        if (name.trim().length < 2) return setError("Enter your full name so your accountant and agent know who you are.");
        update((st) => ({ profile: { ...st.profile, name: name.trim(), dial, phone: phone.trim(), whatsapp: whatsapp && !!phone.trim(), photo } }));
        next();
      }}
    >
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="size-16 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-ink font-display text-xl font-semibold text-white">
              {name.trim() ? initials(name) : <User className="size-6" />}
            </span>
          )}
          <div>
            <label className={cn("inline-flex h-9 cursor-pointer items-center rounded-[var(--radius)] border border-line bg-white px-4 text-sm font-semibold text-ink hover:border-rule focus-within:ring-2 focus-within:ring-gold")}>
              {photo ? "Change photo" : "Add a photo"}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/heic" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
            <p className="mt-1 text-xs text-muted">Optional. JPG, PNG, WebP or HEIC.</p>
          </div>
        </div>

        <TextField
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Sam Taylor…"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
          error={error && name.trim().length < 2 ? " " : undefined}
        />
        <TextField label="Email" value={s.session?.email ?? ""} readOnly aria-describedby="email-note" />
        <p id="email-note" className="-mt-4 text-sm text-muted">
          This is the email you signed in with.
        </p>

        <div>
          <label htmlFor="phone" className={labelCls}>
            Mobile <span className="font-normal text-muted">(optional)</span>
          </label>
          <div className="flex gap-2">
            <select
              aria-label="Country code"
              value={dial}
              onChange={(e) => setDial(e.target.value)}
              className="h-11 w-[104px] shrink-0 rounded-[var(--radius)] border border-line bg-white px-3 text-base sm:text-[15px] focus-visible:border-rule focus-visible:outline-none"
            >
              <option value="+61">AU +61</option>
              <option value="+1">US +1</option>
              <option value="+64">NZ +64</option>
              <option value="+44">UK +44</option>
            </select>
            <input
              id="phone"
              type="tel"
              autoComplete="tel-national"
              placeholder={dial === "+1" ? "(555) 123 4567…" : "412 345 678…"}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 w-full rounded-[var(--radius)] border border-line bg-white px-3.5 text-base text-ink placeholder:text-muted/60 focus-visible:border-rule focus-visible:outline-none sm:text-[15px]"
            />
          </div>
        </div>

        <div className="rounded-[var(--radius)] border border-line p-4">
          <Switch
            label="WhatsApp reminders"
            text={
              whatsapp && !phone.trim()
                ? "Add your mobile number above so we can send them."
                : "Get renewals and task reminders on WhatsApp."
            }
            checked={whatsapp}
            onChange={(on) => {
              setWhatsapp(on);
              // Turned on with no number yet: take the user straight to the field that is missing.
              if (on && !phone.trim()) document.getElementById("phone")?.focus();
            }}
          />
        </div>

      </div>
    </WizardShell>
  );
}

/** Resize an image in the browser so it fits in localStorage. */
export function shrinkImage(file: File, max = 640): Promise<string | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null); // e.g. HEIC in browsers that can't show it: keep the file, no thumbnail
    };
    img.src = url;
  });
}
