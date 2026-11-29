"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";

const FREE_DELIVERY_THRESHOLD = 3999;

export function CartDrawer() {
    const router = useRouter();
    const {
        items,
        totalItems,
        subtotal,
        updateQty,
        removeItem,
        isDrawerOpen,
        closeDrawer,
    } = useCart();

    const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
    const progressPercent = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

    const handleProceedToCheckout = () => {
        closeDrawer();
        router.push("/checkout?mode=cart");
    };

    const handleContinueShopping = () => {
        closeDrawer();
        router.push("/shop/all");
    };

    return (
        <div
            aria-hidden={!isDrawerOpen}
            className={`fixed inset-0 z-50 flex justify-end transition-visibility duration-300 ${
                isDrawerOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
            }`}
        >
            {/* Backdrop */}
            <div
                onClick={closeDrawer}
                className={`fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-300 ${
                    isDrawerOpen ? "opacity-100" : "opacity-0"
                }`}
                aria-hidden="true"
            />

            {/* Slide-over Panel */}
            <aside
                aria-label="Shopping Bag"
                className={`relative z-10 flex h-full w-full max-w-md flex-col bg-white text-[#121212] shadow-2xl transition-transform duration-300 ease-out ${
                    isDrawerOpen ? "translate-x-0" : "translate-x-full"
                }`}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#ededed] px-5 py-4">
                    <div className="flex items-center gap-2">
                        <h2 className="font-serif-sc text-lg font-semibold uppercase tracking-wider text-[#121212]">
                            Your Bag
                        </h2>
                        <span className="rounded-full bg-[#C5A059]/15 px-2 py-0.5 text-[11px] font-bold text-[#C5A059]">
                            {totalItems}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={closeDrawer}
                        aria-label="Close Cart"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#8f8f8f] transition-colors hover:text-[#121212]"
                    >
                        ✕
                    </button>
                </div>

                {/* Free Delivery Progress Bar */}
                <div className="border-b border-[#ededed] bg-[#FAF8F5] px-5 py-3">
                    <p className="font-bengali text-xs font-medium text-[#2c2c2c]">
                        {remainingForFreeDelivery === 0 ? (
                            <span className="font-semibold text-[#C5A059]">
                                ✓ আপনি ফ্রি হোম ডেলিভারি আনলক করেছেন!
                            </span>
                        ) : (
                            <>
                                আরও{" "}
                                <span className="font-bold text-[#C5A059]">
                                    ৳{remainingForFreeDelivery.toLocaleString()}
                                </span>{" "}
                                যোগ করলে ফ্রি হোম ডেলিভারি!
                            </>
                        )}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE5DB]">
                        <div
                            className="h-full bg-[#C5A059] transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </div>

                {/* Items List */}
                <div className="flex-1 overflow-y-auto px-5 py-4">
                    {items.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                            <p className="font-serif-sc text-lg uppercase tracking-wider text-[#121212]">
                                Your bag is empty
                            </p>
                            <p className="mt-1 font-bengali text-xs text-[#777777]">
                                আপনার পছন্দের পাঞ্জাবি বা জুব্বা ব্যাগে যোগ করুন।
                            </p>
                            <button
                                type="button"
                                onClick={handleContinueShopping}
                                className="mt-5 cursor-pointer border border-[#121212] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#121212] transition-colors hover:bg-[#121212] hover:text-white"
                            >
                                CONTINUE SHOPPING
                            </button>
                        </div>
                    ) : (
                        <div className="divide-y divide-[#ededed]">
                            {items.map((item) => (
                                <div key={item.id} className="flex gap-4 py-4">
                                    <div className="h-24 w-20 shrink-0 overflow-hidden border border-[#ededed] bg-[#f5f5f5]">
                                        {item.image ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={item.image}
                                                alt={item.title}
                                                className="h-full w-full object-cover object-top"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-[10px] uppercase text-[#8f8f8f]">
                                                Nusrat
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-1 flex-col justify-between">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <p className="text-sm font-medium text-[#121212]">
                                                    {item.title}
                                                </p>
                                                <p className="mt-0.5 text-xs text-[#C5A059] font-medium">
                                                    Size: {item.size}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeItem(item.id)}
                                                aria-label={`Remove ${item.title}`}
                                                className="cursor-pointer text-xs text-[#8f8f8f] transition-colors hover:text-red-600"
                                            >
                                                Remove
                                            </button>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between">
                                            <div className="flex h-8 w-24 items-center justify-between border border-[#ededed] px-2">
                                                <button
                                                    type="button"
                                                    onClick={() => updateQty(item.id, item.qty - 1)}
                                                    className="cursor-pointer text-sm text-[#8f8f8f] hover:text-[#121212]"
                                                    aria-label="Decrease quantity"
                                                >
                                                    -
                                                </button>
                                                <span className="text-xs font-semibold text-[#121212]">
                                                    {item.qty}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateQty(item.id, item.qty + 1)}
                                                    className="cursor-pointer text-sm text-[#8f8f8f] hover:text-[#121212]"
                                                    aria-label="Increase quantity"
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <span className="text-sm font-semibold text-[#121212]">
                                                ৳{(item.price * item.qty).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                {items.length > 0 && (
                    <div className="border-t border-[#ededed] bg-white px-5 py-4 space-y-3">
                        <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-[#4b4b4b]">Subtotal</span>
                            <span className="text-base font-bold text-[#C5A059]">
                                ৳{subtotal.toLocaleString()}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handleProceedToCheckout}
                            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center bg-[#121212] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#C5A059] hover:text-black"
                        >
                            PROCEED TO CHECKOUT (COD)
                        </button>
                        <button
                            type="button"
                            onClick={closeDrawer}
                            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center border border-[#121212] bg-white px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#121212] transition-colors hover:bg-[#121212] hover:text-white"
                        >
                            CONTINUE SHOPPING
                        </button>
                    </div>
                )}
            </aside>
        </div>
    );
}
