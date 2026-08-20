import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { AdminShell } from "@/components/admin/shell";
import { TrendChart } from "@/components/admin/trend-chart";
import { requireUserPage } from "@/lib/admin/guard";
import {
  LEAD_STATUS_LABEL,
  LEAD_STATUS_TONE,
  LEAD_STATUSES,
} from "@/lib/admin/types";
import { isDbConfigured } from "@/lib/db";
import { getOverviewStats } from "@/lib/repos/stats";
import { ensureDefaultProduct } from "@/lib/repos/products";
import { recentReveals } from "@/lib/repos/audit";
import { isVaultConfigured } from "@/lib/vault";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Back office",
  robots: { index: false, follow: false },
};

function StatTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-ink-2 p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl font-extrabold text-cream">
        {value}
      </p>
      {sub && <p className="mt-1 font-mono text-[11px] text-muted">{sub}</p>}
    </div>
  );
}

function SetupNotice() {
  const checks: Array<[string, boolean]> = [
    ["MONGODB_URI", isDbConfigured()],
    ["VAULT_KEY (32-byte, for client credentials)", isVaultConfigured()],
  ];
  return (
    <div className="paper tear-t tear-b max-w-lg px-7 py-8 font-mono">
      <p className="text-[11px] tracking-[0.28em] text-paper-mut">SETUP SLIP</p>
      <p className="mt-2 font-display text-2xl font-extrabold text-paper-ink">
        Pehle environment set karo
      </p>
      <div className="receipt-rule my-4" />
      <ul className="space-y-2 text-sm text-paper-ink/85">
        {checks.map(([name, done]) => (
          <li key={name} className="flex gap-3">
            <span aria-hidden>{done ? "✓" : "✗"}</span>
            {name}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[11px] leading-relaxed text-paper-mut">
        README me poora setup section hai — env vars set karke server restart
        karo, phir ye dashboard live data dikhayega.
      </p>
    </div>
  );
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function AdminDashboard() {
  const me = await requireUserPage();

  if (!isDbConfigured()) {
    return (
      <AdminShell session={me}>
        <SetupNotice />
      </AdminShell>
    );
  }

  await ensureDefaultProduct();
  const [s, reveals] = await Promise.all([getOverviewStats(), recentReveals()]);
  const deviceTotal = Math.max(s.devices.mobile + s.devices.desktop, 1);
  const langTotal = Math.max(s.langs.en + s.langs.hi, 1);
  const maxPage = Math.max(...s.topPages.map((p) => p.views), 1);
  const nvrTotal = s.newVsReturning.newDevices + s.newVsReturning.returning;
  const newPct = nvrTotal === 0 ? 0 : Math.round((s.newVsReturning.newDevices / nvrTotal) * 100);
  const returningPct = nvrTotal === 0 ? 0 : 100 - newPct;

  return (
    <AdminShell session={me}>
      <div className="flex items-baseline justify-between">
        <h1 className="font-display text-2xl font-extrabold text-cream">
          Dashboard
        </h1>
        <p className="font-mono text-[10px] tracking-[0.2em] text-muted">
          SAB PRODUCTS · LIVE
        </p>
      </div>

      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Total visits" value={String(s.totalViews)} sub={`aaj: ${s.todayViews}`} />
        <StatTile label="Unique visitors" value={String(s.uniqueVisitors)} />
        <StatTile label="Leads" value={String(s.totalLeads)} />
        <StatTile label="Visitor → lead" value={`${s.conversionPct}%`} />
        <StatTile label="Active devices" value={String(s.activeDevices7d)} sub="last 7 days" />
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-ink-2 p-5">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
          Lead pipeline
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {LEAD_STATUSES.map((status) => (
            <Link
              key={status}
              href={`/admin/leads?status=${status}`}
              className={`rounded-full px-4 py-1.5 font-mono text-xs ${LEAD_STATUS_TONE[status]} transition-transform hover:scale-[1.04]`}
            >
              {LEAD_STATUS_LABEL[status]}: {s.statusCounts[status]}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-ink-2 p-5">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
          Daily page views · last 14 days
        </h2>
        {s.totalViews === 0 ? (
          <p className="py-14 text-center font-mono text-sm text-muted">
            Abhi koi visit record nahi — site ka link share karo.
          </p>
        ) : (
          <div className="mt-4">
            <TrendChart days={s.days} />
          </div>
        )}
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-ink-2 p-5">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
            Top pages
          </h2>
          <ul className="mt-4 space-y-2.5">
            {s.topPages.length === 0 && (
              <li className="font-mono text-sm text-muted">Koi data nahi.</li>
            )}
            {s.topPages.map((p) => (
              <li key={p.path} className="relative overflow-hidden rounded-lg">
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 rounded-lg bg-amber/15"
                  style={{ width: `${(p.views / maxPage) * 100}%` }}
                />
                <span className="relative flex items-center justify-between px-3 py-2 font-mono text-sm">
                  <span className="truncate text-cream">{p.path}</span>
                  <span className="pl-3 text-muted">{p.views}</span>
                </span>
              </li>
            ))}
          </ul>

          <h2 className="mt-8 font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
            Split
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm">
            {(
              [
                ["Mobile", s.devices.mobile / deviceTotal],
                ["Desktop", s.devices.desktop / deviceTotal],
                ["English", s.langs.en / langTotal],
                ["Hindi", s.langs.hi / langTotal],
              ] as const
            ).map(([label, share]) => (
              <div key={label} className="rounded-lg bg-ink-3 px-3 py-2">
                <span className="text-muted">{label}</span>{" "}
                <span className="float-right text-cream">
                  {Math.round(share * 100)}%
                </span>
              </div>
            ))}
          </div>

          <h2 className="mt-8 font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
            New vs returning devices · last 14 days
          </h2>
          {nvrTotal === 0 ? (
            <p className="mt-3 font-mono text-sm text-muted">
              Abhi koi active device nahi.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              <div className="relative h-8 overflow-hidden rounded-lg bg-ink-3">
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-amber/25"
                  style={{ width: `${newPct}%` }}
                />
                <span className="relative flex h-full items-center justify-between px-3 font-mono text-sm">
                  <span className="text-cream">New</span>
                  <span className="text-muted">
                    {s.newVsReturning.newDevices} · {newPct}%
                  </span>
                </span>
              </div>
              <div className="relative h-8 overflow-hidden rounded-lg bg-ink-3">
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-chai/25"
                  style={{ width: `${returningPct}%` }}
                />
                <span className="relative flex h-full items-center justify-between px-3 font-mono text-sm">
                  <span className="text-cream">Returning</span>
                  <span className="text-muted">
                    {s.newVsReturning.returning} · {returningPct}%
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-ink-2 p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
              Latest leads
            </h2>
            <Link
              href="/admin/leads"
              className="font-mono text-xs text-amber hover:text-cream"
            >
              SAB DEKHO →
            </Link>
          </div>
          {s.recentLeads.length === 0 ? (
            <p className="py-14 text-center font-mono text-sm text-muted">
              Abhi koi lead nahi — form ka intezaar hai.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {s.recentLeads.map((l) => (
                <li
                  key={l.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-ink-3 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-cream">
                      {l.name}
                      <span className="ml-2 font-mono text-xs font-normal text-muted">
                        {l.city}
                      </span>
                    </p>
                    <p className="font-mono text-[11px] text-muted">
                      {l.productKey} · {fmtTime(l.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] ${LEAD_STATUS_TONE[l.status]}`}
                  >
                    {LEAD_STATUS_LABEL[l.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-ink-2 p-5">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">
          Credential access log · latest {reveals.length}
        </h2>
        {reveals.length === 0 ? (
          <p className="mt-3 font-mono text-sm text-muted">
            Abhi tak kisi ne koi saved credential reveal nahi kiya.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5">
            {reveals.map((r, i) => (
              <li
                key={i}
                className="flex items-center justify-between font-mono text-xs text-muted"
              >
                <span className="flex items-center gap-1.5 text-cream">
                  <KeyRound aria-hidden className="h-3.5 w-3.5 text-amber" />
                  credential revealed
                </span>
                <span>{fmtTime(r.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}
