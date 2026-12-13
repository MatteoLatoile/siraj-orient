import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";
import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { flushEmailQueue } from "@/lib/notifications/email";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(
    request.headers.get("authorization") || ""
  );

  return expected.length === received.length &&
    timingSafeEqual(expected, received);
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  after(async () => { await flushEmailQueue(true); });
  const admin = createAdminClient();
  const stripe = getStripe();

  const results = {
    released: 0,
    confirmed: 0,
    deferred: 0,
    errors: 0
  };

  const { data: orders, error } = await admin
    .from("orders")
    .select("id,total_cents,currency,expires_at")
    .eq("status", "pending")
    .is("reservation_released_at", null)
    .lte("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: true })
    .limit(50);

  if (error) {
    console.error("Expired orders lookup failed", error);

    return NextResponse.json(
      { error: "Database lookup failed" },
      { status: 500 }
    );
  }

  for (const order of orders || []) {
    try {
      const { data: payment, error: paymentError } = await admin
        .from("payments")
        .select("id,status,stripe_payment_intent_id,amount_cents,currency")
        .eq("order_id", order.id)
        .maybeSingle();

      if (paymentError) throw paymentError;

      if (!payment) {
        // Handled by the existing Supabase expiration job.
        continue;
      }

      if (!payment.stripe_payment_intent_id) {
        // Never release stock when Stripe creation is uncertain.
        results.deferred++;
        continue;
      }

      let intent = await stripe.paymentIntents.retrieve(
        payment.stripe_payment_intent_id
      );

      if (
        intent.metadata.order_id !== order.id ||
        intent.metadata.payment_id !== payment.id ||
        intent.amount !== order.total_cents ||
        intent.amount !== payment.amount_cents ||
        intent.currency !== order.currency.toLowerCase() ||
        intent.currency !== payment.currency.toLowerCase()
      ) {
        throw new Error("Payment integrity mismatch");
      }

      if (
        intent.status !== "succeeded" &&
        intent.status !== "canceled" &&
        intent.status !== "processing"
      ) {
        try {
          intent = await stripe.paymentIntents.cancel(
            intent.id,
            {
              cancellation_reason: "abandoned"
            },
            {
              idempotencyKey: `siraj-expire-${payment.id}`
            }
          );
        } catch {
          // Payment may have completed during cancellation.
          intent = await stripe.paymentIntents.retrieve(intent.id);
        }
      }

      if (intent.status === "succeeded") {
        const { error: confirmError } = await admin.rpc(
          "confirm_order_payment",
          {
            p_order_id: order.id,
            p_intent_id: intent.id,
            p_amount_cents: intent.amount_received,
            p_currency: intent.currency
          }
        );

        if (confirmError) throw confirmError;

        results.confirmed++;
        continue;
      }

      if (intent.status === "canceled") {
        const { data: released, error: releaseError } = await admin.rpc(
          "release_cancelled_payment",
          {
            p_order_id: order.id,
            p_intent_id: intent.id
          }
        );

        if (releaseError) throw releaseError;

        if (released) {
          results.released++;
        } else {
          results.deferred++;
        }

        continue;
      }

      // Processing or uncertain payments keep their reserved stock.
      results.deferred++;

    } catch (err) {
      results.errors++;
      console.error("Payment reconciliation failed", order.id, err);
    }
  }

  return NextResponse.json(results, {
    status: results.errors > 0 ? 500 : 200,
    headers: {
      "Cache-Control": "no-store"
    }
  });
}

