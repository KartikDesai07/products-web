import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { requireAccountPage } from "@/lib/admin/guard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Set your password", robots: { index: false, follow: false } };

export default async function ForcedPasswordPage() {
  const authed = await requireAccountPage();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <p className="mb-2 font-mono text-[11px] tracking-[0.28em] text-muted">BACK OFFICE · {authed.user.email}</p>
      <h1 className="mb-5 font-display text-2xl font-extrabold text-cream">Naya password set karo</h1>
      <ChangePasswordForm forced={authed.mustChangePassword} />
    </main>
  );
}
