/**
 * Role-based access control for the admin panel. Pure data + a predicate — no
 * node/crypto imports, so this is safe to import from client components (nav
 * visibility) and server routes alike. Roles are named bundles of permission
 * strings; every route checks a PERMISSION, never a role name (OWASP: authorize
 * the specific action, deny by default).
 */
export const ROLES = ["owner", "admin", "editor", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "leads:read", "leads:write", "leads:delete",
  "clients:read", "clients:write", "clients:delete", "clients:reveal",
  "products:read", "products:write", "products:delete",
  "users:read", "users:manage",
  "audit:read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ADMIN_PERMS: Permission[] = [
  "leads:read", "leads:write", "leads:delete",
  "clients:read", "clients:write", "clients:delete", "clients:reveal",
  "products:read", "products:write", "products:delete",
  "users:read", "audit:read",
];
const EDITOR_PERMS: Permission[] = [
  "leads:read", "leads:write",
  "clients:read", "clients:write",
  "products:read", "products:write",
];
const VIEWER_PERMS: Permission[] = ["leads:read", "clients:read", "products:read"];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set(PERMISSIONS),
  admin: new Set(ADMIN_PERMS),
  editor: new Set(EDITOR_PERMS),
  viewer: new Set(VIEWER_PERMS),
};

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

export function can(role: Role, perm: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(perm) ?? false;
}

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}
