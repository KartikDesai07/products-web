import mongoose, { Schema, type Model } from "mongoose";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/admin/types";

export interface ILeadNote {
  text: string;
  at: Date;
}

export interface ILead {
  _id: mongoose.Types.ObjectId;
  productKey: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  pincode: string;
  status: LeadStatus;
  notes: ILeadNote[];
  sourcePath: string;
  createdAt: Date;
  updatedAt: Date;
}

const noteSchema = new Schema<ILeadNote>(
  {
    text: { type: String, required: true, trim: true, maxlength: 500 },
    at: { type: Date, required: true },
  },
  { _id: false }
);

const leadSchema = new Schema<ILead>(
  {
    productKey: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    mobile: { type: String, required: true, trim: true, maxlength: 15 },
    email: { type: String, default: "", trim: true, maxlength: 120 },
    city: { type: String, default: "", trim: true, maxlength: 120 },
    pincode: { type: String, default: "", trim: true, maxlength: 6 },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: "new" satisfies LeadStatus,
    },
    notes: { type: [noteSchema], default: [] },
    sourcePath: { type: String, default: "", maxlength: 200 },
  },
  { timestamps: true }
);

leadSchema.index({ productKey: 1, createdAt: -1 });
leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ mobile: 1 });

export const Lead =
  (mongoose.models.Lead as Model<ILead>) ??
  mongoose.model<ILead>("Lead", leadSchema);
