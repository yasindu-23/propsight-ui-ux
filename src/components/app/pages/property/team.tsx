"use client";

import Link from "next/link";
import { useState } from "react";
import { Crown, FileText, IdCard, Mail, MessageSquare, Send, UserCheck, UserMinus, UserPlus, Users } from "lucide-react";
import { SelectField, TextField } from "@/components/app/controls";
import { initials, ofProperty, uid, update } from "@/lib/app-store";
import { iconOf } from "@/lib/icons";
import { btnGold, btnOutline, cn, focusRing } from "@/lib/ui";
import { Badge, FilterBar, FilterSelect, Modal, SearchBox, SectionTitle, Tabs, card, inset } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { ConfirmDelete, FormButtons, RowActions, formPanel, textBtn, type SectionProps } from "./shared";

const ROLES = ["Property manager", "Agent", "Co-owner", "Tradesperson"];
const ANY_ROLE = "All roles";
type View = "all" | "members" | "pending";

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
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState(ANY_ROLE);
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = members.find((m) => m.id === openId);
  const shared = opened ? ofProperty(s.documents, pid).filter((d) => d.sharedWith?.includes(opened.email)) : [];
  const you = s.profile.name ? tidy(s.profile.name) : "You";
  const q = query.trim().toLowerCase();
  const match = (m: { name: string; email: string; role: string }) => (!q || `${m.name} ${m.email}`.toLowerCase().includes(q)) && (role === ANY_ROLE || m.role === role);
  const showYou = match({ name: you, email: s.profile.name ? "you" : "", role: "Owner" });
  const shownMembers = members.filter(match);
  const shownPending = pending.filter(match);
  const total = (view === "pending" ? 0 : members.length + 1) + (view === "members" ? 0 : pending.length);
  const shown = (view === "pending" ? 0 : shownMembers.length + (showYou ? 1 : 0)) + (view === "members" ? 0 : shownPending.length);
  const filtered = !!q || role !== ANY_ROLE;
  const remove = (id: string) => {
    update((st) => (id === "accountant" ? { accountant: { ...st.accountant, invited: false } } : { team: st.team.filter((x) => x.id !== id) }));
    setRemoving(null);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="space-y-3">
        <Tabs
          label="Who to show"
          value={view}
          onChange={setView}
          options={[
            { id: "all", label: "Everyone", icon: Users, count: members.length + 1 + pending.length },
            { id: "members", label: "Members", icon: UserCheck, count: members.length + 1 },
            { id: "pending", label: "Invited", icon: Mail, count: pending.length },
          ]}
        />
        <FilterBar
          label="Filter people"
          shown={shown}
          total={total}
          onClear={
            filtered
              ? () => {
                  setQuery("");
                  setRole(ANY_ROLE);
                }
              : undefined
          }
        >
          <SearchBox label="Search people" placeholder="Search by name or email" value={query} onChange={setQuery} />
          <FilterSelect label="Role" icon={IdCard} value={role} any={ANY_ROLE} options={[...new Set(["Owner", ...members.map((m) => m.role), ...pending.map((m) => m.role)])]} optionIcon={(o) => (o === "Owner" ? Crown : iconOf(o, IdCard))} onChange={setRole} />
        </FilterBar>
      </div>

      <section aria-label="Members" className={cn(card, view === "pending" && !adding && "hidden")}>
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
          {showYou ? (
            <Person name={you} text="Full access">
              <Badge tone="gold" icon={Crown}>
                Owner
              </Badge>
            </Person>
          ) : null}
          {!showYou && !shownMembers.length ? <li className="py-3 text-sm text-muted">No members match.</li> : null}
          {shownMembers.map((m) =>
            removing === m.id ? (
              <li key={m.id} className="py-3">
                <ConfirmDelete what="member" onNo={() => setRemoving(null)} onYes={() => remove(m.id)} />
              </li>
            ) : (
              <Person key={m.id} name={m.name} text={m.email} onOpen={() => setOpenId(m.id)}>
                <Badge icon={iconOf(m.role, IdCard)}>{m.role}</Badge>
                <RowActions name={m.name} onDelete={() => setRemoving(m.id)} />
              </Person>
            ),
          )}
        </ul>
      </section>

      <section aria-label="Pending invitations" className={cn(card, view === "members" && "hidden")}>
        <SectionTitle icon={Mail} title={`Pending invitations (${pending.length})`} />
        {shownPending.length ? (
          <ul className="mt-2 divide-y divide-line">
            {shownPending.map((m) => (
              <Person key={m.id} name={tidy(m.name)} text={`${m.role}, ${m.email}`}>
                <button type="button" className={btnOutline("sm")} disabled={resent.includes(m.id)} onClick={() => setResent([...resent, m.id])}>
                  <Send aria-hidden="true" className="size-3.5" /> {resent.includes(m.id) ? "Sent again" : "Resend"}
                  <span className="sr-only"> to {m.name}</span>
                </button>
                <button type="button" className={cn(textBtn, "hover:text-danger")} onClick={() => remove(m.id)}>
                  <UserMinus aria-hidden="true" className="size-3.5" /> Remove<span className="sr-only"> {m.name}</span>
                </button>
              </Person>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">{pending.length ? "No invitations match." : "No invitations waiting."}</p>
        )}
      </section>

      {opened ? (
        <Modal
          icon={iconOf(opened.role, IdCard)}
          title={opened.name}
          text={opened.role}
          onClose={() => setOpenId(null)}
          footer={
            <Link href="/messages" className={btnGold("md")}>
              <MessageSquare aria-hidden="true" className="size-4" /> Open Messages
            </Link>
          }
        >
          <dl className={cn(inset, "grid gap-4 p-4 text-sm sm:grid-cols-2")}>
            <div className="min-w-0">
              <dt className="text-xs text-muted">Email</dt>
              <dd className="mt-0.5 truncate font-medium">
                <a href={`mailto:${opened.email}`} className="hover:underline">
                  {opened.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Access</dt>
              <dd className="mt-0.5 font-medium">This property</dd>
            </div>
          </dl>
          <h3 className="mt-6 text-lg font-medium">Documents they can read</h3>
          {shared.length ? (
            <ul className="mt-2 space-y-2 text-sm">
              {shared.map((d) => (
                <li key={d.id} className="flex items-center gap-2.5">
                  <FileText aria-hidden="true" className="size-4 shrink-0 text-muted" /> <span className="truncate">{d.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">None yet. Open a document and switch them on to share it.</p>
          )}
        </Modal>
      ) : null}
    </div>
  );
}

function Person({ name, text, onOpen, children }: { name: string; text: string; onOpen?: () => void; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-peach text-sm font-semibold text-gold-text">
        {initials(name)}
      </span>
      <span className="min-w-0 flex-1">
        {onOpen ? (
          <button type="button" aria-haspopup="dialog" onClick={onOpen} className={cn("block max-w-full truncate rounded-sm text-left text-sm font-medium hover:underline", focusRing)}>
            {name}
          </button>
        ) : (
          <span className="block truncate text-sm font-medium">{name}</span>
        )}
        <span className="block truncate text-xs text-muted">{text}</span>
      </span>
      <span className="flex items-center gap-1.5">{children}</span>
    </li>
  );
}
