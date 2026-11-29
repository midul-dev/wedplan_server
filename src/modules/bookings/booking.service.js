import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

export const getBookingsFromDB = async ({ customerId, vendorId } = {}) => {
  const db = getDB();
  const query = {};

  if (customerId) {
    query.customerId = customerId;
  }

  if (vendorId) {
    query.vendorId = vendorId;
  }

  return await db
    .collection("bookings")
    .find(query)
    .sort({ createdAt: -1 })
    .toArray();
};

export const getBookingByIdFromDB = async (id) => {
  const db = getDB();
  return await db.collection("bookings").findOne({ _id: new ObjectId(id) });
};

export const findActiveBookingDuplicate = async ({
  customerId,
  serviceId,
  eventDate,
}) => {
  const db = getDB();
  return await db.collection("bookings").findOne({
    customerId,
    serviceId,
    eventDate,
    status: { $nin: ["cancelled", "rejected"] },
  });
};

export const createBookingInDB = async (bookingData) => {
  const db = getDB();
  const payload = {
    ...bookingData,
    status: "pending",
    createdAt: new Date(),
  };
  return await db.collection("bookings").insertOne(payload);
};

export const updateBookingStatusInDB = async (id, status) => {
  const db = getDB();
  return await db.collection("bookings").updateOne(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: new Date() } }
  );
};
