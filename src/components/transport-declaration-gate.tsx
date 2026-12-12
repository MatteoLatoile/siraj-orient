"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import ReservationPending from "@/components/reservation-pending";
import type { Reservation } from "@/components/reservation-pending";
import { ShieldCheck, LoaderCircle } from "lucide-react";

type InventoryItem = {
  item_id: string;
  contents_description: string;
  quantity_kg: number;
  package_count: number;
  declared_value_cents: number;
};

type Declaration = {
  accepted: boolean;
  can_accept: boolean;
  items: InventoryItem[];
};

export default function TransportDeclarationGate({
  reservation
}: {
  reservation: Reservation;
}) {
  const [data, setData] = useState<Declaration | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const supabase = createClient();

        const { data, error } = await supabase.rpc(
          "get_transport_declaration",
          { p_order_id: reservation.order_id }
        );

        if (error || !data) {
          throw new Error("Declaration indisponible");
        }

        if (active) setData(data as Declaration);

      } catch {
        if (active) {
          setError("Impossible de vérifier votre déclaration.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [reservation.order_id, revision]);

  async function confirm() {
    if (!accepted || busy) return;

    setBusy(true);
    setError("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase.rpc(
        "accept_transport_declaration",
        {
          p_order_id: reservation.order_id,
          p_policy_version: "2026-12-12-v1",
          p_declaration: true,
          p_expected_items: null
        }
      );

      if (error || data !== true) {
        throw new Error("Declaration impossible");
      }

      setData(previous =>
        previous
          ? { ...previous, accepted: true }
          : previous
      );

    } catch {
      setError(
        "La déclaration n'a pas pu être enregistrée. Vérifiez votre réservation."
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="container section">
        <div className="checkout-loading">
          <LoaderCircle
            size={26}
            className="public-flight-spin"
          />
          Vérification de votre déclaration...
        </div>
      </main>
    );
  }

  if (data && (data.accepted || !data.can_accept)) {
    return <ReservationPending reservation={reservation} />;
  }

  return (
    <main
      className="container section"
      style={{maxWidth: 760}}
    >
      <div className="reservation-form">

        <ShieldCheck size={38} color="#1948c6" />

        <h1>Déclaration de transport</h1>

        <p>Commande : {reservation.order_number}</p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {!data ? (
          <button
            className="button"
            onClick={() => setRevision(value => value + 1)}
          >
            Réessayer
          </button>
        ) : (
          <>
            <h2>Inventaire déclaré</h2>

            {data.items.map(item => (
              <section
                className="checkout-shipment"
                key={item.item_id}
              >
                <p>{item.contents_description}</p>

                <strong>
                  {item.quantity_kg} kg - {item.package_count} colis
                </strong>

                <p>
                  Valeur déclarée : {
                    new Intl.NumberFormat("fr-FR", {
                      style: "currency",
                      currency: "EUR"
                    }).format(item.declared_value_cents / 100)
                  }
                </p>
              </section>
            ))}

            <div className="transport-policy-notice">
              <a
                href="/politique-transport"
                target="_blank"
                rel="noopener noreferrer"
              >
                Lire la politique de transport
              </a>
            </div>

            <label className="reservation-check">
              <input
                type="checkbox"
                checked={accepted}
                onChange={e => setAccepted(e.target.checked)}
              />

              <span>
                Je certifie avoir déclaré exactement et intégralement
                le contenu de mes colis, ne confier aucune marchandise
                interdite et accepter la politique de transport de
                Siraj Orient ainsi que le contrôle du contenu avant
                sa prise en charge.
              </span>
            </label>

            <button
              className="button"
              disabled={!accepted || busy}
              onClick={() => void confirm()}
            >
              {busy
                ? "Enregistrement..."
                : "Accepter et poursuivre le paiement"}
            </button>

          </>
        )}
      </div>
    </main>
  );
}