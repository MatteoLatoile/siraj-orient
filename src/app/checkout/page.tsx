"use client";

import Link from "next/link";
import TransportDeclarationGate from "@/components/transport-declaration-gate";
import type { Reservation } from "@/components/reservation-pending";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const requestId = useRef<string | null>(null);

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

        const { data: pending, error: pendingError } = await supabase
          .from("orders")
          .select("id,order_number,total_cents,expires_at,status")
          .eq("customer_id", user.id)
          .eq("status", "pending")
          .is("reservation_released_at", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (pendingError) {
          throw new Error(pendingError.message);
        }

        if (!active) return;

        if (pending) {
          setReservation({
            order_id: pending.id,
            order_number: pending.order_number,
            total_cents: pending.total_cents,
            expires_at: pending.expires_at,
            status: pending.status
          });
        }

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

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submitLock.current) return;

    setError("");

    if (!authenticated) {
      setError("Vous devez vous connecter.");
      return;
    }

    if (!acceptedReminder) {
      setShowReminder(true);
      return;
    }

    const form = new FormData(e.currentTarget);

    if (form.get("declaration") !== "on") {
      setError("Vous devez accepter la déclaration.");
      return;
    }

    if (!review) {
      setReview(true);
      return;
    }

    if (items.some(item => !item.flight.id)) {
      setError("Votre panier contient une offre invalide.");
      return;
    }

    submitLock.current = true;
    setSubmitting(true);

    try {
      const supabase = createClient();

      if (!requestId.current) {
        requestId.current = crypto.randomUUID();
      }

      const payload = items.map(item => ({
        flight_id: String(item.flight.id),
        package_id: item.package?.id || null,
        quantity_kg: item.quantity,

        recipient_name: String(
          form.get(`recipient-${item.key}`) || ""
        ).trim(),

        recipient_phone: String(
          form.get(`phone-${item.key}`) || ""
        ).trim(),

        contents_description: String(
          form.get(`contents-${item.key}`) || ""
        ).trim(),

        package_count: Number(
          form.get(`count-${item.key}`)
        ),

        declared_value_cents: Math.round(
          Number(form.get(`value-${item.key}`)) * 100
        )
      }));

      const { data, error } = await supabase.rpc(
        "create_reservation",
        {
          p_request_id: requestId.current,
          p_sender_name: senderName.trim(),
          p_sender_phone: phone.trim(),
          p_items: payload,
          p_declaration: true,
          p_appointment: acceptedReminder,
          p_expected_total_cents: total
        }
      );

      if (error) throw new Error(error.message);

      if (!data?.order_id || !data?.expires_at) {
        throw new Error("Réponse de réservation invalide.");
      }

      try {
        await supabase.rpc(
          "accept_transport_declaration",
          {
            p_order_id: data.order_id,
            p_policy_version: "2026-12-12-v1",
            p_declaration: form.get("declaration") === "on",
            p_expected_items: payload
          }
        );
      } catch {
        // La confirmation sera proposée avant le paiement.
      }

      setReservation(data as Reservation);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de créer votre réservation."
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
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

  if (reservation && authenticated) {
    return <TransportDeclarationGate reservation={reservation}/>;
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
          onChange={() => { if (!submitting) setReview(false); }}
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

          <div className="transport-policy-notice">
  <strong>Déclaration de transport</strong>

  <p>
    En cochant la déclaration ci-dessous, vous confirmez
    avoir lu et accepté notre politique de transport.
  </p>

  <a
    href="/politique-transport"
    target="_blank"
    rel="noopener noreferrer"
  >
    Consulter les marchandises interdites et les conditions de transport
  </a>
</div>
<label className="reservation-check">
            <input name="declaration" type="checkbox" required/>
            <span>
              Je certifie avoir déclaré exactement et intégralement
              le contenu de mes colis, ne confier aucune marchandise
              interdite et accepter la politique de transport de
              Siraj Orient ainsi que le contrôle du contenu avant
              sa prise en charge.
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

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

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
                type="submit"
                form="checkout-form"
                className="button cart-checkout"
                disabled={submitting}
              >
                {submitting
                  ? <LoaderCircle size={19} className="public-flight-spin"/>
                  : <ShieldCheck size={19}/>}
                {submitting
                  ? "Réservation en cours..."
                  : "Confirmer ma réservation"}
              </button>
            </>
          )}

          <p className="payment-notice">
            La capacité sera bloquée temporairement après confirmation.
            Aucun paiement ne sera effectué à cette étape.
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

