"use client";

import { useState } from "react";
import { ROLES, ROLE_LABEL, can, type Role } from "@/lib/rbac";
import type { SessionUser, UserDto } from "@/lib/admin/types";

type Envelope<T> = { success: true; data: T } | { success: false; error: string };

const ERRORS: Record<string, string> = {
  "duplicate-email": "Ye email pehle se hai.",
  "last-owner": "Aakhri Owner ko hata/badla nahi ja sakta.",
  "self-forbidden": "Apne aap pe ye action allowed nahi.",
  invalid: "Fields sahi bharo.",
  "not-found": "User nahi mila — refresh karo.",
  "bad-origin": "Request block ho gayi — refresh karke phir try karo.",
  forbidden: "Iske liye permission nahi.",
  unauthorized: "Session expire — dobara login karo.",
};
const msg = (code: string) => ERRORS[code] ?? "Kuch gadbad — phir try karo.";

async function parse<T>(res: Response): Promise<T> {
  const json = (await res.json()) as Envelope<T>;
  if (!json.success) throw new Error(msg(json.error));
  return json.data;
}

function TempSlip({ email, password, onClose }: { email: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 rounded-xl border border-amber/40 bg-amber/10 p-4 font-mono text-sm">
      <p className="text-[11px] uppercase tracking-[0.24em] text-amber">One-time password — abhi copy karo</p>
      <p className="mt-2 text-muted">{email}</p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <code className="truncate text-cream">{password}</code>
        <button
          type="button"
          onClick={async () => { await navigator.clipboard.writeText(password); setCopied(true); }}
          className="shrink-0 rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:border-amber hover:text-amber"
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted">
        User pehli login pe ise badlega. Ye dobara nahi dikhega.
      </p>
      <button type="button" onClick={onClose} className="mt-3 text-[11px] text-amber hover:text-cream">Theek hai, hata do</button>
    </div>
  );
}

function AddUserForm({ onCreated }: { onCreated: (u: UserDto, tempPassword: string) => void }) {
  const [form, setForm] = useState({ email: "", name: "", role: "viewer" as Role });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await parse<{ user: UserDto; tempPassword: string }>(res);
      onCreated(data.user, data.tempPassword);
      setForm({ email: "", name: "", role: "viewer" });
    } catch (err) {
      setError(err instanceof Error ? err.message : msg("server"));
    } finally {
      setSaving(false);
    }
  }

  const ok = form.email.trim() && form.name.trim();
  return (
    <div className="rounded-2xl border border-line bg-ink-2 p-5">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">Naya user</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <input
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Name"
          aria-label="Name"
          className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        />
        <input
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          placeholder="email@team.in"
          aria-label="Email"
          type="email"
          className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        />
        <select
          value={form.role}
          onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}
          aria-label="Role"
          className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        >
          {ROLES.map((r) => (<option key={r} value={r}>{ROLE_LABEL[r]}</option>))}
        </select>
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={saving || !ok}
        className="mt-4 rounded-full bg-amber px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50"
      >
        {saving ? "Adding…" : "Add user"}
      </button>
    </div>
  );
}

