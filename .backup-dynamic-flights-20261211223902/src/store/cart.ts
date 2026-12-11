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
};

export type CartItem = {
  key: string;
  flight: Flight;
  quantity: number;
};

type CartStore = {
  items: CartItem[];
  addFlight: (flight: Flight, quantity: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeFlight: (key: string) => void;
  clearCart: () => void;
};

export const useCart = create<CartStore>()(
  persist(
    (set) => ({
      items: [],

      addFlight: (flight, quantity) =>
        set(state => {
          const key = String(flight.id ?? `${flight.code}-${flight.date}-${flight.departure ?? ""}`);
          const existing = state.items.find(item => item.key === key);
          const amount = Math.min(flight.weight, Math.max(1, Math.floor(quantity || 1)));

          if (flight.weight <= 0) return state;

          if (existing) {
            return {
              items: state.items.map(item =>
                item.key === key
                  ? {
                      ...item,
                      quantity: Math.min(
                        item.quantity + amount,
                        flight.weight
                      ),
                    }
                  : item
              ),
            };
          }

          return {
            items: [
              ...state.items,
              { key, flight, quantity: amount },
            ],
          };
        }),

      updateQuantity: (key, quantity) =>
        set(state => ({
          items: state.items.map(item =>
            item.key === key
              ? {
                  ...item,
                  quantity: Math.max(
                    1,
                    Math.min(
                      Math.floor(quantity || 1),
                      item.flight.weight
                    )
                  ),
                }
              : item
          ),
        })),

      removeFlight: key =>
        set(state => ({
          items: state.items.filter(item => item.key !== key),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "siraj-orient-cart-v1",
    }
  )
);
