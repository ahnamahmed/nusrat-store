"use client";

import React, { createContext, useContext, useState, useSyncExternalStore } from "react";

export interface CartItem {
    id: string;
    slug: string;
    title: string;
    price: number;
    image: string;
    size: string;
    qty: number;
}

interface CartContextValue {
    items: CartItem[];
    totalItems: number;
    subtotal: number;
    addItem: (item: Omit<CartItem, "id">) => void;
    updateQty: (id: string, qty: number) => void;
    removeItem: (id: string) => void;
    clearCart: () => void;
    isDrawerOpen: boolean;
    openDrawer: () => void;
    closeDrawer: () => void;
}

const STORAGE_KEY = "nusrat_cart";
const CART_EVENT = "nusrat-cart-updated";
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;

function readCartSnapshot(): CartItem[] {
    if (typeof window === "undefined") return EMPTY_CART;
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === cachedRaw) return cachedItems;
        cachedRaw = raw;
        if (!raw) {
            cachedItems = EMPTY_CART;
            return cachedItems;
        }
        const parsed = JSON.parse(raw);
        cachedItems = Array.isArray(parsed) ? parsed : EMPTY_CART;
        return cachedItems;
    } catch {
        return EMPTY_CART;
    }
}

function writeCartSnapshot(nextItems: CartItem[]) {
    if (typeof window === "undefined") return;
    try {
        const raw = JSON.stringify(nextItems);
        cachedRaw = raw;
        cachedItems = nextItems;
        window.localStorage.setItem(STORAGE_KEY, raw);
        window.dispatchEvent(new Event(CART_EVENT));
    } catch (err) {
        console.warn("Failed to save cart to localStorage:", err);
    }
}

function subscribeToCart(callback: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    const handleStorage = (e: StorageEvent) => {
        if (!e.key || e.key === STORAGE_KEY) callback();
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(CART_EVENT, callback);
    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(CART_EVENT, callback);
    };
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
    const items = useSyncExternalStore(subscribeToCart, readCartSnapshot, () => EMPTY_CART);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    const addItem = (newItem: Omit<CartItem, "id">) => {
        const current = readCartSnapshot();
        const id = `${newItem.slug}-${newItem.size}`;
        const addQty = Math.max(1, newItem.qty || 1);

        const existingIndex = current.findIndex((item) => item.id === id);
        if (existingIndex >= 0) {
            const updated = [...current];
            updated[existingIndex] = {
                ...updated[existingIndex],
                qty: updated[existingIndex].qty + addQty,
            };
            writeCartSnapshot(updated);
        } else {
            writeCartSnapshot([...current, { ...newItem, id, qty: addQty }]);
        }
    };

    const updateQty = (id: string, qty: number) => {
        if (qty <= 0) {
            removeItem(id);
            return;
        }
        const current = readCartSnapshot();
        writeCartSnapshot(
            current.map((item) => (item.id === id ? { ...item, qty } : item))
        );
    };

    const removeItem = (id: string) => {
        const current = readCartSnapshot();
        writeCartSnapshot(current.filter((item) => item.id !== id));
    };

    const clearCart = () => {
        writeCartSnapshot([]);
    };

    const totalItems = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

    const value: CartContextValue = {
        items,
        totalItems,
        subtotal,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error("useCart must be used within a CartProvider");
    }
    return context;
}
