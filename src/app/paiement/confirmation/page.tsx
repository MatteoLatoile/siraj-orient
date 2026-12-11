"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  CheckCircle2,
  LoaderCircle,
  AlertCircle
} from "lucide-react";
import { useCart } from "@/store/cart";

type Order = {
  id: string;
  order_number: string;
  total_cents: number;
  status: string;
};

export default function ConfirmationPage() {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(true);

  const clearCart = useCart(state => state.clearCart);

  useEffect(() => {
    const id = new URLSearchParams(
      window.location.search
    ).get("order");

    if (!id) {
      setError("Commande introuvable.");
      setWaiting(false);
      return;
    }

    let active = true;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;

    const supabase = createClient();

    async function check() {
      if (!active) return;

      attempts++;

      const { data, error } = await supabase
        .from("orders")
        .select("id,order_number,total_cents,status")
        .eq("id", id)
        .maybeSingle();

      if (!active) return;

      if (error || !data) {
        setError("Impossible de consulter cette commande.");
        setWaiting(false);
        return;
      }

      setOrder(data);

      if (
        ["paid","confirmed","in_transit","completed"]
          .includes(data.status)
      ) {
        clearCart();
        setWaiting(false);
        return;
      }

      if (["cancelled","refunded"].includes(data.status)) {
        setWaiting(false);
        return;
      }

      if (attempts >= 30) {
        setWaiting(false);
        return;
      }

      timer = setTimeout(check, 2000);
    }

    void check();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [clearCart]);

  const paid = order && [
    "paid","confirmed","in_transit","completed"
  ].includes(order.status);

  return (
    <main className="payment-confirmation-page">
      <div className="payment-confirmation-card">

        <div className={`confirmation-icon ${paid ? "is-paid" : ""}`}>
          {paid
            ? <CheckCircle2 size={38}/>
            : waiting
              ? <LoaderCircle className="stripe-spinner" size={38}/>
              : <AlertCircle size={38}/>
          }
        </div>

        <h1>
          {paid
            ? "Paiement confirme"
            : waiting
              ? "Verification du paiement"
              : "Statut de votre commande"
          }
        </h1>

        <p>
          {paid
            ? "Votre paiement a bien ete recu. Votre reservation est confirmee."
            : waiting
              ? "Nous attendons la confirmation securisee de votre paiement."
              : "Consultez votre espace client pour connaitre le statut de votre reservation."
          }
        </p>

        {error && (
          <div className="stripe-payment-error">
            {error}
          </div>
        )}

        {order && (
          <div className="confirmation-order">
            <span>Reference de commande</span>
            <strong>{order.order_number}</strong>
            <span>Montant de la commande</span>
            <strong>
              {new Intl.NumberFormat("fr-FR", {
                style: "currency",
                currency: "EUR"
              }).format(order.total_cents / 100)}
            </strong>
          </div>
        )}

        <Link href="/mon-compte" className="button stripe-pay-button">
          Consulter mes commandes
        </Link>

        <Link href="/" className="confirmation-home">
          Retour a l'accueil
        </Link>

      </div>
    </main>
  );
}
