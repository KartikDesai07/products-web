/** Lead shape + validation, shared by the form (client) and the API route (server). */
export type LeadInput = {
  name: string;
  mobile: string;
  email: string;
  city: string;
  pincode: string;
};

/** Per-field reason so the UI can show a specific message; true = generic. */
export type FieldError = true | "format" | "fake" | "disposable";
export type LeadErrors = Partial<Record<keyof LeadInput, FieldError>>;

// Exported so other server-side validators (e.g. the admin lead-fields PATCH
// route) can reuse the exact same format rules instead of duplicating them.
export const PINCODE_RE = /^[1-9]\d{5}$/;
// Indian mobile: 10 digits, first digit 6-9 (TRAI numbering plan).
export const MOBILE_RE = /^[6-9]\d{9}$/;
// Strict, pragmatic email syntax: dot-separated local atoms (no leading,
// trailing, or consecutive dots), dotted domain, and a final TLD of >= 2
// letters. Not a full RFC 5322 parser — OWASP recommends a loose-but-sane
// check here and deeper verification (MX / confirmation) as a separate layer.
// The alternation groups are disjoint (each atom is dot-delimited), so there
// is no catastrophic backtracking.
export const EMAIL_RE =
  /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
export const NAME_MIN = 2;
export const FIELD_MAX = 120;

// RFC 2606 reserved + common placeholder domains people type to dodge a form.
const PLACEHOLDER_DOMAINS = new Set([
  "example.com",
  "example.net",
  "example.org",
  "test.com",
  "test.test",
  "email.com",
  "domain.com",
  "sample.com",
  "abc.com",
  "asdf.com",
  "xyz.com",
  "no.com",
  "none.com",
  "fake.com",
]);
const PLACEHOLDER_TLDS = ["test", "example", "invalid", "localhost"];

// Highest-signal disposable/temporary-mail domains. Not exhaustive by design
// (full lists run to 100k+ and change weekly) — refresh from an open list
// like github.com/disposable-email-domains when spam patterns shift.
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamail.info",
  "grr.la",
  "sharklasers.com",
  "10minutemail.com",
  "10minutemail.net",
  "tempmail.com",
  "temp-mail.org",
  "tempmailo.com",
  "throwawaymail.com",
  "yopmail.com",
  "getnada.com",
  "nada.email",
  "trashmail.com",
  "dispostable.com",
  "maildrop.cc",
  "mailnesia.com",
  "fakeinbox.com",
  "mytemp.email",
  "temp-mail.io",
  "moakt.com",
  "mohmal.com",
  "emailondeck.com",
  "spam4.me",
  "tempr.email",
  "discard.email",
  "mailcatch.com",
  "inboxkitten.com",
  "burnermail.io",
  "1secmail.com",
  "1secmail.net",
  "1secmail.org",
]);

