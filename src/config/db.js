import { MongoClient } from "mongodb";
import "dotenv/config";

let client;
/** @type {import("mongodb").Db | undefined} */
let db;
/** @type {Promise<import("mongodb").Db> | null} */
let connectPromise = null;

export const connectDB = async () => {
  if (db) return db;
  if (connectPromise) return connectPromise;

  const uri = process.env.DB_URI;
  if (!uri) {
    throw new Error("DB_URI environment variable is missing.");
  }

  connectPromise = (async () => {
    try {
      if (!client) {
        client = new MongoClient(uri);
      }
      await client.connect();
      db = client.db("wedplan");
      console.log("MongoDB Connected!");
      return db;
    } catch (error) {
      connectPromise = null;
      console.error("DB Connection Failed:", error);
      throw error;
    }
  })();

  return connectPromise;
};

export const getDB = () => {
  if (!db) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return db;
};
