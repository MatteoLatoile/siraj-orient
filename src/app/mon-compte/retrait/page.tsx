"use client";

import { publicOrigin } from "@/lib/app-origin";

import PickupPdfButton from "@/components/pickup-pdf-button";
import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Plane, Package, ShieldCheck, Clock3,
  CheckCircle2, ArrowLeft, RefreshCw, LoaderCircle
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type Pass = {
  shipment_id: string;
  order_number: string;
  tracking_number: string;
  package_count: number;
  quantity_kg: number;
  status: string;
  departure_airport: string;
  arrival_airport: string;
  pickup_token: string | null;
};

export default function PickupPassesPage() {
  const [passes,setPasses] = useState<Pass[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [origin,setOrigin] = useState("");

  async function load() {
    setError("");
    setLoading(true);

    try {
      const { data, error } = await createClient()
        .rpc("customer_pickup_passes");

      if (error) throw new Error(error.message);

      setPasses(data || []);
    } catch (err) {
      setError(err instanceof Error
        ? err.message
        : "Chargement impossible.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setOrigin(
      publicOrigin(window.location.origin)
    );
    void load();
  },[]);

  return (
    <main className="container pickup-page">
      <Link href="/mon-compte" className="continue-shopping">
        <ArrowLeft size={17}/> Mon compte
      </Link>

      <div className="pickup-heading">
        <div>
          <h1>Mes bons de retrait</h1>
          <p>Retrouvez vos QR codes pour récupérer vos envois.</p>
        </div>

        <button
          className="outline-button"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw size={17}/> Actualiser
        </button>
      </div>

      {error && (
        <div className="auth-error">
          {error} <Link href="/connexion">Se connecter</Link>
        </div>
      )}

      {loading ? (
        <div className="checkout-loading">
          <LoaderCircle className="public-flight-spin" size={27}/>
        </div>
      ) : !passes.length && !error ? (
        <div className="empty-cart">
          <Package size={42}/>
          <h2>Aucun envoi disponible</h2>
        </div>
      ) : (
        <div className="pickup-grid">
          {passes.map(pass => {

            const ready = Boolean(pass.pickup_token && origin);
            const delivered = pass.status === "delivered";

            return (
              <article className="pickup-card" key={pass.shipment_id}>

                <div className="pickup-brand">
                  <img src="/logo.png" alt="Siraj Orient"/>
                  <strong>SIRAJ ORIENT</strong>
                </div>

                <div className="pickup-status">
                  {delivered ? "Envoi remis"
                    : ready ? "Disponible au retrait"
                    : "Retrait non disponible"}
                </div>

                <h2>Bon de retrait</h2>
                <p>{pass.order_number}</p>

                {ready ? (
                  <div className="pickup-qr">
                    <QRCodeSVG
                      value={`${origin.replace(/\/+$/,"")}/retrait#token=${pass.pickup_token}`}
                      size={220}
                      level="M"
                      marginSize={4}
                    />

                    <p>Présentez ce QR code au transporteur.</p>

                    <>
<button
                      className="outline-button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            pass.pickup_token!
                          );
                          alert("Code copié.");
                        } catch {
                          alert("Copie indisponible sur cet appareil.");
                        }
                      }}
                    >
                      Copier le code de retrait
                    </button>
<PickupPdfButton pass={pass} />
</>

                    <small>
                      À communiquer uniquement à votre destinataire.
                    </small>
                  </div>
                ) : (
                  <div className="pickup-waiting">
                    {delivered
                      ? <CheckCircle2 size={42}/>
                      : <Clock3 size={42}/>}
                    <p>
                      {delivered
                        ? "Votre envoi a été remis au destinataire."
                        : "Votre QR code apparaîtra lorsque le colis sera disponible au retrait."}
                    </p>
                  </div>
                )}

                <div className="pickup-route">
                  <strong>{pass.departure_airport}</strong>
                  <Plane size={23}/>
                  <strong>{pass.arrival_airport}</strong>
                </div>

                <div className="summary-line">
                  <span>Poids réservé</span>
                  <strong>{pass.quantity_kg} kg</strong>
                </div>

                <div className="summary-line">
                  <span>Nombre de colis</span>
                  <strong>{pass.package_count}</strong>
                </div>

                <div className="pickup-security">
                  <ShieldCheck size={19}/>
                  Bon de retrait à usage unique
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
