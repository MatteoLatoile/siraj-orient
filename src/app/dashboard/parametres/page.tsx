"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Building2, UserRound, FileText,
  Save, LoaderCircle, CheckCircle2
} from "lucide-react";
import styles from "../operations.module.css";

type Business = {
  business_name: string;
  legal_name: string;
  legal_country: string;
  address: string;
  email: string;
  phone: string;
  registration_number: string;
  tax_number: string;
};

type Account = {
  full_name: string;
  phone: string;
  email: string;
};

export default function SettingsPage() {
  const [business, setBusiness] = useState<Business>({
    business_name: "",
    legal_name: "",
    legal_country: "",
    address: "",
    email: "",
    phone: "",
    registration_number: "",
    tax_number: ""
  });

  const [account, setAccount] = useState<Account>({
    full_name: "",
    phone: "",
    email: ""
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data, error } = await createClient().rpc(
          "admin_get_settings"
        );

        if (error || !data?.business || !data?.account) {
          throw new Error("Chargement impossible");
        }

        if (active) {
          setBusiness(data.business);
          setAccount({
            full_name: data.account.full_name || "",
            phone: data.account.phone || "",
            email: data.account.email || ""
          });
          setLoaded(true);
        }

      } catch {
        if (active) setError("Impossible de charger les paramètres.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => { active = false; };
  }, []);

  function update(key: keyof Business, value: string) {
    setBusiness(old => ({ ...old, [key]: value }));
    setSuccess(false);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || !loaded) return;

    setSaving(true);
    setSuccess(false);
    setError("");

    try {
      const { error } = await createClient().rpc(
        "admin_save_settings",
        {
          p_business: business,
          p_full_name: account.full_name,
          p_phone: account.phone
        }
      );

      if (error) throw error;

      setSuccess(true);

    } catch {
      setError("Impossible d'enregistrer les paramètres.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <div className="dash-heading">
        <div>
          <h1>Paramètres</h1>
          <p>Gérez les informations de Siraj Orient.</p>
        </div>
      </div>

      {error && <div className="auth-error">{error}</div>}

      {loading ? (
        <div className="dash-empty">
          <LoaderCircle className="dash-spin" size={28}/>
        </div>
      ) : loaded && (
        <form onSubmit={save}>

          <section className={styles.panel}>
            <h2><Building2 size={22}/> Entreprise</h2>

            <div className={styles.formGrid}>
              <label className={styles.field}>
                Nom commercial
                <input required maxLength={150}
                  value={business.business_name}
                  onChange={e => update("business_name", e.target.value)}/>
              </label>

              <label className={styles.field}>
                Raison sociale
                <input maxLength={200} value={business.legal_name}
                  onChange={e => update("legal_name", e.target.value)}/>
              </label>

              <label className={styles.field}>
                Pays d’immatriculation
                <input maxLength={100} value={business.legal_country}
                  onChange={e => update("legal_country", e.target.value)}/>
              </label>

              <label className={styles.field}>
                Téléphone professionnel
                <input type="tel" maxLength={30} value={business.phone}
                  onChange={e => update("phone", e.target.value)}/>
              </label>

              <label className={styles.field}>
                E-mail professionnel
                <input type="email" maxLength={200} value={business.email}
                  onChange={e => update("email", e.target.value)}/>
              </label>
            </div>

            <label className={styles.field}>
              Adresse de l’entreprise
              <textarea rows={3} maxLength={500}
                value={business.address}
                onChange={e => update("address", e.target.value)}/>
            </label>
          </section>

          <section className={styles.panel}>
            <h2><FileText size={22}/> Informations de facturation</h2>

            <div className={styles.formGrid}>
              <label className={styles.field}>
                Numéro d’immatriculation
                <input maxLength={100}
                  value={business.registration_number}
                  onChange={e => update("registration_number", e.target.value)}/>
              </label>

              <label className={styles.field}>
                Numéro fiscal ou TVA, si applicable
                <input maxLength={100}
                  value={business.tax_number}
                  onChange={e => update("tax_number", e.target.value)}/>
              </label>
            </div>
          </section>

          <section className={styles.panel}>
            <h2><UserRound size={22}/> Compte administrateur</h2>

            <div className={styles.formGrid}>
              <label className={styles.field}>
                Nom complet
                <input maxLength={150} value={account.full_name}
                  onChange={e => {
                    setAccount(old => ({...old, full_name: e.target.value}));
                    setSuccess(false);
                  }}/>
              </label>

              <label className={styles.field}>
                Téléphone
                <input type="tel" maxLength={30} value={account.phone}
                  onChange={e => {
                    setAccount(old => ({...old, phone: e.target.value}));
                    setSuccess(false);
                  }}/>
              </label>

              <label className={styles.field}>
                Adresse e-mail
                <input value={account.email} readOnly/>
              </label>
            </div>
          </section>

          {success && (
            <div className={styles.success} role="status">
              <CheckCircle2 size={20}/>
              Paramètres enregistrés avec succès.
            </div>
          )}

          <button className="dash-primary" disabled={saving}>
            {saving
              ? <LoaderCircle className="dash-spin" size={18}/>
              : <Save size={18}/>}
            {saving ? "Enregistrement..." : "Enregistrer les modifications"}
          </button>
        </form>
      )}
    </main>
  );
}
