import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";
import { z } from "zod";

const schema = z.object({
  orderId: z.string().uuid()
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Connexion obligatoire" },
        { status: 401 }
      );
    }

    const parsed = schema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Commande invalide" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const {
      data: declarationOk,
      error: declarationError
    } = await admin.rpc(
      "verify_transport_declaration",
      {
        p_order_id: parsed.data.orderId,
        p_customer_id: user.id
      }
    );

    if (declarationError) {
      return NextResponse.json(
        { error: "Impossible de verifier la declaration de transport." },
        { status: 500 }
      );
    }

    if (declarationOk !== true) {
      return NextResponse.json(
        { error: "Vous devez accepter la politique de transport avant de payer." },
        { status: 409 }
      );
    }

    const stripe = getStripe();

    const { data: payment, error } = await admin.rpc(
      "prepare_order_payment",
      {
        p_order_id: parsed.data.orderId,
        p_customer_id: user.id
      }
    );

    if (error || !payment) {
      return NextResponse.json(
        { error: "Cette réservation ne peut plus être payée." },
        { status: 409 }
      );
    }

    const intent = payment.stripe_payment_intent_id
      ? await stripe.paymentIntents.retrieve(
          payment.stripe_payment_intent_id
        )
      : await stripe.paymentIntents.create(
          {
            amount: payment.amount_cents,
            currency: payment.currency.toLowerCase(),
            allowed_payment_method_types: ["card"],
            metadata: {
              order_id: payment.order_id,
              payment_id: payment.payment_id
            },
            description: `Siraj Orient - ${payment.order_id}`
          },
          {
            idempotencyKey: `siraj-payment-${payment.payment_id}`
          }
        );

    if (
      intent.amount !== payment.amount_cents ||
      intent.currency !== payment.currency.toLowerCase() ||
      intent.metadata.order_id !== payment.order_id ||
      intent.metadata.payment_id !== payment.payment_id
    ) {
      throw new Error("Stripe payment mismatch");
    }

    const { error: saveError } = await admin
      .from("payments")
      .update({
        stripe_payment_intent_id: intent.id
      })
      .eq("id", payment.payment_id)
      .eq("order_id", payment.order_id)
      .or(
        `stripe_payment_intent_id.is.null,stripe_payment_intent_id.eq.${intent.id}`
      )
      .select("id")
      .single();

    if (saveError) {
      throw new Error("Payment persistence failed");
    }

    if (
      intent.status === "succeeded" ||
      intent.status === "processing" ||
      intent.status === "canceled" ||
      Date.parse(payment.expires_at) <= Date.now()
    ) {
      return NextResponse.json(
        { error: "Ce paiement ne peut plus être initié." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        clientSecret: intent.client_secret,
        amount: intent.amount,
        currency: intent.currency
      },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error("PaymentIntent creation failed", error);

    return NextResponse.json(
      { error: "Impossible de préparer le paiement." },
      { status: 500 }
    );
  }
}


