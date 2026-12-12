export type Airport = { code: string; city: string; country: string; timezone: string };
export type Offer = {
  id: string; customer_id: string; full_name: string; phone: string;
  airline: string; flight_number: string; departure_airport: string; arrival_airport: string;
  departure_at: string; arrival_at: string; capacity_kg: number; notes: string;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn'; created_at: string;
};
export const labels = { pending: 'En attente', accepted: 'Acceptée', rejected: 'Refusée', withdrawn: 'Retirée' };
export function flightDate(value: string, code: string, airports: Airport[]) {
  return new Intl.DateTimeFormat('fr-FR', {dateStyle: 'medium', timeStyle: 'short', timeZone: airports.find(a => a.code === code)?.timezone || 'UTC'}).format(new Date(value));
}
