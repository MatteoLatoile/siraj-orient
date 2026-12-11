"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useCart, itemTotalCents } from "@/store/cart";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft, CreditCard, Package, ShieldCheck,
  UserRound, MapPin, Clock3, AlertCircle,
  LoaderCircle, X, CheckCircle2
} from "lucide-react";

const subscribe = () => () => {};

const money = (cents: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(cents / 100);

export default function CheckoutPage() {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const items = useCart(state => state.items);

  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [senderName, setSenderName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [showReminder, setShowReminder] = useState(false);
  const [acceptedReminder, setAcceptedReminder] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(false);

  const total = items.reduce(
    (sum, item) => sum + itemTotalCents(item),
    0
  );

  const kilos = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const supabase = createClient();

        const { data: { user }, error } =
          await supabase.auth.getUser();

        if (!active) return;

        if (error || !user) {
          setAuthenticated(false);
          return;
        }

        setAuthenticated(true);
        setEmail(user.email || "");

        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name,phone")
          .eq("id", user.id)
          .maybeSingle();

        if (!active) return;

        setSenderName(profile?.full_name || "");
        setPhone(profile?.phone || "");

      } catch {
        if (active) {
          setError("Impossible de charger votre compte.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!authenticated) {
      setError("Vous devez vous connecter.");
      return;
    }

    if (!acceptedReminder) {
      setShowReminder(true);
      return;
    }

    setReview(true);
  }

  if (!mounted || loading) {
    return (
      <div className="container section">
        <div className="checkout-loading">
          <LoaderCircle className="public-flight-spin" size={28}/>
          Chargement de votre commande...
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <main className="container empty-cart">
        <h1>Votre panier est vide</h1>
        <Link href="/departures" className="button">
          Voir les départs
        </Link>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main>
        <section className="page-banner">
          <div className="container">
            <h1>Finaliser ma commande</h1>
            <p>Connectez-vous pour poursuivre votre réservation.</p>
          </div>
        </section>

        <div className="container checkout-auth">
          <div className="checkout-auth-icon">
            <UserRound size={32}/>
          </div>
          <h2>Connectez-vous à votre compte</h2>
          <p>
            Retrouvez vos commandes et suivez vos envois
            depuis votre espace personnel.
          </p>

          <Link href="/connexion" className="button">
            Se connecter
          </Link>

          <Link href="/inscription" className="outline-button">
            Créer un compte
          </Link>

          <Link href="/panier" className="continue-shopping">
            <ArrowLeft size={17}/> Retour au panier
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main>
      <section className="page-banner">
        <div className="container">
          <Link href="/panier" className="breadcrumb">
            Panier / Commande
          </Link>
          <h1>Finaliser ma commande</h1>
          <p>Renseignez les informations de vos envois.</p>
        </div>
      </section>

      <div className="container checkout-progress">
        <div className="checkout-progress-done">
          <CheckCircle2 size={19}/> Panier
        </div>
        <span/>
        <div className="checkout-progress-active">
          <b>2</b> Informations
        </div>
        <span/>
        <div>
          <b>3</b> Paiement
        </div>
      </div>

      <div className="container cart-layout">

        <form
          id="checkout-form"
          className="reservation-form"
          onSubmit={submit}
          onChange={() => setReview(false)}
        >
          <div className="checkout-section-title">
            <UserRound size={22}/>
            <div>
              <h2>Vos coordonnées</h2>
              <p>Informations de l'expéditeur.</p>
            </div>
          </div>

          <label htmlFor="senderName">Nom complet</label>
          <input
            id="senderName"
            name="senderName"
            autoComplete="name"
            value={senderName}
            onChange={e => setSenderName(e.target.value)}
            maxLength={150}
            required
          />

          <label htmlFor="senderEmail">Adresse e-mail</label>
          <input
            id="senderEmail"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            readOnly
            required
          />

          <label htmlFor="senderPhone">Téléphone</label>
          <input
            id="senderPhone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="+966..."
            minLength={7}
            maxLength={30}
            required
          />

          {items.map((item,index) => (
            <section
              className="checkout-shipment"
              key={item.key}
            >
              <div className="checkout-section-title">
                <Package size={22}/>
                <div>
                  <h2>Envoi {index + 1}</h2>
                  <p>
                    {item.flight.originCity || "Médine"}
                    {" - "}
                    {item.flight.city}
                  </p>
                </div>
              </div>

              <div className="checkout-flight-info">
                <div>
                  <small>Départ</small>
                  <strong>{item.flight.date}</strong>
                </div>
                <div>
                  <small>Poids réservé</small>
                  <strong>{item.quantity} kg</strong>
                </div>
                <div>
                  <small>Offre</small>
                  <strong>
                    {item.package?.name || "Au kilo"}
                  </strong>
                </div>
              </div>

              <label>Nom complet du destinataire</label>
              <input
                name={`recipient-${item.key}`}
                maxLength={150}
                required
              />

              <label>Téléphone du destinataire</label>
              <input
                name={`phone-${item.key}`}
                type="tel"
                placeholder="+33..."
                minLength={7}
                maxLength={30}
                required
              />

              <div className="checkout-form-grid">
                <div>
                  <label>Nombre de colis</label>
                  <input
                    name={`count-${item.key}`}
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    defaultValue={1}
                    required
                  />
                </div>
                <div>
                  <label>Valeur déclarée (€)</label>
                  <input
                    name={`value-${item.key}`}
                    type="number"
                    min={0}
                    max={100000}
                    step="0.01"
                    placeholder="0,00"
                    required
                  />
                </div>
              </div>

              <label>Contenu détaillé du bagage</label>
              <textarea
                name={`contents-${item.key}`}
                rows={4}
                minLength={3}
                maxLength={2000}
                placeholder="Ex. vêtements, livres..."
                required
              />

              <small className="checkout-field-note">
                Décrivez précisément tous les articles transportés.
              </small>
            </section>
          ))}

          <div className="checkout-reminder">
            <Clock3 size={22}/>
            <div>
              <strong>Respect des horaires de rendez-vous</strong>
              <p>
                Vous et votre destinataire devrez respecter
                les horaires de dépôt et de récupération
                communiqués par le transporteur.
              </p>
              <button
                type="button"
                onClick={() => setShowReminder(true)}
              >
                {acceptedReminder
                  ? "Consignes acceptées"
                  : "Lire et accepter les consignes"}
              </button>
            </div>
          </div>

          <label className="reservation-check">
            <input name="declaration" type="checkbox" required/>
            <span>
              Je confirme avoir déclaré le contenu de chaque
              envoi et respecter les restrictions aériennes
              et douanières.
            </span>
          </label>

          {error && (
            <div className="auth-error" role="alert">{error}</div>
          )}

          <Link href="/panier" className="continue-shopping">
            <ArrowLeft size={17}/> Retour au panier
          </Link>
        </form>

        <aside className="cart-summary checkout-summary">
          <h2>Votre commande</h2>

          {items.map(item => (
            <div className="checkout-summary-item" key={item.key}>
              <div>
                <strong>{item.flight.city}</strong>
                <small>
                  {item.package?.name || "Au kilo"}
                  {" · "}
                  {item.quantity} kg
                </small>
              </div>
              <strong>{money(itemTotalCents(item))}</strong>
            </div>
          ))}

          <div className="summary-line">
            <span>Poids total</span>
            <strong>{kilos} kg</strong>
          </div>

          <div className="cart-total">
            <span>Total estimé</span>
            <strong>{money(total)}</strong>
          </div>

          {!review ? (
            <button
              type="submit"
              form="checkout-form"
              className="button cart-checkout"
            >
              Vérifier mes informations
            </button>
          ) : (
            <>
              <div className="checkout-review-ok">
                <CheckCircle2 size={18}/>
                Informations renseignées
              </div>

              <button
                className="button cart-checkout"
                disabled
              >
                <CreditCard size={19}/>
                Payer ma commande
              </button>
            </>
          )}

          <p className="payment-notice">
            Les paiements ouvriront prochainement.
            Aucun kilo n'est encore réservé.
          </p>

          <div className="cart-security">
            <ShieldCheck size={17}/>
            Vos informations restent confidentielles.
          </div>
        </aside>
      </div>

      {showReminder && (
        <div className="modal-overlay">
          <div
            className="modal checkout-reminder-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Consignes de rendez-vous"
          >
            <button
              className="close-modal"
              aria-label="Fermer"
              onClick={() => setShowReminder(false)}
            >
              <X/>
            </button>

            <div className="checkout-reminder-icon">
              <Clock3 size={32}/>
            </div>

            <h2>Important : soyez à l'heure</h2>

            <p>
              Le transporteur suit un planning précis.
              Il est indispensable de respecter les rendez-vous.
            </p>

            <div className="checkout-reminder-detail">
              <Package size={21}/>
              <div>
                <strong>Au départ</strong>
                <p>
                  Déposez vos colis à l'adresse et à l'heure
                  communiquées par le transporteur.
                </p>
              </div>
            </div>

            <div className="checkout-reminder-detail">
              <MapPin size={21}/>
              <div>
                <strong>À l'arrivée</strong>
                <p>
                  Le destinataire doit être disponible au
                  rendez-vous de récupération convenu.
                </p>
              </div>
            </div>

            <div className="checkout-reminder-warning">
              <AlertCircle size={20}/>
              <span>
                En cas de retard, contactez immédiatement
                le transporteur.
              </span>
            </div>

            <button
              className="button search-button"
              onClick={() => {
                setAcceptedReminder(true);
                setShowReminder(false);
              }}
            >
              <CheckCircle2 size={19}/>
              J'ai compris et j'accepte
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
