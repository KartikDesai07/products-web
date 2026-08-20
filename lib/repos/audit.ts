import { connectDB } from "@/lib/db";
import { Audit, type AuditAction } from "@/lib/models/audit";
import { isDbConfigured } from "@/lib/db";

export type AuditEntry = { action: AuditAction; target: string; at: string };

/** Fire-and-forget audit write — never blocks or breaks the caller. */
export async function audit(
  action: AuditAction,
  target: string,
  request: Request,
  actor?: { userId: string; email: string }
): Promise<void> {
  if (!isDbConfigured()) return;
  const fwd = request.headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0].trim().slice(0, 60) : "local";
  try {
    await connectDB();
    await Audit.create({ action, target: target.slice(0, 120), ip, actor });
  } catch {
    // auditing must never break the action it records
  }
}

const RECENT_LIMIT = 12;

export async function recentReveals(): Promise<AuditEntry[]> {
  await connectDB();
  const rows = await Audit.find({ action: "credential.reveal" })
    .sort({ createdAt: -1 })
    .limit(RECENT_LIMIT)
    .lean();
  return rows.map((r) => ({
    action: r.action,
    target: r.target,
    at: r.createdAt.toISOString(),
  }));
}
