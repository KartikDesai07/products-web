"use client";

import { useState } from "react";
import type { ClientDto, ProductDto } from "@/lib/admin/types";
import { CredentialsPanel } from "@/components/admin/credentials-panel";

/** Shared input/select styling — house style for admin forms. */
const INPUT_CLS =
  "w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none disabled:opacity-50";

/** Machine error codes → friendly Hinglish-flavoured copy. Never show a raw code. */
const ERROR_MESSAGES: Record<string, string> = {
  "duplicate-key": "Ye entry pehle se maujood hai.",
  "validation-failed": "Kuch fields sahi nahi bhare — check karke phir try karo.",
  "vault-not-configured": "VAULT_KEY set nahi hai — credentials disabled hain.",
  unauthorized: "Session expire ho gaya — dobara login karo.",
  "not-found": "Ye record mil nahi raha — page reload karo.",
};

export function errorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? "Kuch gadbad hui — phir try karo.";
}

type Envelope<T> = { success: true; data: T } | { success: false; error: string };

async function parseEnvelope<T>(res: Response): Promise<{ data?: T; error?: string }> {
  const json = (await res.json()) as Envelope<T>;
  return json.success ? { data: json.data } : { error: json.error };
}

type ContactKey = "name" | "phone" | "email" | "city";
const CONTACT_FIELDS: Array<{ key: ContactKey; label: string; required?: boolean }> = [
  { key: "name", label: "Name", required: true },
  { key: "phone", label: "Phone" },
  { key: "email", label: "Email" },
  { key: "city", label: "City" },
];

type ClientForm = Record<ContactKey, string> & { productKey: string; notes: string };

function emptyForm(products: ProductDto[]): ClientForm {
  return { productKey: products[0]?.key ?? "", name: "", phone: "", email: "", city: "", notes: "" };
}

type AddClientFormProps = { products: ProductDto[]; onCreated: (client: ClientDto) => void };

function AddClientForm({ products, onCreated }: AddClientFormProps) {
  const [form, setForm] = useState<ClientForm>(() => emptyForm(products));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const { data, error: code } = await parseEnvelope<ClientDto>(res);
      if (code || !data) return setError(errorMessage(code ?? "server-error"));
      onCreated(data);
      setForm(emptyForm(products));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-ink-2 p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted">Add client</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <select
          aria-label="Product" required value={form.productKey} className={INPUT_CLS}
          onChange={(e) => setForm((f) => ({ ...f, productKey: e.target.value }))}
        >
          <option value="" disabled>Product</option>
          {products.map((p) => (
            <option key={p.id} value={p.key}>{p.name}</option>
          ))}
        </select>
        {CONTACT_FIELDS.map((f) => (
          <input
            key={f.key} aria-label={f.label} required={f.required} placeholder={f.label}
            value={form[f.key]} className={INPUT_CLS}
            onChange={(e) => setForm((v) => ({ ...v, [f.key]: e.target.value }))}
          />
        ))}
        <textarea
          aria-label="Notes" rows={2} placeholder="Notes" value={form.notes}
          className={`${INPUT_CLS} sm:col-span-3`}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
        />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="submit" disabled={busy} aria-busy={busy}
          className="rounded-full bg-amber px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
        >
          {busy ? "Saving…" : "Add client"}
        </button>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </div>
    </form>
  );
}

type EditForm = Record<ContactKey, string> & { notes: string; active: boolean; productKey: string };

function toEditForm(client: ClientDto): EditForm {
  const { name, phone, email, city, notes, active, productKey } = client;
  return { name, phone, email, city, notes, active, productKey };
}

type ClientCardProps = {
  client: ClientDto;
  products: ProductDto[];
  vaultReady: boolean;
  onUpdated: (client: ClientDto) => void;
  onDeleted: (id: string) => void;
};

