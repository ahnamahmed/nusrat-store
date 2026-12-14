import Link from "next/link";
import { SectionHeader } from "./SectionHeader";
import Image from "next/image";
import { getShopProducts } from "@/lib/sanity";

const FALLBACK_PRODUCTS = [
    {
        title: "Arabian Jubba - Black",
        category: "Arabian Jubba",
        price: 2350,
        oldPrice: 2950,
        href: "/products/nusrat-arabian-jubba-black",
        frontImage: "/products/jubba-black-front.webp",
        backImage: "/products/jubba-black-back.webp",
    },
    {
        title: "Arabian Jubba - Deep Blue",
        category: "Arabian Jubba",
        price: 2350,
        oldPrice: 2950,
        href: "/products/nusrat-arabian-jubba-deep-blue",
        frontImage: "/products/jubba-deepblue-front.webp",
        backImage: "/products/jubba-deepblue-back.webp",
    },
    {
        title: "Arabian Jubba - Ash",
        category: "Arabian Jubba",
        price: 2350,
        oldPrice: 2950,
        href: "/products/nusrat-arabian-jubba-ash",
        frontImage: "/products/jubba-ash-front.webp",
        backImage: "/products/jubba-ash-back.webp",
    },
    {
        title: "Arabian Jubba - Cream",
        category: "Arabian Jubba",
        price: 2350,
        oldPrice: 2950,
        href: "/products/nusrat-arabian-jubba-cream",
        frontImage: "/products/jubba-cream-front.webp",
        backImage: "/products/jubba-cream-back.webp",
    },
];

export async function ProductsSection() {
    let displayProducts = FALLBACK_PRODUCTS;

    try {
        const liveProducts = await getShopProducts();
        if (liveProducts && liveProducts.length > 0) {
            displayProducts = liveProducts.slice(0, 4).map((p) => ({
                title: p.name,
                category: p.category,
                price: p.price,
                oldPrice: p.originalPrice || 0,
                href: `/products/${p.slug}`,
                frontImage: p.frontImage,
                backImage: p.backImage || p.frontImage,
            }));
        }
    } catch {
        displayProducts = FALLBACK_PRODUCTS;
    }

    return (
        <section className="relative z-10 w-full bg-white px-4 py-14 sm:px-6 sm:py-20 min-[1200px]:px-10">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-8 sm:gap-10">
                <SectionHeader
                    eyebrow="NEW ARRIVALS"
                    title="Arabian Jubba & Panjabi"
                    ctaText="SEE ALL PRODUCTS"
                    ctaHref="/shop/all"
                />

                <div className="grid w-full grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                    {displayProducts.map((product) => {
                        const savings =
                            product.oldPrice && product.oldPrice > product.price
                                ? product.oldPrice - product.price
                                : 0;
                        const hasSecondImage =
                            Boolean(product.backImage) &&
                            product.backImage !== product.frontImage;

                        return (
                            <Link
                                key={product.href}
                                href={product.href}
                                className="group flex w-full flex-col gap-2.5 transition-colors duration-300"
                            >
                                {/* Image Mask */}
                                <div className="relative aspect-[0.85] w-full overflow-hidden bg-[#f5f5f5]">
                                    <Image
                                        src={product.frontImage}
                                        alt={product.title}
                                        fill
                                        sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
                                        className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                                    />
                                    {hasSecondImage && (
                                        <Image
                                            src={product.backImage}
                                            alt={`${product.title} alternate view`}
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

                                {/* Product Meta */}
                                <div className="flex flex-1 flex-col justify-between gap-1.5">
                                    <div>
                                        <p className="text-[11px] uppercase tracking-wider text-[#8f8f8f]">
                                            {product.category}
                                        </p>
                                        <h3 className="mt-0.5 line-clamp-2 text-xs font-semibold text-[#111111] transition-colors group-hover:text-[#C59B27] sm:text-sm">
                                            {product.title}
                                        </h3>
                                    </div>

                                    <div className="flex items-baseline gap-2">
                                        <span className="text-sm font-bold text-[#111111] sm:text-base">
                                            ৳{product.price.toLocaleString()}
                                        </span>
                                        {product.oldPrice > product.price && (
                                            <span className="text-xs text-gray-400 line-through">
                                                ৳{product.oldPrice.toLocaleString()}
                                            </span>
                                        )}
                                    </div>

                                    <span className="mt-1 block w-full border border-[#111111]/15 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[#111111] transition-colors group-hover:border-[#111111] group-hover:bg-[#111111] group-hover:text-white sm:text-xs">
                                        View Details
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
