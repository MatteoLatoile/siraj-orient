import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Retrait de colis - Siraj Orient",
  robots: {
    index: false,
    follow: false
  },
  referrer: "no-referrer"
};

export default function PickupLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return children;
}