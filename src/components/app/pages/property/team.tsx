"use client";

import { useState } from "react";
import { Mail, UserPlus, Users } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { initials, ofProperty, uid, update } from "@/lib/app-store";
import { btnGold, btnOutline, cn } from "@/lib/ui";
import { Badge, SectionTitle, card } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { ConfirmDelete, FormButtons, RowActions, formPanel, textBtn, type SectionProps } from "./shared";

const ROLES = ["Property manager", "Agent", "Co-owner", "Tradesperson"];

export function Team({ s, pid }: SectionProps) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [resent, setResent] = useState<string[]>([]);
  const [f, setF] = useState({ name: "", email: "", role: ROLES[0] });
  const [error, setError] = useState<{ name?: string; email?: string }>({});
  const team = ofProperty(s.team, pid);
  const members = team.filter((m) => m.status === "Active");
  const acc = s.accountant;
  const pending = [...(acc.invited ? [{ id: "accountant", name: acc.name || acc.email, email: acc.email, role: "Accountant" }] : []), ...team.filter((m) => m.status === "Invited")];
  const remove = (id: string) => {
    update((st) => (id === "accountant" ? { accountant: { ...st.accountant, invited: false } } : { team: st.team.filter((x) => x.id !== id) }));
    setRemoving(null);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <section aria-label="Members" className={card}>
        <SectionTitle
          icon={Users}
          title={`Members (${members.length + 1})`}
          right={
            !adding ? (
              <button type="button" className={btnGold("sm")} onClick={() => setAdding(true)}>
                <UserPlus aria-hidden="true" className="size-3.5" /> Invite
              </button>
            ) : null
          }
        />
        {adding ? (
          <form
            className={cn(formPanel, "mt-3 lg:grid-cols-3")}
            aria-label="Invite someone"
            onSubmit={(e) => {
              e.preventDefault();
              const bad = { name: f.name.trim() ? undefined : "Add their name.", email: /^\S+@\S+\.\S+$/.test(f.email.trim()) ? undefined : "Enter a valid email." };
              if (bad.name || bad.email) return setError(bad);
              update((st) => ({ team: [...st.team, { id: uid(), name: f.name.trim(), email: f.email.trim(), role: f.role, status: "Invited", propertyId: pid }] }));
              setF({ name: "", email: "", role: ROLES[0] });
              setError({});
              setAdding(false);
            }}
          >
            <TextField label="Name" value={f.name} error={error.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <TextField label="Email" type="email" value={f.email} error={error.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            <SelectField label="Role" value={f.role} options={ROLES} onChange={(v) => setF({ ...f, role: v || f.role })} />
            <FormButtons save="Send invite" onCancel={() => setAdding(false)} />
            <p className="text-xs text-muted sm:col-span-full">Demo: no email is sent.</p>
          </form>
        ) : null}
        <ul className="mt-2 divide-y divide-line">
          <Person name={s.profile.name ? tidy(s.profile.name) : "You"} text="Full access">
            <Badge tone="gold">Owner</Badge>
          </Person>
          {members.map((m) =>
            removing === m.id ? (
              <li key={m.id} className="py-3">
                <ConfirmDelete what="member" onNo={() => setRemoving(null)} onYes={() => remove(m.id)} />
              </li>
            ) : (
              <Person key={m.id} name={m.name} text={m.email}>
                <Badge>{m.role}</Badge>
                <RowActions name={m.name} onDelete={() => setRemoving(m.id)} />
              </Person>
            ),
          )}
        </ul>
      </section>

      <section aria-label="Pending invitations" className={card}>
        <SectionTitle icon={Mail} title={`Pending invitations (${pending.length})`} />
        {pending.length ? (
          <ul className="mt-2 divide-y divide-line">
            {pending.map((m) => (
              <Person key={m.id} name={tidy(m.name)} text={`${m.role} · ${m.email}`}>
                <button type="button" className={btnOutline("sm")} disabled={resent.includes(m.id)} onClick={() => setResent([...resent, m.id])}>
                  {resent.includes(m.id) ? "Sent again" : "Resend"}
                  <span className="sr-only"> to {m.name}</span>
                </button>
                <button type="button" className={cn(textBtn, "hover:text-danger")} onClick={() => remove(m.id)}>
                  Remove<span className="sr-only"> {m.name}</span>
                </button>
              </Person>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-muted">No invitations waiting.</p>
        )}
      </section>
    </div>
  );
}

function Person({ name, text, children }: { name: string; text: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-peach text-xs font-semibold text-gold-text">
        {initials(name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        <span className="block truncate text-xs text-muted">{text}</span>
      </span>
      <span className="flex items-center gap-1.5">{children}</span>
    </li>
  );
}
