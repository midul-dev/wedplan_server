import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

export const getAllUsersFromDB = async ({ role, search } = {}) => {
  const db = getDB();
  const query = {};

  if (role && role !== "all") {
    query.role = role;
  }

  if (search && search.trim()) {
    const keyword = search.trim();
    query.$or = [
      { name: { $regex: keyword, $options: "i" } },
      { email: { $regex: keyword, $options: "i" } },
    ];
  }

  return await db.collection("user").find(query).toArray();
};

export const createUserInDB = async (userData) => {
  const db = getDB();
  return await db.collection("users").insertOne(userData);
};

export const updateUserInDB = async (id, updateData) => {
  const db = getDB();
  const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };

  const existingUser = await db.collection("user").findOne(query);
  const nextFields = { ...updateData, updatedAt: new Date() };

  // Keep image and avatarUrl in sync when either is updated
  const resolvedImage =
    updateData?.image ||
    updateData?.avatarUrl ||
    existingUser?.image ||
    existingUser?.avatarUrl ||
    existingUser?.avatar ||
    null;

  if (updateData?.image !== undefined || updateData?.avatarUrl !== undefined) {
    nextFields.image = resolvedImage;
    nextFields.avatarUrl = resolvedImage;
  }

  // Safely initialize vendor fields on promotion without overwriting existing data
  if (updateData?.role === "vendor" && existingUser) {
    if (!existingUser?.businessName) {
      nextFields.businessName = existingUser?.name || "Vendor Studio";
    }
    if (!existingUser?.vendorTier) {
      nextFields.vendorTier = "free";
    }
    if (resolvedImage && !existingUser?.image) {
      nextFields.image = resolvedImage;
    }
  }

  const result = await db.collection("user").updateOne(query, {
    $set: nextFields,
  });

  if (updateData.isBlocked === true && result.modifiedCount > 0) {
    const sessionIds = ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id];
    await db.collection("session").deleteMany({
      userId: { $in: sessionIds },
    });
  }

  return result;
};
