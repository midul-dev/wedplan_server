import Stripe from "stripe";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured on the server");
  }
  return new Stripe(key);
};

const buildUserFilter = (userId) => {
  if (ObjectId.isValid(userId)) {
    return { $or: [{ _id: new ObjectId(userId) }, { _id: String(userId) }] };
  }
  return { _id: String(userId) };
};

const fulfillCheckoutSession = async (db, session) => {
  const vendorId = session.metadata?.vendorId;
  if (!vendorId) return null;

  const existing = await db
    .collection("transactions")
    .findOne({ stripeSessionId: session.id });

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || null;

  const txDoc = existing || {
    vendorId: String(vendorId),
    vendorEmail: session.customer_details?.email || session.customer_email || "",
    plan: "premium",
    paymentType: "one_time",
    amount: (session.amount_total ?? 0) / 100,
    currency: (session.currency || "usd").toUpperCase(),
    stripeSessionId: session.id,
    stripePaymentIntentId: paymentIntentId,
    status: "paid",
    createdAt: new Date(),
  };

  if (!existing) {
    await db.collection("transactions").insertOne(txDoc);
  }

  await db.collection("user").updateOne(buildUserFilter(vendorId), {
    $set: {
      vendorTier: "premium",
      upgradedAt: new Date(),
      updatedAt: new Date(),
    },
  });

  return txDoc;
};

// 1. Create One-Time Stripe Checkout Session
const createCheckoutSessionInStripe = async (vendor) => {
  const stripe = getStripe();
  const configuredPriceId = process.env.STRIPE_PREMIUM_PRICE_ID;

  const lineItems = configuredPriceId
    ? [{ price: configuredPriceId, quantity: 1 }]
    : [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "WedPlan Premium Vendor (Lifetime)",
              description:
                "One-time upgrade for unlimited service listings, featured placement, and priority bookings.",
            },
            unit_amount: 4900,
          },
          quantity: 1,
        },
      ];

  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ["card"],
    customer_email: vendor.email,
    line_items: lineItems,
    metadata: {
      vendorId: String(vendor.id),
      plan: "premium",
      paymentType: "one_time",
    },
    success_url: `${clientUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientUrl}/payment-cancel`,
  });

  return session.url;
};

// 2. Verify Checkout Session (also fulfills locally when webhook isn't forwarded)
const verifyCheckoutSessionInStripe = async (sessionId, requesterId) => {
  const stripe = getStripe();
  const db = getDB();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (
    session.metadata?.vendorId &&
    requesterId &&
    String(session.metadata.vendorId) !== String(requesterId)
  ) {
    const err = new Error("Forbidden: session does not belong to this vendor");
    err.statusCode = 403;
    throw err;
  }

  if (session.payment_status !== "paid" && session.status !== "complete") {
    const err = new Error("Checkout session is not paid yet");
    err.statusCode = 400;
    throw err;
  }

  const transaction = await fulfillCheckoutSession(db, session);
  return {
    sessionId: session.id,
    paymentStatus: session.payment_status,
    amount: (session.amount_total ?? 0) / 100,
    currency: (session.currency || "usd").toUpperCase(),
    plan: "premium",
    paymentType: "one_time",
    transaction,
  };
};

// 3. Webhook Event Handle & DB Update
const handleStripeWebhookEvent = async (rawBody, signature) => {
  const stripe = getStripe();
  const db = getDB();
  const event = stripe.webhooks.constructEvent(
    rawBody,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET
  );

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    await fulfillCheckoutSession(db, session);
  }
};

// 4. Get Transactions
const getTransactionsFromDB = async (userId, role) => {
  const db = getDB();
  const filter = role === "admin" ? {} : { vendorId: String(userId) };
  return db
    .collection("transactions")
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
};

export const PaymentServices = {
  createCheckoutSessionInStripe,
  verifyCheckoutSessionInStripe,
  handleStripeWebhookEvent,
  getTransactionsFromDB,
};
