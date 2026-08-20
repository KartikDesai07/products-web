import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { ProductsManager } from "@/components/admin/products-manager";
import { requireUserPage } from "@/lib/admin/guard";
import { isDbConfigured } from "@/lib/db";
import { ensureDefaultProduct, listProducts } from "@/lib/repos/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products",
  robots: { index: false, follow: false },
};

export default async function ProductsPage() {
  const me = await requireUserPage("products:read");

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
      <ProductsManager initialProducts={products} />
    </AdminShell>
  );
}
