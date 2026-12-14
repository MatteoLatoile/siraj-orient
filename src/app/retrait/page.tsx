"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  CheckCircle2,
  AlertCircle,
  PackageCheck,
  LoaderCircle
} from "lucide-react";

import styles from "./pickup.module.css";
import { pickupToken } from "@/lib/security/pickup-token";

type PickupResult = {
  state: "valid" | "success" | "used" | "invalid" | "unavailable";
  recipient_name?: string;
};

type PageState = PickupResult["state"] | "loading" | "error";

async function pickupRequest(token: string, confirm: boolean) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    }
  );

  const { data, error } = await supabase.rpc(
    "public_pickup",
    {
      p_token: token,
      p_confirm: confirm
    }
  );

  if (error) throw error;

  if (!data || !["valid", "success", "used", "invalid", "unavailable"].includes(data.state)) {
    throw new Error("Invalid pickup response");
  }
  return { state: data.state, recipient_name: typeof data.recipient_name === "string" ? data.recipient_name : undefined } as PickupResult;
}

export default function PublicPickupPage() {
  const [token, setToken] = useState("");
  const [state, setState] = useState<PageState>("loading");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      const code = pickupToken(window.location.hash, window.location.search);

      if (!code) {
        setState("invalid");
        return;
      }

      // Keep the secret in the fragment, which is not sent in HTTP requests.
      if (window.location.search || window.location.hash !== "#token=" + code) {
        window.history.replaceState(null, "", window.location.pathname + "#token=" + code);
      }
      setToken(code);

      try {
        const result = await pickupRequest(code, false);

        if (!active) return;

        setState(result.state);
        setName(result.recipient_name || "");
      } catch {
        if (active) setState("error");
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  async function confirmPickup() {
    if (locked.current || !token || state !== "valid") return;
    locked.current = true;

    setBusy(true);
    setError("");

    try {
      const result = await pickupRequest(token, true);

      setState(result.state);
      setName(result.recipient_name || "");
    } catch {
      setError("Impossible de confirmer la remise. Réessayez.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.brand}>
        SIRAJ <span>ORIENT</span>
      </div>

      <section className={styles.card} aria-live="polite">

        {state === "loading" && (
          <>
            <LoaderCircle
              className={styles.spinner}
              size={44}
            />

            <h1>Vérification du bon</h1>
            <p>Veuillez patienter.</p>
          </>
        )}

        {state === "valid" && (
          <>
            <div className={styles.blueIcon}>
              <PackageCheck size={42} />
            </div>

            <h1>Remise du colis</h1>

            <p>Vérifiez le nom du destinataire.</p>

            <div className={styles.recipient}>
              <small>Destinataire</small>
              <strong>{name}</strong>
            </div>

            <button
              className={styles.button}
              disabled={busy}
              onClick={confirmPickup}
            >
              {busy
                ? "Confirmation..."
                : "Confirmer la remise"}
            </button>

            <p className={styles.notice}>
              Confirmez uniquement après avoir remis
              le colis au destinataire.
            </p>

            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
          </>
        )}

        {state === "success" && (
          <>
            <div className={styles.greenIcon}>
              <CheckCircle2 size={46} />
            </div>

            <h1>Colis remis avec succès</h1>

            <p>La remise a bien été enregistrée.</p>

            <div className={styles.recipient}>
              <small>Destinataire</small>
              <strong>{name}</strong>
            </div>

            <span className={styles.badge}>
              Retrait confirmé
            </span>

            <p>Merci d'avoir utilisé Siraj Orient.</p>
          </>
        )}

        {state === "used" && (
          <>
            <div className={styles.blueIcon}>
              <CheckCircle2 size={42} />
            </div>

            <h1>Colis déjà remis</h1>

            <p>
              Ce bon de retrait a déjà été utilisé.
              Aucune nouvelle remise n'est nécessaire.
            </p>
          </>
        )}

        {(state === "invalid" ||
          state === "unavailable" ||
          state === "error") && (
          <>
            <div className={styles.redIcon}>
              <AlertCircle size={42} />
            </div>

            <h1>Retrait indisponible</h1>

            <p>
              {state === "error"
                ? "La vérification a échoué. Veuillez réessayer."
                : "Ce bon de retrait ne peut pas être utilisé."}
            </p>
          </>
        )}

      </section>

      <footer className={styles.footer}>
        Siraj Orient
      </footer>
    </main>
  );
}