"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Star, CheckCircle2, ImagePlus, X } from "lucide-react";
import { SHOP_PRODUCTS } from "@/data/shopProducts";

interface Review {
    id: string;
    name: string;
    date: string;
    rating: number;
    title?: string;
    product?: string;
    size?: string;
    comment: string;
    photoUrl?: string;
    verified: boolean;
}

const PRODUCT_OPTIONS = SHOP_PRODUCTS.filter(
    (p) =>
        p.categorySlug === "thobe" ||
        p.categorySlug === "embroidery-panjabi"
).map((p) => ({
    slug: p.slug,
    name: p.name,
}));

const INITIAL_REVIEWS: Review[] = [
    {
        id: "seed-1",
        name: "Tanvir Hasan",
        date: "December 04, 2026",
        rating: 5,
        title: "কাপড়ের মান ও এমব্রয়ডারি অসাধারণ",
        product: "Nusrat Embroidery Panjabi - Black",
        size: "L",
        comment:
            "পাঞ্জাবির কাপড়ের কোয়ালিটি এবং ফিনিশিং খুবই ভালো লেগেছে। ছবিতে যেমন দেখেছিলাম, হাতে পাওয়ার পরও তেমনই পেয়েছি। প্যাকেজিংও খুব প্রিমিয়াম ছিল। নুসরাত থেকে আবারও কেনাকাটা করার ইচ্ছা আছে।",
        verified: true,
    },
    {
        id: "seed-2",
        name: "Mahmudul Karim",
        date: "November 22, 2026",
        rating: 5,
        title: "Perfect fitting & comfortable fabric",
        product: "Nusrat Arabian Jubba - Cream",
        size: "54",
        comment:
            "Ordered size 54 and the tailoring is spot on. The fabric drapes effortlessly and feels breathable all day without losing shape.",
        verified: true,
    },
    {
        id: "seed-3",
        name: "Sajid Rahman",
        date: "November 11, 2026",
        rating: 5,
        title: "ডেলিভারি খুব দ্রুত পেয়েছি",
        product: "Nusrat Arabian Jubba - Black",
        size: "56",
        comment:
            "ঢাকার ভেতরে পরদিনই ডেলিভারি পেয়েছি। সেলাই ও ফিনিশিং একদম নিখুঁত। গিফট দেওয়ার জন্য দারুণ একটি কালেকশন।",
        verified: true,
    },
];

