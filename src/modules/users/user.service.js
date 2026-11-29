import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

export const getAllUsersFromDB = async () => {
  const db = getDB();
  return await db.collection("user").find().toArray();
};

export const createUserInDB = async (userData) => {
  const db = getDB();
  return await db.collection("users").insertOne(userData);
};

export const updateUserInDB = async (id, updateData) => {
  const db = getDB();
  const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
  return await db.collection("user").updateOne(query, {
    $set: { ...updateData, updatedAt: new Date() },
  });
};
