import type { QueryFilter } from "mongoose";
import { connectDB } from "@/lib/db";
import { Lead, type ILead } from "@/lib/models/lead";
import {
  LEADS_PAGE_SIZE,
  type LeadDto,
  type LeadFilters,
  type LeadStatus,
} from "@/lib/admin/types";

const IST_OFFSET = "+05:30";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toDto(l: ILead): LeadDto {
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

function buildQuery(filters: LeadFilters): QueryFilter<ILead> {
  const query: QueryFilter<ILead> = {};
  if (filters.productKey) query.productKey = filters.productKey;
  if (filters.status) query.status = filters.status;

  const created: { $gte?: Date; $lte?: Date } = {};
  if (filters.from && DATE_RE.test(filters.from)) {
    created.$gte = new Date(`${filters.from}T00:00:00${IST_OFFSET}`);
  }
  if (filters.to && DATE_RE.test(filters.to)) {
    created.$lte = new Date(`${filters.to}T23:59:59.999${IST_OFFSET}`);
  }
  if (created.$gte || created.$lte) query.createdAt = created;

  if (filters.q) {
    const re = new RegExp(escapeRegex(filters.q.slice(0, 60)), "i");
    query.$or = [{ name: re }, { mobile: re }, { city: re }, { email: re }];
  }
  return query;
}

export async function createLead(input: {
  productKey: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  pincode: string;
  sourcePath: string;
}): Promise<void> {
  await connectDB();
  await Lead.create(input);
}

/**
 * Create a lead, or — if the same mobile already reached out to this product
 * within `dedupeMs` — refresh that recent lead's details instead of adding a
 * duplicate row. This suppresses spammy resubmits AND captures a genuine
 * correction (fixed email/name) rather than silently discarding it. Status
 * and notes on the existing lead are preserved.
 */
export async function createOrRefreshLead(
  input: {
    productKey: string;
    name: string;
    mobile: string;
    email: string;
    city: string;
    pincode: string;
    sourcePath: string;
  },
  dedupeMs: number
): Promise<void> {
  await connectDB();
  const since = new Date(Date.now() - dedupeMs);
  const refreshed = await Lead.findOneAndUpdate(
    { productKey: input.productKey, mobile: input.mobile, createdAt: { $gte: since } },
    {
      $set: {
        name: input.name,
        email: input.email,
        city: input.city,
        pincode: input.pincode,
        sourcePath: input.sourcePath,
      },
    },
    { new: true, sort: { createdAt: -1 } }
  );
  if (!refreshed) await Lead.create(input);
}

export async function adminCreateLead(input: {
  productKey: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  pincode: string;
  status: LeadStatus;
}): Promise<LeadDto> {
  await connectDB();
  const created = await Lead.create({ ...input, sourcePath: "admin", notes: [] });
  return toDto(created.toObject());
}

export async function updateLead(
  id: string,
  patch: Partial<{ name: string; mobile: string; email: string; city: string; pincode: string }>
): Promise<LeadDto | null> {
  await connectDB();
  const updated = await Lead.findByIdAndUpdate(
    id,
    { $set: patch },
    { new: true, runValidators: true }
  ).lean<ILead>();
  return updated ? toDto(updated) : null;
}

export async function listLeads(filters: LeadFilters): Promise<{
  leads: LeadDto[];
  total: number;
  page: number;
  pageSize: number;
}> {
  await connectDB();
  const query = buildQuery(filters);
  const page = Math.max(1, filters.page ?? 1);
  const [rows, total] = await Promise.all([
    Lead.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * LEADS_PAGE_SIZE)
      .limit(LEADS_PAGE_SIZE)
      .lean<ILead[]>(),
    Lead.countDocuments(query),
  ]);
  return { leads: rows.map(toDto), total, page, pageSize: LEADS_PAGE_SIZE };
}

export async function updateLeadStatus(
  id: string,
  status: LeadStatus
): Promise<LeadDto | null> {
  await connectDB();
  const updated = await Lead.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true, runValidators: true }
  ).lean<ILead>();
  return updated ? toDto(updated) : null;
}

const NOTE_MAX = 500;
const NOTES_CAP = 50;

export async function addLeadNote(
  id: string,
  text: string
): Promise<LeadDto | null> {
  await connectDB();
  const updated = await Lead.findByIdAndUpdate(
    id,
    {
      $push: {
        notes: {
          $each: [{ text: text.slice(0, NOTE_MAX), at: new Date() }],
          $slice: -NOTES_CAP,
        },
      },
    },
    { new: true, runValidators: true }
  ).lean<ILead>();
  return updated ? toDto(updated) : null;
}