function UserRow({ user, me, owners, onChange, onRemove, onReset }: {
  user: UserDto;
  me: SessionUser;
  owners: number;
  onChange: (u: UserDto) => void;
  onRemove: (id: string) => void;
  onReset: (email: string, tempPassword: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSelf = user.id === me.id;
  const isLastOwner = user.role === "owner" && owners <= 1;

  async function patch(action: string, extra: Record<string, string>) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      if (action === "reset") {
        const data = await parse<{ user: UserDto; tempPassword: string }>(res);
        onChange(data.user);
        onReset(data.user.email, data.tempPassword);
      } else {
        onChange(await parse<UserDto>(res));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : msg("server"));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`${user.email} ko delete karein?`)) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
      await parse<{ deleted: boolean }>(res);
      onRemove(user.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : msg("server"));
      setBusy(false);
    }
  }

  return (
    <tr className="border-t border-line align-top">
      <td className="py-3 pr-3">
        <p className="text-sm font-semibold text-cream">{user.name}{isSelf && <span className="ml-2 text-[10px] text-amber">(you)</span>}</p>
        <p className="font-mono text-[11px] text-muted">{user.email}</p>
        {error && <p className="mt-1 text-[11px] text-danger">{error}</p>}
      </td>
      <td className="py-3 pr-3">
        <select
          value={user.role}
          disabled={busy || isSelf || isLastOwner}
          onChange={(e) => patch("role", { role: e.target.value })}
          className="rounded-lg border border-line bg-ink-3 px-2 py-1 text-xs text-cream disabled:opacity-50"
          title={isSelf ? "Apna role khud nahi badal sakte" : isLastOwner ? "Aakhri Owner" : undefined}
        >
          {ROLES.map((r) => (<option key={r} value={r}>{ROLE_LABEL[r]}</option>))}
        </select>
      </td>
      <td className="py-3 pr-3">
        <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] ${user.status === "active" ? "bg-green/15 text-green" : "bg-ink-3 text-muted"}`}>
          {user.status === "active" ? "ACTIVE" : "DISABLED"}
        </span>
      </td>
      <td className="py-3 text-right font-mono text-[11px]">
        <div className="flex flex-wrap justify-end gap-1.5">
          <button type="button" disabled={busy} onClick={() => patch("reset", {})} className="rounded-full border border-line px-2.5 py-1 text-muted hover:border-amber hover:text-amber disabled:opacity-40">Reset pwd</button>
          <button
            type="button"
            disabled={busy || (isSelf && user.status === "active") || (user.status === "active" && isLastOwner)}
            onClick={() => patch("status", { status: user.status === "active" ? "disabled" : "active" })}
            className="rounded-full border border-line px-2.5 py-1 text-muted hover:border-amber hover:text-amber disabled:opacity-40"
          >
            {user.status === "active" ? "Disable" : "Enable"}
          </button>
          <button type="button" disabled={busy || isSelf || isLastOwner} onClick={remove} className="rounded-full border border-line px-2.5 py-1 text-danger hover:border-danger disabled:opacity-40">Delete</button>
        </div>
      </td>
    </tr>
  );
}

export function UsersManager({ initialUsers, me }: { initialUsers: UserDto[]; me: SessionUser }) {
  const [users, setUsers] = useState<UserDto[]>(initialUsers);
  const [slip, setSlip] = useState<{ email: string; password: string } | null>(null);
  const canManage = can(me.role, "users:manage");
  const owners = users.filter((u) => u.role === "owner" && u.status === "active").length;

  function upsert(u: UserDto) { setUsers((prev) => prev.some((p) => p.id === u.id) ? prev.map((p) => (p.id === u.id ? u : p)) : [...prev, u]); }
  function drop(id: string) { setUsers((prev) => prev.filter((p) => p.id !== id)); }

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold text-cream">Users</h1>
      <p className="mt-1 text-sm text-muted">Team access — role decide karta hai kaun kya kar sakta hai.</p>

      {slip && <TempSlip email={slip.email} password={slip.password} onClose={() => setSlip(null)} />}

      {canManage && (
        <section className="mt-6">
          <AddUserForm onCreated={(u, pw) => { upsert(u); setSlip({ email: u.email, password: pw }); }} />
        </section>
      )}

      <section className="mt-6 overflow-x-auto rounded-2xl border border-line bg-ink-2 p-2">
        <table className="w-full text-left">
          <thead>
            <tr className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              <th className="px-3 py-2">User</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Status</th><th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              canManage
                ? <UserRow key={u.id} user={u} me={me} owners={owners} onChange={upsert} onRemove={drop} onReset={(email, password) => setSlip({ email, password })} />
                : (
                  <tr key={u.id} className="border-t border-line">
                    <td className="px-3 py-3"><p className="text-sm text-cream">{u.name}</p><p className="font-mono text-[11px] text-muted">{u.email}</p></td>
                    <td className="px-3 py-3 text-xs text-amber">{ROLE_LABEL[u.role]}</td>
                    <td className="px-3 py-3 text-xs text-muted">{u.status}</td>
                    <td />
                  </tr>
                )
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
