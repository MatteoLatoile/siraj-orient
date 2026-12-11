"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useCart } from "@/store/cart";

const subscribe = () => () => {};

export default function CartButton() {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const items = useCart(state => state.items);

  return (
    <Link href="/panier" className="header-cart" aria-label="Mon panier">
      <ShoppingCart size={23} strokeWidth={1.8} />

      {mounted && items.length > 0 && (
        <span className="cart-counter">{items.length}</span>
      )}
    </Link>
  );
}
