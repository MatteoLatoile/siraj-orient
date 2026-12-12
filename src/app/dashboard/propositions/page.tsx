"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Check, X, Plane, LoaderCircle, Phone } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { type Offer, type Airport, labels, flightDate } from '@/app/proposer/offers';
import styles from '@/app/proposer/offers.module.css';
import admin from './propositions.module.css';

export default function PropositionsPage() {
  const [offers,setOffers]=useState<Offer[]>([]);
  const [airports,setAirports]=useState<Airport[]>([]);
  const [filter,setFilter]=useState('pending');
  const [search,setSearch]=useState('');
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const lock=useRef(false);
  async function load() {
    setLoading(true); setError('');
    try {
      const s=createClient();
      const [o,a]=await Promise.all([s.from('baggage_offers').select('*').order('created_at',{ascending:false}),s.from('airports').select('code,city,country,timezone')]);
      if(o.error||a.error) throw new Error('Impossible de charger les propositions.');
      setOffers(o.data||[]); setAirports(a.data||[]);
    }catch(e){setError(e instanceof Error?e.message:'Une erreur est survenue.');}
    finally{setLoading(false);}
  }
  useEffect(()=>{const timer=window.setTimeout(()=>void load(),0);return()=>window.clearTimeout(timer);},[]);
  async function review(id:string,status:'accepted'|'rejected'){
    if(lock.current)return;
    if(!window.confirm(status==='accepted'?'Accepter cette proposition après vérification du voyageur et du vol ?':'Refuser cette proposition ?'))return;
    lock.current=true;setBusy(id);setError('');setNotice('');
    try{
      const {error}=await createClient().rpc('review_baggage_offer',{p_id:id,p_status:status});
      if(error)throw error;
      setOffers(rows=>rows.map(o=>o.id===id?{...o,status}:o));
      setNotice(status==='accepted'?'Proposition acceptée. Contactez le voyageur et créez le vol après accord.':'Proposition refusée.');
      setFilter(status);
    }catch{setError('Impossible de traiter la proposition. Actualisez la liste.');}
    finally{lock.current=false;setBusy('');}
  }
  const visible=offers.filter(o=>(filter==='all'||o.status===filter)&&[o.full_name,o.flight_number,o.airline,o.departure_airport,o.arrival_airport,o.phone].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
  return <>
    <div className="dash-heading"><div><h1>Propositions de bagages</h1><p>Examinez les offres de capacité envoyées par les voyageurs.</p></div><button className="dash-secondary" disabled={loading||!!busy} onClick={()=>void load()}><RefreshCw size={17}/> Actualiser</button></div>
    <div className="dash-stats">{[['En attente',offers.filter(o=>o.status==='pending').length],['Acceptées',offers.filter(o=>o.status==='accepted').length],['Kilos proposés',offers.filter(o=>o.status==='pending').reduce((s,o)=>s+o.capacity_kg,0)+' kg']].map(([label,value])=><article className="dash-stat" key={label}><div className="dash-stat-top">{label}</div><strong>{loading?'—':value}</strong></article>)}</div>
    {error&&<p className={styles.error} role="alert">{error}</p>}{notice&&<p className={styles.success} role="status">{notice}</p>}
    <section className="dash-panel">
      <div className={admin.filters}><label>Statut<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Toutes</option>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Rechercher<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Voyageur, vol, destination…"/></label></div>
      {loading?<p><LoaderCircle className={styles.spin}/> Chargement…</p>:visible.length===0?<p>Aucune proposition pour ces critères.</p>:<div className={admin.list}>{visible.map(o=><article className={admin.card} key={o.id}>
        <div className={admin.top}><div><span className={admin.route}><Plane size={18}/>{o.departure_airport} → {o.arrival_airport}</span><p>{o.airline} · {o.flight_number}</p></div><span className={`${styles.badge} ${styles[o.status]}`}>{labels[o.status]}</span></div>
        <div className={admin.details}><div><small>Voyageur</small><strong>{o.full_name}</strong><a href={`tel:${o.phone.replace(/[^+\d]/g,'')}`}><Phone size={14}/> {o.phone}</a></div><div><small>Départ (heure locale)</small><strong>{flightDate(o.departure_at,o.departure_airport,airports)}</strong></div><div><small>Arrivée (heure locale)</small><strong>{flightDate(o.arrival_at,o.arrival_airport,airports)}</strong></div><div><small>Capacité proposée</small><strong className={admin.weight}>{o.capacity_kg} kg</strong></div></div>
        {o.notes&&<p className={admin.notes}>{o.notes}</p>}
        {o.status==='pending'&&<div className={admin.actions}><button className="dash-primary" disabled={!!busy} onClick={()=>review(o.id,'accepted')}><Check size={17}/> Accepter</button><button className="dash-secondary" disabled={!!busy} onClick={()=>review(o.id,'rejected')}><X size={17}/> Refuser</button>{busy===o.id&&<LoaderCircle className={styles.spin}/>}</div>}
        {o.status==='accepted'&&<div className={admin.actions}><Link href="/dashboard/vols" className="dash-secondary">Gérer les vols <Plane size={16}/></Link></div>}
      </article>)}</div>}
    </section>
  </>;
}
