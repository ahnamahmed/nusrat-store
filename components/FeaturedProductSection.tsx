// components/FeaturedProductSection.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CornerBrackets } from "./CornerBrackets";
import { ShopProduct } from "@/data/shopProducts";
import { useCart } from "@/context/CartContext";
import { fireAddToCart, fireInitiateCheckout } from "@/lib/metaPixel";
import { optimizeSanityUrl } from "@/lib/sanityImage";
import { getSizeHelperText } from "@/lib/sizeHelper";

interface FeaturedProductSectionProps {
    product: ShopProduct;
}

const DEFAULT_GARMENT_DESCRIPTION =
    "অভিজাত লুক ও সারাদিনের পরিধানে সর্বোচ্চ আরাম নিশ্চিত করতে প্রিমিয়াম সফট ফ্যাব্রিক এবং নিখুঁত অ্যারাবিয়ান কাট দিয়ে তৈরি। মিনিমাল কলার স্টিচিং এবং রিঙ্কেল-ফ্রি ফিনিশিং।";

export function FeaturedProductSection({ product }: FeaturedProductSectionProps) {
    const router = useRouter();
    const { addItem, openDrawer } = useCart();

    const galleryImages = Array.from(
        new Set(
            [product.frontImage, product.backImage, ...(product.gallery || [])].filter(
                (src): src is string => Boolean(src && src.trim())
            )
        )
    ).slice(0, 4);

    const availableSizes =
        product.sizes && product.sizes.length > 0
            ? product.sizes
            : ["52 - S", "52 - M", "52 - L", "54 - S", "54 - M", "54 - L"];

    const [selectedIdx, setSelectedIdx] = useState(0);
    const [selectedSize, setSelectedSize] = useState<string | number>(availableSizes[0]);

    const safeIdx = selectedIdx < galleryImages.length ? selectedIdx : 0;
    const sizeHelperText = getSizeHelperText(selectedSize);
    const savings =
        product.originalPrice && product.originalPrice > product.price
            ? product.originalPrice - product.price
            : null;
    const productHref = `/products/${product.slug}`;

    const handleOrderNow = () => {
        fireInitiateCheckout({
            contentName: product.name,
            value: product.price,
        });

        const params = new URLSearchParams({
            slug: product.slug,
            title: product.name,
            price: String(product.price),
            image: galleryImages[0] || "",
            size: String(selectedSize),
            qty: "1",
        });

        router.push(`/checkout?${params.toString()}`);
    };

    const handleAddToCart = () => {
        addItem({
            slug: product.slug,
            title: product.name,
            price: product.price,
            image: galleryImages[0] || "",
            size: String(selectedSize),
            qty: 1,
        });

        fireAddToCart({
            contentIds: [product.slug],
            contentName: product.name,
            value: product.price,
        });

        openDrawer();
    };

    return (
        <section className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-col items-start bg-white min-[1200px]:flex-row">
            {/* Left 50% Sticky Interactive Image Gallery */}
            <div className="relative h-[600px] w-full overflow-hidden bg-[#f5f5f5] min-[810px]:h-[800px] min-[1200px]:sticky min-[1200px]:top-16 min-[1200px]:h-[95vh] min-[1200px]:w-1/2">
                {galleryImages.map((src, idx) => (
                    <Image
                        key={src}
                        src={optimizeSanityUrl(src, 1200)}
                        alt={`${product.name} view ${idx + 1}`}
                        fill
                        quality={95}
                        sizes="(max-width: 1199px) 100vw, 50vw"
                        className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-500 ${safeIdx === idx ? "scale-100 opacity-100" : "scale-110 opacity-0"
                            }`}
                    />
                ))}

                {/* Bottom Dark Gradient */}
                <div
                    className="pointer-events-none absolute bottom-0 left-0 right-0 h-[40%]"
                    style={{
                        background: "linear-gradient(rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.72) 100%)",
                    }}
                />

                {/* Thumbnail Selector Bar */}
                {galleryImages.length > 1 && (
                    <div className="absolute bottom-10 left-1/2 z-20 flex w-[80%] -translate-x-1/2 items-center justify-center gap-4 min-[810px]:w-[60%]">
                        {galleryImages.map((src, idx) => {
                            const isSelected = safeIdx === idx;
                            return (
                                <button
                                    key={src}
                                    type="button"
                                    onClick={() => setSelectedIdx(idx)}
                                    className={`group relative aspect-square max-w-[93px] flex-1 cursor-pointer overflow-visible transition-all ${isSelected ? "ring-2 ring-gold" : "opacity-80 hover:opacity-100"
                                        }`}
                                >
                                    <CornerBrackets active={isSelected} />
                                    <div className="relative h-full w-full overflow-hidden">
                                        <Image
                                            src={optimizeSanityUrl(src, 160)}
                                            alt={`${product.name} thumbnail ${idx + 1}`}
                                            fill
                                            quality={95}
                                            sizes="(max-width: 810px) 25vw, 93px"
                                            className="h-full w-full object-cover object-top"
                                        />
                                        <div
                                            className={`absolute inset-0 bg-[#121212] transition-opacity ${isSelected ? "opacity-0" : "opacity-40 group-hover:opacity-10"
                                                }`}
                                        />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Right 50% Product Details */}
            <div className="flex w-full flex-col items-start justify-center bg-white px-5 py-8 min-[810px]:px-6 min-[1200px]:w-1/2 min-[1200px]:p-10">
                <div className="flex w-full max-w-[800px] flex-col items-start">
                    {/* Top Mini Header */}
                    <div className="flex w-full flex-col gap-3">
                        <div className="flex w-full flex-wrap items-center justify-between gap-4">
                            <h2 className="font-serif-sc text-[24px] font-medium uppercase leading-[1.04] text-[#121212]">
                                Thobe Collection
                            </h2>
                            <Link
                                href="/shop/thobe"
                                className="group flex h-9 items-center justify-center border border-gold px-6 text-[13px] font-medium uppercase tracking-[0.14em] text-[#121212] transition-colors hover:bg-gold hover:text-white"
                            >
                                SEE ALL
                            </Link>
                        </div>
                        <div className="h-[1px] w-full bg-[#ededed]" />
                    </div>

                    {/* Product Title, Price & Review Rating */}
                    <div className="mt-6 flex w-full flex-col gap-2">
                        <div className="flex flex-col gap-1">
                            <Link
                                href={productHref}
                                className="font-serif-sc text-[24px] font-medium leading-[1.2] tracking-tight text-[#121212] transition-colors hover:text-gold min-[810px]:text-[32px]"
                            >
                                {product.name}
                            </Link>

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <div className="flex items-center text-[22px] font-bold tracking-tight text-gold min-[810px]:text-[28px]">
                                    <span>৳</span>
                                    <span>{product.price.toLocaleString()}</span>
                                </div>
                                {product.originalPrice && product.originalPrice > product.price && (
                                    <div className="flex items-center text-[18px] font-light tracking-tight text-[#8f8f8f] line-through">
                                        <span>৳</span>
                                        <span>{product.originalPrice.toLocaleString()}</span>
                                    </div>
                                )}
                                {savings && (
                                    <span className="rounded bg-gold/15 px-2 py-0.5 text-xs font-semibold text-gold">
                                        SAVE ৳{savings.toLocaleString()}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* 5 Gold Stars + View Full Details */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-0.5">
                                    {[...Array(5)].map((_, i) => (
                                        <svg
                                            key={i}
                                            viewBox="0 0 256 256"
                                            className="h-[18px] w-[18px] fill-gold"
                                        >
                                            <path d="M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z" />
                                        </svg>
                                    ))}
                                </div>
                                <span className="text-[13px] font-light text-[#8f8f8f]">
                                    (25 Verified Reviews)
                                </span>
                            </div>
                            <Link
                                href={productHref}
                                className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#121212] underline underline-offset-4 transition-colors hover:text-gold"
                            >
                                VIEW FULL DETAILS →
                            </Link>
                        </div>
                    </div>

                    {/* 3 Benefit Badges */}
                    <div className="mt-6 flex w-full flex-wrap items-center justify-between gap-4 border-t border-[#ededed] pt-4">
                        <div className="flex min-w-[140px] items-center gap-2">
                            <svg viewBox="0 0 256 256" className="h-[18px] w-[18px] fill-gold">
                                <path d="M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80ZM96,56a32,32,0,0,1,64,0V80H96ZM208,208H48V96H208V208Zm-68-56a12,12,0,1,1-12-12A12,12,0,0,1,140,152Z" />
                            </svg>
                            <span className="text-[14px] font-light text-[#121212]">
                                Cash On Delivery
                            </span>
                        </div>

                        <div className="flex min-w-[140px] items-center gap-2">
                            <svg viewBox="0 0 256 256" className="h-[18px] w-[18px] fill-gold">
                                <path d="M255.42,117l-14-35A15.93,15.93,0,0,0,226.58,72H192V64a8,8,0,0,0-8-8H32A16,16,0,0,0,16,72V184a16,16,0,0,0,16,16H49a32,32,0,0,0,62,0h50a32,32,0,0,0,62,0h17a16,16,0,0,0,16-16V120A7.94,7.94,0,0,0,255.42,117ZM192,88h34.58l9.6,24H192ZM32,72H176v64H32ZM80,208a16,16,0,1,1,16-16A16,16,0,0,1,80,208Zm81-24H111a32,32,0,0,0-62,0H32V152H176v12.31A32.11,32.11,0,0,0,161,184Zm31,24a16,16,0,1,1,16-16A16,16,0,0,1,192,208Zm48-24H223a32.06,32.06,0,0,0-31-24V128h48Z" />
                            </svg>
                            <span className="text-[14px] font-light text-[#121212]">
                                7-Day Easy Exchange
                            </span>
                        </div>

                        <div className="flex min-w-[140px] items-center gap-2">
                            <svg viewBox="0 0 256 256" className="h-[18px] w-[18px] fill-gold">
                                <path d="M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.34,44-29.77,16.3-80.35-44ZM128,120,47.66,76l33.9-18.56,80.34,44ZM40,90l80,43.78v85.79L40,175.82Zm176,85.78h0l-80,43.79V133.82l32-17.51V152a8,8,0,0,0,16,0V107.55L216,90v85.77Z" />
                            </svg>
                            <span className="text-[14px] font-light text-[#121212]">
                                2–3 Days Delivery
                            </span>
                        </div>
                    </div>

                    {/* Size Selector */}
                    <div className="mt-6 flex w-full flex-col gap-2.5">
                        <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#121212]">
                            <span className="font-semibold">Select Size:</span>
                            <span className="font-medium text-[#C5A059]">Selected: {selectedSize}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {availableSizes.map((size) => {
                                const isSelected = selectedSize === size;
                                return (
                                    <button
                                        key={String(size)}
                                        type="button"
                                        onClick={() => setSelectedSize(size)}
                                        className={`flex h-10 min-w-[48px] cursor-pointer items-center justify-center border px-3 text-xs font-medium transition-all ${isSelected
                                            ? "border-[#C5A059] bg-[#C5A059] font-semibold text-black shadow-sm"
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

                    {/* Dual Action Buttons */}
                    <div className="mt-6 flex w-full flex-col gap-3">
                        <button
                            type="button"
                            onClick={handleOrderNow}
                            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center bg-[#111111] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors duration-200 hover:bg-[#C5A059] hover:text-black"
                        >
                            ORDER NOW (CASH ON DELIVERY)
                        </button>
                        <button
                            type="button"
                            onClick={handleAddToCart}
                            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center border border-[#111111] bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#111111] transition-colors duration-200 hover:bg-[#111111] hover:text-white"
                        >
                            ADD TO CART
                        </button>
                    </div>

                    {/* Description Block */}
                    <div className="mt-6 flex w-full flex-col gap-1.5 border-t border-[#ededed] pt-5">
                        <h5 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-gold">
                            Garment Details
                        </h5>
                        <p className="font-bengali text-[15px] font-light leading-[1.6] text-[#4b4b4b]">
                            {product.description?.trim() || DEFAULT_GARMENT_DESCRIPTION}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
