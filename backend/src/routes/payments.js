import express from 'express';
import { createCheckoutSession, handleWebhook } from '../controllers/paymentController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/create-checkout-session', verifyToken, createCheckoutSession);

// Webhook requires raw body for signature validation
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);

export default router;
