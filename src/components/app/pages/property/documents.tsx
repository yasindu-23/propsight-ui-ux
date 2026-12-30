"use client";

import { useState } from "react";
import { FileText, LayoutGrid, List, Search, Upload } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { documentKinds, guessKind } from "@/content/onboarding";
import { ofProperty, uid, update, type DocItem } from "@/lib/app-store";
import { btnGold, cn, input, label as labelCls } from "@/lib/ui";
import { Badge, SectionTitle, Tabs, ViewToggle, card } from "../../kit";
import { ConfirmDelete, FormButtons, RowActions, formPanel, useRowState, type SectionProps } from "./shared";

const TABS = ["All", "Legal", "Insurance", "Rates", "Invoices", "Other"] as const;
type Tab = (typeof TABS)[number];
const tabOf = (kind: string): Tab =>
  kind === "Lease" || kind === "Strata" ? "Legal" : kind === "Insurance" ? "Insurance" : kind === "Rates notice" ? "Rates" : kind === "Receipt or invoice" ? "Invoices" : "Other";
const sizeOf = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

/** Opens on All, so a file is never hidden behind a tab (staging put the lease under "Other"). */
export function Documents({ s, pid }: SectionProps) {
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const [adding, setAdding] = useState(false);
  const row = useRowState();
  const docs = ofProperty(s.documents, pid);
  const q = query.trim().toLowerCase();
  const shown = docs.filter((d) => (tab === "All" || tabOf(d.kind) === tab) && (!q || `${d.name} ${d.kind}`.toLowerCase().includes(q)));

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

      <Tabs label="Document type" value={tab} onChange={setTab} options={TABS.map((t) => ({ id: t, label: t, count: t === "All" ? docs.length : docs.filter((d) => tabOf(d.kind) === t).length }))} />
      <div className="flex items-center gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Search documents</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
          <input type="search" className={cn(input, "pl-9")} placeholder="Search documents" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <ViewToggle value={layout} onChange={setLayout} options={[{ id: "grid", label: "Show as cards", icon: LayoutGrid }, { id: "list", label: "Show as list", icon: List }]} />
      </div>

      {shown.length ? (
        <ul className={cn("grid grid-cols-1 gap-2.5", layout === "grid" && "gap-3 sm:grid-cols-2 xl:grid-cols-3")}>
          {shown.map((d) => (
            <li key={d.id} className={cn("rounded-xl border border-line bg-card px-4 py-3", row.editing === d.id && "sm:col-span-full")}>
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
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-peach text-gold-text">
                    <FileText aria-hidden="true" className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium" title={d.name}>
                      {d.name}
                    </span>
                    <span className="block text-xs text-muted">{layout === "grid" ? `${d.kind} · ${sizeOf(d.size)}` : sizeOf(d.size)}</span>
                  </span>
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
        <p className="rounded-xl border border-dashed border-rule px-4 py-8 text-center text-xs text-muted">{q ? "No documents match." : tab === "All" ? "No documents yet. Add your lease, insurance or rates notice." : `No ${tab.toLowerCase()} documents yet.`}</p>
      )}
    </section>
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
