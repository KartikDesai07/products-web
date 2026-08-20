/** Core, editable lead contact fields — shared shape for the add form and inline edit. */
export type CoreFieldKey = "name" | "mobile" | "email" | "city" | "pincode";

export const CORE_FIELDS: Array<{ key: CoreFieldKey; label: string; required?: boolean }> = [
  { key: "name", label: "Name", required: true },
  { key: "mobile", label: "Mobile", required: true },
  { key: "email", label: "Email" },
  { key: "city", label: "City" },
  { key: "pincode", label: "Pincode" },
];

export function emptyCoreForm(): Record<CoreFieldKey, string> {
  return { name: "", mobile: "", email: "", city: "", pincode: "" };
}
