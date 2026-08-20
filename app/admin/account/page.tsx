import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { requireUserPage } from "@/lib/admin/guard";
import { ROLE_LABEL } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const me = await requireUserPage();
  return (
    <AdminShell session={me}>
      <h1 className="font-display text-2xl font-extrabold text-cream">My account</h1>
      <dl className="mt-4 grid max-w-sm gap-2 rounded-2xl border border-line bg-ink-2 p-5 font-mono text-sm">
        <div className="flex justify-between"><dt className="text-muted">Name</dt><dd className="text-cream">{me.name}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Email</dt><dd className="text-cream">{me.email}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Role</dt><dd className="text-amber">{ROLE_LABEL[me.role]}</dd></div>
      </dl>
      <div className="mt-6"><ChangePasswordForm forced={false} /></div>
    </AdminShell>
  );
}
