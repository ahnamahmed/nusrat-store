// components/ShopCatalog.tsx
"use client";

import React from "react";
import Link from "next/link";
import { optimizeSanityUrl } from "@/lib/sanityImage";
import Image from "next/image";
import { useParams, usePathname } from "next/navigation";
import { SHOP_CATEGORIES, SHOP_PRODUCTS, ShopProduct } from "@/data/shopProducts";

interface ShopCatalogProps {
    initialCategory?: string;
    products?: ShopProduct[];
}

export default function ShopCatalog({ initialCategory = "all", products }: ShopCatalogProps) {
    const params = useParams();
    const pathname = usePathname();

    const allProducts = products && products.length > 0 ? products : SHOP_PRODUCTS;

    // Read active category directly from params.category or URL pathname
    const routeCategory = (params?.category as string) || (pathname === "/shop/all" ? "all" : initialCategory) || "all";
    const activeCategory = routeCategory === "arabian-jubba" ? "thobe" : routeCategory;

    const isCategoryMatch = (product: ShopProduct, categorySlug: string) => {
        if (!categorySlug || categorySlug === "all") return true;

        if (categorySlug === "thobe" || categorySlug === "arabian-jubba") {
            return (
                product.tags?.includes("thobe") ||
                product.tags?.includes("arabian-jubba") ||
                product.categorySlug === "thobe" ||
                product.categorySlug === "arabian-jubba"
            );
        }

        return (
            product.tags?.includes(categorySlug) ||
            product.categorySlug === categorySlug
        );
    };

    const filteredProducts = allProducts.filter((product) =>
        isCategoryMatch(product, activeCategory)
    );

    return (
        <div className="w-full bg-white text-[#121212]">
            {/* Top Header & Category Filter Section */}
            <div className="mx-auto w-full max-w-[1200px] px-5 pt-16 min-[810px]:px-6 min-[1200px]:px-10">
                {/* Title + Bottom Divider */}
                <section className="flex flex-col gap-10 pb-8">
                    <h1 className="font-serif-sc text-[40px] font-medium uppercase leading-none tracking-normal text-[#121212] min-[810px]:text-[56px]">
                        Shop
                    </h1>
                    <div className="h-[1px] w-full bg-[#ededed]" />
                </section>

                {/* Category Filter Navigation Bar */}
                <nav
                    aria-label="Product categories"
                    className="flex flex-wrap items-center gap-2 pb-10 pt-2 min-[810px]:gap-3"
                >
                    {SHOP_CATEGORIES.map((category) => {
                        const isActive = activeCategory === category.slug;
                        const targetHref =
                            category.slug === "all" ? "/shop/all" : `/shop/${category.slug}`;

                        return (
                            <Link
                                key={category.slug}
                                href={targetHref}
                                className={`cursor-pointer border px-4 py-2 text-[15px] tracking-[-0.02em] transition-all duration-200 select-none ${
                                    isActive
                                        ? "border-gold bg-gold/10 font-medium text-gold"
                                        : "border-transparent text-[#121212] hover:border-gold/40 hover:text-gold"
                                }`}
                                aria-current={isActive ? "page" : undefined}
                            >
                                {category.name}
                            </Link>
                        );
                    })}
                </nav>
            </div>

            {/* Product Grid / Empty State Section */}
            <section className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:px-6 min-[1200px]:px-10">
                {filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                        {filteredProducts.map((product) => (
                            <ProductCard key={product.slug} product={product} />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#EAE5DB] bg-[#FCFAF6] px-6 py-20 text-center">
                        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gold/10 text-gold">
                            <svg
                                className="h-8 w-8"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="1.5"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                                />
                            </svg>
                        </div>

                        <h3 className="font-bengali text-2xl font-semibold text-[#121212] min-[810px]:text-3xl">
                            নতুন কালেকশন শীঘ্রই আসছে
                        </h3>
                        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                            Coming Soon
                        </p>
                        <p className="mt-3 max-w-md text-[15px] font-light text-[#8f8f8f] leading-relaxed">
                            এই ক্যাটাগরির এক্সক্লুসিভ ডিজাইনগুলো প্রস্তুত হচ্ছে এবং খুব শীঘ্রই উন্মুক্ত করা হবে। আমাদের অন্যান্য কালেকশন দেখতে নিচে ক্লিক করুন।
                        </p>

                        <Link
                            href="/shop/all"
                            className="group relative mt-7 inline-flex items-center gap-2 border border-gold bg-gold px-6 py-2.5 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#121212] transition-colors hover:bg-gold-hover hover:text-white"
                        >
                            <span>View All Products</span>
                            <svg
                                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                            </svg>
                        </Link>
                    </div>
                )}
            </section>
        </div>
    );
}

function ProductCard({ product }: { product: ShopProduct }) {
    const savings =
        product.originalPrice && product.originalPrice > product.price
            ? product.originalPrice - product.price
            : 0;
    const hasSecondImage =
        Boolean(product.backImage) && product.backImage !== product.frontImage;

    return (
        <Link
            href={`/products/${product.slug}`}
            className="group flex w-full cursor-pointer flex-col gap-2.5 no-underline transition-colors duration-300"
        >
            {/* Image Mask Container */}
            <div className="relative aspect-[0.85] w-full overflow-hidden bg-[#f5f5f5]">
                <Image
                    src={optimizeSanityUrl(product.frontImage, 800)}
                    alt={product.name}
                    fill
                    sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
                    className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                />
                {hasSecondImage && (
                    <Image
                        src={optimizeSanityUrl(product.backImage, 800)}
                        alt={`${product.name} alternate view`}
                        fill
                        sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
                        className="object-cover object-top opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                )}
                {savings > 0 && (
                    <span className="absolute left-2 top-2 z-10 rounded border border-[#D4AF37]/40 bg-[#111111]/90 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37] sm:text-xs">
                        SAVE ৳{savings.toLocaleString()}
                    </span>
                )}
            </div>

            {/* Product Description Row */}
            <div className="flex flex-1 flex-col justify-between gap-1.5">
                <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#8f8f8f]">
                        {product.category}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-[#111111] transition-colors duration-300 group-hover:text-[#C59B27] sm:text-sm">
                        {product.name}
                    </p>
                </div>

                <div className="flex items-baseline gap-2">
                    <span className="text-sm font-bold text-[#111111] sm:text-base">
                        ৳{product.price.toLocaleString()}
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                        <span className="text-xs text-gray-400 line-through">
                            ৳{product.originalPrice.toLocaleString()}
                        </span>
                    )}
                </div>

                <span className="mt-1 block w-full border border-[#111111]/15 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[#111111] transition-colors group-hover:border-[#111111] group-hover:bg-[#111111] group-hover:text-white sm:text-xs">
                    View Details
                </span>
            </div>
        </Link>
    );
}
