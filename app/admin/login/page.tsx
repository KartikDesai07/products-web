"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SITE } from "@/lib/site";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: { mustChangePassword?: boolean };
      };
      if (!json.success) throw new Error(json.error || "Login failed");
      router.replace(json.data?.mustChangePassword ? "/admin/account/password" : "/admin");
      router.refresh();
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <form
        onSubmit={submit}
        className="paper tear-t tear-b w-full max-w-xs -rotate-1 px-7 py-9 font-mono"
      >
        <p className="text-[11px] tracking-[0.28em] text-paper-mut">
          {SITE.brand.toUpperCase()} · BACK OFFICE
        </p>
        <p className="mt-2 font-display text-2xl font-extrabold tracking-tight text-paper-ink">
          Staff only
        </p>
        <div className="receipt-rule my-5" />
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.22em] text-paper-mut">
            Email
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
            autoComplete="username"
            className="mt-1 w-full border-b-2 border-dashed border-paper-ink/25 bg-transparent pb-1.5 text-[15px] text-paper-ink focus:border-amber-deep focus:outline-none"
          />
        </label>
        <div className="h-4" />
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.22em] text-paper-mut">
            Password
          </span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="mt-1 w-full border-b-2 border-dashed border-paper-ink/25 bg-transparent pb-1.5 text-[15px] text-paper-ink focus:border-amber-deep focus:outline-none"
          />
        </label>
        {error && (
          <p role="alert" className="mt-3 text-[12px] text-danger">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || email.length === 0 || password.length === 0}
          className="mt-6 w-full rounded-full bg-amber-deep py-3 font-sans text-sm font-semibold text-paper transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? "Checking…" : "Andar aao"}
        </button>
      </form>
    </main>
  );
}
