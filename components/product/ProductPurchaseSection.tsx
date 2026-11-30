"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { fireAddToCart, fireInitiateCheckout } from "@/lib/metaPixel";
import { useCart } from "@/context/CartContext";
import { getSizeHelperText } from "@/lib/sizeHelper";

interface ProductPurchaseSectionProps {
    productSlug?: string;
    productName: string;
    productImage?: string;
    price: number;
    availableSizes?: (string | number)[];
}

export default function ProductPurchaseSection({
    productSlug,
    productName,
    productImage,
    price,
    availableSizes = [40, 42, 44, 46, 48],
}: ProductPurchaseSectionProps) {
    const router = useRouter();
    const { addItem, openDrawer } = useCart();
    const [selectedSize, setSelectedSize] = useState<string | number>(availableSizes[0] || 42);
    const [quantity, setQuantity] = useState(1);
    const [showStickyBar, setShowStickyBar] = useState(false);
    const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
    const orderButtonRef = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
        const target = orderButtonRef.current;
        if (!target || typeof IntersectionObserver === "undefined") return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                setShowStickyBar(!entry.isIntersecting);
            },
            { threshold: 0 }
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, []);

    const sizeHelperText = getSizeHelperText(selectedSize);

    const handleOrderNow = () => {
        fireInitiateCheckout({
            contentName: productName,
            value: price * quantity,
        });

        const params = new URLSearchParams({
            slug: productSlug || "",
            title: productName,
            price: String(price),
            image: productImage || "",
            size: String(selectedSize),
            qty: String(quantity),
        });

        router.push(`/checkout?${params.toString()}`);
    };

    const handleAddToCart = () => {
        const sizeLabel = String(selectedSize);
        const itemSlug = productSlug || productName.toLowerCase().replace(/\s+/g, "-");

        addItem({
            slug: itemSlug,
            title: productName,
            price,
            image: productImage || "",
            size: sizeLabel,
            qty: quantity,
        });

        fireAddToCart({
            contentIds: [itemSlug],
            contentName: productName,
            value: price * quantity,
        });

        openDrawer();
    };

    return (
        <div className="flex flex-col gap-6">
            {/* Size Selector */}
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs tracking-wider uppercase text-[#121212]">
                    <div className="flex items-center gap-2">
                        <span className="font-semibold">Select Size:</span>
                        <span className="text-[#C5A059] font-medium">{selectedSize}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsSizeGuideOpen(true)}
                        className="cursor-pointer font-bengali text-[11px] font-semibold normal-case tracking-normal text-[#C5A059] underline underline-offset-4 transition-colors hover:text-[#111111]"
                    >
                        📏 সাইজ চার্ট দেখুন (Size Guide)
                    </button>
                </div>
                <div className="flex flex-wrap gap-2.5">
                    {availableSizes.map((size) => {
                        const isSelected = selectedSize === size;
                        return (
                            <button
                                key={size}
                                type="button"
                                onClick={() => setSelectedSize(size)}
                                className={`flex h-11 min-w-[50px] cursor-pointer items-center justify-center border px-3 text-sm font-medium transition-all ${isSelected
                                        ? "border-[#C5A059] bg-[#C5A059] text-black shadow-sm font-semibold"
                                        : "border-[#ededed] bg-white text-[#121212] hover:border-[#C5A059]/60"
                                    }`}
                            >
                                {size}
                            </button>
                        );
                    })}
                </div>
                {sizeHelperText && (
                    <p className="border-l-2 border-[#C5A059] bg-[#FAF8F5] px-3 py-2 text-xs text-[#2c2c2c]">
                        <span className="font-semibold text-[#C5A059]">মাপ:</span> {sizeHelperText}
                    </p>
                )}
            </div>

            {/* Quantity & Order Button */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {/* Quantity Toggle */}
                <div className="flex h-12 w-32 items-center justify-between border border-[#ededed] px-3">
                    <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="text-lg text-[#8f8f8f] hover:text-[#121212]"
                    >
                        -
                    </button>
                    <span className="text-sm font-semibold text-[#121212]">{quantity}</span>
                    <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="text-lg text-[#8f8f8f] hover:text-[#121212]"
                    >
                        +
                    </button>
                </div>

                {/* Action Button */}
                <button
                    ref={orderButtonRef}
                    type="button"
                    onClick={handleOrderNow}
                    className="flex min-h-[48px] w-full cursor-pointer items-center justify-center bg-[#121212] px-6 py-4 text-xs font-semibold tracking-[0.16em] uppercase text-white transition-colors duration-200 hover:bg-[#C5A059] hover:text-black sm:h-12 sm:flex-1 md:py-0"
                >
                    ORDER NOW (CASH ON DELIVERY)
                </button>
            </div>

            {/* Add to Cart Button */}
            <button
                type="button"
                onClick={handleAddToCart}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-center border border-[#111111] bg-white px-6 py-3 text-xs font-semibold tracking-wider uppercase text-[#111111] transition-colors duration-200 hover:bg-[#111111] hover:text-white"
            >
                ADD TO CART
            </button>

            {/* Sticky Mobile Checkout Bar */}
            {showStickyBar && (
                <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-[#ededed] bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-xs md:hidden">
                    <div className="flex flex-col">
                        <span className="text-base font-bold text-[#121212]">
                            ৳{price.toLocaleString()}
                        </span>
                        <span className="text-[11px] font-medium text-[#C5A059]">
                            সাইজ: {selectedSize}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={handleOrderNow}
                        className="flex h-11 flex-1 max-w-[220px] cursor-pointer items-center justify-center bg-[#121212] px-4 text-xs font-semibold tracking-[0.14em] uppercase text-white transition-colors duration-200 hover:bg-[#C5A059] hover:text-black"
                    >
                        ORDER NOW (COD)
                    </button>
                </div>
            )}

            {/* Interactive Size Guide Modal */}
            {isSizeGuideOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
                    onClick={() => setIsSizeGuideOpen(false)}
                >
                    <div
                        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#EAE5DB] bg-white p-5 shadow-2xl sm:p-7"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setIsSizeGuideOpen(false)}
                            aria-label="Close Size Guide"
                            className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#8f8f8f] transition-colors hover:bg-[#f5f5f5] hover:text-[#111111]"
                        >
                            ✕
                        </button>

                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5A059]">
                            Size Guide (Inches)
                        </p>
                        <h3 className="mt-1 font-bengali text-lg font-bold text-[#111111]">
                            সাইজ চার্ট (Size Chart)
                        </h3>

                        {/* Arabian Jubba Table */}
                        <div className="mt-4">
                            <p className="mb-2 font-bengali text-xs font-bold text-[#111111]">
                                অ্যারাবিয়ান জুব্বা (৫২ / ৫৪ / ৫৬):
                            </p>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-center text-xs">
                                    <thead>
                                        <tr className="bg-[#111111] text-[#D4AF37]">
                                            <th className="px-2 py-2">সাইজ</th>
                                            <th className="px-2 py-2">উচ্চতা (Height)</th>
                                            <th className="px-2 py-2">লম্বা (Length)</th>
                                            <th className="px-2 py-2">বুক (Chest)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ededed] text-[#333333]">
                                        <tr><td className="px-2 py-2 font-bold">52 - S</td><td className="px-2 py-2">৫&apos;২&quot;–৫&apos;৪&quot;</td><td className="px-2 py-2">৫২&quot;</td><td className="px-2 py-2">৪১&quot;</td></tr>
                                        <tr className="bg-[#FAF8F5]"><td className="px-2 py-2 font-bold">52 - M</td><td className="px-2 py-2">৫&apos;২&quot;–৫&apos;৪&quot;</td><td className="px-2 py-2">৫২&quot;</td><td className="px-2 py-2">৪৩&quot;</td></tr>
                                        <tr><td className="px-2 py-2 font-bold">52 - L</td><td className="px-2 py-2">৫&apos;২&quot;–৫&apos;৪&quot;</td><td className="px-2 py-2">৫২&quot;</td><td className="px-2 py-2">৪৫&quot;</td></tr>
                                        <tr className="bg-[#FAF8F5]"><td className="px-2 py-2 font-bold">54 - S</td><td className="px-2 py-2">৫&apos;৫&quot;–৫&apos;৭&quot;</td><td className="px-2 py-2">৫৪&quot;</td><td className="px-2 py-2">৪১&quot;</td></tr>
                                        <tr><td className="px-2 py-2 font-bold">54 - M</td><td className="px-2 py-2">৫&apos;৫&quot;–৫&apos;৭&quot;</td><td className="px-2 py-2">৫৪&quot;</td><td className="px-2 py-2">৪৩&quot;</td></tr>
                                        <tr className="bg-[#FAF8F5]"><td className="px-2 py-2 font-bold">54 - L</td><td className="px-2 py-2">৫&apos;৫&quot;–৫&apos;৭&quot;</td><td className="px-2 py-2">৫৪&quot;</td><td className="px-2 py-2">৪৫&quot;</td></tr>
                                        <tr><td className="px-2 py-2 font-bold">56 - S</td><td className="px-2 py-2">৫&apos;৮&quot;–৫&apos;১০&quot;</td><td className="px-2 py-2">৫৬&quot;</td><td className="px-2 py-2">৪১&quot;</td></tr>
                                        <tr className="bg-[#FAF8F5]"><td className="px-2 py-2 font-bold">56 - M</td><td className="px-2 py-2">৫&apos;৮&quot;–৫&apos;১০&quot;</td><td className="px-2 py-2">৫৬&quot;</td><td className="px-2 py-2">৪৩&quot;</td></tr>
                                        <tr><td className="px-2 py-2 font-bold">56 - L</td><td className="px-2 py-2">৫&apos;৮&quot;–৫&apos;১০&quot;</td><td className="px-2 py-2">৫৬&quot;</td><td className="px-2 py-2">৪৫&quot;</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Panjabi Table */}
                        <div className="mt-5">
                            <p className="mb-2 font-bengali text-xs font-bold text-[#111111]">
                                পাঞ্জাবি (M/40, L/42, XL/44):
                            </p>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-center text-xs">
                                    <thead>
                                        <tr className="bg-[#111111] text-[#D4AF37]">
                                            <th className="px-2 py-2">সাইজ</th>
                                            <th className="px-2 py-2">লম্বা (Length)</th>
                                            <th className="px-2 py-2">বুক (Chest)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ededed] text-[#333333]">
                                        <tr><td className="px-2 py-2 font-bold">M / 40</td><td className="px-2 py-2">৪০&quot;</td><td className="px-2 py-2">৪০–৪২&quot;</td></tr>
                                        <tr className="bg-[#FAF8F5]"><td className="px-2 py-2 font-bold">L / 42</td><td className="px-2 py-2">৪২&quot;</td><td className="px-2 py-2">৪২–৪৪&quot;</td></tr>
                                        <tr><td className="px-2 py-2 font-bold">XL / 44</td><td className="px-2 py-2">৪৪&quot;</td><td className="px-2 py-2">৪৪–৪৬&quot;</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <p className="mt-4 rounded-lg border border-[#C5A059]/30 bg-[#FAF6EE] px-3 py-2.5 font-bengali text-xs text-[#2c2c2c]">
                            📞 ডেলিভারির আগে আমাদের টিম কল করে আপনার উচ্চতা ও বডির মাপ অনুযায়ী সঠিক সাইজটি নিশ্চিত করে নেবে।
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
