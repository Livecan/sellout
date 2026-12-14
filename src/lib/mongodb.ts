import "server-only";
import { MongoClient, type Db } from "mongodb";

const DATABASE_NAME = process.env.MONGODB_DB ?? "sellout";

// Fail after 10 s instead of the driver's default 30 s when the database can't be reached.
const SERVER_SELECTION_TIMEOUT_MS = 10_000;

// Reuse one client across hot reloads in development and across invocations in production.
const globalForMongo = globalThis as unknown as { mongoClientPromise?: Promise<MongoClient> };

function getClientPromise(): Promise<MongoClient> {
  if (!globalForMongo.mongoClientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.");
    }
    globalForMongo.mongoClientPromise = new MongoClient(uri, {
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
    })
      .connect()
      .catch((error: unknown) => {
        // Forget the failed attempt so the next request tries again (e.g. after a network blip).
        globalForMongo.mongoClientPromise = undefined;
        throw error;
      });
  }
  return globalForMongo.mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  return client.db(DATABASE_NAME);
}
