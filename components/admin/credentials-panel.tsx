"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Eye, EyeOff } from "lucide-react";
import type { ClientDto } from "@/lib/admin/types";

/** Secret stays visible this long, then auto-hides (cleared on unmount/manual hide). */
const REVEAL_HIDE_MS = 20_000;

const INPUT_CLS =
  "w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none disabled:opacity-50";

/** Machine error codes → friendly Hinglish-flavoured copy. Never show a raw code. */
const ERROR_MESSAGES: Record<string, string> = {
  "rate-limited": "Thoda ruk ke try karo.",
  "validation-failed": "Kuch fields sahi nahi bhare — check karke phir try karo.",
  "vault-not-configured": "VAULT_KEY set nahi hai — credentials disabled hain.",
  "vault-error": "Vault se secret nikalne me dikkat hui — phir try karo.",
  unauthorized: "Session expire ho gaya — dobara login karo.",
  "not-found": "Ye credential mil nahi raha — page reload karo.",
};

function errorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? "Kuch gadbad hui — phir try karo.";
}

type Envelope<T> = { success: true; data: T } | { success: false; error: string };

async function parseEnvelope<T>(res: Response): Promise<{ data?: T; error?: string }> {
  const json = (await res.json()) as Envelope<T>;
  return json.success ? { data: json.data } : { error: json.error };
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

type CredForm = { label: string; username: string; secret: string };
const EMPTY_CRED_FORM: CredForm = { label: "", username: "", secret: "" };

type CredentialsPanelProps = {
  client: ClientDto;
  vaultReady: boolean;
  onChange: (updated: ClientDto) => void;
};

export function CredentialsPanel({ client, vaultReady, onChange }: CredentialsPanelProps) {
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [revealError, setRevealError] = useState<Record<string, string>>({});
  const [revealBusy, setRevealBusy] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState<string | null>(null);
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const [form, setForm] = useState<CredForm>(EMPTY_CRED_FORM);
  const [showSecret, setShowSecret] = useState(false);
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState("");

  // Clear any pending auto-hide timers on unmount — a revealed secret must
  // never linger in a closure after the panel is gone.
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  function hide(credentialId: string) {
    setRevealed((prev) => {
      const next = { ...prev };
      delete next[credentialId];
      return next;
    });
    const timer = timersRef.current[credentialId];
    if (timer) {
      clearTimeout(timer);
      delete timersRef.current[credentialId];
    }
  }

  async function reveal(credentialId: string) {
    setRevealError((prev) => ({ ...prev, [credentialId]: "" }));
    setRevealBusy(credentialId);
    try {
      const res = await fetch(`/api/admin/clients/${client.id}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credentialId }),
      });
      const { data, error } = await parseEnvelope<{ label: string; username: string; secret: string }>(res);
      if (error || !data) {
        setRevealError((prev) => ({ ...prev, [credentialId]: errorMessage(error ?? "server-error") }));
        return;
      }
      setRevealed((prev) => ({ ...prev, [credentialId]: data.secret }));
      const existing = timersRef.current[credentialId];
      if (existing) clearTimeout(existing);
      timersRef.current[credentialId] = setTimeout(() => hide(credentialId), REVEAL_HIDE_MS);
    } finally {
      setRevealBusy(null);
    }
  }

  async function copy(secret: string) {
    try {
      await navigator.clipboard.writeText(secret);
    } catch {
      // Clipboard API may be unavailable — secret stays visible for manual copy.
    }
  }

  async function deleteCred(credentialId: string) {
    if (!confirm("Ye credential delete ho jayega — pakka?")) return;
    setDeleteBusy(credentialId);
    try {
      const res = await fetch(
        `/api/admin/clients/${client.id}/credentials?credentialId=${credentialId}`,
        { method: "DELETE" }
      );
      const { data, error } = await parseEnvelope<ClientDto>(res);
      if (error || !data) {
        setRevealError((prev) => ({ ...prev, [credentialId]: errorMessage(error ?? "server-error") }));
        return;
      }
      hide(credentialId);
      onChange(data);
    } finally {
      setDeleteBusy(null);
    }
  }

  async function addCredential(e: React.FormEvent) {
    e.preventDefault();
    setAddError("");
    setAddBusy(true);
    try {
      const res = await fetch(`/api/admin/clients/${client.id}/credentials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const { data, error } = await parseEnvelope<ClientDto>(res);
      if (error || !data) return setAddError(errorMessage(error ?? "server-error"));
      onChange(data);
      setForm(EMPTY_CRED_FORM);
      setShowSecret(false);
    } finally {
      setAddBusy(false);
    }
  }

  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted">Credentials</p>

      {client.credentials.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Koi credential save nahi hua.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {client.credentials.map((cred) => {
            const isRevealed = cred.id in revealed;
            return (
              <li key={cred.id} className="rounded-lg bg-ink-3 px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-cream">{cred.label}</p>
                    <p className="font-mono text-xs text-muted">{cred.username} · {fmtDate(cred.createdAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    {isRevealed ? (
                      <button
                        type="button" onClick={() => hide(cred.id)}
                        className="rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-amber hover:text-amber"
                      >
                        Hide
                      </button>
                    ) : (
                      <button
                        type="button" onClick={() => reveal(cred.id)}
                        disabled={!vaultReady || revealBusy === cred.id} aria-busy={revealBusy === cred.id}
                        className="rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-amber hover:text-amber disabled:opacity-50"
                      >
                        {revealBusy === cred.id ? "…" : "Reveal"}
                      </button>
                    )}
                    <button
                      type="button" onClick={() => deleteCred(cred.id)}
                      disabled={deleteBusy === cred.id} aria-busy={deleteBusy === cred.id}
                      className="rounded-full border border-line px-3 py-1 text-xs text-danger hover:border-danger disabled:opacity-50"
                    >
                      {deleteBusy === cred.id ? "…" : "Delete"}
                    </button>
                  </div>
                </div>

                {revealError[cred.id] && <p role="alert" className="mt-2 text-xs text-danger">{revealError[cred.id]}</p>}

                {isRevealed && (
                  <div className="mt-2 flex items-center gap-2 rounded-lg border border-line bg-ink px-3 py-2">
                    <code className="flex-1 truncate font-mono text-sm text-cream">{revealed[cred.id]}</code>
                    <button
                      type="button" onClick={() => copy(revealed[cred.id])} aria-label="Copy secret"
                      className="text-muted hover:text-amber"
                    >
                      <Copy className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={addCredential} className="mt-4 grid gap-2 sm:grid-cols-4">
        <input
          aria-label="Credential label" required disabled={!vaultReady} placeholder="Vercel login"
          value={form.label} className={INPUT_CLS}
          onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
        />
        <input
          aria-label="Credential username" required disabled={!vaultReady} placeholder="Username"
          value={form.username} className={INPUT_CLS}
          onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
        />
        <div className="relative">
          <input
            aria-label="Credential secret" type={showSecret ? "text" : "password"} required
            disabled={!vaultReady} placeholder="Secret" value={form.secret} className={`${INPUT_CLS} pr-9`}
            onChange={(e) => setForm((f) => ({ ...f, secret: e.target.value }))}
          />
          <button
            type="button" onClick={() => setShowSecret((s) => !s)} disabled={!vaultReady}
            aria-label={showSecret ? "Hide secret" : "Show secret"}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-amber disabled:opacity-50"
          >
            {showSecret ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
          </button>
        </div>
        <button
          type="submit" disabled={!vaultReady || addBusy} aria-busy={addBusy}
          className="rounded-full bg-amber px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
        >
          {addBusy ? "Saving…" : "Add credential"}
        </button>
      </form>
      {!vaultReady && <p className="mt-2 text-xs text-muted">VAULT_KEY set nahi hai — pehle env configure karo.</p>}
      {addError && <p role="alert" className="mt-2 text-xs text-danger">{addError}</p>}
    </div>
  );
}
