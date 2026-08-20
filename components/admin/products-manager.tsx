"use client";

import { useState } from "react";
import type { ProductDto } from "@/lib/admin/types";

/** Chars of the ingest key shown before masking with an ellipsis. */
const KEY_PREVIEW_CHARS = 6;
/** How long the "Copied" confirmation stays up, in ms. */
const COPIED_TIMEOUT_MS = 1600;

type ApiEnvelope<T> = { success: true; data: T } | { success: false; error: string };

/** Known machine error codes → short, human, Hinglish-flavoured messages. */
const ERROR_MESSAGES: Record<string, string> = {
  "rate-limited": "Thoda ruko — bahut requests ho gayi, phir try karo.",
  "duplicate-key": "Ye key pehle se hai.",
  "validation-failed": "Kuch fields sahi nahi hai — check karke phir try karo.",
  "vault-not-configured": "Vault set nahi hai — pehle environment configure karo.",
  unauthorized: "Session expire ho gaya — dobara login karo.",
};

function friendlyError(code: string): string {
  return ERROR_MESSAGES[code] ?? "Kuch gadbad ho gayi — phir try karo.";
}

async function parseEnvelope<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiEnvelope<T>;
  if (!json.success) throw new Error(friendlyError(json.error));
  return json.data;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function maskKey(key: string): string {
  return `${key.slice(0, KEY_PREVIEW_CHARS)}…`;
}

type FormState = { key: string; name: string; websiteUrl: string };
const EMPTY_FORM: FormState = { key: "", name: "", websiteUrl: "" };

function ProductCard({
  product,
  onUpdated,
}: {
  product: ProductDto;
  onUpdated: (p: ProductDto) => void;
}) {
  const [toggling, setToggling] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleActive() {
    setError(null);
    setToggling(true);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !product.active }),
      });
      onUpdated(await parseEnvelope<ProductDto>(res));
    } catch (err) {
      setError(err instanceof Error ? err.message : friendlyError("server-error"));
    } finally {
      setToggling(false);
    }
  }

  async function rotateKey() {
    const confirmed = window.confirm(
      "Key rotate karoge? Purani key wali sites lead bhejna band kar dengi."
    );
    if (!confirmed) return;
    setError(null);
    setRotating(true);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rotateKey: true }),
      });
      onUpdated(await parseEnvelope<ProductDto>(res));
    } catch (err) {
      setError(err instanceof Error ? err.message : friendlyError("server-error"));
    } finally {
      setRotating(false);
    }
  }

  async function copyKey() {
    await navigator.clipboard.writeText(product.ingestKey);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_TIMEOUT_MS);
  }

  return (
    <div className="rounded-2xl border border-line bg-ink-2 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold text-cream">
            {product.name}
          </p>
          <span className="mt-1 inline-block rounded bg-ink-3 px-2 py-0.5 font-mono text-[11px] text-muted">
            {product.key}
          </span>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] ${
            product.active ? "bg-green/15 text-green" : "bg-ink-3 text-muted"
          }`}
        >
          {product.active ? "ACTIVE" : "PAUSED"}
        </span>
      </div>

      <a
        href={product.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 block truncate font-mono text-xs text-muted transition-colors hover:text-amber"
      >
        {product.websiteUrl}
      </a>

      <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-muted">
        <span>{product.leadCount ?? 0} leads</span>
        <span>{fmtDate(product.createdAt)}</span>
      </div>

      <div className="mt-4 rounded-lg bg-ink-3 px-3 py-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted">
          Ingest key
        </p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <code className="truncate font-mono text-sm text-cream">
            {maskKey(product.ingestKey)}
          </code>
          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              onClick={copyKey}
              className="rounded-full border border-line px-3 py-1 font-mono text-[11px] text-muted transition-colors hover:border-amber hover:text-amber"
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
            <button
              type="button"
              onClick={rotateKey}
              disabled={rotating}
              aria-busy={rotating}
              className="rounded-full border border-line px-3 py-1 font-mono text-[11px] text-muted transition-colors hover:border-amber hover:text-amber disabled:opacity-50"
            >
              {rotating ? "Rotating…" : "Rotate"}
            </button>
          </div>
        </div>
      </div>

      {error && <p className="mt-3 text-xs text-danger">{error}</p>}

      <button
        type="button"
        onClick={toggleActive}
        disabled={toggling}
        aria-busy={toggling}
        className="mt-4 w-full rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:border-amber hover:text-amber disabled:opacity-50"
      >
        {toggling ? "Saving…" : product.active ? "Pause" : "Activate"}
      </button>
    </div>
  );
}

function AddProductForm({ onCreated }: { onCreated: (p: ProductDto) => void }) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const created = await parseEnvelope<ProductDto>(res);
      onCreated(created);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : friendlyError("server-error"));
    } finally {
      setSaving(false);
    }
  }

  const canSubmit = form.key.trim() && form.name.trim() && form.websiteUrl.trim();

  return (
    <div className="rounded-2xl border border-line bg-ink-2 p-5">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
        Add product
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="product-key" className="sr-only">
            Key
          </label>
          <input
            id="product-key"
            value={form.key}
            onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))}
            placeholder="key, e.g. chai-pos"
            className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="product-name" className="sr-only">
            Name
          </label>
          <input
            id="product-name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Name"
            className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="product-url" className="sr-only">
            Website URL
          </label>
          <input
            id="product-url"
            value={form.websiteUrl}
            onChange={(e) => setForm((f) => ({ ...f, websiteUrl: e.target.value }))}
            placeholder="https://…"
            className="w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
          />
        </div>
      </div>
      <p className="mt-2 font-mono text-[11px] text-muted">
        Key lowercase slug hai — jaise &quot;chai-pos&quot;.
      </p>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={saving || !canSubmit}
        aria-busy={saving}
        className="mt-4 rounded-full bg-amber px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50"
      >
        {saving ? "Adding…" : "Add product"}
      </button>
    </div>
  );
}

export function ProductsManager({ initialProducts }: { initialProducts: ProductDto[] }) {
  const [products, setProducts] = useState<ProductDto[]>(initialProducts);

  function upsert(updated: ProductDto) {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      return exists
        ? prev.map((p) => (p.id === updated.id ? updated : p))
        : [...prev, updated];
    });
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold text-cream">Products</h1>
      <p className="mt-1 text-sm text-muted">
        Har product ki site yahan register hoti hai, leads uske key se tag hoti hain.
      </p>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onUpdated={upsert} />
        ))}
      </section>

      <section className="mt-6">
        <AddProductForm onCreated={upsert} />
      </section>

      <section className="mt-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
          Leads kaise bhejein
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink-3 p-4 text-xs text-muted">
{`POST /api/leads
Header: x-product-key: <ingest key>
Body (JSON):
{
  "name": "...",
  "mobile": "...",
  "email": "...",
  "city": "...",
  "pincode": "..."
}`}
        </pre>
      </section>
    </div>
  );
}
