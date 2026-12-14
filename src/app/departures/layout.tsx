import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/departures");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
