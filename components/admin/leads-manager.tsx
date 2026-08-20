"use client";

import { Fragment, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  LEAD_STATUS_LABEL,
  LEAD_STATUS_TONE,
  LEAD_STATUSES,
  LEADS_PAGE_SIZE,
  type LeadDto,
  type LeadStatus,
  type ProductDto,
} from "@/lib/admin/types";
import { AddLeadForm } from "@/components/admin/add-lead-form";
import { LeadEditRow } from "@/components/admin/lead-edit-row";
import { emptyCoreForm, type CoreFieldKey } from "@/components/admin/lead-fields";

const SEARCH_DEBOUNCE_MS = 400;

/** Machine error codes → short, human, Hinglish-flavoured copy. */
const ERROR_MESSAGES: Record<string, string> = {
  "rate-limited": "Bahut saari requests aa gayi — thoda ruk ke try karo.",
  "duplicate-key": "Yeh entry pehle se maujood hai.",
  "validation-failed": "Kuch fields sahi nahi bhare — check karo.",
  "vault-not-configured": "Vault set nahi hai — admin se baat karo.",
  unauthorized: "Session khatam ho gaya — dobara login karo.",
  "not-found": "Ye lead mil nahi raha — page reload karo.",
};
const DEFAULT_ERROR = "Kuch gadbad hui — phir try karo.";

function friendlyError(code: string | undefined): string {
  return (code && ERROR_MESSAGES[code]) || DEFAULT_ERROR;
}

