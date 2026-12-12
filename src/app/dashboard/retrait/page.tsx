"use client";

import { useEffect, useRef, useState } from "react";
import {
  ScanLine, ShieldCheck, Search, PackageCheck,
  LoaderCircle, CheckCircle2
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type Pickup = {
  order_number: string;
  tracking_number: string;
  recipient_name: string;
  package_count: number;
  quantity_kg: number;
  destination: string;
  redeemed: boolean;
  can_redeem: boolean;
};

export default function PickupAdminPage() {
  const [token,setToken] = useState("");
  const [verifiedToken,setVerifiedToken] = useState("");
  const [pickup,setPickup] = useState<Pickup | null>(null);
  const [loading,setLoading] = useState(false);
  const [saving,setSaving] = useState(false);
  const [checked,setChecked] = useState(false);
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  const lock = useRef(false);

  async function inspect(value: string) {
    if (lock.current) return;

    const clean = value.trim();
    setPickup(null);
    setChecked(false);
    setError("");
    setSuccess("");
    setVerifiedToken("");

    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(clean)) {
      setError("Code de retrait invalide.");
      return;
    }

    lock.current = true;
    setLoading(true);

    try {
      const { data,error } = await createClient()
        .rpc("inspect_pickup_pass", {p_token:clean});

      if (error) throw new Error(error.message);

      setPickup(data as Pickup);
      setVerifiedToken(clean);

    } catch (err) {
      setError(err instanceof Error
        ? err.message
        : "Vérification impossible.");
    } finally {
      lock.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!value) return;
    const timer = window.setTimeout(() => {
      setToken(value);
      window.history.replaceState(null, "", window.location.pathname);
      void inspect(value);
    }, 0);
    return () => window.clearTimeout(timer);
  },[]);

  async function redeem() {
    if (
      !verifiedToken ||
      !pickup?.can_redeem ||
      !checked ||
      lock.current
    ) return;

    if (!window.confirm(
      "Confirmer la remise de tous les colis au destinataire ?"
    )) return;

    lock.current = true;
    setSaving(true);
    setError("");

    try {
      const { data,error } = await createClient()
        .rpc("redeem_pickup_pass", {
          p_token:verifiedToken
        });

      if (error || data !== true) {
        throw new Error(error?.message || "Remise impossible.");
      }

      setPickup({
        ...pickup,
        redeemed:true,
        can_redeem:false
      });

      setSuccess("Remise confirmée. Ce QR code a été utilisé.");

    } catch (err) {
      setError(err instanceof Error
        ? err.message
        : "Remise impossible.");
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return (
    <main className="scan-page pickup-admin">
      <div className="dash-heading">
        <div>
          <h1>Remise des colis</h1>
          <p>Vérifiez le bon de retrait présenté par le destinataire.</p>
        </div>
      </div>

      <section className="dash-panel scan-panel">
        <div className="scan-icon"><ScanLine size={35}/></div>
        <h2>Vérifier un bon de retrait</h2>
        <p>Saisissez le code du client ou ouvrez le lien envoyé par le QR code.</p>

        <form onSubmit={e => {
          e.preventDefault();
          void inspect(token);
        }}>
          <label htmlFor="pickup-code">Code de retrait</label>

          <input
            id="pickup-code"
            type="text"
            value={token}
            maxLength={36}
            disabled={loading || saving}
            required
            onChange={e => {
              setToken(e.target.value);
              setPickup(null);
              setVerifiedToken("");
              setChecked(false);
              setSuccess("");
            }}
          />

          <button
            className="dash-primary"
            disabled={loading || saving}
          >
            {loading
              ? <LoaderCircle className="dash-spin" size={18}/>
              : <Search size={18}/>}
            Vérifier le code
          </button>
        </form>

        {error && <div className="auth-error">{error}</div>}

        {success && (
          <div className="auth-success">
            <CheckCircle2 size={20}/> {success}
          </div>
        )}
      </section>

      {pickup && (
        <section className="dash-panel">
          <div className={`pickup-verification ${pickup.can_redeem ? "valid" : "invalid"}`}>
            <ShieldCheck size={25}/>
            <strong>
              {pickup.redeemed
                ? "Bon déjà utilisé"
                : pickup.can_redeem
                  ? "Bon de retrait valide"
                  : "Retrait non autorisé"}
            </strong>
          </div>

          <div className="summary-line">
            <span>Commande</span>
            <strong>{pickup.order_number}</strong>
          </div>

          <div className="summary-line">
            <span>Destinataire attendu</span>
            <strong>{pickup.recipient_name}</strong>
          </div>

          <div className="summary-line">
            <span>Aéroport</span>
            <strong>{pickup.destination}</strong>
          </div>

          <div className="summary-line">
            <span>Nombre de colis</span>
            <strong>{pickup.package_count}</strong>
          </div>

          <div className="summary-line">
            <span>Poids</span>
            <strong>{pickup.quantity_kg} kg</strong>
          </div>

          {pickup.can_redeem && (
            <>
              <label className="reservation-check">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={saving}
                  onChange={e => setChecked(e.target.checked)}
                />
                <span>
                  J’ai vérifié le destinataire et remis la totalité des colis.
                </span>
              </label>

              <button
                className="dash-primary scan-confirm"
                disabled={!checked || saving}
                onClick={redeem}
              >
                {saving
                  ? <LoaderCircle className="dash-spin" size={18}/>
                  : <PackageCheck size={18}/>}
                Confirmer la remise
              </button>
            </>
          )}
        </section>
      )}
    </main>
  );
}
