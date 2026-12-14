import { after, NextResponse } from "next/server";
import { flushEmailQueue } from "@/lib/notifications/email";
import { getStripe } from "@/lib/stripe/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type Stripe from "stripe";
import { readLimitedBody, RequestBodyError } from "@/lib/security/request-body";
import { z } from "zod";

const uuid = z.string().uuid();


export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !secret) {
    return NextResponse.json(
      { error: "Missing webhook configuration" },
      { status: 400 }
    );
  }

  let body: string;
  try {
    body = await readLimitedBody(request, 1024 * 1024);
  } catch (error) {
    return NextResponse.json({ error: "Invalid body" },
      { status: error instanceof RequestBodyError ? error.status : 400 });
  }
  const stripe = getStripe();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      secret
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  try {
    if (event.type === "payment_intent.succeeded") {
      const intent = event.data.object;

      const orderId = intent.metadata.order_id;
      const paymentId = intent.metadata.payment_id;

      if (!uuid.safeParse(orderId).success || !uuid.safeParse(paymentId).success) {
        return NextResponse.json({ received: true });
      }

      if (intent.status !== "succeeded" || !Number.isSafeInteger(intent.amount_received) ||
          intent.amount_received <= 0 || intent.amount_received !== intent.amount) {
        throw new Error("Invalid payment amount or status");
      }
      const admin = createAdminClient();

      const { data: payment, error: lookupError } = await admin
        .from("payments")
        .select("id,order_id,stripe_payment_intent_id")
        .eq("id", paymentId)
        .eq("order_id", orderId)
        .single();

      if (lookupError || !payment) {
        throw new Error("Payment record not found");
      }

      if (payment.stripe_payment_intent_id !== intent.id) {
        throw new Error("PaymentIntent mismatch");
      }

      const { error } = await admin.rpc(
        "confirm_order_payment",
        {
          p_order_id: orderId,
          p_intent_id: intent.id,
          p_amount_cents: intent.amount_received,
          p_currency: intent.currency
        }
      );

      if (error) {
        throw new Error(error.message);
      }
      after(async () => { await flushEmailQueue(); });
    }

    if (
      event.type === "payment_intent.payment_failed" ||
      event.type === "payment_intent.processing" ||
      event.type === "payment_intent.canceled"
    ) {
      const incoming = event.data.object;

      if (
        uuid.safeParse(incoming.metadata.order_id).success &&
        uuid.safeParse(incoming.metadata.payment_id).success
      ) {
        const current = await stripe.paymentIntents.retrieve(
          incoming.id
        );

        if (current.metadata.order_id !== incoming.metadata.order_id ||
            current.metadata.payment_id !== incoming.metadata.payment_id) {
          throw new Error("Payment metadata mismatch");
        }
        const status =
          current.status === "processing"
            ? "processing"
            : current.status === "canceled"
              ? "cancelled"
              : current.status === "requires_payment_method"
                ? "failed"
                : null;

        if (status) {
          const admin = createAdminClient();

          const { error } = await admin
            .from("payments")
            .update({ status })
            .eq("id", current.metadata.payment_id)
            .eq("order_id", current.metadata.order_id)
            .eq("stripe_payment_intent_id", current.id)
            .in("status", ["pending","processing","failed"]);

          if (error) {
            throw new Error(error.message);
          }
        }
      }
    }

    return NextResponse.json({ received: true });

  } catch {
    console.error("Stripe webhook processing failed", event.id, event.type);

    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

