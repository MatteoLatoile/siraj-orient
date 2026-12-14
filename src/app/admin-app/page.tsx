import type { Metadata } from "next";
import AdminAppLogin from "./login";
import "./admin-app.css";

export const metadata: Metadata = { title: "Administration mobile", robots: { index: false, follow: false } };

export default function AdminAppPage() {
  return <AdminAppLogin/>;
}
