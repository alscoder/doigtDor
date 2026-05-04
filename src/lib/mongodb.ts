import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "trimq";

if (!uri) {
  throw new Error("MONGODB_URI is not configured.");
}

const mongoUri = uri;

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
};

function createClientPromise() {
  return new MongoClient(mongoUri, {
    family: 4,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
    socketTimeoutMS: 10000,
  })
    .connect()
    .catch((error) => {
      if (process.env.NODE_ENV !== "production") {
        globalForMongo.mongoClientPromise = undefined;
      }
      throw error;
    });
}

function getClientPromise() {
  if (!globalForMongo.mongoClientPromise) {
    globalForMongo.mongoClientPromise = createClientPromise();
  }
  return globalForMongo.mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  return client.db(dbName);
}
