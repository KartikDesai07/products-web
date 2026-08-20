import type { LeadDto } from "@/lib/admin/types";
import { CORE_FIELDS, type CoreFieldKey } from "@/components/admin/lead-fields";

const FIELD_CLS =
  "rounded-lg border border-line bg-ink-3 px-3 py-2 text-sm text-cream focus:border-amber focus:outline-none";
const SECONDARY_BTN_CLS =
  "rounded-full border border-line px-4 py-1.5 font-mono text-xs text-muted transition-colors hover:border-amber hover:text-amber disabled:opacity-40";

type LeadEditRowProps = {
  lead: LeadDto;
  colSpan: number;
  form: Record<CoreFieldKey, string>;
  onChange: (form: Record<CoreFieldKey, string>) => void;
  busy: boolean;
  onSave: () => void;
  onCancel: () => void;
};

/** Expanded row: inline edit of a lead's core contact fields (name/mobile/email/city/pincode). */
export function LeadEditRow({ lead, colSpan, form, onChange, busy, onSave, onCancel }: LeadEditRowProps) {
  return (
    <tr className="border-b border-line bg-ink-3/40">
      <td colSpan={colSpan} className="px-3 py-4">
        <div className="grid max-w-xl gap-2 sm:grid-cols-2">
          {CORE_FIELDS.map((f) => (
            <label key={f.key}>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">{f.label}</span>
              <input
                aria-label={`Edit ${f.label.toLowerCase()} for ${lead.name}`}
                value={form[f.key]}
                className={`w-full ${FIELD_CLS}`}
                onChange={(e) => onChange({ ...form, [f.key]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button" disabled={busy} onClick={onSave}
            className="rounded-full bg-amber px-4 py-2 font-mono text-xs font-semibold text-ink disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          <button type="button" disabled={busy} onClick={onCancel} className={SECONDARY_BTN_CLS}>
            Cancel
          </button>
        </div>
      </td>
    </tr>
  );
}
