"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Users,
  Package,
  KeyRound,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import { LogoutButton } from "@/components/admin/logout-button";
import { SITE } from "@/lib/site";
import { can, ROLE_LABEL } from "@/lib/rbac";
import type { SessionUser } from "@/lib/admin/types";

type NavItem = { href: string; label: string; icon: LucideIcon };

function navFor(session: SessionUser): NavItem[] {
  const items: NavItem[] = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/leads", label: "Leads", icon: Users },
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/clients", label: "Clients", icon: KeyRound },
  ];
  if (can(session.role, "users:read")) {
    items.push({ href: "/admin/users", label: "Users", icon: UserCog });
  }
  return items;
}

function NavLinks({ vertical, items }: { vertical: boolean; items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className={vertical ? "space-y-1" : "flex gap-1 overflow-x-auto"}>
      {items.map((item) => {
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);
        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-amber/15 font-semibold text-amber"
                  : "text-muted hover:bg-ink-3 hover:text-cream"
              }`}
            >
              <item.icon aria-hidden className="h-4 w-4" strokeWidth={1.75} />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** SaaS back-office frame: fixed sidebar on desktop, tab row on mobile. */
export function AdminShell({
  children,
  session,
}: {
  children: ReactNode;
  session: SessionUser;
}) {
  const items = navFor(session);
  return (
    <div className="flex min-h-dvh">
      <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col border-r border-line bg-ink-2/60 p-4 md:flex">
        <Link href="/admin" className="flex items-baseline gap-1.5 px-2 pb-6">
          <span className="font-display text-lg font-extrabold text-cream">
            {SITE.brand}
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-amber">
            HQ
          </span>
        </Link>
        <nav aria-label="Admin">
          <NavLinks vertical items={items} />
        </nav>
        <div className="mt-auto space-y-3 px-2">
          <Link
            href="/admin/account"
            className="block truncate font-mono text-[11px] text-muted hover:text-cream"
          >
            {session.name} · {ROLE_LABEL[session.role]}
          </Link>
          <p className="font-mono text-[9px] tracking-[0.2em] text-muted">
            SIRF AAPKI AANKHON KE LIYE
          </p>
          <LogoutButton />
        </div>
      </aside>

      <div className="min-w-0 flex-1 md:ml-56">
        <div className="sticky top-0 z-30 border-b border-line bg-ink/95 px-4 py-2 backdrop-blur-md md:hidden">
          <div className="flex items-center justify-between pb-2">
            <span className="font-display text-base font-extrabold text-cream">
              {SITE.brand}{" "}
              <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-amber">
                HQ
              </span>
            </span>
            <LogoutButton />
          </div>
          <nav aria-label="Admin">
            <NavLinks vertical={false} items={items} />
          </nav>
        </div>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
