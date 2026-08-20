import mongoose, { Schema, type Model } from "mongoose";

export interface IProduct {
  _id: mongoose.Types.ObjectId;
  /** Stable slug used to tag leads/visits, e.g. "tezpos". */
  key: string;
  name: string;
  websiteUrl: string;
  /** Random token other product sites present when POSTing leads. */
  ingestKey: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const KEY_RE = /^[a-z0-9-]{2,40}$/;

const productSchema = new Schema<IProduct>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: KEY_RE,
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    websiteUrl: { type: String, required: true, trim: true, maxlength: 300 },
    ingestKey: { type: String, required: true, unique: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Product =
  (mongoose.models.Product as Model<IProduct>) ??
  mongoose.model<IProduct>("Product", productSchema);
