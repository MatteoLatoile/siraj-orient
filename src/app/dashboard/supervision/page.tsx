'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';

type Row = { order_number?: string; tracking_number?: string; flight_number?: string; id?: string; kind?: string; orders?: {order_number?: string} | {order_number?: string}[] };
type Report = { checkedAt: string; groups: {count: number | null; rows: Row[]; unavailable: boolean}[] };
const groups = [
 ['Réservations expirées','Capacité potentiellement immobilisée','commandes'],
 ['Paiements à vérifier','Paiements en traitement depuis plus d’une heure (âge de la création)','commandes'],
 ['Colis à déposer','Départ prévu dans les 24 heures ou dépassé','commandes'],
 ['Retraits à vérifier','Arrivée prévue dépassée de 48 heures','suivi'],
 ['Départs à confirmer','Horaire prévu dépassé, statut non confirmé','vols'],
 ['Arrivées à confirmer','Horaire prévu dépassé, statut en vol','vols'],
 ['E-mails en échec','Échecs enregistrés dans la file d’envoi',''],
];
export default function Supervision() {
 const [report,setReport] = useState<Report|null>(null);
 const [error,setError] = useState(false);
 const [revision,setRevision] = useState(0);
 const [mailBusy,setMailBusy]=useState(false);
 const [mailNotice,setMailNotice]=useState('');
 async function mailAction(action:string){setMailBusy(true);setMailNotice('');try{const r=await fetch('/api/admin/email-actions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});if(!r.ok)throw Error();setMailNotice('Action traitée. Vérifiez la boîte administrateur et les alertes.');setRevision(v=>v+1);}catch{setMailNotice('Action impossible. Vérifiez la configuration.');}finally{setMailBusy(false);}}

 useEffect(() => {
   let active = true; let busy = false;
   const controller = new AbortController();
   async function load() {
     if (busy || document.hidden) return;
     busy = true;
     try {
       const response = await fetch('/api/admin/supervision',{cache:'no-store',signal:controller.signal});
       if (!response.ok) throw new Error();
       const data: Report = await response.json();
       if (active) {setReport(data);setError(false);}
     } catch { if(active) setError(true); } finally {busy=false;}
   }
   void load(); const timer = window.setInterval(load,60000);
   document.addEventListener('visibilitychange',load);
   return () => {active=false;controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',load);};
 },[revision]);
 return <>
   <div className="dash-heading"><div><h1>Supervision</h1><p>Les opérations nécessitant votre attention.</p></div><button className="dash-secondary" onClick={()=>setRevision(v=>v+1)}><RefreshCw size={18}/> Actualiser</button></div>
   <section className="dash-panel" style={{padding:20,marginBottom:16}}><h2>E-mails</h2><button className="dash-secondary" disabled={mailBusy} onClick={()=>mailAction("test")}>Envoyer un test</button> <button className="dash-secondary" disabled={mailBusy} onClick={()=>mailAction("retry")}>Relancer les échecs récents</button><p role="status">{mailNotice}</p></section>
   {error && <p role="alert" className="auth-error">Actualisation impossible. Les derniers résultats peuvent être obsolètes.</p>}
   <p>{report ? 'Dernière vérification : '+new Date(report.checkedAt).toLocaleString('fr-FR',{timeZone:'Asia/Riyadh'})+' (Médine)' : 'Chargement des opérations…'}</p>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,300px),1fr))',gap:16,marginTop:20}}>
   {groups.map(([title,description,path],i)=>{const g=report?.groups[i];return <section className="dash-panel" key={title} style={{padding:20,borderTop:'3px solid '+(g?.count ? '#B45309':'#1746C7')}}><h2 style={{fontSize:18}}>{title}</h2><strong style={{fontSize:32}}>{g?.count ?? '—'}</strong><p>{description}</p>{g?.unavailable && <p role="alert">Données indisponibles</p>}{g?.rows.map((r,j)=><div key={j} style={{fontSize:12,overflowWrap:'anywhere',marginTop:8}}>{r.order_number || (Array.isArray(r.orders)?r.orders[0]?.order_number:r.orders?.order_number) || r.tracking_number || r.flight_number || [r.kind,r.id].filter(Boolean).join(' · ')}</div>)}{(g?.count??0)>10 && <p>10 références affichées.</p>}{path && <Link href={'/dashboard/'+path} style={{display:'inline-block',marginTop:16,color:'#1746C7'}}>Ouvrir la gestion →</Link>}</section>;})}
   </div><p style={{marginTop:20}}>Les alertes reposent sur les horaires et statuts enregistrés. Elles ne confirment pas un retard aérien réel et ne modifient aucune commande.</p>
 </>;
}
