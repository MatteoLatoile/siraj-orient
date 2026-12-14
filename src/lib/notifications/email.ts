import "server-only";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { OFFICIAL_ORIGIN } from "@/lib/app-origin";
import { createAdminClient } from "@/lib/supabase/admin";

type EmailJob = { id: string; kind: string; recipient: string; payload: Record<string,unknown>; attempts: number; claim_token: string };
const BASE = OFFICIAL_ORIGIN;
const FROM = "Siraj Orient <notifications@siraj-orient.com>";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const labels: Record<string,string> = {
  received:"Colis réceptionné",in_transit:"En transit",landed:"Arrivé à destination",
  ready_for_pickup:"Disponible au retrait",delivered:"Colis remis au destinataire",cancelled:"Envoi annulé"
};
function message(job:EmailJob) {
  const p=job.payload;
  let subject="", title="", lines:string[]=[], path="/mon-compte", cta="Consulter mon compte";
  const ref=String(p.order_number||"");
  switch(job.kind){
    case "welcome":
      subject="Bienvenue chez Siraj Orient"; title="Bienvenue !";
      lines=["Votre compte est prêt. Réservez des kilos pour vos prochains envois ou proposez votre capacité disponible."];
      path="/departures";cta="Voir les prochains départs";break;
    case "payment":
      subject="Paiement confirmé – "+ref;title="Votre paiement est confirmé";
      lines=["Nous avons bien reçu votre paiement.", "Commande : "+ref,"Montant : "+new Intl.NumberFormat("fr-FR",{style:"currency",currency:String(p.currency||"EUR").toUpperCase()}).format(Number(p.total_cents)/100),"Retrouvez votre reçu de paiement et votre bon de retrait avec QR code dans votre espace personnel. Conservez le QR code confidentiel jusqu’à la remise."];
      lines.push(...(Array.isArray(p.tracking_numbers)?p.tracking_numbers.map(n=>"Numéro de suivi : "+String(n)):[]));
      cta="Consulter ma commande";break;
    case "delay": title="Retard signalé";subject=title+" – "+ref;lines=["Commande : "+ref,"Vol : "+String(p.flight_number),"Les horaires peuvent évoluer."];path="/tracking";cta="Suivre mon colis";break;
    case "refund": title="Remboursement enregistré";subject=title+" – "+ref;lines=["Commande : "+ref,"Votre remboursement a été enregistré. Le délai bancaire peut varier."];break;
    case "abandoned": title="Votre réservation vous attend";subject=title;lines=["Commande : "+ref,"Si vous souhaitez poursuivre, vérifiez la disponibilité dans votre compte."];break;
    case "admin_sale": title="Nouvelle vente";subject=title+" – "+ref;lines=["Commande : "+ref,"Montant : "+String(Number(p.total_cents)/100)+" "+String(p.currency)];path="/dashboard/commandes";cta="Voir les commandes";break;
    case "admin_offer": title="Nouvelle proposition";subject=title;lines=["Vol : "+String(p.flight_number),String(p.departure_airport)+" → "+String(p.arrival_airport),String(p.capacity_kg)+" kg"];path="/dashboard/propositions";cta="Voir les propositions";break;
    case "test": title="Test Siraj Orient";subject=title;lines=["Votre système d’envoi est opérationnel."];break;
    case "shipment":
      title=labels[String(p.status)]||"Mise à jour de votre envoi";subject=title+" – "+ref;
      lines=["Commande : "+ref,"Numéro de suivi : "+String(p.tracking_number||""),"Statut : "+title];
      path="/tracking";cta="Suivre mon envoi";
      if(p.status==="ready_for_pickup"){path="/mon-compte/retrait";cta="Afficher mon bon de retrait";lines.push("Présentez le bon de retrait au moment de récupérer le colis.");}
      break;
    case "offer":
      title=p.status==="accepted"?"Proposition acceptée":"Proposition refusée";subject=title+" – "+String(p.flight_number||"");
      lines=["Vol : "+String(p.flight_number||""),"Trajet : "+String(p.departure_airport)+" → "+String(p.arrival_airport),"Capacité : "+String(p.capacity_kg)+" kg",p.status==="accepted"?"Notre équipe vous contactera pour convenir des modalités. Aucun vol n’est automatiquement publié.":"Vous pouvez retrouver cette décision dans vos propositions."];
      path="/proposer";cta="Mes propositions";break;
    case "departure":case "arrival":
      title=job.kind==="departure"?"Rappel : votre départ approche":"Rappel : arrivée prévue prochainement";subject=title+" – "+ref;
      lines=["Commande : "+ref,"Vol : "+String(p.flight_number||""),"Trajet : "+String(p.departure_airport)+" → "+String(p.arrival_airport),"Consultez les horaires locaux et les dernières informations de votre envoi. Les horaires sont prévisionnels et peuvent évoluer."];
      path="/tracking";cta="Consulter le suivi";break;
    default:throw Error("Unknown event type");
  }
  const link=BASE+path;
  const html='<div style="background:#f2f5fb;padding:28px 12px;font-family:Arial,sans-serif;color:#10243e"><div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e1e7ef;border-radius:12px;overflow:hidden"><div style="background:#1746c7;color:white;padding:22px 28px;font-size:19px;font-weight:700"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-right:12px"><img src="'+BASE+'/email-brand.png" width="48" height="48" alt="" style="display:block;border:0;border-radius:8px" /></td><td style="color:#ffffff;font-size:19px;font-weight:700">SIRAJ ORIENT</td></tr></table></div><div style="padding:28px"><h1 style="font-size:24px;margin:0 0 18px">'+esc(title)+'</h1>'+lines.map(l=>'<p style="line-height:1.65;margin:0 0 13px">'+esc(l)+'</p>').join("")+'<a href="'+link+'" style="display:inline-block;background:#1746c7;color:white;padding:13px 21px;border-radius:7px;text-decoration:none;font-weight:700;margin-top:15px">'+esc(cta)+'</a></div><div style="background:#f4f6fa;color:#65758a;padding:18px 28px;font-size:12px">Ce message automatique concerne votre compte ou votre envoi Siraj Orient. Retrouvez vos informations sur notre site.</div></div></div>';
  return {subject,html,text:[title,...lines,cta+": "+link].join("\n\n")};
}
export async function processEmailQueue(withReminders=false) {
  const key=process.env.RESEND_API_KEY;
  if(!key)return {skipped:true,sent:0,errors:0};
  const db=createAdminClient();
  if(withReminders){
    const {error: abandonedError}=await db.rpc("siraj_v19_abandoned");
    if(abandonedError) throw Error("Abandoned queue unavailable");
    const {error}=await db.rpc("enqueue_siraj_reminders");
    if(error) throw Error("Reminder queue unavailable");
  }
  const {data,error}=await db.rpc("claim_siraj_emails",{p_limit:5});
  if(error) throw Error("Email queue unavailable");
  let sent=0, errors=0, skipped=0;
  for(const job of (data||[]) as EmailJob[]){
    try{
      if (job.kind === "departure" || job.kind === "arrival") {
        const date = job.kind === "departure" ? job.payload.departure_at : job.payload.arrival_at;
        if (!(Date.parse(String(date)) > Date.now())) {
          const { error: e } = await db.from("email_outbox").update({status:"failed",last_error:"Reminder no longer relevant",claim_token:null,locked_until:null}).eq("id",job.id).eq("claim_token",job.claim_token);
          if(e) throw Error("Unable to discard outdated reminder");
          skipped++;
          continue;
        }
      }
      // Restrict bursts. Resend deduplicates retries by job ID.
      await new Promise(resolve => setTimeout(resolve, 650));
      if(job.kind==="abandoned") {
        const {data:o,error:e}=await db.from("orders").select("status,expires_at,payments(status)").eq("id",String(job.payload.order_id)).single();
        if(e) throw e;
        if(o.status!=="pending" || Date.parse(o.expires_at)<=Date.now() || (o.payments||[]).some((p:{status:string})=>["processing","succeeded"].includes(p.status))) {
          await db.from("email_outbox").update({status:"failed",last_error:"Reminder no longer relevant",claim_token:null,locked_until:null}).eq("id",job.id).eq("claim_token",job.claim_token); skipped++;continue;
        }
      }
      const attachments:{filename:string;content:string}[]=[];
      if(job.kind==="payment") {
        const {data:o,error:e}=await db.from("orders").select("id,status,order_number,total_cents,currency").eq("order_number",String(job.payload.order_number)).eq("sender_email",job.recipient).single();
        if(e||!o) throw Error("Order unavailable");
        if(!["paid","confirmed","in_transit","completed"].includes(o.status)) throw Error("Order not eligible");
        const {data:passes,error:pe}=await db.rpc("siraj_email_passes",{p_order:o.id});
        if(pe||!Array.isArray(passes)||!passes.length||passes.some(p=>!p.pickup_token)) throw Error("Pickup passes unavailable");
        job.payload.tracking_numbers=passes.map(p=>p.tracking_number);
        const receipt=new jsPDF();receipt.setFontSize(22);receipt.text("SirajOrient - Recu de paiement",15,25);receipt.setFontSize(12);receipt.text(["Commande : "+o.order_number,"Montant paye : "+(o.total_cents/100).toFixed(2)+" "+o.currency,"Ce document est un recu, non une facture fiscale."],15,45);
        attachments.push({filename:"recu.pdf",content:Buffer.from(receipt.output("arraybuffer")).toString("base64")});
        const pdf=new jsPDF();
        for(let i=0;i<passes.length;i++){const p=passes[i];if(i)pdf.addPage();pdf.setFontSize(22);pdf.text("SirajOrient - Bon de retrait",15,25);pdf.setFontSize(12);pdf.text(["Commande : "+o.order_number,"Suivi : "+p.tracking_number,"A presenter uniquement au moment du retrait."],15,45);const qr=await QRCode.toDataURL(BASE+"/retrait#token="+encodeURIComponent(p.pickup_token),{width:600,margin:4});pdf.addImage(qr,"PNG",45,75,120,120);}
        attachments.push({filename:"bon-de-retrait.pdf",content:Buffer.from(pdf.output("arraybuffer")).toString("base64")});
      }
      const body=message(job);
      const recipient=job.kind.startsWith("admin_")||job.kind==="test" ? (process.env.SIRAJ_ADMIN_EMAIL||"matteo.padalinoba@gmail.com") : job.recipient;
      const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"siraj/"+job.id},body:JSON.stringify({from:FROM,to:[recipient],attachments,reply_to:"support@siraj-orient.com",...body}),signal:AbortSignal.timeout(8000)});
      if(!r.ok)throw Error("Resend HTTP "+r.status);
      const result=await r.json() as {id?:string};
      if(!result.id)throw Error("Missing provider ID");
      const {error:e}=await db.from("email_outbox").update({status:"sent",sent_at:new Date().toISOString(),provider_id:result.id,claim_token:null,locked_until:null,last_error:null}).eq("id",job.id).eq("claim_token",job.claim_token);
      if(e)throw Error("Unable to record delivery");
      sent++;
    }catch(e){
      errors++;
      // Never log an address, body, key or response payload.
      const reason=e instanceof Error&&/^Resend HTTP \d+$/.test(e.message)?e.message:"Delivery attempt failed";
      const retry=Date.now()+Math.min(60,2**job.attempts)*60_000;
      await db.from("email_outbox").update({status:job.attempts>=5?"failed":"pending",available_at:new Date(retry).toISOString(),last_error:reason,claim_token:null,locked_until:null}).eq("id",job.id).eq("claim_token",job.claim_token);
    }
  }
  return {sent,errors,skipped};
}
export async function flushEmailQueue(withReminders=false){
  try{return await processEmailQueue(withReminders);}
  catch{console.error("Siraj Orient email queue temporarily unavailable");return {sent:0,errors:1};}
}
