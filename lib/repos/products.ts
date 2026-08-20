import { randomBytes } from "crypto";
import { connectDB } from "@/lib/db";
import { Product, type IProduct } from "@/lib/models/product";
import { Lead } from "@/lib/models/lead";
import { SITE } from "@/lib/site";
import type { ProductDto } from "@/lib/admin/types";

/** The site's own product — leads from this website tag themselves with it. */
export const DEFAULT_PRODUCT_KEY = "tezpos";
const INGEST_KEY_BYTES = 24;

function newIngestKey(): string {
  return randomBytes(INGEST_KEY_BYTES).toString("hex");
}

function toDto(p: IProduct, leadCount?: number): ProductDto {
  return {
    id: p._id.toString(),
    key: p.key,
    name: p.name,
    websiteUrl: p.websiteUrl,
    ingestKey: p.ingestKey,
    active: p.active,
    createdAt: p.createdAt.toISOString(),
    ...(leadCount !== undefined ? { leadCount } : {}),
  };
}

export async function ensureDefaultProduct(): Promise<void> {
  await connectDB();
  await Product.updateOne(
    { key: DEFAULT_PRODUCT_KEY },
    {
      $setOnInsert: {
        key: DEFAULT_PRODUCT_KEY,
        name: SITE.brand,
        websiteUrl: SITE.url,
        ingestKey: newIngestKey(),
        active: true,
      },
    },
    { upsert: true }
  );
}

export async function listProducts(): Promise<ProductDto[]> {
  await connectDB();
  const products = await Product.find().sort({ createdAt: 1 }).lean<IProduct[]>();
  const counts = await Lead.aggregate<{ _id: string; count: number }>([
    { $group: { _id: "$productKey", count: { $sum: 1 } } },
  ]);
  const byKey = new Map(counts.map((c) => [c._id, c.count]));
  return products.map((p) => toDto(p, byKey.get(p.key) ?? 0));
}

export async function createProduct(input: {
  key: string;
  name: string;
  websiteUrl: string;
}): Promise<ProductDto | "duplicate-key"> {
  await connectDB();
  try {
    const created = await Product.create({
      ...input,
      ingestKey: newIngestKey(),
    });
    return toDto(created.toObject());
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code: unknown }).code === 11000
    ) {
      return "duplicate-key";
    }
    throw err;
  }
}

export async function updateProduct(
  id: string,
  patch: { name?: string; websiteUrl?: string; active?: boolean; rotateKey?: boolean }
): Promise<ProductDto | null> {
  await connectDB();
  const update: Record<string, unknown> = {};
  if (patch.name !== undefined) update.name = patch.name;
  if (patch.websiteUrl !== undefined) update.websiteUrl = patch.websiteUrl;
  if (patch.active !== undefined) update.active = patch.active;
  if (patch.rotateKey) update.ingestKey = newIngestKey();
  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: update },
    { new: true, runValidators: true }
  ).lean<IProduct>();
  return updated ? toDto(updated) : null;
}

export async function findActiveProductByIngestKey(
  ingestKey: string
): Promise<IProduct | null> {
  await connectDB();
  return Product.findOne({ ingestKey, active: true }).lean<IProduct>();
}
