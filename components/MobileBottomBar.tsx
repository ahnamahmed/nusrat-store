"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, MessageCircle, Phone, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

const WHATSAPP_URL =
    "https://wa.me/8801869493334?text=%E0%A6%86%E0%A6%B8%E0%A6%B8%E0%A6%BE%E0%A6%B2%E0%A6%BE%E0%A6%AE%E0%A7%81%20%E0%A6%86%E0%A6%B2%E0%A6%BE%E0%A6%87%E0%A6%95%E0%A7%81%E0%A6%AE%2C%20%E0%A6%86%E0%A6%AE%E0%A6%BF%20Nusrat%20%E0%A6%B8%E0%A6%AE%E0%A7%8D%E0%A6%AA%E0%A6%B0%E0%A7%8D%E0%A6%95%E0%A7%87%20%E0%A6%9C%E0%A6%BE%E0%A6%A8%E0%A6%A4%E0%A7%87%20%E0%A6%9A%E0%A6%BE%E0%A6%87%E0%A5%A4";

export function MobileBottomBar() {
    const pathname = usePathname();
    const { totalItems, openDrawer } = useCart();

    const isHome = pathname === "/";
    const isCategory = pathname?.startsWith("/shop");

    return (
        <nav
            aria-label="Mobile Bottom Navigation"
            className="fixed inset-x-0 -bottom-px z-40 w-full rounded-t-2xl rounded-b-none border-t border-[#C59B27]/35 bg-[#111111]/95 pb-[calc(env(safe-area-inset-bottom)+1px)] shadow-[0_-8px_24px_rgba(0,0,0,0.22)] backdrop-blur-md md:hidden"
        >
            {/* 5-Column Navigation */}
            <div className="grid h-16 grid-cols-5 items-center">
                {/* 1. Home */}
                <Link
                    href="/"
                    className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                        isHome ? "text-[#D4AF37]" : "text-gray-300 hover:text-white"
                    }`}
                >
                    {isHome && (
                        <span
                            aria-hidden="true"
                            className="absolute top-0 h-0.5 w-6 rounded-full bg-[#D4AF37]"
                        />
                    )}
                    <Home className="h-5 w-5" strokeWidth={1.6} />
                    <span className="text-[11px] font-medium">Home</span>
                </Link>

                {/* 2. Category */}
                <Link
                    href="/shop/all"
                    className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                        isCategory ? "text-[#D4AF37]" : "text-gray-300 hover:text-white"
                    }`}
                >
                    {isCategory && (
                        <span
                            aria-hidden="true"
                            className="absolute top-0 h-0.5 w-6 rounded-full bg-[#D4AF37]"
                        />
                    )}
                    <LayoutGrid className="h-5 w-5" strokeWidth={1.6} />
                    <span className="text-[11px] font-medium">Category</span>
                </Link>

                {/* 3. Cart (Elevated Center Medallion) */}
                <button
                    type="button"
                    onClick={openDrawer}
                    aria-label="Open Cart"
                    className="flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 pb-1"
                >
                    <div className="relative -mt-6 mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#E2C044] to-[#B8860B] text-[#111111] shadow-[0_6px_18px_rgba(212,175,55,0.45)] ring-4 ring-[#111111] transition active:scale-95">
                        <ShoppingBag className="h-5 w-5" strokeWidth={1.85} />
                        {totalItems > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#111111] px-1 text-[10px] font-bold text-white ring-2 ring-[#E2C044]">
                                {totalItems}
                            </span>
                        )}
                    </div>
                    <span className="text-[11px] font-medium text-gray-300">Cart</span>
                </button>

                {/* 4. WhatsApp */}
                <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-full flex-col items-center justify-center gap-0.5 text-gray-300 transition-colors hover:text-white"
                >
                    <div className="relative">
                        <MessageCircle className="h-5 w-5" strokeWidth={1.6} />
                        <span
                            aria-hidden="true"
                            className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 animate-pulse"
                        />
                    </div>
                    <span className="text-[11px] font-medium">WhatsApp</span>
                </a>

                {/* 5. Call */}
                <a
                    href="tel:+8801869493334"
                    className="flex h-full flex-col items-center justify-center gap-0.5 text-gray-300 transition-colors hover:text-white"
                >
                    <Phone className="h-5 w-5" strokeWidth={1.6} />
                    <span className="text-[11px] font-medium">Call</span>
                </a>
            </div>
        </nav>
    );
}
