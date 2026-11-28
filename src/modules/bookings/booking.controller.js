import { ObjectId } from "mongodb";
import {
  createBookingInDB,
  getBookingsFromDB,
  updateBookingStatusInDB,
} from "./booking.service.js";

export const getBookings = async (req, res) => {
  try {
    const { customerId, vendorId } = req.query;
    const bookings = await getBookingsFromDB({ customerId, vendorId });
    res.status(200).json({ success: true, data: bookings });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: error.message || "Not found" });
  }
};

export const createBooking = async (req, res) => {
  try {
    const bookingData = req.body;
    const result = await createBookingInDB(bookingData);

    res.status(201).json({
      success: true,
      message: "Booking request created",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create booking",
    });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid booking ID" });
    }

    if (!status) {
      return res
        .status(400)
        .json({ success: false, message: "Status is required" });
    }

    const result = await updateBookingStatusInDB(id, status);

    if (result.matchedCount === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    res.status(200).json({
      success: true,
      message: "Booking status updated",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update booking status",
    });
  }
};
