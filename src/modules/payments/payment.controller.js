import { PaymentServices } from "./payment.service.js";

const createCheckoutSession = async (req, res, next) => {
  try {
    const checkoutUrl = await PaymentServices.createCheckoutSessionInStripe(
      req.user
    );

    res.status(200).json({
      success: true,
      url: checkoutUrl,
    });
  } catch (error) {
    next(error);
  }
};

const verifySession = async (req, res, next) => {
  try {
    const { session_id: sessionId } = req.query;
    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({
        success: false,
        message: "session_id query parameter is required",
      });
    }

    const result = await PaymentServices.verifyCheckoutSessionInStripe(
      sessionId,
      req.user.id
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

const getTransactions = async (req, res, next) => {
  try {
    const transactions = await PaymentServices.getTransactionsFromDB(
      req.user.id,
      req.user.role
    );
    res.status(200).json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
};

// Webhook uses direct try/catch because Stripe expects 400 status on signature errors
const handleWebhook = async (req, res) => {
  try {
    const signature = req.headers["stripe-signature"];
    await PaymentServices.handleStripeWebhookEvent(req.body, signature);

    res.status(200).json({ received: true });
  } catch (err) {
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
};

export const PaymentControllers = {
  createCheckoutSession,
  verifySession,
  getTransactions,
  handleWebhook,
};
