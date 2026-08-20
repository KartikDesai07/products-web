import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { LeadsManager } from "@/components/admin/leads-manager";
import { requireUserPage } from "@/lib/admin/guard";
import { isDbConfigured } from "@/lib/db";
import { ensureDefaultProduct, listProducts } from "@/lib/repos/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Leads",
  robots: { index: false, follow: false },
};

export default async function LeadsPage() {
  const me = await requireUserPage("leads:read");

  if (!isDbConfigured()) {
    return (
      <AdminShell session={me}>
        <p className="font-mono text-sm text-muted">
          MONGODB_URI set nahi hai — dashboard pe setup slip dekho.
        </p>
      </AdminShell>
    );
  }

  await ensureDefaultProduct();
  const products = await listProducts();

  return (
    <AdminShell session={me}>
      <LeadsManager products={products} />
    </AdminShell>
  );
}