function ReviewsContent() {
    const searchParams = useSearchParams();

    const orderParam = searchParams.get("order") || "";
    const nameParam = searchParams.get("name") || "";
    const productParam = searchParams.get("product") || "";
    const sizeParam = searchParams.get("size") || "";

    const hiddenProduct = productParam
        ? PRODUCT_OPTIONS.find(
            (p) =>
                p.name.toLowerCase() === productParam.toLowerCase() ||
                p.slug.toLowerCase() === productParam.toLowerCase()
        )?.name || productParam.trim()
        : "";
    const hiddenSize = sizeParam.trim();

    const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
    const [rating, setRating] = useState<number>(5);
    const [hoverRating, setHoverRating] = useState<number>(0);
    const [comment, setComment] = useState("");
    const [name, setName] = useState(nameParam);
    const [contact, setContact] = useState(orderParam);
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [isGenuine, setIsGenuine] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");

    // Load approved reviews from Supabase (never renders pending/rejected or contact info)
    useEffect(() => {
        let active = true;
        fetch("/api/review")
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!active || !data || !Array.isArray(data.reviews)) return;
                if (data.reviews.length > 0) {
                    setReviews([...data.reviews, ...INITIAL_REVIEWS]);
                }
            })
            .catch(() => null);
        return () => {
            active = false;
        };
    }, []);

    const averageRating = (
        reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
    ).toFixed(1);

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (!file) {
            setPhotoFile(null);
            return;
        }
        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image file.");
            e.target.value = "";
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError("Photo size must be 5MB or less.");
            e.target.value = "";
            return;
        }
        setError("");
        setPhotoFile(file);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setSubmitted(false);

        if (!comment.trim() || !name.trim() || !contact.trim()) {
            setError("Please fill in your name, phone number or Order ID, and review.");
            return;
        }

        if (!isGenuine) {
            setError("Please confirm that this review is based on your genuine experience.");
            return;
        }

        setSubmitting(true);

        try {
            const formData = new FormData();
            formData.append("rating", String(rating));
            if (hiddenProduct) formData.append("product", hiddenProduct);
            if (hiddenSize) formData.append("size", hiddenSize);
            formData.append("comment", comment.trim());
            formData.append("name", name.trim());
            formData.append("contact", contact.trim());
            if (photoFile) {
                formData.append("photo", photoFile);
            }

            const res = await fetch("/api/review", {
                method: "POST",
                body: formData,
            });
            const data = await res.json().catch(() => ({}));

            if (!res.ok || !data.success) {
                setError(
                    data.message || "Could not submit your review. Please try again."
                );
                return;
            }

            setComment("");
            setName("");
            setContact("");
            setPhotoFile(null);
            setRating(5);
            setIsGenuine(false);
            setSubmitted(true);
        } catch {
            setError("Network error while submitting your review. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen bg-[#FAF8F5] pt-28 pb-24 text-[#121212]">
            <div className="mx-auto max-w-4xl px-5 md:px-8">
                {/* Page Header */}
                <div className="border-b border-[#121212]/10 pb-10 text-center">
                    <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#B8860B]">
                        Client Experiences
                    </p>
                    <h1 className="font-serif-sc mt-3 text-3xl font-semibold uppercase tracking-wide text-[#121212] md:text-4xl">
                        What Our Customers Say
                    </h1>

                    {/* Rating Summary Pill */}
                    <div className="mt-5 inline-flex items-center gap-3 border border-[#121212]/10 bg-white px-5 py-2.5">
                        <div className="flex items-center gap-1 text-[#B8860B]">
                            {[...Array(5)].map((_, i) => (
                                <Star key={i} className="h-4 w-4 fill-[#B8860B] text-[#B8860B]" />
                            ))}
                        </div>
                        <span className="text-sm font-medium text-[#121212]">
                            {averageRating} / 5.0
                        </span>
                        <span className="text-xs text-[#121212]/50">
                            ({reviews.length} Reviews)
                        </span>
                    </div>
                </div>

                {/* Customer Reviews List */}
                <section className="divide-y divide-[#121212]/10">
                    {reviews.map((review) => (
                        <article key={review.id} className="py-8">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <h2 className="text-base font-semibold text-[#121212]">
                                        {review.name}
                                    </h2>
                                    {review.verified && (
                                        <span className="inline-flex items-center gap-1 bg-[#B8860B]/10 px-2 py-0.5 text-[11px] font-medium text-[#8C6508]">
                                            <CheckCircle2 className="h-3 w-3" />
                                            Verified Buyer
                                        </span>
                                    )}
                                </div>
                                <time className="text-xs tracking-wide text-[#121212]/50">
                                    {review.date}
                                </time>
                            </div>

                            {/* Stars + Product & Size Tag */}
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-0.5">
                                    {[...Array(5)].map((_, idx) => (
                                        <Star
                                            key={idx}
                                            className={`h-3.5 w-3.5 ${idx < review.rating
                                                ? "fill-[#B8860B] text-[#B8860B]"
                                                : "text-[#121212]/20"
                                                }`}
                                        />
                                    ))}
                                </div>
                                {(review.product || review.size) && (
                                    <span className="text-xs text-[#121212]/55">
                                        • {review.product || "Nusrat Collection"}
                                        {review.size ? ` (Size ${review.size})` : ""}
                                    </span>
                                )}
                            </div>

                            {review.title && (
                                <h3 className="mt-3 text-sm font-semibold text-[#121212]">
                                    {review.title}
                                </h3>
                            )}
                            <p className="mt-1.5 text-sm leading-relaxed text-[#121212]/80">
                                “{review.comment}”
                            </p>

                            {review.photoUrl && (
                                <div className="mt-4">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={review.photoUrl}
                                        alt={`Customer photo by ${review.name}`}
                                        className="h-28 w-28 border border-[#121212]/10 object-cover"
                                    />
                                </div>
                            )}
                        </article>
                    ))}
                </section>

                {/* Write a Review Form */}
                <section
                    id="write-review"
                    className="mt-12 scroll-mt-28 border border-[#121212]/10 bg-white p-6 md:p-10"
                >
                    <div className="mb-8 border-b border-[#121212]/10 pb-5">
                        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B8860B]">
                            Share Your Feedback
                        </p>
                        <h2 className="font-serif-sc mt-1.5 text-2xl font-semibold uppercase text-[#121212]">
                            Write a Review
                        </h2>
                    </div>

                    {submitted && (
                        <div className="mb-6 border border-[#B8860B]/40 bg-[#B8860B]/10 px-4 py-3 text-sm text-[#121212]">
                            Thank you! Your review has been submitted for verification and will appear once approved.
                        </div>
                    )}

                    {error && (
                        <div className="mb-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Star Selector */}
                        <div>
                            <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                Your Overall Rating *
                            </label>
                            <div className="mt-2 flex items-center gap-1.5">
                                {[1, 2, 3, 4, 5].map((star) => {
                                    const active = (hoverRating || rating) >= star;
                                    return (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => setRating(star)}
                                            onMouseEnter={() => setHoverRating(star)}
                                            onMouseLeave={() => setHoverRating(0)}
                                            aria-label={`Rate ${star} stars`}
                                            className="p-0.5 transition-transform hover:scale-110"
                                        >
                                            <Star
                                                className={`h-6 w-6 ${active
                                                    ? "fill-[#B8860B] text-[#B8860B]"
                                                    : "text-[#121212]/25"
                                                    }`}
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Review Textarea */}
                        <div>
                            <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                Your Review *
                            </label>
                            <textarea
                                rows={4}
                                required
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="Share your thoughts on fabric quality, stitching, and fit..."
                                className="mt-2 w-full border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-3 text-sm text-[#121212] placeholder:text-[#121212]/35 focus:border-[#B8860B] focus:bg-white focus:outline-none"
                            />
                        </div>

                        {/* Name & Phone Number or Order ID */}
                        <div className="grid gap-6 md:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                    Your Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter your name"
                                    className="mt-2 w-full border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-3 text-sm text-[#121212] placeholder:text-[#121212]/35 focus:border-[#B8860B] focus:bg-white focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                    Phone Number or Order ID *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={contact}
                                    onChange={(e) => setContact(e.target.value)}
                                    placeholder="01XXXXXXXXX or NP-XXXX"
                                    className="mt-2 w-full border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-3 text-sm text-[#121212] placeholder:text-[#121212]/35 focus:border-[#B8860B] focus:bg-white focus:outline-none"
                                />
                                <p className="mt-1 text-[11px] text-[#121212]/50">
                                    Used only for Verified Buyer check — never shown publicly.
                                </p>
                            </div>
                        </div>

                        {/* Optional Photo Upload */}
                        <div>
                            <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                Add a Photo (Optional, max 5MB)
                            </label>
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                                <label className="inline-flex cursor-pointer items-center gap-2 border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-2.5 text-xs font-medium text-[#121212] transition-colors hover:border-[#B8860B] hover:bg-white">
                                    <ImagePlus className="h-4 w-4 text-[#B8860B]" />
                                    <span>{photoFile ? "Change Photo" : "Upload Photo"}</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handlePhotoChange}
                                        className="hidden"
                                    />
                                </label>
                                {photoFile && (
                                    <span className="inline-flex items-center gap-2 border border-[#B8860B]/30 bg-[#B8860B]/10 px-3 py-1.5 text-xs text-[#121212]">
                                        <span className="max-w-[200px] truncate">{photoFile.name}</span>
                                        <button
                                            type="button"
                                            onClick={() => setPhotoFile(null)}
                                            aria-label="Remove photo"
                                            className="text-[#121212]/60 hover:text-red-600"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Genuine Opinion Toggle Switch */}
                        <div className="flex items-center gap-3 pt-1">
                            <button
                                type="button"
                                role="switch"
                                aria-checked={isGenuine}
                                onClick={() => setIsGenuine(!isGenuine)}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${isGenuine ? "bg-[#B8860B]" : "bg-[#121212]/20"
                                    }`}
                            >
                                <span
                                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isGenuine ? "translate-x-4.5" : "translate-x-1"
                                        }`}
                                />
                            </button>
                            <span
                                onClick={() => setIsGenuine(!isGenuine)}
                                className="cursor-pointer select-none text-xs text-[#121212]/75"
                            >
                                This review is based on my own experience and is my genuine opinion.
                            </span>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={submitting}
                            className="cursor-pointer border border-[#121212] bg-[#121212] px-8 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:border-[#B8860B] hover:bg-[#B8860B] disabled:opacity-50"
                        >
                            {submitting ? "Submitting..." : "Submit Review"}
                        </button>
                    </form>
                </section>
            </div>
        </main>
    );
}

export default function ReviewsPage() {
    return (
        <Suspense
            fallback={
                <main className="min-h-screen bg-[#FAF8F5] pt-28 pb-24 text-[#121212]">
                    <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-[#121212]/60">
                        Loading reviews...
                    </div>
                </main>
            }
        >
            <ReviewsContent />
        </Suspense>
    );
}
