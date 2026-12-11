import "server-only";

import Stripe from "stripe";

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;

  if (!key) {
    throw new Error("Stripe secret key missing");
  }

  return new Stripe(key);
}
