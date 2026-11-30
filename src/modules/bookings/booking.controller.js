import { ObjectId } from "mongodb";
import {
  createBookingInDB,
  findActiveBookingDuplicate,
  getBookingByIdFromDB,
  getBookingsFromDB,
  updateBookingStatusInDB,
} from "./booking.service.js";
import { detailServiceFromDB } from "../services/service.service.js";

export const getBookings = async (req, res) => {
  try {
    const role = req.user?.role;
    const { customerId, vendorId } = req.query;

    const filter =
      role === "admin"
        ? { customerId, vendorId }
        : role === "vendor"
        ? { vendorId: req.user.id }
        : { customerId: req.user.id };

    const bookings = await getBookingsFromDB(filter);
    res.status(200).json({ success: true, data: bookings });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: error.message || "Not found" });
  }
};

export const createBooking = async (req, res) => {
  try {
    const { serviceId, eventDate, eventLocation, guestCount, specialNotes } =
      req.body;

    if (!serviceId || !ObjectId.isValid(serviceId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid service ID" });
    }

    if (!eventDate || !String(eventLocation || "").trim()) {
      return res.status(400).json({
        success: false,
        message: "Event date and location are required",
      });
    }

    const service = await detailServiceFromDB(serviceId);
    if (!service || service.status !== "approved" || service.isActive === false) {
      return res
        .status(404)
        .json({ success: false, message: "Service is not available for booking" });
    }

    if (service.vendorId === req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Vendors cannot book their own services",
      });
    }

    const existingBooking = await findActiveBookingDuplicate({
      customerId: req.user.id,
      serviceId: String(service._id),
      eventDate,
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message:
          "You already have an active booking request for this service on this date",
      });
    }

    const serviceImage =
      service.featuredImage ||
      service.image ||
      (Array.isArray(service.images) ? service.images[0] : service.images) ||
      "";

    const bookingData = {
      serviceId: String(service._id),
      serviceName: service.title,
      serviceCategory: service.category,
      serviceImage,
      vendorId: service.vendorId,
      vendorName: service.vendorName,
      vendorEmail: service.vendorEmail,
      customerId: req.user.id,
      customerName: req.body.customerName || req.user.email,
      customerEmail: req.user.email,
      eventDate,
      eventLocation,
      guestCount: guestCount ? Number(guestCount) : undefined,
      totalAmount: Number(service.price) || 0,
      specialNotes,
    };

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

    const existing = await getBookingByIdFromDB(id);
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    const role = req.user?.role;
    if (role !== "admin" && existing.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending booking requests can be modified",
      });
    }

    if (role === "customer") {
      if (existing.customerId !== req.user.id || status !== "cancelled") {
        return res.status(403).json({
          success: false,
          message: "Forbidden: Customers can only cancel their own bookings",
        });
      }
    } else if (role === "vendor") {
      if (
        existing.vendorId !== req.user.id ||
        !["accepted", "rejected"].includes(status)
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Forbidden: Vendors can only accept or reject their own bookings",
        });
      }
    } else if (role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
      });
    }

    const result = await updateBookingStatusInDB(id, status);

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
