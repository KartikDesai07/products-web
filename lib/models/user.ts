import mongoose, { Schema, type Model } from "mongoose";
import { ROLES, type Role } from "@/lib/rbac";

/**
 * An admin account. `passHash` is ALWAYS a scrypt-hashed string (lib/password) —
 * plaintext never touches the database, DTOs, or logs. `sessionEpoch` is embedded
 * in the user's cookie; bumping it invalidates all of that user's live sessions.
 */
export interface IUser {
  _id: mongoose.Types.ObjectId;
  email: string;
  name: string;
  role: Role;
  passHash: string;
  status: "active" | "disabled";
  mustChangePassword: boolean;
  sessionEpoch: number;
  failedAttempts: number;
  lockedUntil: number | null;
  lastLoginAt: Date | null;
  createdBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 160 },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, enum: ROLES, required: true },
    passHash: { type: String, required: true },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
    mustChangePassword: { type: Boolean, default: false },
    sessionEpoch: { type: Number, default: 1 },
    failedAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Number, default: null },
    lastLoginAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const User =
  (mongoose.models.User as Model<IUser>) ??
  mongoose.model<IUser>("User", userSchema);
