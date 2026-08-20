import type { QueryFilter } from "mongoose";
import { connectDB } from "@/lib/db";
import { VisitDay, type IVisitDay } from "@/lib/models/visit-day";
import { PageDay, type IPageDay } from "@/lib/models/page-day";
import { Lead, type ILead } from "@/lib/models/lead";
import { LEAD_STATUSES, type LeadDto, type LeadStatus } from "@/lib/admin/types";

const TZ = "Asia/Kolkata";
const TREND_DAYS = 14;
const ACTIVE_WINDOW_DAYS = 7;
const TOP_PAGES = 8;
const RECENT_LEADS = 8;

export type DayStat = { day: string; views: number; uniques: number };

export type OverviewStats = {
  totalViews: number;
  uniqueVisitors: number;
  todayViews: number;
  totalLeads: number;
  days: DayStat[];
  topPages: Array<{ path: string; views: number }>;
  devices: { mobile: number; desktop: number };
  langs: { en: number; hi: number };
  statusCounts: Record<LeadStatus, number>;
  recentLeads: LeadDto[];
  conversionPct: number;
  activeDevices7d: number;
  newVsReturning: { newDevices: number; returning: number };
};

/** Asia/Kolkata calendar day as "YYYY-MM-DD" — the rollups' grouping key. */
function kolkataDay(d: Date = new Date()): string {
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

function daysAgoKey(days: number): string {
  return kolkataDay(new Date(Date.now() - days * 24 * 60 * 60 * 1000));
}

function leadToDto(l: ILead): LeadDto {
  return {
    id: l._id.toString(),
    productKey: l.productKey,
    name: l.name,
    mobile: l.mobile,
    email: l.email,
    city: l.city,
    pincode: l.pincode,
    status: l.status,
    notes: l.notes.map((n) => ({ text: n.text, at: n.at.toISOString() })),
    sourcePath: l.sourcePath,
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
  };
}

export async function getOverviewStats(
  productKey?: string
): Promise<OverviewStats> {
  await connectDB();
  const visitFilter: QueryFilter<IVisitDay> = productKey ? { productKey } : {};
  const pageFilter: QueryFilter<IPageDay> = productKey ? { productKey } : {};
  const leadFilter: QueryFilter<ILead> = productKey ? { productKey } : {};
  const trendStartDay = daysAgoKey(TREND_DAYS - 1);
  const activeStartDay = daysAgoKey(ACTIVE_WINDOW_DAYS - 1);

  const [
    totalViewsAgg,
    uniqueAgg,
    totalLeads,
    perDay,
    topPagesAgg,
    deviceAgg,
    langAgg,
    statusAgg,
    recent,
    activeAgg,
    deviceLifespanAgg,
  ] = await Promise.all([
    VisitDay.aggregate<{ _id: null; v: number }>([
      { $match: visitFilter },
      { $group: { _id: null, v: { $sum: "$views" } } },
    ]),
    // Count distinct visitor ids via aggregation, NOT VisitDay.distinct() —
    // distinct() returns every id in one document and hits Mongo's 16MB
    // cap once enough unique ids accumulate, which would hard-fail this page.
    VisitDay.aggregate<{ _id: null; count: number }>([
      { $match: visitFilter },
      { $group: { _id: "$vid" } },
      { $count: "count" },
    ]),
    Lead.countDocuments(leadFilter),
    // One VisitDay doc per device-day, so $sum:1 per group = distinct
    // devices seen that day.
    VisitDay.aggregate<{ _id: string; views: number; uniques: number }>([
      { $match: { ...visitFilter, day: { $gte: trendStartDay } } },
      { $group: { _id: "$day", views: { $sum: "$views" }, uniques: { $sum: 1 } } },
    ]),
    PageDay.aggregate<{ _id: string; views: number }>([
      { $match: pageFilter },
      { $group: { _id: "$path", views: { $sum: "$views" } } },
      { $sort: { views: -1 } },
      { $limit: TOP_PAGES },
    ]),
    VisitDay.aggregate<{ _id: string; count: number }>([
      { $match: visitFilter },
      { $group: { _id: "$device", count: { $sum: "$views" } } },
    ]),
    VisitDay.aggregate<{ _id: string; count: number }>([
      { $match: visitFilter },
      { $group: { _id: "$lang", count: { $sum: "$views" } } },
    ]),
    Lead.aggregate<{ _id: string; count: number }>([
      { $match: leadFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Lead.find(leadFilter)
      .sort({ createdAt: -1 })
      .limit(RECENT_LEADS)
      .lean<ILead[]>(),
    VisitDay.aggregate<{ _id: string }>([
      { $match: { ...visitFilter, day: { $gte: activeStartDay } } },
      { $group: { _id: "$vid" } },
    ]),
    VisitDay.aggregate<{ _id: string; firstDay: string; lastDay: string }>([
      { $match: visitFilter },
      { $group: { _id: "$vid", firstDay: { $min: "$day" }, lastDay: { $max: "$day" } } },
    ]),
  ]);

  const byDay = new Map(perDay.map((d) => [d._id, d]));
  const days: DayStat[] = [];
  for (let i = TREND_DAYS - 1; i >= 0; i--) {
    const key = daysAgoKey(i);
    const row = byDay.get(key);
    days.push({
      day: key,
      views: row?.views ?? 0,
      uniques: row?.uniques ?? 0,
    });
  }

  const deviceMap = new Map(deviceAgg.map((d) => [d._id, d.count]));
  const langMap = new Map(langAgg.map((d) => [d._id, d.count]));
  const statusMap = new Map(statusAgg.map((d) => [d._id, d.count]));
  const statusCounts = Object.fromEntries(
    LEAD_STATUSES.map((s) => [s, statusMap.get(s) ?? 0])
  ) as Record<LeadStatus, number>;

  const today = kolkataDay();
  const uniqueVisitors = uniqueAgg[0]?.count ?? 0;
  const totalViews = totalViewsAgg[0]?.v ?? 0;
  const activeDevices7d = activeAgg.length;

  let newDevices = 0;
  let returning = 0;
  for (const row of deviceLifespanAgg) {
    if (row.lastDay < trendStartDay) continue; // not active in the 14-day window
    if (row.firstDay >= trendStartDay) newDevices++;
    else returning++;
  }

  return {
    totalViews,
    uniqueVisitors,
    todayViews: byDay.get(today)?.views ?? 0,
    totalLeads,
    days,
    topPages: topPagesAgg.map((p) => ({ path: p._id, views: p.views })),
    devices: {
      mobile: deviceMap.get("mobile") ?? 0,
      desktop: deviceMap.get("desktop") ?? 0,
    },
    langs: { en: langMap.get("en") ?? 0, hi: langMap.get("hi") ?? 0 },
    statusCounts,
    recentLeads: recent.map(leadToDto),
    conversionPct:
      uniqueVisitors === 0
        ? 0
        : Math.round((totalLeads / uniqueVisitors) * 1000) / 10,
    activeDevices7d,
    newVsReturning: { newDevices, returning },
  };
}

export async function recordVisit(input: {
  productKey: string;
  path: string;
  vid: string;
  lang: "en" | "hi";
  device: "mobile" | "desktop";
  ref?: string;
}): Promise<void> {
  await connectDB();
  const day = kolkataDay();
  const now = new Date();
  await VisitDay.updateOne(
    { productKey: input.productKey, vid: input.vid, day },
    {
      $inc: { views: 1 },
      $set: { device: input.device, lang: input.lang },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true }
  );
  await PageDay.updateOne(
    { productKey: input.productKey, day, path: input.path },
    { $inc: { views: 1 }, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
}