function ClientCard({ client, products, vaultReady, onUpdated, onDeleted }: ClientCardProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<EditForm>(() => toEditForm(client));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  function startEdit() {
    setForm(toEditForm(client));
    setError("");
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/clients/${client.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const { data, error: code } = await parseEnvelope<ClientDto>(res);
      if (code || !data) return setError(errorMessage(code ?? "server-error"));
      onUpdated(data);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm("Client + saare saved credentials delete ho jayenge — pakka?")) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/clients/${client.id}`, { method: "DELETE" });
      const { error: code } = await parseEnvelope<{ deleted: boolean }>(res);
      if (code) return setError(errorMessage(code));
      onDeleted(client.id);
    } finally {
      setDeleting(false);
    }
  }

  const contactLine = [client.phone, client.email, client.city].filter(Boolean).join(" · ");

  return (
    <div className="rounded-2xl border border-line bg-ink-2 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-lg font-bold text-cream">{client.name}</p>
            <span className="rounded-full bg-ink-3 px-2.5 py-0.5 font-mono text-[10px] text-muted">{client.productKey}</span>
            <span className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] ${client.active ? "bg-green/15 text-green" : "bg-ink-3 text-muted"}`}>
              {client.active ? "Active" : "Inactive"}
            </span>
          </div>
          {contactLine && <p className="mt-1 text-sm text-muted">{contactLine}</p>}
          {client.notes && <p className="mt-2 whitespace-pre-line text-sm text-muted">{client.notes}</p>}
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button" onClick={() => (editing ? setEditing(false) : startEdit())}
            className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:border-amber hover:text-amber"
          >
            {editing ? "Cancel" : "Edit"}
          </button>
          <button
            type="button" onClick={remove} disabled={deleting} aria-busy={deleting}
            className="rounded-full border border-line px-3 py-1.5 text-xs text-danger hover:border-danger disabled:opacity-50"
          >
            {deleting ? "…" : "Delete"}
          </button>
        </div>
      </div>

      {editing && (
        <div className="mt-4 grid gap-2 border-t border-line pt-4 sm:grid-cols-2">
          <label>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">Product</span>
            <select
              aria-label="Edit product" value={form.productKey} className={INPUT_CLS}
              onChange={(e) => setForm((v) => ({ ...v, productKey: e.target.value }))}
            >
              {products.map((p) => (
                <option key={p.id} value={p.key}>{p.name}</option>
              ))}
            </select>
          </label>
          {CONTACT_FIELDS.map((f) => (
            <label key={f.key}>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">{f.label}</span>
              <input
                aria-label={`Edit ${f.label.toLowerCase()}`} value={form[f.key]} className={INPUT_CLS}
                onChange={(e) => setForm((v) => ({ ...v, [f.key]: e.target.value }))}
              />
            </label>
          ))}
          <label className="sm:col-span-2">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">Notes</span>
            <textarea
              aria-label="Edit notes" rows={3} value={form.notes} className={INPUT_CLS}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted sm:col-span-2">
            <input
              type="checkbox" checked={form.active} className="h-4 w-4 rounded border-line bg-ink-3"
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
            />
            Active
          </label>
          <div className="sm:col-span-2">
            <button
              type="button" onClick={save} disabled={saving} aria-busy={saving}
              className="rounded-full bg-amber px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-xs text-danger">{error}</p>}

      <CredentialsPanel client={client} vaultReady={vaultReady} onChange={onUpdated} />
    </div>
  );
}

type ClientsManagerProps = {
  initialClients: ClientDto[];
  products: ProductDto[];
  vaultReady: boolean;
};

export function ClientsManager({ initialClients, products, vaultReady }: ClientsManagerProps) {
  const [clients, setClients] = useState<ClientDto[]>(initialClients);
  const [productFilter, setProductFilter] = useState("");

  const filtered = productFilter ? clients.filter((c) => c.productKey === productFilter) : clients;

  function handleCreated(client: ClientDto) { setClients((prev) => [client, ...prev]); }
  function handleUpdated(updated: ClientDto) {
    setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }
  function handleDeleted(id: string) { setClients((prev) => prev.filter((c) => c.id !== id)); }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-cream">Clients</h1>
          <p className="mt-1 text-sm text-muted">
            Client details aur unke saved login credentials — vault-encrypted.
          </p>
        </div>
        {products.length > 0 && (
          <select
            aria-label="Filter by product" value={productFilter} className={`${INPUT_CLS} w-auto`}
            onChange={(e) => setProductFilter(e.target.value)}
          >
            <option value="">All products</option>
            {products.map((p) => (
              <option key={p.id} value={p.key}>{p.name}</option>
            ))}
          </select>
        )}
      </div>

      {!vaultReady && (
        <div className="mt-4 rounded-lg border border-danger/40 p-3 text-sm text-danger">
          VAULT_KEY set nahi hai — credentials add/reveal disabled rahenge.
        </div>
      )}

      <div className="mt-6"><AddClientForm products={products} onCreated={handleCreated} /></div>

      <div className="mt-6 space-y-4">
        {filtered.length === 0 && <p className="font-mono text-sm text-muted">Abhi koi client nahi — upar se add karo.</p>}
        {filtered.map((client) => (
          <ClientCard
            key={client.id} client={client} products={products} vaultReady={vaultReady}
            onUpdated={handleUpdated} onDeleted={handleDeleted}
          />
        ))}
      </div>
    </div>
  );
}
