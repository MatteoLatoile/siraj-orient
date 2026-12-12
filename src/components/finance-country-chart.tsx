"use client";

import styles from "./finance-country-chart.module.css";

type Country = {
  country: string;
  amount_cents: number;
  kilos: number;
  orders: number;
};

const colors = [
  "#1948c6",
  "#0ea5e9",
  "#14b8a6",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#64748b"
];

const money = (value: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(value / 100);

export default function FinanceCountryChart({
  countries
}: {
  countries: Country[];
}) {
  const rows = countries.filter(
    country => Number(country.amount_cents) > 0
  );

  const total = rows.reduce(
    (sum, row) => sum + Number(row.amount_cents),
    0
  );

  const segments = rows.map((row, index) => {
    const preceding = rows.slice(0, index).reduce(
      (sum, item) => sum + Number(item.amount_cents), 0
    );
    const start = preceding / total * 100;
    const end = (preceding + Number(row.amount_cents)) / total * 100;
    return `${colors[index % colors.length]} ${start}% ${end}%`;
  });

  return (
    <section className={styles.card}>

      <h2>Répartition par pays</h2>

      <p>Encaissements par pays de destination.</p>

      {!total ? (
        <div className={styles.empty}>
          Aucun encaissement sur cette période.
        </div>
      ) : (
        <div className={styles.layout}>

          <div
            className={styles.donut}
            style={{
              background: `conic-gradient(${segments.join(",")})`
            }}
          >
            <div className={styles.center}>
              <small>Total</small>
              <strong>{money(total)}</strong>
              <span>{rows.length} pays</span>
            </div>
          </div>

          <div className={styles.legend}>

            {rows.map((row, index) => (
              <div
                className={styles.country}
                key={row.country}
              >
                <span
                  className={styles.dot}
                  style={{
                    background: colors[index % colors.length]
                  }}
                />

                <div className={styles.countryName}>
                  <strong>{row.country}</strong>

                  <small>
                    {row.kilos} kg - {row.orders} commandes
                  </small>
                </div>

                <div className={styles.amount}>
                  <strong>{money(row.amount_cents)}</strong>

                  <small>
                    {(row.amount_cents / total * 100)
                      .toFixed(1)
                      .replace(".", ",")} %
                  </small>
                </div>
              </div>
            ))}

          </div>
        </div>
      )}

    </section>
  );
}