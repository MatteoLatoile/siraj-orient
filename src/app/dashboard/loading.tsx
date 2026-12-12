import { LoaderCircle } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="dash-route-loading" role="status">
      <LoaderCircle size={25} className="dash-spin" aria-hidden="true"/>
      Chargement de l’espace administrateur…
    </div>
  );
}
