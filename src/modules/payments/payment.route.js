import express from "express";
import { verifyAuth, verifyRole } from "../../middlewares/auth.middleware.js";
import { PaymentControllers } from "./payment.controller.js";

const router = express.Router();

router.post(
  "/create-checkout-session",
  verifyAuth,
  verifyRole("vendor"),
  PaymentControllers.createCheckoutSession
);

router.get(
  "/verify-session",
  verifyAuth,
  verifyRole("vendor"),
  PaymentControllers.verifySession
);

router.get(
  "/transactions",
  verifyAuth,
  verifyRole("vendor", "admin"),
  PaymentControllers.getTransactions
);

export const PaymentRoutes = router;
