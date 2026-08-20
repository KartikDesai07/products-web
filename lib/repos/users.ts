import { connectDB } from "@/lib/db";
import { User, type IUser } from "@/lib/models/user";
import { hashPassword, verifyPassword, generateTempPassword } from "@/lib/password";
import { lockDurationFor, isLocked } from "@/lib/login-throttle";
import { isRole, type Role } from "@/lib/rbac";
import type { Authed, SessionUser, UserDto } from "@/lib/admin/types";

const MIN_PASSWORD_LENGTH = 8;

export type UserOpError =
  | "not-found"
  | "duplicate-email"
  | "last-owner"
  | "self-forbidden"
  | "invalid";

function toDto(u: IUser): UserDto {
  return {
    id: u._id.toString(),
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    mustChangePassword: u.mustChangePassword,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  };
}

function toSession(u: IUser): SessionUser {
  return { id: u._id.toString(), email: u.email, name: u.name, role: u.role };
}

function isDuplicateKey(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: number }).code === 11000;
}

/** Active Owners other than `excludeId`. Guards the "never zero Owners" rule. */
async function countActiveOwners(excludeId: string): Promise<number> {
  return User.countDocuments({ role: "owner", status: "active", _id: { $ne: excludeId } });
}

/** Total active Owners across the whole collection (used for the post-write race check). */
async function countAllActiveOwners(): Promise<number> {
  return User.countDocuments({ role: "owner", status: "active" });
}

export async function listUsers(): Promise<UserDto[]> {
  await connectDB();
  const rows = await User.find().sort({ createdAt: 1 }).lean<IUser[]>();
  return rows.map(toDto);
}

// A constant-work stand-in hash so unknown/disabled/locked accounts spend the
// same scrypt time as a real check — closes the login timing oracle.
let dummyHashPromise: Promise<string> | null = null;
function dummyHash(): Promise<string> {
  if (!dummyHashPromise) dummyHashPromise = hashPassword("login-timing-equalizer");
  return dummyHashPromise;
}

export async function verifyLogin(
  email: string,
  password: string
): Promise<
  | { ok: true; user: { id: string; sessionEpoch: number; mustChangePassword: boolean } }
  | { ok: false; locked: boolean }
> {
  await connectDB();
  const u = await User.findOne({ email }).exec();
  const now = Date.now();

  if (!u || u.status !== "active") {
    await verifyPassword(password, await dummyHash()); // equalize timing; result ignored
    return { ok: false, locked: false };
  }
  if (isLocked(u.lockedUntil, now)) {
    await verifyPassword(password, await dummyHash()); // equalize timing; result ignored
    return { ok: false, locked: true };
  }
  const good = await verifyPassword(password, u.passHash);
  if (!good) {
    u.failedAttempts += 1;
    const lock = lockDurationFor(u.failedAttempts);
    if (lock > 0) u.lockedUntil = now + lock;
    await u.save();
    return { ok: false, locked: isLocked(u.lockedUntil, now) };
  }
  u.failedAttempts = 0;
  u.lockedUntil = null;
  u.lastLoginAt = new Date();
  await u.save();
  return {
    ok: true,
    user: { id: u._id.toString(), sessionEpoch: u.sessionEpoch, mustChangePassword: u.mustChangePassword },
  };
}

export async function authenticateSession(
  userId: string,
  epoch: number
): Promise<Authed | null> {
  if (!/^[a-f0-9]{24}$/.test(userId)) return null;
  await connectDB();
  const u = await User.findById(userId).lean<IUser>();
  if (!u || u.status !== "active" || u.sessionEpoch !== epoch) return null;
  return { user: toSession(u), mustChangePassword: u.mustChangePassword };
}

export async function changeOwnPassword(
  userId: string,
  currentPw: string,
  newPw: string
): Promise<
  { ok: true; sessionEpoch: number } | { ok: false; reason: "wrong-current" | "weak" | "not-found" }
