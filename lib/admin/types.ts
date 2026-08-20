/**
 * Shared domain types for the SaaS back office. Pure types + constants —
 * safe to import from client and server code alike.
 */

import type { Role } from "@/lib/rbac";
// Canonical home of the lead-status list is lib/leads.ts (lead-domain data,
// and it must stay free of any "@/lib/admin/types" dependency so the
// node:test runner — which can't resolve aliased specifiers — can load it
// standalone). Re-exported here for the admin back office's convenience.
import { LEAD_STATUSES, type LeadStatus } from "@/lib/leads";
export { LEAD_STATUSES, type LeadStatus };

/** The minimal, client-safe identity attached to a request. NEVER carries passHash. */
export type SessionUser = { id: string; email: string; name: string; role: Role };

export type UserDto = {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: "active" | "disabled";
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

/** Result of a successful session check (see requireAuth / requireUserPage). */
export type Authed = { user: SessionUser; mustChangePassword: boolean };

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  demo: "Demo done",
  won: "Won",
  lost: "Lost",
};

/** Status → token color class (badge). Amber = in progress, green = won. */
export const LEAD_STATUS_TONE: Record<LeadStatus, string> = {
  new: "bg-amber/15 text-amber",
  contacted: "bg-chai/20 text-chai",
  demo: "bg-cream/10 text-cream",
  won: "bg-green/15 text-green",
  lost: "bg-danger/15 text-danger",
};

export type ProductDto = {
  id: string;
  key: string;
  name: string;
  websiteUrl: string;
  ingestKey: string;
  active: boolean;
  createdAt: string;
  leadCount?: number;
};

export type LeadNoteDto = { text: string; at: string };

export type LeadDto = {
  id: string;
  productKey: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  pincode: string;
  status: LeadStatus;
  notes: LeadNoteDto[];
  sourcePath: string;
  createdAt: string;
  updatedAt: string;
};

/** Credential values NEVER appear here — only via the reveal endpoint. */
export type CredentialMetaDto = {
  id: string;
  label: string;
  username: string;
  createdAt: string;
};

export type ClientDto = {
  id: string;
  productKey: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  notes: string;
  active: boolean;
  credentials: CredentialMetaDto[];
  createdAt: string;
};

export type LeadFilters = {
  productKey?: string;
  status?: LeadStatus;
  /** ISO date (inclusive start of day, owner TZ handled server-side) */
  from?: string;
  /** ISO date (inclusive end of day) */
  to?: string;
  q?: string;
  page?: number;
};

export const LEADS_PAGE_SIZE = 25;
