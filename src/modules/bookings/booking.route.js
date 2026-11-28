import { Router } from "express";
import {
  createBooking,
  getBookings,
  updateBookingStatus,
} from "./booking.controller.js";

const router = Router();

router.get("/", getBookings);
router.post("/", createBooking);
router.patch("/:id", updateBookingStatus);

export const bookingRoutes = router;
