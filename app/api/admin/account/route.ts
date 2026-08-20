import { ok, requireAuth } from "@/lib/api-utils";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof Response) return auth;
  return ok({ user: auth.user, mustChangePassword: auth.mustChangePassword });
}
