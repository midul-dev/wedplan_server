import express from "express";
import cors from "cors";
import userRoutes from "./modules/users/user.route.js";
import { serviceRoutes } from "./modules/services/service.route.js";
import { globalErrorHandler, notFound } from "./middlewares/errorHandler.js";
import { bookingRoutes } from "./modules/bookings/booking.route.js";
import { PaymentRoutes } from "./modules/payments/payment.route.js";
import { PaymentControllers } from "./modules/payments/payment.controller.js";
import { connectDB } from "./config/db.js";

const app = express();

// Middlewares
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Ensure MongoDB is connected before handling API requests (serverless-safe)
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  PaymentControllers.handleWebhook
);

app.use(express.json()); 

// Routes
app.use("/api/payments", PaymentRoutes);
app.use("/api/users", userRoutes);
app.use("/api/service", serviceRoutes)
app.use("/api/bookings", bookingRoutes)

// Health Check
app.get("/", (req, res) => {
  res.send("WedPlan server is running!");
});

app.use(notFound);
app.use(globalErrorHandler);

export default app;