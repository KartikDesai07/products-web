import mongoose, { Schema, type Model } from "mongoose";

/**
 * A converted customer. `secretEnc` is ALWAYS a vault-encrypted string
 * (AES-256-GCM, AAD-bound to client id + credential id) — plaintext never
 * touches the database, list APIs, or logs.
 */
export interface ICredential {
  _id: mongoose.Types.ObjectId;
  label: string;
  username: string;
  secretEnc: string;
  createdAt: Date;
}

export interface IClient {
  _id: mongoose.Types.ObjectId;
  productKey: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  notes: string;
  active: boolean;
  credentials: ICredential[];
  createdAt: Date;
  updatedAt: Date;
}

const credentialSchema = new Schema<ICredential>(
  {
    label: { type: String, required: true, trim: true, maxlength: 80 },
    username: { type: String, required: true, trim: true, maxlength: 120 },
    secretEnc: { type: String, required: true },
    createdAt: { type: Date, required: true },
  },
  { _id: true }
);

const clientSchema = new Schema<IClient>(
  {
    productKey: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, default: "", trim: true, maxlength: 20 },
    email: { type: String, default: "", trim: true, maxlength: 120 },
    city: { type: String, default: "", trim: true, maxlength: 120 },
    notes: { type: String, default: "", trim: true, maxlength: 2000 },
    active: { type: Boolean, default: true },
    credentials: { type: [credentialSchema], default: [] },
  },
  { timestamps: true }
);

clientSchema.index({ productKey: 1, createdAt: -1 });

export const Client =
  (mongoose.models.Client as Model<IClient>) ??
  mongoose.model<IClient>("Client", clientSchema);
