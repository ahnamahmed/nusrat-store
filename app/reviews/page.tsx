"use client";

import { useState } from "react";
import { Star, CheckCircle2 } from "lucide-react";

interface Review {
    id: string;
    name: string;
    date: string;
    rating: number;
    title: string;
    product?: string;
    comment: string;
    verified: boolean;
}

const INITIAL_REVIEWS: Review[] = [
    {
        id: "1",
        name: "Tanvir Hasan",
        date: "November 04, 2026",
        rating: 5,
        title: "কাপড়ের মান ও এমব্রয়ডারি অসাধারণ",
        product: "Nusrat Embroidery Dark Teal",
        comment:
            "পাঞ্জাবির কাপড়ের কোয়ালিটি এবং ফিনিশিং খুবই ভালো লেগেছে। ছবিতে যেমন দেখেছিলাম, হাতে পাওয়ার পরও তেমনই পেয়েছি। প্যাকেজিংও খুব প্রিমিয়াম ছিল। নুসরাত থেকে আবারও কেনাকাটা করার ইচ্ছা আছে।",
        verified: true,
    },
    {
        id: "2",
        name: "Mahmudul Karim",
        date: "October 22, 2026",
        rating: 5,
        title: "Perfect fitting & comfortable fabric",
        product: "Nusrat Embroidery Sage Green",
        comment:
            "Ordered size L and the tailoring is spot on. The double threadwork on the collar and placket looks very refined in person without feeling heavy.",
        verified: true,
    },
    {
        id: "3",
        name: "Sajid Rahman",
        date: "October 11, 2026",
        rating: 5,
        title: "ডেলিভারি খুব দ্রুত পেয়েছি",
        product: "Nusrat Embroidery Black",
        comment:
            "ঢাকার ভেতরে পরদিনই ডেলিভারি পেয়েছি। কালো রঙের ওপর গোল্ডেন কাজটা একদম নিখুঁত। গিফট দেওয়ার জন্য দারুণ একটি কালেকশন।",
        verified: true,
    },
];

export default function ReviewsPage() {
    const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
    const [rating, setRating] = useState<number>(5);
    const [hoverRating, setHoverRating] = useState<number>(0);
    const [title, setTitle] = useState("");
    const [product, setProduct] = useState("");
    const [comment, setComment] = useState("");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [isGenuine, setIsGenuine] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");

    const averageRating = (
        reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
    ).toFixed(1);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!title.trim() || !comment.trim() || !name.trim() || !email.trim()) {
            setError("Please fill in all required fields.");
            return;
        }

        if (!isGenuine) {
            setError("Please confirm that this review is based on your genuine experience.");
            return;
        }

        setSubmitting(true);

        const newReview: Review = {
            id: Date.now().toString(),
            name: name.trim(),
            date: new Date().toLocaleDateString("en-US", {
                month: "long",
                day: "2-digit",
                year: "numeric",
            }),
            rating,
            title: title.trim(),
            product: product.trim() || undefined,
            comment: comment.trim(),
            verified: false,
        };

        try {
            // Optional: connect /api/review later to log into Google Sheets
            await fetch("/api/review", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...newReview, email: email.trim() }),
            }).catch(() => null);
        } finally {
            setReviews((prev) => [newReview, ...prev]);
            setTitle("");
            setProduct("");
            setComment("");
            setName("");
            setEmail("");
            setRating(5);
            setIsGenuine(false);
            setSubmitting(false);
            setSubmitted(true);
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

                            {/* Stars + Product Tag */}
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
                                {review.product && (
                                    <span className="text-xs text-[#121212]/55">
                                        • {review.product}
                                    </span>
                                )}
                            </div>

                            <h3 className="mt-3 text-sm font-semibold text-[#121212]">
                                {review.title}
                            </h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#121212]/80">
                                “{review.comment}”
                            </p>
                        </article>
                    ))}
                </section>

                {/* Write a Review Form */}
                <section className="mt-12 border border-[#121212]/10 bg-white p-6 md:p-10">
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
                            Thank you! Your review has been published above.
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

                        {/* Review Title & Product */}
                        <div className="grid gap-6 md:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                    Title of Your Review *
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Summarize your experience"
                                    className="mt-2 w-full border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-3 text-sm text-[#121212] placeholder:text-[#121212]/35 focus:border-[#B8860B] focus:bg-white focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                    Panjabi / Collection (Optional)
                                </label>
                                <input
                                    type="text"
                                    value={product}
                                    onChange={(e) => setProduct(e.target.value)}
                                    placeholder="e.g., Embroidery Collection - Dark Teal"
                                    className="mt-2 w-full border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-3 text-sm text-[#121212] placeholder:text-[#121212]/35 focus:border-[#B8860B] focus:bg-white focus:outline-none"
                                />
                            </div>
                        </div>

                        {/* Review Textarea */}
                        <div>
                            <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                Your Review *
                            </label>
                            <textarea
                                rows={4}
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="Share your thoughts on fabric quality, stitching, and fit..."
                                className="mt-2 w-full border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-3 text-sm text-[#121212] placeholder:text-[#121212]/35 focus:border-[#B8860B] focus:bg-white focus:outline-none"
                            />
                        </div>

                        {/* Name & Email */}
                        <div className="grid gap-6 md:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                    Your Name *
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter your name"
                                    className="mt-2 w-full border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-3 text-sm text-[#121212] placeholder:text-[#121212]/35 focus:border-[#B8860B] focus:bg-white focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[#121212]/80">
                                    Your Email *
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    className="mt-2 w-full border border-[#121212]/15 bg-[#FAF8F5]/60 px-4 py-3 text-sm text-[#121212] placeholder:text-[#121212]/35 focus:border-[#B8860B] focus:bg-white focus:outline-none"
                                />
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
                                className="cursor-pointer text-xs text-[#121212]/75 select-none"
                            >
                                This review is based on my own experience and is my genuine opinion.
                            </span>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={submitting}
                            className="border border-[#121212] bg-[#121212] px-8 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:border-[#B8860B] hover:bg-[#B8860B] disabled:opacity-50"
                        >
                            {submitting ? "Submitting..." : "Submit Review"}
                        </button>
                    </form>
                </section>
            </div>
        </main>
    );
}