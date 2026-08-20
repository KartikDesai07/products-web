/**
 * SUPERSEDED — the file-based analytics store was replaced by MongoDB repos.
 * Kept as a re-export so nothing stale breaks; delete when convenient.
 * See lib/repos/stats.ts (analytics) and lib/repos/leads.ts (leads).
 */
export type { DayStat, OverviewStats } from "@/lib/repos/stats";
export { getOverviewStats } from "@/lib/repos/stats";
