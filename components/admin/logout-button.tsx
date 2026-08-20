"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => {});
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      className="rounded-full border border-line px-4 py-1.5 font-mono text-xs text-muted transition-colors hover:border-amber hover:text-amber"
    >
      LOGOUT
    </button>
  );
}