// Canonical home of the lead-status list — lead-domain data belongs here, not
// in admin/types.ts. admin/types.ts re-exports these (rather than the other
// way around) so this file stays free of any "@/lib/admin/types" dependency:
// leads.test.ts is run directly by `node --experimental-strip-types`, which —
// unlike tsc/webpack — cannot resolve extensionless or "@/"-aliased
// specifiers at runtime, so leads.ts must be self-contained.
export const LEAD_STATUSES = ["new", "contacted", "demo", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

// Canonical product-key shape (lowercase slug) — shared so an admin-entered
// lead always matches the list filter's key format instead of saving an
// unfilterable free-text value.
export const LEAD_PRODUCT_KEY_RE = /^[a-z0-9-]{2,40}$/;

/** Admin manual-entry input: same core fields, plus routing/status. */
export type AdminLeadInput = {
  productKey: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  pincode: string;
  status: LeadStatus;
};

export type AdminLeadErrors = Partial<Record<keyof AdminLeadInput, true>>;

/** Non-string values (numbers, arrays, objects) must fail validation, not throw. */
function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Obvious dummy numbers: all-same digit, or a straight run up/down. */
function isFakeMobile(mobile: string): boolean {
  if (/^(\d)\1{9}$/.test(mobile)) return true; // 9999999999
  const ASC = "0123456789";
  const DESC = "9876543210";
  return ASC.includes(mobile) || DESC.includes(mobile);
}

function emailDomain(email: string): string {
  return email.slice(email.lastIndexOf("@") + 1).toLowerCase();
}

/** Domain-level classification of an already syntactically-valid email. */
export function classifyEmailDomain(
  email: string
): "ok" | "placeholder" | "disposable" {
  const domain = emailDomain(email);
  const tld = domain.slice(domain.lastIndexOf(".") + 1);
  if (PLACEHOLDER_DOMAINS.has(domain) || PLACEHOLDER_TLDS.includes(tld)) {
    return "placeholder";
  }
  if (DISPOSABLE_DOMAINS.has(domain)) return "disposable";
  return "ok";
}

export function validateLead(
  input: Partial<Record<keyof LeadInput, unknown>>
): {
  errors: LeadErrors;
  lead: LeadInput | null;
} {
  const name = asString(input.name).trim();
  const mobile = asString(input.mobile).replace(/[\s-]/g, "");
  const email = asString(input.email).trim().toLowerCase();
  const city = asString(input.city).trim();
  const pincode = asString(input.pincode).trim();

  const errors: LeadErrors = {};
  if (name.length < NAME_MIN || name.length > FIELD_MAX) errors.name = true;

  if (!MOBILE_RE.test(mobile)) errors.mobile = "format";
  else if (isFakeMobile(mobile)) errors.mobile = "fake";

  // Length cap first so the regex never runs on unbounded input.
  if (email.length > FIELD_MAX || !EMAIL_RE.test(email)) {
    errors.email = "format";
  } else {
    const cls = classifyEmailDomain(email);
    if (cls === "placeholder") errors.email = "fake";
    else if (cls === "disposable") errors.email = "disposable";
  }

  if (city.length < NAME_MIN || city.length > FIELD_MAX) errors.city = true;
  if (!PINCODE_RE.test(pincode)) errors.pincode = true;

  if (Object.keys(errors).length > 0) return { errors, lead: null };
  return { errors, lead: { name, mobile, email, city, pincode } };
}

/**
 * Admin manual-entry validation — lenient by design: the admin is a trusted
 * caller, so only format/required checks apply (no disposable/placeholder/
 * fake-number heuristics, which exist to catch public-form spam).
 */
export function validateAdminLead(
  input: Partial<Record<keyof AdminLeadInput, unknown>>
): {
  errors: AdminLeadErrors;
  lead: AdminLeadInput | null;
} {
  const name = asString(input.name).trim();
  const mobile = asString(input.mobile).replace(/[\s-]/g, "");
  const email = asString(input.email).trim().toLowerCase();
  const city = asString(input.city).trim();
  const pincode = asString(input.pincode).trim();
  const productKey = asString(input.productKey).trim();
  const rawStatus = asString(input.status).trim();
  const status = (rawStatus || "new") as LeadStatus;

  const errors: AdminLeadErrors = {};
  if (name.length < NAME_MIN || name.length > FIELD_MAX) errors.name = true;
  if (!MOBILE_RE.test(mobile)) errors.mobile = true;
  if (email && (email.length > FIELD_MAX || !EMAIL_RE.test(email))) errors.email = true;
  if (city.length > FIELD_MAX) errors.city = true;
  if (pincode && !PINCODE_RE.test(pincode)) errors.pincode = true;
  if (!productKey || !LEAD_PRODUCT_KEY_RE.test(productKey)) errors.productKey = true;
  if (!(LEAD_STATUSES as readonly string[]).includes(status)) errors.status = true;

  if (Object.keys(errors).length > 0) return { errors, lead: null };
  return { errors, lead: { productKey, name, mobile, email, city, pincode, status } };
}
