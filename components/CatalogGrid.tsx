"use client";

import { useState } from "react";
import Link from "next/link";
import { optimizeSanityUrl } from "@/lib/sanityImage";
import Image from "next/image";

export interface SanityProduct {
    _id: string;
    name: string;
    slug: string;
    category: string;
    price: number;
    originalPrice?: number;
    imageUrl: string;
    tag?: string;
}

export function CatalogGrid({
    products,
    badgeType,
}: {
    products: SanityProduct[];
    badgeType: "new" | "bestseller";
}) {
    const [selectedCategory, setSelectedCategory] = useState("All");

    const categories = [
        "All",
        ...Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    ];

    const filtered =
        selectedCategory === "All"
            ? products
            : products.filter((p) => p.category === selectedCategory);

    return (
        <>
            {/* Category Filter Buttons */}
            {categories.length > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2 md:gap-3">
                    {categories.map((category) => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => setSelectedCategory(category)}
                            className={`border px-4 py-2 text-[11px] font-medium uppercase tracking-[0.15em] transition-colors cursor-pointer ${selectedCategory === category
                                ? "border-[#121212] bg-[#121212] text-white"
                                : "border-[#121212]/15 bg-white text-[#121212]/75 hover:border-[#B8860B] hover:text-[#121212]"
                                }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            )}

            {/* Product Grid */}
            {filtered.length === 0 ? (
                <p className="mt-16 text-center text-sm text-[#121212]/60">
                    No products found in this collection yet.
                </p>
            ) : (
                <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                    {filtered.map((product, index) => (
                        <Link
                            key={product._id}
                            href={`/products/${product.slug}`}
                            className="group flex flex-col transition-colors duration-300"
                        >
                            <div className="relative aspect-[3/4] w-full overflow-hidden border border-[#121212]/10 bg-[#f5f5f5]">
                                {product.imageUrl ? (
                                    <Image
                                        src={optimizeSanityUrl(product.imageUrl, 800)}
                                        alt={product.name || "Nusrat Panjabi"}
                                        fill
                                        sizes="(max-width: 768px) 50vw, 33vw"
                                        className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-110"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-[#FAF8F5] text-xs uppercase tracking-widest text-[#121212]/40">
                                        No Image
                                    </div>
                                )}

                                {badgeType === "new" ? (
                                    <span className="absolute top-3 left-3 z-10 bg-[#121212] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-white">
                                        New
                                    </span>
                                ) : (
                                    <span className="absolute top-3 left-3 z-10 border border-[#B8860B]/40 bg-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#8C6508] shadow-xs">
                                        Best Seller #{index + 1}
                                    </span>
                                )}

                                {product.originalPrice && product.originalPrice > product.price && (
                                    <span className="absolute left-2 top-2 z-10 rounded border border-[#D4AF37]/40 bg-[#111111]/90 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37] sm:text-xs">
                                        SAVE ৳{(product.originalPrice - product.price).toLocaleString()}
                                    </span>
                                )}
                            </div>

                            <div className="mt-4 flex flex-col gap-1">
                                {product.category && (
                                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#121212]/50">
                                        {product.category}
                                    </span>
                                )}
                                <h2 className="text-sm font-medium text-[#121212] transition-colors group-hover:text-[#B8860B] md:text-[15px]">
                                    {product.name || "Untitled Product"}
                                </h2>
                                <div className="mt-1 flex items-center gap-2.5">
                                    <span className="text-sm font-semibold text-[#121212]">
                                        ৳{product.price?.toLocaleString()}
                                    </span>
                                    {product.originalPrice && (
                                        <span className="text-xs text-[#121212]/40 line-through">
                                            ৳{product.originalPrice.toLocaleString()}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </>
    );
}