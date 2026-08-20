"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ERRORS: Record<string, string> = {
  "wrong-current": "Current password galat hai.",
  weak: "Naya password kam se kam 8 characters ka rakho.",
  invalid: "Dono fields bharo.",
  "not-found": "Account nahi mila — dobara login karo.",
  "bad-origin": "Request block ho gayi — page refresh karke phir try karo.",
};

export function ChangePasswordForm({ forced }: { forced: boolean }) {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!json.success) throw new Error(ERRORS[json.error ?? ""] ?? "Kuch gadbad — phir try karo.");
      setDone(true);
      setCurrent("");
      setNext("");
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kuch gadbad — phir try karo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-sm rounded-2xl border border-line bg-ink-2 p-5">
      {forced && (
        <p className="mb-4 rounded-lg bg-amber/15 px-3 py-2 text-xs text-amber">
          Pehli baar login — apna password badalna zaroori hai.
        </p>
      )}
      <label className="block">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted">Current password</span>
        <input
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        />
      </label>
      <label className="mt-4 block">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted">New password (min 8)</span>
        <input
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
          className="mt-1 w-full rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none"
        />
      </label>
      {error && <p role="alert" className="mt-3 text-xs text-danger">{error}</p>}
      {done && <p className="mt-3 text-xs text-green">Password badal gaya ✓</p>}
      <button
        type="submit"
        disabled={busy || current.length === 0 || next.length < 8}
        className="mt-5 w-full rounded-full bg-amber px-5 py-2.5 text-sm font-semibold text-ink disabled:opacity-50"
      >
        {busy ? "Saving…" : "Password badlo"}
      </button>
    </form>
  );
}
