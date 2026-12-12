"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Users, Search, Mail, Phone, CalendarDays,
  Wallet, Package, ShoppingBag, ChevronLeft,
  ChevronRight, LoaderCircle, X, ArrowUpRight
} from "lucide-react";
import styles from "./clients.module.css";

type Customer = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  orders: number;
  paid_orders: number;
  spent_cents: number;
  kilos: number;
};

type Order = {
  id: string;
  order_number: string;
  status: string;
  total_cents: number;
  currency: string;
  created_at: string;
  shipments: {
    flight_number: string;
    departure: string;
    arrival: string;
    kilos: number;
  }[];
};

const money = (cents: number, currency = "EUR") =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currency.toUpperCase()
  }).format(cents / 100);

const date = (value: string) =>
  new Date(value).toLocaleDateString("fr-FR");

const statuses: Record<string, string> = {
  confirmed: "Réceptionnée",
  in_transit: "En transport",
  paid: "Payée",
  pending: "En attente",
  cancelled: "Annulée",
  canceled: "Annulée",
  expired: "Expirée",
  refunded: "Remboursée",
  completed: "Terminée",
  failed: "Échouée"
};

export default function CustomersPage() {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderPage, setOrderPage] = useState(1);
  const [orderTotal, setOrderTotal] = useState(0);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      setCustomers([]);

      try {
        const { data, error } = await createClient().rpc(
          "admin_clients",
          { p_search: search, p_page: page }
        );

        if (error) throw error;

        if (active) {
          setCustomers(data?.customers || []);
          setTotal(Number(data?.total || 0));
        }
      } catch {
        if (active) setError("Impossible de charger les clients.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => { active = false; };
  }, [search, page]);

  useEffect(() => {
    if (!selected) return;

    let active = true;

    async function loadOrders() {
      setOrderLoading(true);
      setOrderError("");
      setOrders([]);

      try {
        const { data, error } = await createClient().rpc(
          "admin_client_orders",
          {
            p_client_id: selected!.id,
            p_page: orderPage
          }
        );

        if (error) throw error;

        if (active) {
          setOrders(data?.orders || []);
          setOrderTotal(Number(data?.total || 0));
        }
      } catch {
        if (active) {
          setOrderError("Impossible de charger les commandes.");
        }
      } finally {
        if (active) setOrderLoading(false);
      }
    }

    void loadOrders();

    return () => { active = false; };
  }, [selected, orderPage]);

  function openCustomer(customer: Customer) {
    setOrders([]);
    setOrderTotal(0);
    setOrderPage(1);
    setSelected(customer);
  }

  return (
    <main className={styles.page}>
      <header className="dash-heading">
        <div>
          <h1>Clients</h1>
          <p>Retrouvez et gérez votre clientèle.</p>
        </div>
        <div className={styles.counter}>
          <Users size={22}/>
          <strong>{total}</strong>
          <span>clients</span>
        </div>
      </header>

      <form
        className={styles.search}
        onSubmit={event => {
          event.preventDefault();
          setPage(1);
          setSearch(input.trim());
        }}
      >
        <Search size={21}/>
        <input
          value={input}
          onChange={event => setInput(event.target.value)}
          placeholder="Nom, e-mail ou téléphone"
          aria-label="Rechercher un client"
        />
        <button className="dash-primary">Rechercher</button>
      </form>

      {error && <p role="alert" className={styles.error}>{error}</p>}

      {loading ? (
        <div className={styles.loading}>
          <LoaderCircle size={30} className={styles.spin}/>
          Chargement des clients...
        </div>
      ) : !error && (
        <section className={styles.card}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Inscription</th>
                  <th>Commandes payées</th>
                  <th>Kilos achetés</th>
                  <th>Total dépensé</th>
                  <th>Fiche</th>
                </tr>
              </thead>
              <tbody>
                {customers.map(customer => (
                  <tr key={customer.id}>
                    <td>
                      <div className={styles.identity}>
                        <div className={styles.avatar}>
                          {(customer.full_name || customer.email || "?")
                            .charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>
                            {customer.full_name || "Nom non renseigné"}
                          </strong>
                          <small>{customer.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{date(customer.created_at)}</td>
                    <td>{customer.paid_orders}</td>
                    <td>{customer.kilos} kg</td>
                    <td><strong>{money(customer.spent_cents)}</strong></td>
                    <td>
                      <button
                        className="dash-secondary"
                        onClick={() => openCustomer(customer)}
                      >
                        Consulter <ArrowUpRight size={15}/>
                      </button>
                    </td>
                  </tr>
                ))}

                {!customers.length && (
                  <tr>
                    <td colSpan={6} className={styles.empty}>
                      Aucun client trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className={styles.pagination}>
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
              aria-label="Page précédente"
            >
              <ChevronLeft size={19}/>
            </button>
            <span>Page {page} / {Math.max(1, Math.ceil(total / 20))}</span>
            <button
              disabled={page * 20 >= total}
              onClick={() => setPage(p => p + 1)}
              aria-label="Page suivante"
            >
              <ChevronRight size={19}/>
            </button>
          </div>
        </section>
      )}

      {selected && (
        <div className={styles.overlay}>
          <aside
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Fiche client"
          >
            <div className={styles.drawerHeader}>
              <h2>Fiche client</h2>
              <button
                className="dash-secondary"
                onClick={() => setSelected(null)}
                aria-label="Fermer"
              >
                <X size={23}/>
              </button>
            </div>

            <div className={styles.profile}>
              <div className={styles.bigAvatar}>
                {(selected.full_name || selected.email || "?")
                  .charAt(0).toUpperCase()}
              </div>
              <h2>{selected.full_name || "Nom non renseigné"}</h2>
              <p><Mail size={17}/> {selected.email || "Non renseigné"}</p>
              <p><Phone size={17}/> {selected.phone || "Non renseigné"}</p>
              <p>
                <CalendarDays size={17}/>
                Client depuis le {date(selected.created_at)}
              </p>
            </div>

            <div className={styles.metrics}>
              <article>
                <Wallet size={21}/>
                <small>Total dépensé</small>
                <strong>{money(selected.spent_cents)}</strong>
              </article>
              <article>
                <ShoppingBag size={21}/>
                <small>Commandes payées</small>
                <strong>{selected.paid_orders}</strong>
              </article>
              <article>
                <Package size={21}/>
                <small>Kilos achetés</small>
                <strong>{selected.kilos} kg</strong>
              </article>
            </div>

            <h2>Historique des commandes</h2>

            {orderError && (
              <p role="alert" className={styles.error}>{orderError}</p>
            )}

            {orderLoading ? (
              <div className={styles.loading}>
                <LoaderCircle className={styles.spin}/>
                Chargement...
              </div>
            ) : !orderError && (
              <>
                {!orders.length && (
                  <p className={styles.empty}>Aucune commande.</p>
                )}

                {orders.map(order => (
                  <article key={order.id} className={styles.order}>
                    <div className={styles.orderHeader}>
                      <div>
                        <strong>{order.order_number}</strong>
                        <small>{date(order.created_at)}</small>
                      </div>
                      <span className={`order-status order-status-${order.status}`}>
                        {statuses[order.status] || "Autre statut"}
                      </span>
                    </div>

                    {order.shipments.map((shipment, index) => (
                      <div className={styles.shipment} key={index}>
                        <span>
                          {shipment.departure} - {shipment.arrival}
                          <small>{shipment.flight_number}</small>
                        </span>
                        <strong>{shipment.kilos} kg</strong>
                      </div>
                    ))}

                    <div className={styles.orderTotal}>
                      <span>Montant de la commande</span>
                      <strong>
                        {money(order.total_cents, order.currency)}
                      </strong>
                    </div>
                  </article>
                ))}

                <div className={styles.pagination}>
                  <button
                    disabled={orderPage <= 1}
                    onClick={() => setOrderPage(p => p - 1)}
                    aria-label="Commandes précédentes"
                  >
                    <ChevronLeft size={19}/>
                  </button>
                  <span>
                    Page {orderPage} / {Math.max(1, Math.ceil(orderTotal / 20))}
                  </span>
                  <button
                    disabled={orderPage * 20 >= orderTotal}
                    onClick={() => setOrderPage(p => p + 1)}
                    aria-label="Commandes suivantes"
                  >
                    <ChevronRight size={19}/>
                  </button>
                </div>
              </>
            )}

            <Link href="/dashboard/commandes" className="dash-primary">
              Gérer les commandes <ArrowUpRight size={17}/>
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
