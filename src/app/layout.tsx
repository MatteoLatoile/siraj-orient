import InitialLoader from "@/components/initial-loader";
import NextTopLoader from "nextjs-toploader";
import type { Metadata } from "next";
import { OFFICIAL_ORIGIN } from "@/lib/app-origin";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(OFFICIAL_ORIGIN),
  title: {
    default: "Siraj Orient — Transport international",
    template: "%s | Siraj Orient",
  },
  description: "Réservez vos kilos et suivez vos envois depuis Médine.",
  icons: { icon: "/logo.png" },
  // New routes are private by default until explicitly opted into indexing.
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <InitialLoader />
        <NextTopLoader
          color="#0088E8"
          height={3}
          showSpinner={false}
          speed={250}
          crawlSpeed={180}
          shadow={false}
        />
        <SiteHeader />
        <div className="site-content">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}

