"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ReceiptText, LoaderCircle } from "lucide-react";

type Receipt = {
  order_number: string;
  buyer_name: string;
  buyer_email: string;
  paid_at: string;
  total_cents: number;
  currency: string;
  items: {
    departure_airport: string;
    arrival_airport: string;
    quantity_kg: number;
    subtotal_cents: number;
    package_name?: string;
  }[];
};

export default function PaymentReceiptButton({
  orderId
}: {
  orderId: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase.rpc(
        "customer_payment_receipt",
        { p_order_id: orderId }
      );

      if (error || !data) {
        throw new Error("Recu indisponible");
      }

      const receipt = data as Receipt;

      const { jsPDF } = await import("jspdf");

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      function money(cents: number) {
        return (
          (Number(cents) / 100).toFixed(2).replace(".", ",")
          + " " + receipt.currency.toUpperCase()
        );
      }

      pdf.setProperties({
        title: "Recu de paiement - Siraj Orient",
        author: "Siraj Orient"
      });

      pdf.setFillColor(25, 72, 198);
      pdf.rect(0, 0, 210, 32, "F");

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(24);
      pdf.text("SIRAJ ORIENT", 20, 20);

      pdf.setTextColor(17, 39, 68);
      pdf.setFontSize(24);
      pdf.text("RECU DE PAIEMENT", 20, 49);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);

      pdf.text(
        pdf.splitTextToSize(
          `Commande : ${receipt.order_number}`,
          170
        ),
        20,
        60
      );

      pdf.text(
        `Date : ${new Date(receipt.paid_at).toLocaleDateString("fr-FR")}`,
        20,
        70
      );

      pdf.setFillColor(230, 248, 237);
      pdf.roundedRect(20, 78, 170, 14, 3, 3, "F");

      pdf.setTextColor(21, 128, 61);
      pdf.setFont("helvetica", "bold");
      pdf.text("PAIEMENT CONFIRME", 25, 87);

      pdf.setTextColor(17, 39, 68);
      pdf.setFontSize(13);
      pdf.text("Client", 20, 106);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);

      pdf.text(
        pdf.splitTextToSize(
          receipt.buyer_name || "",
          170
        ),
        20,
        115
      );

      pdf.text(
        pdf.splitTextToSize(
          receipt.buyer_email || "",
          170
        ),
        20,
        124
      );

      let y = 140;

      function tableHeader() {
        pdf.setFillColor(237, 242, 255);
        pdf.rect(20, y, 170, 12, "F");

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);

        pdf.text("Prestation", 25, y + 8);
        pdf.text("Poids", 130, y + 8);
        pdf.text("Montant", 185, y + 8, {
          align: "right"
        });

        y += 20;
      }

      tableHeader();

      for (const item of receipt.items) {

        const description = pdf.splitTextToSize(
          `Transport ${item.departure_airport} - ${item.arrival_airport}`,
          100
        );

        const rowHeight = Math.max(
          18,
          description.length * 5 + 8
        );

        if (y + rowHeight > 260) {
          pdf.addPage();
          y = 20;
          tableHeader();
        }

        pdf.setFont("helvetica", "normal");

        pdf.text(description, 25, y);

        pdf.text(
          `${item.quantity_kg} kg`,
          130,
          y
        );

        pdf.text(
          money(item.subtotal_cents),
          185,
          y,
          { align: "right" }
        );

        pdf.setDrawColor(225, 230, 238);
        pdf.line(
          20,
          y + rowHeight - 10,
          190,
          y + rowHeight - 10
        );

        y += rowHeight;
      }

      if (y + 45 > 275) {
        pdf.addPage();
        y = 20;
      }

      pdf.setFillColor(243, 246, 251);
      pdf.roundedRect(20, y, 170, 22, 3, 3, "F");

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(15);

      pdf.text("TOTAL PAYE", 25, y + 14);

      pdf.text(
        money(receipt.total_cents),
        185,
        y + 14,
        { align: "right" }
      );

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(100, 116, 139);

      pdf.text(
        "Reglement par carte bancaire via Stripe.",
        20,
        y + 32
      );

      pdf.text(
        "Justificatif de paiement - ne constitue pas une facture fiscale.",
        20,
        y + 39
      );

      pdf.save(
        `Recu-Siraj-Orient-${receipt.order_number}.pdf`
      );

    } catch {
      setError("Impossible de télécharger votre reçu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={() => void download()}
      >
        {busy
          ? <LoaderCircle size={18} />
          : <ReceiptText size={18} />}

        {busy
          ? "Préparation..."
          : "Télécharger le reçu PDF"}
      </button>

      {error && (
        <p role="alert" style={{color: "#b91c1c"}}>
          {error}
        </p>
      )}
    </>
  );
}