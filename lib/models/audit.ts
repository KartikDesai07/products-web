import mongoose, { Schema, type Model } from "mongoose";

export const AUDIT_ACTIONS = [
  "login",
  "credential.reveal",
  "credential.add",
  "credential.delete",
  "client.delete",
  "user.login",
  "user.login_failed",
  "user.locked",
  "user.create",
  "user.update",
  "user.role_change",
  "user.disable",
  "user.enable",
  "user.password_reset",
  "user.password_change",
  "user.delete",
  "session.revoke_all",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/**
 * Security audit trail. Records sensitive admin actions (never any secret
 * value) so a breach can be scoped afterwards. Auto-expires after 1 year.
 */
export interface IAudit {
  _id: mongoose.Types.ObjectId;
  action: AuditAction;
  target: string;
  ip: string;
  actor?: { userId: string; email: string };
  createdAt: Date;
  updatedAt: Date;
}

const AUDIT_TTL_SECONDS = 365 * 24 * 60 * 60;

const auditSchema = new Schema<IAudit>(
  {
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    target: { type: String, default: "", maxlength: 120 },
    ip: { type: String, default: "", maxlength: 60 },
    actor: {
      type: new Schema({ userId: String, email: String }, { _id: false }),
      default: undefined,
    },
  },
  { timestamps: true }
);

auditSchema.index({ createdAt: -1 });
auditSchema.index({ createdAt: 1 }, { expireAfterSeconds: AUDIT_TTL_SECONDS });

export const Audit =
  (mongoose.models.Audit as Model<IAudit>) ??
  mongoose.model<IAudit>("Audit", auditSchema);
