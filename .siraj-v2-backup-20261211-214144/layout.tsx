import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Siraj Orient — L'Orient à votre portée",
  description: "Réservez vos kilos et suivez vos envois depuis Médine vers nos destinations internationales.",
  icons: { icon: "/logo.png" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
