import mongoose from "mongoose";

const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://rasimax55_db_user:79OH8T24WmqgmZCZ@photo.hbcpzrw.mongodb.net/?appName=Photo";

if (!MONGODB_URI) {
  console.warn(
    "MONGODB_URI is not defined in environment variables. Database connection will fail.",
  );
}

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    if (!MONGODB_URI) {
      const error = new Error("MONGODB_URI is not defined");
      (error as any).name = "MissingUriError";
      throw error;
    }
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      return mongoose;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e: any) {
    cached.promise = null;
    if (e.name === "MongooseServerSelectionError") {
      console.error("\n❌ DATABASE CONNECTION ERROR:");
      console.error(
        "It looks like your IP address is not whitelisted in MongoDB Atlas.",
      );
      console.error("1. Go to MongoDB Atlas -> Network Access");
      console.error(
        '2. Add "0.0.0.0/0" to allow access from any IP (required for cloud environments).',
      );
      console.error(
        "3. Ensure your MONGODB_URI is correct in the Secrets panel.\n",
      );
    } else if (e.name === "MissingUriError") {
      console.error("\n❌ DATABASE CONFIGURATION ERROR:");
      console.error("MONGODB_URI is missing from your environment variables.");
      console.error("Please add it to the Secrets panel in AI Studio.\n");
    }
    throw e;
  }

  return cached.conn;
}

export default connectDB;
