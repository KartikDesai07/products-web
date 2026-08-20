import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { UsersManager } from "@/components/admin/users-manager";
import { requireUserPage } from "@/lib/admin/guard";
import { listUsers } from "@/lib/repos/users";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Users", robots: { index: false, follow: false } };

export default async function UsersPage() {
  const me = await requireUserPage("users:read");
  const users = await listUsers();
  return (
    <AdminShell session={me}>
      <UsersManager initialUsers={users} me={me} />
    </AdminShell>
  );
}
