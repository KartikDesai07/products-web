"use client";

import { useState } from "react";
import {
  LEAD_STATUS_LABEL,
  LEAD_STATUSES,
  type LeadDto,
  type LeadStatus,
  type ProductDto,
} from "@/lib/admin/types";
import { CORE_FIELDS, emptyCoreForm, type CoreFieldKey } from "@/components/admin/lead-fields";

const FIELD_CLS =
  "rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none";

/** Machine error codes → short, human, Hinglish-flavoured copy. */
const ERROR_MESSAGES: Record<string, string> = {
  "validation-failed": "Kuch fields sahi nahi bhare — check karo.",
  unauthorized: "Session khatam ho gaya — dobara login karo.",
};

function friendlyError(code: string | undefined): string {
  return (code && ERROR_MESSAGES[code]) || "Kuch gadbad hui — phir try karo.";
}

type Envelope<T> = { success: true; data: T } | { success: false; error: string };

async function readEnvelope<T>(res: Response): Promise<{ data?: T; error?: string }> {
  const json = (await res.json()) as Envelope<T>;
  return json.success ? { data: json.data } : { error: json.error };
}

type AddLeadFormValues = Record<CoreFieldKey, string> & { productKey: string; status: LeadStatus };

function emptyForm(products: ProductDto[]): AddLeadFormValues {
  return { ...emptyCoreForm(), productKey: products[0]?.key ?? "", status: "new" };
}

type AddLeadFormProps = { products: ProductDto[]; onCreated: (lead: LeadDto) => void };

/** Manual lead-entry form for the admin — mirrors AddClientForm's shape/style. */
export function AddLeadForm({ products, onCreated }: AddLeadFormProps) {
  const [form, setForm] = useState<AddLeadFormValues>(() => emptyForm(products));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = form.name.trim().length > 0 && form.mobile.trim().length > 0 && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const { data, error: code } = await readEnvelope<LeadDto>(res);
      if (!data) return setError(friendlyError(code));
      onCreated(data);
      setForm(emptyForm(products));
    } catch {
      setError(friendlyError(undefined));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 rounded-2xl border border-line bg-ink-2 p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted">Add lead</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <select
          aria-label="Product" required value={form.productKey} className={FIELD_CLS}
          onChange={(e) => setForm((f) => ({ ...f, productKey: e.target.value }))}
        >
          <option value="" disabled>Product</option>
          {products.map((p) => (
            <option key={p.key} value={p.key}>{p.name}</option>
          ))}
        </select>
        {CORE_FIELDS.map((f) => (
          <input
            key={f.key} aria-label={f.label} required={f.required} placeholder={f.label}
            value={form[f.key]} className={FIELD_CLS}
            onChange={(e) => setForm((v) => ({ ...v, [f.key]: e.target.value }))}
          />
        ))}
        <select
          aria-label="Status" value={form.status} className={FIELD_CLS}
          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as LeadStatus }))}
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{LEAD_STATUS_LABEL[s]}</option>
          ))}
        </select>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="submit" disabled={!canSubmit} aria-busy={busy}
          className="rounded-full bg-amber px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
        >
          {busy ? "Saving…" : "Add lead"}
        </button>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </div>
    </form>
  );
}
