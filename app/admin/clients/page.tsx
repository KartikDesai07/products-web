import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { ClientsManager } from "@/components/admin/clients-manager";
import { requireUserPage } from "@/lib/admin/guard";
import { isDbConfigured } from "@/lib/db";
import { ensureDefaultProduct, listProducts } from "@/lib/repos/products";
import { listClients } from "@/lib/repos/clients";
import { isVaultConfigured } from "@/lib/vault";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Clients",
  robots: { index: false, follow: false },
};

export default async function ClientsPage() {
  const me = await requireUserPage("clients:read");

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
  const [clients, products] = await Promise.all([
    listClients(),
    listProducts(),
  ]);

  return (
    <AdminShell session={me}>
      <ClientsManager
        initialClients={clients}
        products={products}
        vaultReady={isVaultConfigured()}
      />
    </AdminShell>
  );
}