> {
  if (newPw.length < MIN_PASSWORD_LENGTH) return { ok: false, reason: "weak" };
  await connectDB();
  const u = await User.findById(userId).exec();
  if (!u) return { ok: false, reason: "not-found" };
  if (!(await verifyPassword(currentPw, u.passHash))) return { ok: false, reason: "wrong-current" };
  u.passHash = await hashPassword(newPw);
  u.mustChangePassword = false;
  u.sessionEpoch += 1; // invalidate other live sessions
  await u.save();
  return { ok: true, sessionEpoch: u.sessionEpoch };
}

export async function createUser(
  input: { email: string; name: string; role: Role },
  byId: string
): Promise<
  { ok: true; user: UserDto; tempPassword: string } | { ok: false; reason: "duplicate-email" | "invalid" }
> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!email || !name || !isRole(input.role)) return { ok: false, reason: "invalid" };
  await connectDB();
  const tempPassword = generateTempPassword();
  try {
    const created = await User.create({
      email,
      name,
      role: input.role,
      passHash: await hashPassword(tempPassword),
      status: "active",
      mustChangePassword: true,
      sessionEpoch: 1,
      createdBy: byId,
    });
    return { ok: true, user: toDto(created.toObject()), tempPassword };
  } catch (e) {
    if (isDuplicateKey(e)) return { ok: false, reason: "duplicate-email" };
    throw e;
  }
}

export async function adminSetRole(
  targetId: string,
  role: string,
  actingId: string
): Promise<UserDto | UserOpError> {
  if (!isRole(role)) return "invalid";
  if (targetId === actingId) return "self-forbidden";
  await connectDB();
  const target = await User.findById(targetId).exec();
  if (!target) return "not-found";
  const demotingOwner = target.role === "owner" && role !== "owner";
  if (demotingOwner && (await countActiveOwners(targetId)) < 1) return "last-owner";
  target.role = role;
  target.sessionEpoch += 1;
  await target.save();
  // Guard the check-then-act race: if a concurrent owner mutation drained the
  // active owners to zero, roll this demotion back so we never lock everyone out.
  if (demotingOwner && (await countAllActiveOwners()) < 1) {
    target.role = "owner";
    target.sessionEpoch += 1;
    await target.save();
    return "last-owner";
  }
  return toDto(target.toObject());
}

export async function adminSetStatus(
  targetId: string,
  status: string,
  actingId: string
): Promise<UserDto | UserOpError> {
  if (status !== "active" && status !== "disabled") return "invalid";
  if (targetId === actingId && status === "disabled") return "self-forbidden";
  await connectDB();
  const target = await User.findById(targetId).exec();
  if (!target) return "not-found";
  const disablingOwner = status === "disabled" && target.role === "owner";
  if (disablingOwner && (await countActiveOwners(targetId)) < 1) return "last-owner";
  target.status = status;
  target.sessionEpoch += 1;
  await target.save();
  if (disablingOwner && (await countAllActiveOwners()) < 1) {
    target.status = "active";
    await target.save();
    return "last-owner";
  }
  return toDto(target.toObject());
}

export async function adminResetPassword(
  targetId: string,
  actingId: string
): Promise<{ user: UserDto; tempPassword: string } | UserOpError> {
  void actingId; // reserved for future scoping; kept for signature symmetry
  await connectDB();
  const target = await User.findById(targetId).exec();
  if (!target) return "not-found";
  const tempPassword = generateTempPassword();
  target.passHash = await hashPassword(tempPassword);
  target.mustChangePassword = true;
  target.sessionEpoch += 1;
  await target.save();
  return { user: toDto(target.toObject()), tempPassword };
}

export async function adminDeleteUser(
  targetId: string,
  actingId: string
): Promise<{ ok: true; email: string } | UserOpError> {
  if (targetId === actingId) return "self-forbidden";
  await connectDB();
  const target = await User.findById(targetId).exec();
  if (!target) return "not-found";
  const deletingOwner = target.role === "owner";
  if (deletingOwner && (await countActiveOwners(targetId)) < 1) return "last-owner";
  const snapshot = target.toObject();
  await User.deleteOne({ _id: targetId });
  // Race guard: if a concurrent owner removal drained the owners, restore this one.
  if (deletingOwner && (await countAllActiveOwners()) < 1) {
    await User.create(snapshot);
    return "last-owner";
  }
  return { ok: true, email: target.email };
}
