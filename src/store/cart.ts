"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Flight = {
  id?: string | number;
  city: string;
  code: string;
  date: string;
  price: number;
  weight: number;
  departure?: string;
  arrival?: string;
  airline?: string;
  flightNumber?: string;
  originCode?: string;
  originCity?: string;
};

export type FlightPackage = {
  id: string;
  name: string;
  weight_kg: number;
  price_cents: number;
};

export type CartItem = {
  key: string;
  flight: Flight;
  quantity: number;
  package?: FlightPackage;
};

export function itemTotalCents(item: CartItem) {
  return item.package
    ? item.package.price_cents * (item.quantity / item.package.weight_kg)
    : Math.round(item.flight.price * 100) * item.quantity;
}

export function usedWeight(items: CartItem[], flight: Flight) {
  return items
    .filter(i => i.flight.id === flight.id)
    .reduce((sum, i) => sum + i.quantity, 0);
}

type CartStore = {
  items: CartItem[];
  addFlight: (flight: Flight, quantity: number) => boolean;
  addPackage: (flight: Flight, offer: FlightPackage) => boolean;
  updateQuantity: (key: string, quantity: number) => void;
  removeFlight: (key: string) => void;
  clearCart: () => void;
};

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addFlight: (flight, quantity) => {
        const amount = Math.floor(quantity);

        if (!flight.id || !Number.isSafeInteger(amount) || amount < 1 ||
            flight.price <= 0) return false;

        const items = get().items;

        if (usedWeight(items, flight) + amount > flight.weight) {
          return false;
        }

        const key = `${flight.id}:kg`;
        const existing = items.find(i => i.key === key);

        set({
          items: existing
            ? items.map(i => i.key === key
                ? {...i, flight, quantity: i.quantity + amount}
                : i)
            : [...items, {key, flight, quantity: amount}]
        });

        return true;
      },

      addPackage: (flight, offer) => {
        const items = get().items;

        if (!flight.id || offer.weight_kg < 1 ||
            offer.price_cents < 1 ||
            usedWeight(items, flight) + offer.weight_kg > flight.weight) {
          return false;
        }

        const key = `${flight.id}:package:${offer.id}`;
        const existing = items.find(i => i.key === key);

        set({
          items: existing
            ? items.map(i => i.key === key
                ? {...i, flight, package: offer,
                    quantity: i.quantity + offer.weight_kg}
                : i)
            : [...items, {
                key,
                flight,
                package: offer,
                quantity: offer.weight_kg
              }]
        });

        return true;
      },

      updateQuantity: (key, quantity) => set(state => {
        const item = state.items.find(i => i.key === key);
        if (!item) return state;

        const step = item.package?.weight_kg || 1;
        const otherWeight = usedWeight(state.items, item.flight) - item.quantity;
        const max = Math.floor((item.flight.weight - otherWeight) / step) * step;
        const next = Math.max(step, Math.floor(quantity / step) * step);

        if (next > max) return state;

        return {
          items: state.items.map(i =>
            i.key === key ? {...i, quantity: next} : i
          )
        };
      }),

      removeFlight: key => set(state => ({
        items: state.items.filter(i => i.key !== key)
      })),

      clearCart: () => set({items: []})
    }),
    {
      name: "siraj-orient-cart-v2"
    }
  )
);
