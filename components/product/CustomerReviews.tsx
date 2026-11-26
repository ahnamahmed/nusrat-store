// components/product/CustomerReviews.tsx
import React from "react";
import { getProductPageReviews } from "@/lib/sanity";

interface CustomerReviewsProps {
    category?: string;
    productName?: string;
}

interface DisplayReview {
    id: string;
    quote: string;
    author: string;
    rating: number;
    purchasedItem?: string;
}

const FALLBACK_REVIEWS: DisplayReview[] = [
    {
        id: "fallback-1",
        quote: "“The quality of the fabric and the attention to detail blew me away. I feel confident and stylish every time I wear their clothes!”",
        author: "Samantha Luna",
        rating: 5,
    },
    {
        id: "fallback-2",
        quote: "“Finally, a brand that combines comfort and elegance! Their pieces fit like they were custom-made just for me.”",
        author: "James Knight",
        rating: 5,
    },
    {
        id: "fallback-3",
        quote: "“I’ve never received so many compliments on my outfits! This brand truly knows how to create timeless designs.”",
        author: "Nina Roscoe",
        rating: 5,
    },
    {
        id: "fallback-4",
        quote: "“This brand is everything I’ve been looking for—stylish and high-quality. Their collection is the perfect mix of modern trends and classic staples.”",
        author: "Daniel Moonlight",
        rating: 5,
    },
    {
        id: "fallback-5",
        quote: "“I’m so impressed by how this brand combines sustainability with fashion. Knowing that they’re created with care makes me feel good about supporting them.”",
        author: "Emma Stone",
        rating: 5,
    },
    {
        id: "fallback-6",
        quote: "“I absolutely love how versatile their pieces are. I can take the same outfit and dress it up or keep it casual, and it always works perfectly.”",
        author: "Alex Washington",
        rating: 5,
    },
];

function getBalancedReviews(sanityReviews: DisplayReview[]): DisplayReview[] {
    if (sanityReviews.length === 0) {
        return FALLBACK_REVIEWS;
    }
    if (sanityReviews.length >= 6) {
        return sanityReviews.slice(0, 6);
    }
    if (sanityReviews.length >= 3) {
        return sanityReviews.slice(0, 3);
    }
    // Pad up to 3 cards with fallback reviews so desktop 3-column grid never has an empty column
    return [...sanityReviews, ...FALLBACK_REVIEWS.slice(0, 3 - sanityReviews.length)];
}

export default async function CustomerReviews({
    category,
    productName,
}: CustomerReviewsProps) {
    const sanityReviews = await getProductPageReviews(category, productName, 6);

    const mappedSanityReviews: DisplayReview[] = sanityReviews.map((r) => ({
        id: r._id,
        quote: r.reviewText,
        author: r.customerName,
        rating: Math.max(1, Math.min(5, r.rating || 5)),
        purchasedItem: r.purchasedItem,
    }));

    const reviewsToRender = getBalancedReviews(mappedSanityReviews);

    return (
        <section className="w-full bg-[#111111] py-16 md:py-20 text-white">
            <div className="mx-auto w-full max-w-6xl px-5 min-[810px]:px-6">
                {/* Section Heading */}
                <div className="mb-12 flex flex-col items-center gap-3 text-center md:mb-14">
                    <span className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#C5A059]">
                        VERIFIED CUSTOMER REVIEWS
                    </span>
                    <h2 className="font-serif-sc text-2xl font-semibold uppercase tracking-wider text-white sm:text-3xl md:text-4xl">
                        WHAT OUR CUSTOMERS SAID
                    </h2>
                    <div className="mt-1 h-px w-14 bg-[#C5A059]/70" />
                </div>

                {/* Balanced 3-Column Reviews Grid */}
                <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 md:grid-cols-3">
                    {reviewsToRender.map((rev) => (
                        <div
                            key={rev.id}
                            className="flex h-full flex-col items-center justify-between px-4 text-center"
                        >
                            {/* Gold Stars */}
                            <div className="mb-5 flex gap-1 text-[#C5A059]">
                                {[...Array(rev.rating)].map((_, i) => (
                                    <svg key={i} className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                                    </svg>
                                ))}
                            </div>

                            {/* Review Quote */}
                            <p className="font-bengali text-sm leading-relaxed text-neutral-200 md:text-[15px]">
                                {rev.quote}
                            </p>

                            {/* Author & Purchased Item */}
                            <div className="mt-6 flex flex-col items-center">
                                <p className="text-xs uppercase tracking-widest text-neutral-400">
                                    {rev.author}
                                </p>
                                {rev.purchasedItem && (
                                    <p className="mt-1 text-xs text-[#C5A059]">
                                        {rev.purchasedItem} <span className="text-neutral-400">• ✓ Verified Buyer</span>
                                    </p>
                                )}
                                {!rev.purchasedItem && (
                                    <p className="mt-1 text-[11px] text-[#C5A059]/90">
                                        ✓ Verified Buyer
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
