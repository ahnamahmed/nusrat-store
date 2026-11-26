// app/products/[slug]/page.tsx
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getAllProductSlugs, getProductBySlug, getShopProducts } from "@/lib/sanity";
import ProductGallery from "@/components/product/ProductGallery";
import ProductPurchaseSection from "@/components/product/ProductPurchaseSection";
import ProductAccordion from "@/components/product/ProductAccordion";
import CustomerReviews from "@/components/product/CustomerReviews";
import ProductFaq from "@/components/product/ProductFaq";

interface ProductPageProps {
    params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
    const slugs = await getAllProductSlugs();
    return slugs.map((slug) => ({
        slug,
    }));
}

export async function generateMetadata({ params }: ProductPageProps) {
    const { slug } = await params;
    const product = await getProductBySlug(slug);

    if (!product) {
        return {
            title: "Product Not Found | Nusrat Store",
        };
    }

    return {
        title: `${product.name} | Nusrat Store`,
        description: product.description || `Buy ${product.name} at Nusrat Store`,
    };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
    const { slug } = await params;
    const product = await getProductBySlug(slug);

    if (!product) {
        notFound();
    }

    // Related products from the same category or general fallback
    const allProducts = await getShopProducts();
    const relatedProducts = allProducts.filter((p) => p.slug !== product.slug).slice(0, 3);

    // Dynamic Image Array: front + back + all extra gallery items
    const galleryImages = [
        product.frontImage,
        product.backImage,
        ...(product.gallery || []),
    ].filter(Boolean);

    // Calculate percentage discount dynamically
    const discountPercent =
        product.originalPrice && product.originalPrice > product.price
            ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
            : null;

    return (
        <main className="min-h-screen w-full bg-white pt-[102px]">
            <Navbar />

            {/* Main Split Section: Sticky Gallery (Left) & Purchase Specs (Right) */}
            <section className="mx-auto w-full max-w-[1200px] px-5 py-10 min-[810px]:px-6 min-[1200px]:px-10">
                <div className="grid grid-cols-1 gap-12 min-[1200px]:grid-cols-2">
                    {/* Sticky Left: Gallery */}
                    <div className="w-full min-[1200px]:sticky min-[1200px]:top-24 min-[1200px]:h-[calc(100vh-120px)]">
                        <ProductGallery images={galleryImages} productName={product.name} />
                    </div>

                    {/* Scrollable Right: Purchase Specs */}
                    <div className="flex flex-col gap-8">
                        {/* Title, Category & Pricing */}
                        <div className="flex flex-col gap-2">
                            <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#C5A059]">
                                {product.category}
                            </span>

                            <h1 className="text-2xl font-medium tracking-tight text-[#121212] min-[810px]:text-3xl">
                                {product.name}
                            </h1>

                            <div className="flex items-center gap-4 pt-1">
                                <span className="text-2xl font-semibold text-[#121212]">
                                    ৳{product.price}
                                </span>
                                {product.originalPrice && (
                                    <span className="text-lg font-light text-[#8f8f8f] line-through">
                                        ৳{product.originalPrice}
                                    </span>
                                )}
                                {discountPercent && (
                                    <span className="rounded bg-[#C5A059]/15 px-2 py-0.5 text-xs font-semibold text-[#C5A059]">
                                        SAVE {discountPercent}%
                                    </span>
                                )}
                            </div>

                            {/* Review Stars Counter */}
                            <div className="mt-2 flex items-center gap-2">
                                <div className="flex text-[#C5A059]">
                                    {[...Array(5)].map((_, i) => (
                                        <svg key={i} className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                                            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                                        </svg>
                                    ))}
                                </div>
                                <span className="text-xs text-[#8f8f8f]">(25 verified reviews)</span>
                            </div>
                        </div>

                        {/* Value Guarantees Banner */}
                        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[#ededed] py-4 text-xs font-medium uppercase tracking-wider text-[#121212]">
                            <div className="flex items-center gap-2">
                                <svg className="h-4 w-4 text-[#C5A059]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                                <span>Cash-on-delivery</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <svg className="h-4 w-4 text-[#C5A059]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                </svg>
                                <span>2-DAY EASY EXCHANGE</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <svg className="h-4 w-4 text-[#C5A059]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>Delivery in 2-3 days</span>
                            </div>
                        </div>

                        {/* Interactive Size Selector & COD Checkout Modal */}
                        <ProductPurchaseSection
                            productName={product.name}
                            price={product.price}
                            availableSizes={product.sizes || [40, 42, 44, 46, 48]}
                        />

                        {/* Dynamic Collapsible Accordions */}
                        <ProductAccordion
                            description={product.description}
                            fabricDetails={product.fabricDetails}
                            materialsAndCare={product.materialsAndCare}
                            shippingInfo={product.shippingInfo}
                            sizeChart={product.sizeChart}
                            sizes={product.sizes}
                            category={product.category}
                            productName={product.name}
                        />
                    </div>
                </div>
            </section>

            {/* Editorial Parallax Statement */}
            <section
                className="relative flex h-[50vh] w-full items-center justify-center overflow-hidden border-b border-neutral-800 bg-black bg-cover bg-center bg-scroll md:bg-fixed text-center text-white"
                style={{
                    backgroundImage:
                        'url("https://framerusercontent.com/images/Wg8myZVK5Mxw0zGEgVFDte0NX0.jpg")',
                }}
                aria-label="Brand Ethos"
            >
                <div className="absolute inset-0 bg-black/55" />
                <div className="relative z-10 px-5">
                    <h2 className="font-serif-sc text-3xl font-light uppercase tracking-wider min-[810px]:text-5xl">
                        Handcrafted with precision &amp;<br />timeless Arabian tailoring.
                    </h2>
                </div>
            </section>

            {/* Customer Testimonials Grid */}
            <CustomerReviews category={product.category} productName={product.name} />

            {/* Related Products: More For You */}
            <section className="mx-auto w-full max-w-[1200px] px-5 py-24 min-[810px]:px-6 min-[1200px]:px-10">
                <div className="mb-12 border-b border-[#ededed] pb-6">
                    <h2 className="font-serif-sc text-3xl font-medium uppercase text-[#121212]">
                        More for you
                    </h2>
                </div>
                <div className="grid grid-cols-1 gap-6 min-[810px]:grid-cols-2 min-[1200px]:grid-cols-3">
                    {relatedProducts.map((rel) => (
                        <Link
                            key={rel.slug}
                            href={`/products/${rel.slug}`}
                            className="group flex flex-col gap-4 no-underline transition-colors duration-300"
                        >
                            <div className="relative aspect-[0.874] w-full overflow-hidden bg-[#f5f5f5]">
                                <Image
                                    src={rel.frontImage}
                                    alt={rel.name}
                                    fill
                                    quality={90}
                                    sizes="(max-width: 810px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-110"
                                    style={{
                                        transform: "translateZ(0)",
                                        backfaceVisibility: "hidden",
                                    }}
                                />
                                {rel.originalPrice && rel.originalPrice > rel.price && (
                                    <span className="absolute top-3 left-3 z-10 bg-[#C5A059] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-white shadow-xs">
                                        SAVE {Math.round(((rel.originalPrice - rel.price) / rel.originalPrice) * 100)}%
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-[17px] font-medium text-[#121212] transition-colors duration-300 group-hover:text-gold">{rel.name}</p>
                                    <p className="text-[14px] font-light text-[#4b4b4b]">{rel.category}</p>
                                </div>
                                <p className="text-[18px] font-semibold text-[#121212]">৳{rel.price}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* FAQ Section */}
            <ProductFaq />

            <Footer />
        </main>
    );
}
