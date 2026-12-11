"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  ShoppingCart,
  Plane,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  LockKeyhole,
} from "lucide-react";

import { useCart, itemTotalCents, usedWeight } from "@/store/cart";

const subscribe = () => () => {};

const money = (value: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(value);

export default function CartPage() {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const { items, updateQuantity, removeFlight } = useCart();

  const total = items.reduce(
    (sum, item) => sum + itemTotalCents(item),
    0
  ) / 100;

  const kilos = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <main>
      <section className="page-banner">
        <div className="container">
          <Link href="/" className="breadcrumb">Accueil / Panier</Link>
          <h1>Mon panier</h1>
          <p>Retrouvez les vols et les kilos que vous avez sélectionnés.</p>
        </div>
      </section>

      {!mounted ? (
        <div className="container section">
          <div className="skeleton" style={{ height: 180 }} />
        </div>
      ) : items.length === 0 ? (
        <div className="container empty-cart">
          <div className="empty-cart-icon">
            <ShoppingCart size={36} strokeWidth={1.5} />
          </div>
          <h2>Votre panier est vide</h2>
          <p>Choisissez votre prochain départ et réservez vos kilos.</p>
          <Link href="/departures" className="button">
            Découvrir les départs <ArrowRight size={18} />
          </Link>
        </div>
      ) : (
        <div className="container cart-layout">

          <div className="cart-products">
            <div className="cart-heading">
              <h2>Vos vols</h2>
              <span>{items.length} vol(s)</span>
            </div>

            {items.map(item => (
              <article className="cart-product" key={item.key}>
                <div className="cart-product-top">
                  <div>
                    <span className="cart-airline">
                      {item.flight.airline || "Transport aérien"}
                    </span>
                    <h3>{item.flight.originCity || "Médine"} - {item.flight.city}</h3>
                    <p>{item.flight.date} · {item.quantity} kg</p>
                  </div>

                  <button
                    className="cart-remove"
                    aria-label="Supprimer ce vol"
                    onClick={() => removeFlight(item.key)}
                  >
                    <Trash2 size={19} />
                  </button>
                </div>

                <div className="cart-flight-route">
                  <div>
                    <strong>{item.flight.departure || "MED"}</strong>
                    <span>{item.flight.originCity || "Médine"} · {item.flight.originCode || "MED"}</span>
                  </div>

                  <div className="cart-flight-line">
                    <Plane size={20} />
                  </div>

                  <div>
                    <strong>{item.flight.arrival || item.flight.code}</strong>
                    <span>{item.flight.city} · {item.flight.code}</span>
                  </div>
                </div>

                <div className="cart-product-bottom">
                  <div>
                    <span className="cart-unit-price">
                      {item.package ? `${item.package.name} - ${money(item.package.price_cents / 100)}/forfait` : `${money(item.flight.price)}/kg`}
                    </span>

                    <div className="cart-quantity">
                      <button
                        disabled={item.quantity <= (item.package?.weight_kg || 1)}
                        aria-label="Réduire la quantité"
                        onClick={() => updateQuantity(item.key, item.quantity - (item.package?.weight_kg || 1))}
                      >
                        <Minus size={17} />
                      </button>

                      <strong>{item.package ? `${item.quantity / item.package.weight_kg} forfait(s)` : `${item.quantity} kg`}</strong>

                      <button
                        disabled={usedWeight(items,item.flight) + (item.package?.weight_kg || 1) > item.flight.weight}
                        aria-label="Augmenter la quantité"
                        onClick={() => updateQuantity(item.key, item.quantity + (item.package?.weight_kg || 1))}
                      >
                        <Plus size={17} />
                      </button>
                    </div>
                  </div>

                  <div className="cart-product-price">
                    <span>Sous-total</span>
                    <strong>
                      {money(itemTotalCents(item) / 100)}
                    </strong>
                  </div>
                </div>
              </article>
            ))}

            <Link href="/departures" className="continue-shopping">
              <ArrowLeft size={17} /> Ajouter un autre vol
            </Link>
          </div>

          <aside className="cart-summary">
            <h2>Récapitulatif</h2>

            <div className="summary-line">
              <span>Nombre de vols</span>
              <strong>{new Set(items.map(i => i.flight.id)).size}</strong>
            </div>

            <div className="summary-line">
              <span>Poids total</span>
              <strong>{kilos} kg</strong>
            </div>

            <div className="cart-total">
              <span>Total à payer</span>
              <strong>{money(total)}</strong>
            </div>

            <Link href="/checkout" className="button cart-checkout">
  Passer commande <ArrowRight size={18}/>
</Link>

            <div className="cart-security">
              <LockKeyhole size={15} />
              Vos informations restent confidentielles
            </div>
          </aside>

        </div>
      )}
    </main>
  );
}


