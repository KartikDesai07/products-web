import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/user";
import { hashPassword } from "@/lib/password";
import { adminPassword } from "@/lib/admin-auth";

/**
 * Seed the first Owner from env on a fresh install. Idempotent: once ANY user
 * exists it does nothing, so env creds only ever SEED — never a standing login.
 * The seeded Owner has mustChangePassword=true (forced first-change). ADMIN_PASSWORD
 * may be removed from the environment after the first password change.
 */
export async function ensureBootstrapOwner(): Promise<"seeded" | "exists" | "no-config"> {
  await connectDB();
  if (await User.exists({})) return "exists";
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const pw = adminPassword(); // ADMIN_PASSWORD, validated ≥8 chars
  if (!email || !pw) return "no-config";
  try {
    await User.create({
      email,
      name: "Owner",
      role: "owner",
      passHash: await hashPassword(pw),
      status: "active",
      mustChangePassword: true,
      sessionEpoch: 1,
      createdBy: null,
    });
    return "seeded";
  } catch {
    // Concurrent boot raced us to the unique email — treat as already seeded.
    return "exists";
  }
}
