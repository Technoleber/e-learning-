import Stripe from 'stripe';
import dotenv from 'dotenv';
import db from '../config/db.js';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_mock', {
  apiVersion: '2023-10-16',
});

export const createCheckoutSession = async (req, res) => {
  try {
    const { courseId, courseTitle, price } = req.body;
    const userId = req.user.id; // From auth middleware

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: courseTitle,
            },
            unit_amount: Math.round(price * 100), // Stripe expects cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/dashboard?success=true&course=${courseId}`,
      cancel_url: `${process.env.FRONTEND_URL}/course/${courseId}?canceled=true`,
      metadata: {
        userId: userId,
        courseId: courseId,
      },
    });

    res.json({ success: true, url: session.url });
  } catch (error) {
    console.error('Stripe Error:', error);
    res.status(500).json({ success: false, message: 'Failed to create checkout session' });
  }
};

export const handleWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    // req.body is populated as a Buffer by express.raw()
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error(`Webhook Error: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = session.metadata.userId;
    const courseId = session.metadata.courseId;

    try {
      // Save payment record
      const paymentsCollection = db.collection('payments');
      await paymentsCollection.save({
        user_id: userId,
        course_id: courseId,
        amount: session.amount_total / 100,
        status: 'completed',
        gateway_payment_id: session.id,
        created_at: new Date().toISOString()
      });

      // Grant access: Create Edge in userEnrolledCourse
      const userEnrolledCollection = db.collection('userEnrolledCourse');
      await userEnrolledCollection.save({
        _from: `users/${userId}`,
        _to: `courses/${courseId}`,
        enrolled_at: new Date().toISOString()
      });

      console.log(`Successfully enrolled user ${userId} in course ${courseId}`);
    } catch (dbError) {
      console.error('Database Error during webhook processing:', dbError);
    }
  }

  res.json({ received: true });
};
