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
  const result = await db.collection("user").updateOne(query, {
    $set: { ...updateData, updatedAt: new Date() },
  });

if (updateData.isBlocked === true && result.modifiedCount > 0) {
    const sessionIds = ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id];
    await db.collection("session").deleteMany({
      userId: { $in: sessionIds },
    });
  }
  return result;
};
