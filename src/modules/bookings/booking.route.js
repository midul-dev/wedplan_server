import { Router } from "express";
import {
  createBooking,
  getBookings,
  updateBookingStatus,
} from "./booking.controller.js";
import { verifyAuth, verifyRole } from "../../middlewares/auth.middleware.js";

const router = Router();

router.get("/", verifyAuth, verifyRole("admin", "vendor", "customer"), getBookings);
router.post("/", verifyAuth, verifyRole("customer"), createBooking);
router.patch("/:id", verifyAuth, verifyRole("admin", "vendor", "customer"), updateBookingStatus);

export const bookingRoutes = router;
