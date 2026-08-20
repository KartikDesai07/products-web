import { test } from "node:test";
import assert from "node:assert/strict";
import { validateLead, classifyEmailDomain, validateAdminLead } from "./leads.ts";

const GOOD = {
  name: "Ramesh Kumar",
  mobile: "9812345678",
  email: "ramesh@gmail.com",
  city: "Surat",
  pincode: "395001",
};

test("accepts a clean lead", () => {
  const { lead, errors } = validateLead(GOOD);
  assert.notEqual(lead, null);
  assert.deepEqual(errors, {});
});

test("normalizes mobile (strips spaces/dashes) and lowercases email", () => {
  const { lead } = validateLead({
    ...GOOD,
    mobile: "98123-45678",
    email: "Ramesh@Gmail.com",
  });
  assert.equal(lead?.mobile, "9812345678");
  assert.equal(lead?.email, "ramesh@gmail.com");
});

test("rejects wrong-format mobiles", () => {
  for (const m of ["1234567890", "98123", "5812345678", "abcdefghij"]) {
    assert.equal(validateLead({ ...GOOD, mobile: m }).errors.mobile, "format");
  }
});

test("flags all-same-digit and sequential mobiles as fake", () => {
  assert.equal(validateLead({ ...GOOD, mobile: "9999999999" }).errors.mobile, "fake");
  assert.equal(validateLead({ ...GOOD, mobile: "9876543210" }).errors.mobile, "fake");
});

test("rejects malformed emails", () => {
  for (const e of [
    "notanemail",
    "a@b",
    "a@@b.com",
    "a@b..com",
    "@b.com",
    "a@b.c", // 1-char TLD
    ".a@x.com", // leading dot in local part
    "a.@x.com", // trailing dot in local part
    "a..b@x.com", // consecutive dots
  ]) {
    assert.equal(validateLead({ ...GOOD, email: e }).errors.email, "format");
  }
});

test("flags placeholder domains as fake", () => {
  for (const e of ["x@example.com", "x@test.com", "x@foo.test"]) {
    assert.equal(validateLead({ ...GOOD, email: e }).errors.email, "fake");
  }
});

test("flags disposable domains", () => {
  for (const e of ["x@mailinator.com", "x@10minutemail.com", "x@yopmail.com"]) {
    assert.equal(
      validateLead({ ...GOOD, email: e }).errors.email,
      "disposable"
    );
  }
});

test("classifyEmailDomain buckets correctly", () => {
  assert.equal(classifyEmailDomain("a@gmail.com"), "ok");
  assert.equal(classifyEmailDomain("a@example.org"), "placeholder");
  assert.equal(classifyEmailDomain("a@guerrillamail.com"), "disposable");
});

test("rejects non-string inputs without throwing", () => {
  const { lead, errors } = validateLead({
    name: 123,
    mobile: null,
    email: {},
    city: [],
    pincode: undefined,
  });
  assert.equal(lead, null);
  assert.equal(errors.name, true);
  assert.equal(errors.mobile, "format");
});

test("enforces field length bounds", () => {
  assert.equal(validateLead({ ...GOOD, name: "a" }).errors.name, true);
  assert.equal(
    validateLead({ ...GOOD, city: "x".repeat(200) }).errors.city,
    true
  );
  assert.equal(validateLead({ ...GOOD, pincode: "000000" }).errors.pincode, true);
});

const ADMIN_GOOD = {
  productKey: "tezpos",
  name: "Ramesh Kumar",
  mobile: "9812345678",
  email: "",
  city: "",
  pincode: "",
};

test("validateAdminLead accepts name+mobile only, defaulting status to new", () => {
  const { lead, errors } = validateAdminLead(ADMIN_GOOD);
  assert.deepEqual(errors, {});
  assert.notEqual(lead, null);
  assert.equal(lead?.status, "new");
});

test("validateAdminLead rejects missing name", () => {
  const { lead, errors } = validateAdminLead({ ...ADMIN_GOOD, name: "" });
  assert.equal(lead, null);
  assert.equal(errors.name, true);
});

test("validateAdminLead rejects bad mobile", () => {
  const { errors } = validateAdminLead({ ...ADMIN_GOOD, mobile: "1234567890" });
  assert.equal(errors.mobile, true);
});

test("validateAdminLead rejects bad pincode when provided", () => {
  const { errors } = validateAdminLead({ ...ADMIN_GOOD, pincode: "000000" });
  assert.equal(errors.pincode, true);
});

test("validateAdminLead accepts empty pincode", () => {
  const { errors } = validateAdminLead({ ...ADMIN_GOOD, pincode: "" });
  assert.equal(errors.pincode, undefined);
});

test("validateAdminLead rejects bad email when provided (no disposable check)", () => {
  assert.equal(
    validateAdminLead({ ...ADMIN_GOOD, email: "notanemail" }).errors.email,
    true
  );
  // Lenient: unlike the public validator, a disposable/placeholder domain is fine.
  assert.deepEqual(
    validateAdminLead({ ...ADMIN_GOOD, email: "x@mailinator.com" }).errors,
    {}
  );
});

test("validateAdminLead rejects unknown status", () => {
  const { errors } = validateAdminLead({ ...ADMIN_GOOD, status: "bogus" });
  assert.equal(errors.status, true);
});

test("validateAdminLead keeps a good explicit status", () => {
  const { lead, errors } = validateAdminLead({ ...ADMIN_GOOD, status: "won" });
  assert.deepEqual(errors, {});
  assert.equal(lead?.status, "won");
});

test("validateAdminLead rejects a productKey that isn't a canonical slug", () => {
  const { lead, errors } = validateAdminLead({ ...ADMIN_GOOD, productKey: "My Cafe #1" });
  assert.equal(lead, null);
  assert.equal(errors.productKey, true);
});

test("validateAdminLead accepts canonical slug productKeys", () => {
  for (const key of ["tezpos", "cafe-2"]) {
    const { lead, errors } = validateAdminLead({ ...ADMIN_GOOD, productKey: key });
    assert.equal(errors.productKey, undefined);
    assert.equal(lead?.productKey, key);
  }
});
