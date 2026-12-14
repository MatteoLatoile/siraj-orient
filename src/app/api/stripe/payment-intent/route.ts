import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";
import { z } from "zod";
import { isSameOrigin } from "@/lib/auth/request-origin";
import { readLimitedJson, RequestBodyError } from "@/lib/security/request-body";

const preparedPaymentSchema = z.object({
  payment_id: z.string().uuid(),
  order_id: z.string().uuid(),
  amount_cents: z.number().int().positive().max(99999999),
  currency: z.literal("EUR"),
  expires_at: z.string().refine(value => Number.isFinite(Date.parse(value))),
  stripe_payment_intent_id: z.string().regex(/^pi_[A-Za-z0-9]+$/).nullable()
});


const schema = z.object({
  orderId: z.string().uuid(),
  acceptedTransportPolicy: z.literal(true)
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Requête non autorisée." }, { status: 403 });
  }
  try {
    const parsed = schema.safeParse(await readLimitedJson(request));
    if (!parsed.success) {
      return NextResponse.json({ error: "Commande invalide" }, { status: 400 });
    }
    const supabase = await createClient();

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Connexion obligatoire" },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    const { data: allowed, error: limitError } = await admin.rpc(
      "siraj_allow_payment_request", { p_customer_id: user.id }
    );
    if (limitError || typeof allowed !== "boolean") {
      return NextResponse.json({ error: "Paiement temporairement indisponible." }, { status: 503 });
    }
    if (!allowed) {
      return NextResponse.json({ error: "Trop de tentatives. Réessayez dans quelques minutes." },
        { status: 429, headers: { "Retry-After": "300" } });
    }

    const {
      data: accepted,
      error: declarationError
    } = await supabase.rpc(
      "accept_payment_transport_policy",
      {
        p_order_id: parsed.data.orderId,
        p_accepted: parsed.data.acceptedTransportPolicy
      }
    );

    if (declarationError || accepted !== true) {
      return NextResponse.json(
        {
          error: "Impossible de valider la declaration de transport."
        },
        { status: 409 }
      );
    }

    const stripe = getStripe();

    const { data: rawPayment, error } = await admin.rpc(
      "prepare_order_payment",
      {
        p_order_id: parsed.data.orderId,
        p_customer_id: user.id
      }
    );

    if (error || !rawPayment) {
      return NextResponse.json(
        { error: "Cette réservation ne peut plus être payée." },
        { status: 409 }
      );
    }

    const prepared = preparedPaymentSchema.safeParse(rawPayment);
    if (!prepared.success || prepared.data.order_id !== parsed.data.orderId) {
      throw new Error("Invalid payment preparation");
    }
    const payment = prepared.data;
    if (Date.parse(payment.expires_at) <= Date.now()) {
      return NextResponse.json({ error: "Votre réservation a expiré." }, { status: 409 });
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
      !["requires_payment_method", "requires_confirmation", "requires_action"].includes(intent.status) ||
      !intent.client_secret ||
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
    if (error instanceof RequestBodyError) {
      return NextResponse.json({ error: "Requête invalide." }, { status: error.status });
    }
    console.error("PaymentIntent creation failed");

    return NextResponse.json(
      { error: "Impossible de préparer le paiement." },
      { status: 500 }
    );
  }
}


