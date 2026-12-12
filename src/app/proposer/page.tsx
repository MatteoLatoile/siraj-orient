"use client";
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Plane, BriefcaseBusiness, Handshake, LoaderCircle, CalendarDays } from 'lucide-react';
import { Temporal } from '@js-temporal/polyfill';
import { createClient } from '@/lib/supabase/client';
import { type Airport, type Offer, labels, flightDate } from './offers';
import styles from './offers.module.css';

export default function ProposerPage() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [userId, setUserId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [origin, setOrigin] = useState('MED');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const s = createClient();
        const {data: {user}} = await s.auth.getUser();
        if (!active) return;
        if (!user) return;
        setUserId(user.id);
        const [a, p, o] = await Promise.all([
          s.from('airports').select('code,city,country,timezone').order('country'),
          s.from('profiles').select('full_name,phone').eq('id',user.id).maybeSingle(),
          s.from('baggage_offers').select('*').eq('customer_id',user.id).order('created_at',{ascending:false})
        ]);
        if (!active) return;
        if (a.error || o.error) throw new Error('Impossible de charger vos propositions. Réessayez dans un instant.');
        setAirports(a.data || []); setOffers(o.data || []);
        setName(p.data?.full_name || ''); setPhone(p.data?.phone || '');
      } catch (e) { if (active) setError(e instanceof Error ? e.message : 'Une erreur est survenue.'); }
      finally { if (active) setLoading(false); }
    }
    void load(); return () => { active = false; };
  }, []);
  function instant(value: string, code: string) {
    const zone = airports.find(a => a.code === code)?.timezone;
    if (!zone) throw new Error('Sélectionnez un aéroport valide.');
    try { return Temporal.PlainDateTime.from(value).toZonedDateTime(zone,{disambiguation:'reject'}).toInstant().toString(); }
    catch { throw new Error('Vérifiez la date et l’heure locale du vol.'); }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current || !userId) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    const get = (key: string) => String(f.get(key) || '').trim();
    lock.current = true; setSaving(true); setError(''); setSuccess('');
    try {
      const departure = instant(get('departure'),origin), arrival = instant(get('arrival'),destination);
      if (origin === destination || Date.parse(departure) <= Date.now() || Date.parse(arrival) <= Date.parse(departure)) throw new Error('Vérifiez les aéroports et les horaires du vol.');
      const kg = Number(get('capacity'));
      if (!Number.isInteger(kg) || kg < 1 || kg > 500 || !f.has('declaration')) throw new Error('Vérifiez le poids et acceptez la déclaration.');
      const {data,error} = await createClient().from('baggage_offers').insert({full_name:name.trim(),phone:phone.trim(),airline:get('airline'),flight_number:get('flight_number').toUpperCase(),departure_airport:origin,arrival_airport:destination,departure_at:departure,arrival_at:arrival,capacity_kg:kg,notes:get('notes')}).select().single();
      if (error || !data) throw new Error('Impossible d’enregistrer votre proposition. Vérifiez les informations et réessayez.');
      setOffers(current => [data,...current]); form.reset(); setDestination(''); setOrigin('MED'); setSuccess('Votre proposition a bien été envoyée. Retrouvez son statut ci-dessous.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Une erreur est survenue.'); }
    finally { setSaving(false); lock.current = false; }
  }
  async function withdraw(id: string) {
    if (lock.current) return;
    lock.current=true; setSaving(true); setError(''); setSuccess('');
    try { const {error} = await createClient().rpc('withdraw_baggage_offer',{p_id:id}); if (error) throw error; setOffers(rows=>rows.map(row=>row.id===id?{...row,status:'withdrawn'}:row)); setSuccess('Proposition retirée.'); }
    catch { setError('Cette proposition ne peut pas être retirée. Actualisez la page.'); }
    finally { lock.current=false; setSaving(false); }
  }
  const airportOptions=airports.map(a=><option key={a.code} value={a.code}>{a.city} ({a.code}) · {a.country}</option>);
  return <main>
    <section className="page-banner"><div className="container"><h1>Proposer mes kilos</h1><p>Vous voyagez bientôt ? Proposez la place disponible dans vos bagages à Siraj Orient.</p></div></section>
    <div className={`container ${styles.wrap}`}>
      <div className={styles.steps}>
        <article><Plane/><div><strong>1. Votre vol</strong><p>Indiquez votre trajet et vos horaires.</p></div></article>
        <article><BriefcaseBusiness/><div><strong>2. Votre capacité</strong><p>Proposez vos kilos réellement disponibles.</p></div></article>
        <article><Handshake/><div><strong>3. Validation</strong><p>Notre équipe vous contacte pour convenir des modalités.</p></div></article>
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {success && <p role="status" className={styles.success}><CheckCircle2 size={20}/>{success}</p>}
      {loading ? <div className={styles.panel}><LoaderCircle className={styles.spin}/> Chargement…</div> : !userId ? <section className={styles.panel}><h2>Connectez-vous pour proposer vos kilos</h2><p>Un compte est nécessaire pour retrouver et suivre vos propositions.</p><Link className="button" href="/connexion">Se connecter <ArrowRight size={17}/></Link> <Link className={styles.link} href="/inscription">Créer un compte</Link></section> : <>
      <form className={`reservation-form ${styles.panel}`} onSubmit={submit}>
        <h2>Votre proposition</h2><p>Les horaires correspondent aux heures locales de chaque aéroport.</p>
        <div className={styles.fields}>
          <label>Nom complet<input required value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={120} autoComplete="name"/></label>
          <label>Téléphone / WhatsApp<input required value={phone} onChange={e=>setPhone(e.target.value)} type="tel" minLength={6} maxLength={40} autoComplete="tel"/></label>
          <label>Compagnie aérienne<input name="airline" required minLength={2} maxLength={100} placeholder="Saudia, Transavia…"/></label>
          <label>Numéro de vol<input name="flight_number" required minLength={2} maxLength={30} placeholder="SV123"/></label>
          <label>Aéroport de départ<select required value={origin} onChange={e=>setOrigin(e.target.value)}><option value="">Sélectionner</option>{airportOptions}</select></label>
          <label>Aéroport d’arrivée<select required value={destination} onChange={e=>setDestination(e.target.value)}><option value="">Sélectionner</option>{airportOptions}</select></label>
          <label>Date et heure de départ<input name="departure" required type="datetime-local"/></label>
          <label>Date et heure d’arrivée<input name="arrival" required type="datetime-local"/></label>
          <label>Kilos disponibles<input name="capacity" type="number" required min={1} max={500} step={1} placeholder="23"/></label>
          <label className={styles.wide}>Informations complémentaires (facultatif)<textarea name="notes" rows={3} maxLength={1000} placeholder="Nombre de bagages, conditions particulières…"/></label>
        </div>
        <label className={styles.check}><input type="checkbox" name="declaration" required/><span>Je confirme que cette capacité est disponible et que je vérifierai les règles de la compagnie aérienne et les restrictions applicables. J’accepte la <Link href="/politique-transport" target="_blank" rel="noopener noreferrer">politique de transport</Link>.</span></label>
        <button className="button" disabled={saving || !airports.length}>{saving?<LoaderCircle size={19} className={styles.spin}/>:<ArrowRight size={19}/>} Envoyer ma proposition</button>
        <p className={styles.note}>Une proposition ne publie pas automatiquement un vol et ne garantit aucune rémunération.</p>
      </form>
      <section className={styles.panel}><h2>Mes propositions</h2>{offers.length===0?<p>Vous n’avez encore envoyé aucune proposition.</p>:<div className={styles.list}>{offers.map(o=><article className={styles.offer} key={o.id}><div><strong>{o.departure_airport} → {o.arrival_airport}</strong><p>{o.airline} · {o.flight_number} · {o.capacity_kg} kg</p><small><CalendarDays size={14}/> {flightDate(o.departure_at,o.departure_airport,airports)}</small></div><div className={styles.offerActions}><span className={`${styles.badge} ${styles[o.status]}`}>{labels[o.status]}</span>{o.status==='pending'&&<button type="button" className={styles.link} disabled={saving} onClick={()=>withdraw(o.id)}>Retirer</button>}</div></article>)}</div>}</section>
      </>}
    </div>
  </main>;
}
