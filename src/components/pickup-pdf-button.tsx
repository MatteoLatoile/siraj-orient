"use client";

import { publicOrigin } from "@/lib/app-origin";

import { useState } from "react";
import { Download, LoaderCircle, Share2 } from "lucide-react";

type PickupPass = {
  pickup_token?: string | null;
  order_number?: string | null;
  tracking_number?: string | null;
  departure_airport?: string | null;
  arrival_airport?: string | null;
  quantity_kg?: number | string | null;
  package_count?: number | string | null;
  recipient_name?: string | null;
};

export default function PickupPdfButton({
  pass
}: {
  pass: PickupPass;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!pass.pickup_token) return null;

  async function downloadPdf(share = false) {
    if (busy || !pass.pickup_token) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const [{ jsPDF }, { default: QRCode }] = await Promise.all([
        import("jspdf"),
        import("qrcode")
      ]);

      const origin =
        publicOrigin(window.location.origin);

      const url = new URL("/retrait", origin);
      url.hash = `token=${pass.pickup_token}`;

      const qrImage = await QRCode.toDataURL(
        url.toString(),
        {
          width: 800,
          margin: 4,
          errorCorrectionLevel: "M"
        }
      );

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      pdf.setProperties({
        title: "Bon de retrait - Siraj Orient",
        author: "Siraj Orient"
      });

      // En-tete

      pdf.setFillColor(25, 72, 198);
      pdf.rect(0, 0, 210, 32, "F");

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(24);

      pdf.text("SIRAJ ORIENT", 105, 19, {
        align: "center"
      });

      // Titre

      pdf.setTextColor(17, 39, 68);
      pdf.setFontSize(24);

      pdf.text("BON DE RETRAIT", 105, 49, {
        align: "center"
      });

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);
      pdf.setTextColor(100, 116, 139);

      pdf.text(
        "A presenter lors de la remise du colis",
        105,
        59,
        { align: "center" }
      );

      // Trajet

      pdf.setFillColor(237, 242, 255);
      pdf.roundedRect(20, 69, 170, 20, 3, 3, "F");

      pdf.setTextColor(25, 72, 198);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(20);

      pdf.text(
        `${pass.departure_airport || "--"}  -  ${pass.arrival_airport || "--"}`,
        105,
        82,
        { align: "center" }
      );

      // QR code

      pdf.addImage(
        qrImage,
        "PNG",
        65,
        95,
        80,
        80
      );

      // Informations

      pdf.setTextColor(100, 116, 139);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);

      pdf.text("REFERENCE DE COMMANDE", 105, 183, {
        align: "center"
      });

      pdf.setTextColor(17, 39, 68);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);

      pdf.text(
        pdf.splitTextToSize(
          pass.order_number || "--",
          170
        ),
        105,
        190,
        { align: "center" }
      );

      pdf.setTextColor(100, 116, 139);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);

      pdf.text("NUMERO DE SUIVI", 105, 202, {
        align: "center"
      });

      pdf.setTextColor(17, 39, 68);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);

      pdf.text(
        pdf.splitTextToSize(
          pass.tracking_number || "--",
          170
        ),
        105,
        209,
        { align: "center" }
      );

      pdf.setFillColor(243, 246, 251);
      pdf.roundedRect(20, 220, 170, 19, 3, 3, "F");

      pdf.setFontSize(14);

      pdf.text(
        `${pass.quantity_kg ?? "--"} kg   |   ${pass.package_count ?? "--"} colis`,
        105,
        232,
        { align: "center" }
      );

      if (pass.recipient_name) {
        pdf.setFontSize(11);

        pdf.text(
          pdf.splitTextToSize(
            `Destinataire : ${pass.recipient_name}`,
            170
          ),
          105,
          246,
          { align: "center" }
        );
      }

      // Consignes

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(100, 116, 139);

      pdf.text(
        [
          "Presentez ce QR code au transporteur.",
          "Ce bon est personnel et utilisable une seule fois.",
          "Transmettez-le uniquement au destinataire."
        ],
        105,
        258,
        { align: "center", lineHeightFactor: 1.6 }
      );

      pdf.setDrawColor(220, 228, 239);
      pdf.line(20, 278, 190, 278);

      pdf.setFontSize(10);
      pdf.setTextColor(25, 72, 198);

      pdf.text("SIRAJ ORIENT", 105, 285, {
        align: "center"
      });

      const reference = (
        pass.tracking_number ||
        pass.order_number ||
        "retrait"
      ).replace(/[^a-zA-Z0-9-]/g, "");

      const filename = `Siraj-Orient-${reference}.pdf`;

      if (share) {
        const file = new File(
          [pdf.output("blob")],
          filename,
          { type: "application/pdf" }
        );

        if (
          typeof navigator.share === "function" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] })
        ) {
          try {
            await navigator.share({
              title: "Bon de retrait - Siraj Orient",
              files: [file]
            });

            return;

          } catch (error) {
            if (
              error instanceof DOMException &&
              error.name === "AbortError"
            ) {
              return;
            }
          }
        }

        pdf.save(filename);

        setNotice(
          "PDF telecharge. Vous pouvez maintenant l'envoyer sur WhatsApp."
        );

        return;
      }

      pdf.save(filename);

    } catch {
      setError("Impossible de telecharger le PDF.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="button"
        onClick={() => void downloadPdf()}
        disabled={busy}
        aria-busy={busy}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 9,
          margin: "8px auto"
        }}
      >
        {busy
          ? <LoaderCircle size={18} />
          : <Download size={18} />}

        {busy
          ? "Preparation du PDF..."
          : "Telecharger le bon en PDF"}
      </button>

      <button
        type="button"
        onClick={() => void downloadPdf(true)}
        disabled={busy}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 9,
          padding: "14px 20px",
          border: "1px solid #1948c6",
          borderRadius: 8,
          background: "white",
          color: "#1948c6",
          cursor: busy ? "wait" : "pointer",
          fontWeight: 600,
          margin: "8px auto"
        }}
      >
        <Share2 size={18} />
        Partager le bon de retrait
      </button>

      {notice && (
        <p role="status" style={{color: "#15803d", fontSize: 13}}>
          {notice}
        </p>
      )}

      {error && (
        <p role="alert" style={{color: "#b91c1c"}}>
          {error}
        </p>
      )}
    </>
  );
}