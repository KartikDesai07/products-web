import mongoose from "mongoose";

/**
 * Cached Mongoose connection — the monorepo's proven serverless pattern:
 * one global {conn, promise} pair so hot reload and concurrent invocations
 * never open parallel connections; pool kept small for Atlas M0's ~500-conn
 * ceiling. MONGODB_URI is read lazily so builds without env don't crash.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var _adminMongoose: MongooseCache | undefined;
}

const cached: MongooseCache = global._adminMongoose ?? {
  conn: null,
  promise: null,
};
global._adminMongoose = cached;

mongoose.set("strictQuery", true);

export function isDbConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set — the admin panel needs a MongoDB connection"
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        minPoolSize: 0,
        maxIdleTimeMS: 270_000,
        serverSelectionTimeoutMS: 5_000,
      })
      .catch((err: unknown) => {
        // Reset so the next request can retry instead of reusing a rejection.
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