function fmtIst(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isLeadStatus(v: string | null): v is LeadStatus {
  return !!v && (LEAD_STATUSES as readonly string[]).includes(v);
}

type Envelope<T> = { success: true; data: T } | { success: false; error: string };

async function readEnvelope<T>(res: Response): Promise<{ data?: T; error?: string }> {
  const json = (await res.json()) as Envelope<T>;
  return json.success ? { data: json.data } : { error: json.error };
}

const FIELD_CLS =
  "rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none";
const SECONDARY_BTN_CLS =
  "rounded-full border border-line px-4 py-1.5 font-mono text-xs text-muted transition-colors hover:border-amber hover:text-amber disabled:opacity-40";
const TABLE_COLS = 8;

/** The lead CRM screen: filter bar, table, inline status/notes/core-field editing, pagination. */
export function LeadsManager({ products }: { products: ProductDto[] }) {
  return (
    <Suspense
      fallback={
        <div>
          <h1 className="font-display text-2xl font-extrabold text-cream">Leads</h1>
          <p className="mt-4 font-mono text-sm text-muted">Loading…</p>
        </div>
      }
    >
      <LeadsManagerInner products={products} />
    </Suspense>
  );
}

function LeadsManagerInner({ products }: { products: ProductDto[] }) {
  // The dashboard's pipeline chips link here with ?status=… — read once at mount.
  const initialStatus = useSearchParams().get("status");

  const [productKey, setProductKey] = useState("");
  const [status, setStatus] = useState<LeadStatus | "">(isLeadStatus(initialStatus) ? initialStatus : "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const [leads, setLeads] = useState<LeadDto[]>([]);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(LEADS_PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [noteBusyId, setNoteBusyId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Record<CoreFieldKey, string>>(emptyCoreForm());
  const [editBusyId, setEditBusyId] = useState<string | null>(null);

  // Debounce free-text search into the committed `q` used for fetching.
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(searchInput.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (productKey) params.set("productKey", productKey);
    if (status) params.set("status", status);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (q) params.set("q", q);
    params.set("page", String(page));

    // Loading/error state flips happen in async callbacks, never
    // synchronously in the effect body (react-hooks/set-state-in-effect).
    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return;
        setLoading(true);
        setErrorMsg("");
      })
      .then(() =>
        fetch(`/api/admin/leads?${params.toString()}`, {
          signal: controller.signal,
        })
      )
      .then((res) => readEnvelope<{ leads: LeadDto[]; total: number; page: number; pageSize: number }>(res))
      .then(({ data, error }) => {
        if (!data) return setErrorMsg(friendlyError(error));
        setLeads(data.leads);
        setTotal(data.total);
        setPageSize(data.pageSize);
        setLoaded(true);
      })
      .catch((err) => {
        if (!(err instanceof DOMException && err.name === "AbortError")) setErrorMsg(DEFAULT_ERROR);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [productKey, status, from, to, q, page]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasActiveFilters = !!(productKey || status || from || to || searchInput);

  function onFilterChange<T>(setter: (v: T) => void, value: T) {
    setter(value);
    setPage(1);
  }

  function clearFilters() {
    setProductKey("");
    setStatus("");
    setFrom("");
    setTo("");
    setSearchInput("");
    setQ("");
    setPage(1);
  }

  async function patchLead(id: string, body: { status: LeadStatus } | { note: string }) {
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const { data, error } = await readEnvelope<LeadDto>(res);
      if (!data) {
        setErrorMsg(friendlyError(error));
        return null;
      }
      setLeads((prev) => prev.map((l) => (l.id === id ? data : l)));
      return data;
    } catch {
      setErrorMsg(DEFAULT_ERROR);
      return null;
    }
  }

  async function updateStatus(lead: LeadDto, next: LeadStatus) {
    setStatusBusyId(lead.id);
    setErrorMsg("");
    await patchLead(lead.id, { status: next });
    setStatusBusyId(null);
  }

  async function saveNote(lead: LeadDto) {
    const text = (noteDrafts[lead.id] ?? "").trim();
    if (!text) return;
    setNoteBusyId(lead.id);
    setErrorMsg("");
    if (await patchLead(lead.id, { note: text })) {
      setNoteDrafts((prev) => ({ ...prev, [lead.id]: "" }));
    }
    setNoteBusyId(null);
  }

  function handleCreated(lead: LeadDto) {
    setLeads((prev) => [lead, ...prev]);
    setTotal((t) => t + 1);
  }

  function startEdit(lead: LeadDto) {
    setEditingId(lead.id);
    setEditForm({ name: lead.name, mobile: lead.mobile, email: lead.email, city: lead.city, pincode: lead.pincode });
    setErrorMsg("");
  }

  async function saveEdit(lead: LeadDto) {
    setEditBusyId(lead.id);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: editForm }),
      });
      const { data, error } = await readEnvelope<LeadDto>(res);
      if (!data) {
        setErrorMsg(friendlyError(error));
        return;
      }
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? data : l)));
      setEditingId(null);
    } catch {
      setErrorMsg(DEFAULT_ERROR);
    } finally {
      setEditBusyId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl font-extrabold text-cream">Leads</h1>
        {loaded && <p className="font-mono text-xs text-muted">{total} total</p>}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter by product"
          value={productKey}
          onChange={(e) => onFilterChange(setProductKey, e.target.value)}
          className={FIELD_CLS}
        >
          <option value="">All products</option>
          {products.map((p) => (
            <option key={p.key} value={p.key}>{p.name}</option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => onFilterChange(setStatus, e.target.value as LeadStatus | "")}
          className={FIELD_CLS}
        >
          <option value="">All statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{LEAD_STATUS_LABEL[s]}</option>
          ))}
        </select>

        <input aria-label="From date" type="date" value={from} className={FIELD_CLS}
          onChange={(e) => onFilterChange(setFrom, e.target.value)} />
        <input aria-label="To date" type="date" value={to} className={FIELD_CLS}
          onChange={(e) => onFilterChange(setTo, e.target.value)} />
        <input
          aria-label="Search leads"
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Naam / mobile / city…"
          className={`min-w-[200px] flex-1 ${FIELD_CLS}`}
        />

        {hasActiveFilters && (
          <button type="button" onClick={clearFilters} className={SECONDARY_BTN_CLS}>Clear</button>
        )}
      </div>

      <AddLeadForm products={products} onCreated={handleCreated} />

      {errorMsg && <p role="alert" className="mt-3 text-sm text-danger">{errorMsg}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-line" aria-busy={loading}>
        <table className="w-full min-w-[880px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              <th className="px-3 py-2.5">Time</th>
              <th className="px-3 py-2.5">Name</th>
              <th className="px-3 py-2.5">Mobile</th>
              <th className="px-3 py-2.5">City</th>
              <th className="px-3 py-2.5">Product</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5">Notes</th>
              <th className="px-3 py-2.5">Edit</th>
            </tr>
          </thead>
          <tbody>
            {loading && !loaded && (
              <tr><td colSpan={TABLE_COLS} className="px-3 py-10 text-center font-mono text-sm text-muted">Loading…</td></tr>
            )}
            {loaded && leads.length === 0 && (
              <tr>
                <td colSpan={TABLE_COLS} className="px-3 py-10 text-center font-mono text-sm text-muted">
                  Koi lead nahi mili — filters check karo.
                </td>
              </tr>
            )}
            {leads.map((lead) => (
              <Fragment key={lead.id}>
                <tr className="border-b border-line last:border-0">
                  <td className="px-3 py-2.5 font-mono text-xs text-muted">{fmtIst(lead.createdAt)}</td>
                  <td className="px-3 py-2.5 text-cream">{lead.name}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted">{lead.mobile}</td>
                  <td className="px-3 py-2.5 text-muted">{lead.city}</td>
                  <td className="px-3 py-2.5">
                    <span className="rounded-md bg-ink-3 px-2 py-0.5 font-mono text-xs text-muted">
                      {lead.productKey}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      aria-label={`Status for ${lead.name}`}
                      value={lead.status}
                      disabled={statusBusyId === lead.id}
                      onChange={(e) => updateStatus(lead, e.target.value as LeadStatus)}
                      className={`rounded-full border-0 px-2.5 py-1 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-amber disabled:opacity-60 ${LEAD_STATUS_TONE[lead.status]}`}
                    >
                      {LEAD_STATUSES.map((s) => (
                        <option key={s} value={s}>{LEAD_STATUS_LABEL[s]}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => setExpandedId((id) => (id === lead.id ? null : lead.id))}
                      className="rounded-full border border-line px-3 py-1 font-mono text-xs text-muted transition-colors hover:border-amber hover:text-amber"
                    >
                      notes ({lead.notes.length})
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => (editingId === lead.id ? setEditingId(null) : startEdit(lead))}
                      className="rounded-full border border-line px-3 py-1 font-mono text-xs text-muted transition-colors hover:border-amber hover:text-amber"
                    >
                      {editingId === lead.id ? "Cancel" : "Edit"}
                    </button>
                  </td>
                </tr>
                {expandedId === lead.id && (
                  <tr className="border-b border-line bg-ink-3/40">
                    <td colSpan={TABLE_COLS} className="px-3 py-4">
                      <div className="max-w-xl space-y-2">
                        {lead.notes.length === 0 ? (
                          <p className="font-mono text-xs text-muted">Koi note nahi hai abhi.</p>
                        ) : (
                          <ul className="space-y-1.5">
                            {lead.notes.map((n, i) => (
                              <li key={i} className="rounded-lg bg-ink px-3 py-2 text-sm text-cream">
                                <p>{n.text}</p>
                                <p className="mt-0.5 font-mono text-[10px] text-muted">{fmtIst(n.at)}</p>
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            aria-label={`Add note for ${lead.name}`}
                            type="text"
                            value={noteDrafts[lead.id] ?? ""}
                            onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [lead.id]: e.target.value }))}
                            placeholder="Naya note likho…"
                            className={`flex-1 ${FIELD_CLS}`}
                          />
                          <button
                            type="button"
                            disabled={noteBusyId === lead.id || !(noteDrafts[lead.id] ?? "").trim()}
                            onClick={() => saveNote(lead)}
                            className="rounded-full bg-amber px-4 py-2 font-mono text-xs font-semibold text-ink disabled:opacity-60"
                          >
                            {noteBusyId === lead.id ? "Saving…" : "Save"}
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
                {editingId === lead.id && (
                  <LeadEditRow
                    lead={lead}
                    colSpan={TABLE_COLS}
                    form={editForm}
                    onChange={setEditForm}
                    busy={editBusyId === lead.id}
                    onSave={() => saveEdit(lead)}
                    onCancel={() => setEditingId(null)}
                  />
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <button type="button" disabled={page <= 1 || loading} className={SECONDARY_BTN_CLS}
          onClick={() => setPage((p) => Math.max(1, p - 1))}>
          Prev
        </button>
        <p className="font-mono text-xs text-muted">Page {page} of {totalPages}</p>
        <button type="button" disabled={page >= totalPages || loading} className={SECONDARY_BTN_CLS}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
          Next
        </button>
      </div>
    </div>
  );
}
