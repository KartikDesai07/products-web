import mongoose, { Schema, type Model } from "mongoose";

/**
 * One rollup doc per (productKey, day, path) — daily view counter per page,
 * replacing per-pageview Visit docs for the top-pages breakdown.
 * Auto-expires so free-tier storage stays bounded.
 */
export interface IPageDay {
  _id: mongoose.Types.ObjectId;
  productKey: string;
  day: string;
  path: string;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const ROLLUP_TTL_SECONDS = 365 * 24 * 60 * 60;

const pageDaySchema = new Schema<IPageDay>(
  {
    productKey: { type: String, required: true, lowercase: true, trim: true },
    day: { type: String, required: true, minlength: 10, maxlength: 10 },
    path: { type: String, required: true, maxlength: 200 },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

pageDaySchema.index({ productKey: 1, day: 1, path: 1 }, { unique: true });
pageDaySchema.index({ createdAt: 1 }, { expireAfterSeconds: ROLLUP_TTL_SECONDS });

export const PageDay =
  (mongoose.models.PageDay as Model<IPageDay>) ??
  mongoose.model<IPageDay>("PageDay", pageDaySchema);
