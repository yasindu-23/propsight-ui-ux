"use client";

import { useState } from "react";
import { FileText, Folder, LayoutGrid, List, Lock, Upload } from "lucide-react";
import { SelectField, Switch, TextField } from "@/components/app/controls";
import { documentKinds, guessKind } from "@/content/onboarding";
import { ofProperty, uid, update, type AppState, type DocItem } from "@/lib/app-store";
import { iconOf } from "@/lib/icons";
import { btnGold, btnOutline, cn, focusRing, label as labelCls } from "@/lib/ui";
import { Badge, FilterBar, IconTile, Modal, SearchBox, SectionTitle, SortSelect, Tabs, ViewToggle, card, inset } from "../../kit";
import { ConfirmDelete, FormButtons, RowActions, formPanel, useRowState, type SectionProps } from "./shared";

const TABS = ["All", "Legal", "Insurance", "Rates", "Invoices", "Other"] as const;
type Tab = (typeof TABS)[number];
const tabOf = (kind: string): Tab =>
  kind === "Lease" || kind === "Strata" ? "Legal" : kind === "Insurance" ? "Insurance" : kind === "Rates notice" ? "Rates" : kind === "Receipt or invoice" ? "Invoices" : "Other";
const SORTS = ["Order added", "Name A to Z", "Type", "Largest first"] as const;
export const sizeOf = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

