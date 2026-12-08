"use client";
import { useEffect, useState } from "react";

export type CartLine = { key: string; itemId: number; optionIds: number[]; quantity: number };

export function addLine(cart: CartLine[], itemId: number, optionIds: number[]) {
  const key = `${itemId}:${[...optionIds].sort().join(",")}`;
  return cart.some((l) => l.key === key)
    ? cart.map((l) => (l.key === key ? { ...l, quantity: Math.min(20, l.quantity + 1) } : l))
    : [...cart, { key, itemId, optionIds, quantity: 1 }];
}

// the cart is kept in the browser so it survives a refresh or moving between pages
export function useCart() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("cart") ?? "[]");
      if (Array.isArray(saved)) setCart(saved);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem("cart", JSON.stringify(cart)); } catch {}
  }, [cart, ready]);
  return { cart, setCart, ready, count: cart.reduce((s, l) => s + l.quantity, 0) };
}
