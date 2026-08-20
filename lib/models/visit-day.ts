import mongoose, { Schema, type Model } from "mongoose";

/**
 * One rollup doc per (productKey, vid, day) — replaces per-pageview Visit
 * docs with a single daily counter per device, cutting storage drastically.
 * Auto-expires so free-tier storage stays bounded.
 */
export interface IVisitDay {
  _id: mongoose.Types.ObjectId;
  productKey: string;
  vid: string;
  day: string;
  device: "mobile" | "desktop";
  lang: "en" | "hi";
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const ROLLUP_TTL_SECONDS = 365 * 24 * 60 * 60;

const visitDaySchema = new Schema<IVisitDay>(
  {
    productKey: { type: String, required: true, lowercase: true, trim: true },
    vid: { type: String, required: true, maxlength: 40 },
    day: { type: String, required: true, minlength: 10, maxlength: 10 },
    device: { type: String, enum: ["mobile", "desktop"], default: "desktop" },
    lang: { type: String, enum: ["en", "hi"], default: "en" },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

visitDaySchema.index({ productKey: 1, vid: 1, day: 1 }, { unique: true });
visitDaySchema.index({ productKey: 1, day: 1 });
visitDaySchema.index({ createdAt: 1 }, { expireAfterSeconds: ROLLUP_TTL_SECONDS });

export const VisitDay =
  (mongoose.models.VisitDay as Model<IVisitDay>) ??
  mongoose.model<IVisitDay>("VisitDay", visitDaySchema);