/** Opens on All, so a file is never hidden behind a tab (staging put the lease under "Other"). */
export function Documents({ s, pid }: SectionProps) {
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const [sort, setSort] = useState<string>(SORTS[0]);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const row = useRowState();
  const docs = ofProperty(s.documents, pid);
  const opened = docs.find((d) => d.id === openId);
  const q = query.trim().toLowerCase();
  const shown = docs.filter((d) => (tab === "All" || tabOf(d.kind) === tab) && (!q || `${d.name} ${d.kind}`.toLowerCase().includes(q)));
  if (sort === "Name A to Z") shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "Type") shown.sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
  if (sort === "Largest first") shown.sort((a, b) => b.size - a.size);

  return (
    <section aria-label="Documents" className={cn(card, "space-y-4")}>
      <SectionTitle
        icon={FileText}
        title="Documents"
        right={
          !adding ? (
            <button type="button" className={btnGold("sm")} onClick={() => setAdding(true)}>
              <Upload aria-hidden="true" className="size-3.5" /> Add document
            </button>
          ) : null
        }
      />
      {adding ? (
        <AddDocs
          onCancel={() => setAdding(false)}
          onDone={(files, kind) => {
            update((st) => ({ documents: [...st.documents, ...files.map((f) => ({ id: uid(), name: f.name, size: f.size, kind, propertyId: pid }))] }));
            setAdding(false);
            setTab(tabOf(kind)); // show the tab the upload landed in
          }}
        />
      ) : null}

      <Tabs label="Document type" value={tab} onChange={setTab} options={TABS.map((t) => ({ id: t, label: t, icon: iconOf(t, Folder), count: t === "All" ? docs.length : docs.filter((d) => tabOf(d.kind) === t).length }))} />
      <FilterBar
        label="Filter documents"
        shown={shown.length}
        total={docs.length}
        onClear={
          q || tab !== "All"
            ? () => {
                setQuery("");
                setTab("All");
              }
            : undefined
        }
      >
        <SearchBox label="Search documents" placeholder="Search documents" value={query} onChange={setQuery} />
        <SortSelect value={sort} options={SORTS} onChange={setSort} />
        <ViewToggle value={layout} onChange={setLayout} options={[{ id: "grid", label: "Show as cards", icon: LayoutGrid }, { id: "list", label: "Show as list", icon: List }]} />
      </FilterBar>

      {shown.length ? (
        <ul className={cn("grid grid-cols-1 gap-2.5", layout === "grid" && "gap-3 sm:grid-cols-2 xl:grid-cols-3")}>
          {shown.map((d) => (
            <li key={d.id} className={cn(inset, "px-4 py-3", row.editing === d.id && "sm:col-span-full")}>
              {row.editing === d.id ? (
                <EditDoc
                  d={d}
                  onCancel={() => row.edit(null)}
                  onSave={(v) => {
                    update((st) => ({ documents: st.documents.map((x) => (x.id === d.id ? { ...x, ...v, sample: false } : x)) }));
                    row.edit(null);
                  }}
                />
              ) : row.deleting === d.id ? (
                <ConfirmDelete what="document" onNo={() => row.del(null)} onYes={() => update((st) => ({ documents: st.documents.filter((x) => x.id !== d.id) }))} />
              ) : (
                <div className="flex items-center gap-3">
                  <IconTile icon={iconOf(d.kind)} size="md" />
                  <button type="button" aria-haspopup="dialog" onClick={() => setOpenId(d.id)} className={cn("group min-w-0 flex-1 rounded-sm text-left", focusRing)}>
                    <span className="block truncate text-sm font-medium group-hover:underline" title={d.name}>
                      {d.name}
                    </span>
                    <span className="block text-xs text-muted">{[layout === "grid" ? d.kind : "", sizeOf(d.size), d.sharedWith?.length ? `shared with ${d.sharedWith.length}` : ""].filter(Boolean).join(", ")}</span>
                  </button>
                  {layout === "list" ? (
                    <span className="max-sm:hidden">
                      <Badge>{d.kind}</Badge>
                    </span>
                  ) : null}
                  <RowActions name={d.name} onEdit={() => row.edit(d.id)} onDelete={() => row.del(d.id)} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-rule px-4 py-8 text-center text-sm text-muted">{q ? "No documents match." : tab === "All" ? "No documents yet. Add your lease, insurance or rates notice." : `No ${tab.toLowerCase()} documents yet.`}</p>
      )}
      {opened ? <DocPopup s={s} d={opened} pid={pid} onClose={() => setOpenId(null)} /> : null}
    </section>
  );
}

/** One document: what it is, whose it is, and who may read it. */
function DocPopup({ s, d, pid, onClose }: { s: AppState; d: DocItem; pid: string; onClose: () => void }) {
  const shared = d.sharedWith ?? [];
  const people = [...(s.accountant.invited ? [{ name: s.accountant.name || s.accountant.email, email: s.accountant.email, role: "Accountant" }] : []), ...ofProperty(s.team, pid)];
  const tenant = s.tenants.find((t) => t.id === d.tenantId)?.name;
  const facts = [
    ["Type", d.kind],
    ["Size", sizeOf(d.size)],
    ...(tenant ? [["Tenant", tenant]] : []),
  ];
  return (
    <Modal
      icon={iconOf(d.kind)}
      title={d.name}
      onClose={onClose}
      footer={
        <button type="button" className={btnOutline("md")} onClick={onClose}>
          Close
        </button>
      }
    >
      <dl className={cn(inset, "grid grid-cols-2 gap-4 p-4 text-sm")}>
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="mt-0.5 font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-6 text-lg font-medium">Who can read it</h3>
      {people.length ? (
        <ul className="mt-2 divide-y divide-line">
          {people.map((p) => (
            <li key={p.email} className="py-3">
              <Switch
                label={p.name}
                text={p.role}
                checked={shared.includes(p.email)}
                onChange={(on) => update((st) => ({ documents: st.documents.map((x) => (x.id === d.id ? { ...x, sample: false, sharedWith: on ? [...shared, p.email] : shared.filter((e) => e !== p.email) } : x)) }))}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 flex items-center gap-2 text-sm text-muted">
          <Lock aria-hidden="true" className="size-4 shrink-0" /> Only you. Invite someone from Team to share it.
        </p>
      )}
      <p className="mt-4 text-xs text-muted">Demo: the file itself isn&apos;t stored, so it can&apos;t be opened here.</p>
    </Modal>
  );
}

function EditDoc({ d, onSave, onCancel }: { d: DocItem; onSave: (v: { name: string; kind: string }) => void; onCancel: () => void }) {
  const [f, setF] = useState({ name: d.name, kind: documentKinds.includes(d.kind) ? d.kind : "Other" });
  return (
    <form
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      aria-label={`Edit ${d.name}`}
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ name: f.name.trim() || d.name, kind: f.kind });
      }}
    >
      <TextField label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <SelectField label="Type" value={f.kind} options={documentKinds} onChange={(v) => setF({ ...f, kind: v || f.kind })} />
      <FormButtons save="Save changes" onCancel={onCancel} />
    </form>
  );
}

function AddDocs({ onDone, onCancel }: { onDone: (files: File[], kind: string) => void; onCancel: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [kind, setKind] = useState(documentKinds[0]);
  const [error, setError] = useState("");
  return (
    <form
      className={formPanel}
      aria-label="Add a document"
      onSubmit={(e) => {
        e.preventDefault();
        if (!files.length) return setError("Choose a file first.");
        onDone(files, kind);
      }}
    >
      <div>
        <label htmlFor="doc-file" className={labelCls}>
          File
        </label>
        <input
          id="doc-file"
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.heic"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "doc-file-err" : undefined}
          className="block w-full text-sm text-muted file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-line file:bg-white file:px-3 file:text-sm file:font-medium file:text-ink hover:file:border-rule"
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            setFiles(list);
            setError("");
            if (list[0]) setKind(guessKind(list[0].name));
          }}
        />
        {error ? (
          <p id="doc-file-err" className="mt-1 text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <SelectField label="Type" value={kind} options={documentKinds} onChange={(v) => setKind(v || kind)} />
      <p className="text-xs text-muted sm:col-span-2">Demo: the file name and size are saved, not the file.</p>
      <FormButtons save={files.length > 1 ? `Save ${files.length} files` : "Save document"} onCancel={onCancel} />
    </form>
  );
}
