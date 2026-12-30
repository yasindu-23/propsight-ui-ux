"use client";

import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import type { AppState, ExtraProperty } from "@/lib/app-store";
import { btnGold, btnInk, btnOutline, cn, focusRing, panel } from "@/lib/ui";

/* Pieces every property section uses: each record is added, edited and removed in place. */

export type SectionProps = { s: AppState; p: ExtraProperty; pid: string };

export const formPanel = cn(panel, "grid grid-cols-1 gap-3 bg-card p-4 sm:grid-cols-2");
export const iconBtn = cn("inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-card hover:text-ink sm:size-8", focusRing);
export const textBtn = cn("inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-card hover:text-ink sm:h-8 sm:px-2.5 sm:text-xs", focusRing);

/** Reads "1,250" or "$1,250.50" as a number; anything else is 0. */
export const toNumber = (v: string) => parseFloat(v.replace(/[^\d.]/g, "")) || 0;
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Edit and delete icons for a row. `name` makes the labels say which record they act on. */
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit?: () => void; onDelete: () => void }) {
  return (
    <span className="flex shrink-0 items-center">
      {onEdit ? (
        <button type="button" className={iconBtn} onClick={onEdit} aria-label={`Edit ${name}`} title="Edit">
          <Pencil aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      <button type="button" className={cn(iconBtn, "hover:text-danger")} onClick={onDelete} aria-label={`Delete ${name}`} title="Delete">
        <Trash2 aria-hidden="true" className="size-4" />
      </button>
    </span>
  );
}

/** Inline "are you sure" in place of a row: no browser pop-ups. */
export function ConfirmDelete({ what, onYes, onNo }: { what: string; onYes: () => void; onNo: () => void }) {
  return (
    <div role="group" aria-label={`Delete this ${what}?`} className="flex flex-wrap items-center gap-2 rounded-lg bg-peach px-3 py-2">
      <span className="mr-auto text-sm font-medium">Delete this {what}?</span>
      <button type="button" className={btnInk("sm")} onClick={onYes}>
        <Trash2 aria-hidden="true" className="size-3.5" /> Yes, delete
      </button>
      <button type="button" className={btnOutline("sm")} onClick={onNo}>
        <X aria-hidden="true" className="size-3.5" /> Cancel
      </button>
    </div>
  );
}

/** Save + Cancel at the end of an inline form. */
export function FormButtons({ save, onCancel }: { save: string; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:col-span-full">
      <button type="submit" className={btnGold("md")}>
        <Check aria-hidden="true" className="size-4" /> {save}
      </button>
      <button type="button" className={textBtn} onClick={onCancel}>
        <X aria-hidden="true" className="size-3.5" /> Cancel
      </button>
    </div>
  );
}

/** Rows being edited or deleted, one at a time. */
export function useRowState() {
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  return {
    editing,
    deleting,
    edit: (id: string | null) => {
      setDeleting(null);
      setEditing(id);
    },
    del: (id: string | null) => {
      setEditing(null);
      setDeleting(id);
    },
  };
}
