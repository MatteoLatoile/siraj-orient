"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock3, CheckCircle2, CreditCard,
  Package, ShieldCheck, AlertCircle
} from "lucide-react";

export type Reservation = {
  order_id: string;
  order_number: string;
  total_cents: number;
  expires_at: string;
  status: string;
};

const money = (cents: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(cents / 100);

export default function ReservationPending({
  reservation
}: {
  reservation: Reservation;
}) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const remaining = Math.max(
    0,
    Math.ceil(
      (Date.parse(reservation.expires_at) - now) / 1000
    )
  );

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  const expired =
    remaining === 0 ||
    reservation.status === "cancelled";

  const paid = [
    "paid",
    "confirmed",
    "in_transit",
    "completed"
  ].includes(reservation.status);

  return (
    <main>
      <section className="page-banner">
        <div className="container">
          <h1>
            {paid
              ? "Commande confirmée"
              : expired
                ? "Réservation expirée"
                : "Votre réservation"}
          </h1>

          <p>
            Référence : {reservation.order_number}
          </p>
        </div>
      </section>

      <div className="container pending-reservation">

        <div className="pending-reservation-card">

          <div className="pending-reservation-icon">
            {paid
              ? <CheckCircle2 size={34}/>
              : expired
                ? <AlertCircle size={34}/>
                : <Package size={34}/>}
          </div>

          <h2>
            {paid
              ? "Votre commande est confirmée"
              : expired
                ? "Le délai de réservation est dépassé"
                : "Vos kilos sont réservés"}
          </h2>

          <p>
            {paid
              ? "Retrouvez les informations de votre envoi dans votre espace personnel."
              : expired
                ? "Le stock sera libéré automatiquement si aucun paiement n'est en cours."
                : "Votre capacité est temporairement bloquée. Votre commande reste en attente de paiement."}
          </p>

          {!expired && !paid && (
            <div className="reservation-countdown">
              <div>
                <Clock3 size={18}/>
                Temps restant
              </div>

              <strong>
                {String(minutes).padStart(2,"0")}
                :
                {String(seconds).padStart(2,"0")}
              </strong>

              <div className="reservation-timer-track">
                <div style={{
                  width: `${Math.min(100,remaining / 900 * 100)}%`
                }}/>
              </div>
            </div>
          )}

          <div className="reservation-reference">
            <span>Numéro de commande</span>
            <strong>{reservation.order_number}</strong>
          </div>

          <div className="reservation-reference">
            <span>Montant de la commande</span>
            <strong>{money(reservation.total_cents)}</strong>
          </div>

          {!expired && !paid && (
            <>
              <button
                className="button cart-checkout"
                disabled
              >
                <CreditCard size={19}/>
                Payer ma commande
              </button>

              <small className="payment-notice">
                Le paiement en ligne sera disponible prochainement.
              </small>
            </>
          )}

          {expired && !paid && (
            <Link
              href="/departures"
              className="button cart-checkout"
            >
              Rechercher un nouveau départ
            </Link>
          )}

          <Link
            href="/mon-compte"
            className="outline-button pending-account-link"
          >
            Consulter mes commandes
          </Link>

          <div className="cart-security">
            <ShieldCheck size={16}/>
            Réservation enregistrée dans votre compte
          </div>
        </div>
      </div>
    </main>
  );
}
