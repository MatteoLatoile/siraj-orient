"use client";

import { useEffect, useState, useRef } from "react";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import {
  CreditCard,
  LockKeyhole,
  LoaderCircle,
  AlertCircle,
  CheckCircle2
} from "lucide-react";

const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = key ? loadStripe(key) : null;

const money = (cents: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(cents / 100);

function PaymentForm({
  orderId,
  amount,
  expiresAt
}: {
  orderId: string;
  amount: number;
  expiresAt: string;
}) {
  const stripe = useStripe();
  const elements = useElements();

  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!stripe || !elements || lock.current) return;

    if (Date.parse(expiresAt) <= Date.now()) {
      setError("Votre reservation a expire.");
      return;
    }

    lock.current = true;
    setLoading(true);
    setError("");

    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url:
            `${window.location.origin}/paiement/confirmation?order=${encodeURIComponent(orderId)}`
        },
        redirect: "if_required"
      });

      if (result.error) {
        setError(
          result.error.message ||
          "Le paiement a echoue. Veuillez reessayer."
        );
        return;
      }

      setSubmitted(true);

      window.location.assign(
        `/paiement/confirmation?order=${encodeURIComponent(orderId)}`
      );

    } catch {
      setError("Impossible de verifier le paiement. Consultez votre commande avant de reessayer.");
      setSubmitted(true);
    } finally {
      setLoading(false);
      lock.current = false;
    }
  }

  return (
    <form className="stripe-payment-form" onSubmit={submit}>
      <PaymentElement
        onReady={() => setReady(true)}
        options={{
          layout: "tabs"
        }}
      />

      {error && (
        <div className="stripe-payment-error" role="alert">
          <AlertCircle size={18}/>
          <span>{error}</span>
        </div>
      )}

      {submitted && (
        <a href={`/paiement/confirmation?order=${encodeURIComponent(orderId)}`}>
          Consulter le statut du paiement
        </a>
      )}

      <button
        type="submit"
        className="button stripe-pay-button"
        disabled={!stripe || !elements || !ready || loading || submitted}
      >
        {loading
          ? <LoaderCircle className="stripe-spinner" size={19}/>
          : <LockKeyhole size={18}/>
        }

        {loading
          ? "Verification en cours..."
          : `Payer ${money(amount)}`
        }
      </button>

      <div className="stripe-secure-label">
        <LockKeyhole size={13}/>
        Paiement securise par Stripe
      </div>
    </form>
  );
}

export default function StripePayment({
  orderId,
  expiresAt
}: {
  orderId: string;
  expiresAt: string;
}) {
  const [clientSecret, setClientSecret] = useState("");
  const [amount, setAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  async function prepare() {
    if (lock.current) return;

    if (!stripePromise) {
      setError("Le paiement est actuellement indisponible.");
      return;
    }

    if (Date.parse(expiresAt) <= Date.now()) {
      setError("Votre reservation a expire.");
      return;
    }

    lock.current = true;
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/stripe/payment-intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ orderId }),
        cache: "no-store"
      });

      const data = await response.json();

      if (!response.ok || !data.clientSecret) {
        throw new Error(
          data.error || "Impossible de preparer le paiement."
        );
      }

      setAmount(data.amount);
      setClientSecret(data.clientSecret);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
      lock.current = false;
    }
  }

  return (
    <div className="stripe-payment-panel">

      {!clientSecret ? (
        <button
          className="button stripe-pay-button"
          onClick={prepare}
          disabled={loading}
        >
          {loading
            ? <LoaderCircle className="stripe-spinner" size={19}/>
            : <CreditCard size={19}/>
          }

          {loading
            ? "Preparation du paiement..."
            : "Payer ma commande"
          }
        </button>
      ) : (
        <>
          <div className="stripe-payment-heading">
            <CheckCircle2 size={19}/>
            <h3>Paiement securise</h3>
          </div>

          <Elements
            stripe={stripePromise}
            options={{
              clientSecret,
              locale: "fr",
              appearance: {
                theme: "stripe",
                variables: {
                  colorPrimary: "#1746C7",
                  colorBackground: "#FFFFFF",
                  colorText: "#0F2342",
                  colorDanger: "#DC2626",
                  fontFamily: "Roboto, Arial, sans-serif",
                  borderRadius: "8px",
                  spacingUnit: "5px"
                },
                rules: {
                  ".Input": {
                    border: "1px solid #D5E1F5",
                    boxShadow: "none"
                  },
                  ".Input:focus": {
                    borderColor: "#1746C7",
                    boxShadow: "0 0 0 3px #EAF1FF"
                  },
                  ".Tab--selected": {
                    borderColor: "#1746C7"
                  }
                }
              }
            }}
          >
            <PaymentForm
              orderId={orderId}
              amount={amount}
              expiresAt={expiresAt}
            />
          </Elements>
        </>
      )}

      {error && (
        <div className="stripe-payment-error" role="alert">
          <AlertCircle size={18}/>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
