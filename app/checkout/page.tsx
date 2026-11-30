"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    fireInitiateCheckout,
    getMetaBrowserContext,
    syncMetaAdvancedMatching,
} from "@/lib/metaPixel";
import { CartItem, useCart } from "@/context/CartContext";
import {
    recordOrderSubmissionTimestamp,
    validateCheckoutSubmission,
} from "@/lib/checkoutProtection";
import { useAbandonedCheckout } from "@/hooks/useAbandonedCheckout";

const FREE_DELIVERY_THRESHOLD = 3999;

interface ConfirmedOrderSnapshot {
    orderNumber: string;
    items: Array<{
        title: string;
        size: string;
        qty: number;
        price: number;
    }>;
    deliveryArea: "inside" | "outside";
    deliveryCharge: number;
    total: number;
}

function CheckoutContent() {
    const searchParams = useSearchParams();
    const {
        items: cartItems,
        updateQty: updateCartQty,
        removeItem: removeCartItem,
        clearCart,
    } = useCart();

    const modeParam = searchParams.get("mode");
    const slug = searchParams.get("slug") || "";
    const title = searchParams.get("title") || "";
    const price = Number(searchParams.get("price")) || 0;
    const image = searchParams.get("image") || "";
    const size = searchParams.get("size") || "42";
    const initialQty = Math.max(1, Number(searchParams.get("qty")) || 1);

    const hasDirectItem = modeParam !== "cart" && Boolean(title) && price > 0;
    const isCartMode = !hasDirectItem;

    const [directQty, setDirectQty] = useState<number>(initialQty);
    const [deliveryArea, setDeliveryArea] = useState<"inside" | "outside">("inside");
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [honeypot, setHoneypot] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderSnapshot | null>(null);
    const hasFiredInitiateCheckoutRef = useRef(false);

    const activeItems: CartItem[] = hasDirectItem
        ? [
            {
                id: `${slug || title}-${size}`,
                slug,
                title,
                price,
                image,
                size,
                qty: directQty,
            },
        ]
        : cartItems;

    const subtotal = activeItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const qualifiesForFreeDelivery = isCartMode && subtotal >= FREE_DELIVERY_THRESHOLD;
    const standardDeliveryCharge = deliveryArea === "inside" ? 80 : 110;
    const deliveryCharge = qualifiesForFreeDelivery ? 0 : standardDeliveryCharge;
    const total = subtotal + deliveryCharge;
    const backHref = hasDirectItem && slug ? `/products/${slug}` : "/shop/all";

    useEffect(() => {
        if (hasFiredInitiateCheckoutRef.current || activeItems.length === 0) return;
        hasFiredInitiateCheckoutRef.current = true;
        const primaryName =
            activeItems.length === 1
                ? activeItems[0].title
                : `${activeItems[0].title} (+${activeItems.length - 1} more)`;
        fireInitiateCheckout({
            contentName: primaryName,
            value: total,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeItems.length]);

    const { captureAbandonedLead, cancelAbandonedCapture } = useAbandonedCheckout({
        snapshot: {
            name,
            address,
            color: activeItems
                .map((i) => `${i.title} (${i.size} × ${i.qty})`)
                .join(", "),
            size: activeItems[0]?.size || "",
            isComplete: Boolean(confirmedOrder),
        },
        source: isCartMode ? "Main Store Cart Checkout" : "Main Store Checkout",
        delayMs: 20000,
        onValidPhone: (cleanPhone) => {
            const { externalId } = getMetaBrowserContext();
            syncMetaAdvancedMatching({
                phone: cleanPhone,
                name,
                isInsideDhaka: deliveryArea === "inside",
                externalId,
            });
            if (!hasFiredInitiateCheckoutRef.current && activeItems.length > 0) {
                hasFiredInitiateCheckoutRef.current = true;
                const primaryName =
                    activeItems.length === 1
                        ? activeItems[0].title
                        : `${activeItems[0].title} (+${activeItems.length - 1} more)`;
                fireInitiateCheckout({
                    contentName: primaryName,
                    value: total,
                });
            }
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage("");

        if (activeItems.length === 0) {
            setErrorMessage("আপনার ব্যাগে কোনো পণ্য নেই।");
            return;
        }

        const validation = validateCheckoutSubmission({
            phone,
            name,
            address,
            honeypot,
        });

        if (!validation.ok) {
            if (!validation.isBot) {
                setErrorMessage(validation.error);
            }
            return;
        }

        const { cleanPhone } = validation;

        setIsSubmitting(true);
        try {
            const { fbp, fbc, externalId, sourceUrl } = getMetaBrowserContext();

            const orderItemsPayload = activeItems.map((item) => ({
                slug: item.slug,
                title: item.title,
                size: item.size,
                qty: item.qty,
                price: item.price,
            }));

            const primaryTitle =
                activeItems.length === 1
                    ? activeItems[0].title
                    : `${activeItems[0].title} (+${activeItems.length - 1} more)`;

            const res = await fetch("/api/order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    productName: primaryTitle,
                    productSlug: activeItems[0].slug,
                    size: activeItems[0].size,
                    quantity: activeItems.reduce((sum, item) => sum + item.qty, 0),
                    price: activeItems[0].price,
                    items: orderItemsPayload,
                    deliveryCharge,
                    delivery_charge: deliveryCharge,
                    total,
                    total_amount: total,
                    customer: {
                        name: name.trim(),
                        phone: cleanPhone,
                        address: address.trim(),
                        area: deliveryArea === "inside" ? "Inside Dhaka" : "Outside Dhaka",
                    },
                    fbp,
                    fbc,
                    external_id: externalId,
                    sourceUrl,
                    website_hp: honeypot,
                    source: isCartMode ? "Main Store Cart Checkout" : "Main Store Checkout",
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                setErrorMessage(
                    data?.error ||
                        "অর্ডার সম্পন্ন করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।"
                );
                return;
            }

            const orderNumber: string =
                data?.order_number || `NP-${Math.floor(1000 + Math.random() * 9000)}`;

            cancelAbandonedCapture();
            recordOrderSubmissionTimestamp();

            setConfirmedOrder({
                orderNumber,
                items: orderItemsPayload,
                deliveryArea,
                deliveryCharge,
                total,
            });

            if (isCartMode) {
                clearCart();
            }
        } catch {
            setErrorMessage("নেটওয়ার্ক সমস্যা। দয়া করে ইন্টারনেট সংযোগ চেক করুন।");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (confirmedOrder) {
        return (
            <main className="min-h-screen bg-[#FAF8F5] pt-[102px] text-[#121212]">
                <div className="mx-auto max-w-xl px-5 py-14 sm:py-20">
                    <div className="border border-[#C5A059]/60 bg-white p-6 text-center shadow-sm sm:p-10">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#C5A059]/40 bg-[#C5A059]/15 text-2xl text-[#C5A059]">
                            ✓
                        </div>
                        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C5A059]">
                            Order Confirmed
                        </p>
                        <h1 className="mt-2 font-serif-sc text-2xl font-semibold uppercase tracking-wide text-[#121212] sm:text-3xl">
                            Thank You, {name}!
                        </h1>
                        <p className="mt-2 font-bengali text-sm text-[#4b4b4b]">
                            আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে। আমাদের প্রতিনিধি শীঘ্রই কল করে অর্ডার কনফার্ম করবেন।
                        </p>

                        <div className="mt-6 inline-block border border-[#C5A059]/50 bg-[#FAF8F5] px-5 py-2.5">
                            <span className="text-[11px] uppercase tracking-[0.16em] text-[#666666]">
                                Order ID:{" "}
                            </span>
                            <span className="text-sm font-bold tracking-wider text-[#121212]">
                                {confirmedOrder.orderNumber}
                            </span>
                        </div>

                        <div className="mt-6 space-y-2.5 border-t border-b border-[#ededed] py-5 text-left text-xs text-[#4b4b4b]">
                            {confirmedOrder.items.map((item, idx) => (
                                <div key={`${item.title}-${item.size}-${idx}`} className="flex justify-between gap-4">
                                    <span className="font-semibold text-[#121212]">
                                        {item.title} ({item.size}) × {item.qty}
                                    </span>
                                    <span className="shrink-0 font-medium text-[#121212]">
                                        ৳{(item.price * item.qty).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                            <div className="flex justify-between gap-4 pt-1">
                                <span className="text-[#8f8f8f]">Delivery Area:</span>
                                <span className="font-medium text-[#121212]">
                                    {confirmedOrder.deliveryArea === "inside" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে"}{" "}
                                    ({confirmedOrder.deliveryCharge === 0 ? "ফ্রি ৳0" : `৳${confirmedOrder.deliveryCharge}`})
                                </span>
                            </div>
                            <div className="flex justify-between gap-4 border-t border-[#ededed] pt-2.5 text-sm font-bold text-[#121212]">
                                <span>Total (COD):</span>
                                <span className="text-[#C5A059]">৳{confirmedOrder.total.toLocaleString()}</span>
                            </div>
                        </div>

                        <Link
                            href="/shop/all"
                            className="mt-7 inline-flex h-12 w-full items-center justify-center bg-[#121212] px-6 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#C5A059] hover:text-black sm:w-auto sm:min-w-[240px]"
                        >
                            Continue Shopping
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    if (activeItems.length === 0) {
        return (
            <main className="min-h-screen bg-white pt-[102px] text-[#121212]">
                <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-5 py-24 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A059]">
                        Empty Checkout
                    </p>
                    <h1 className="mt-3 font-serif-sc text-3xl font-medium uppercase">
                        Your Bag Is Empty
                    </h1>
                    <p className="mt-2 text-sm text-[#666666]">
                        অনুগ্রহ করে আমাদের কালেকশন থেকে আপনার পছন্দের পণ্যটি নির্বাচন করুন।
                    </p>
                    <Link
                        href="/shop/all"
                        className="mt-6 inline-flex h-11 items-center justify-center bg-[#121212] px-8 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#C5A059] hover:text-black"
                    >
                        Continue Shopping
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#FAF8F5] pt-[102px] text-[#121212]">
            <div className="mx-auto max-w-6xl px-5 py-8 sm:py-12">
                <div className="mb-8 flex flex-col gap-2 border-b border-[#EAE5DB] pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C5A059]">
                            Cash On Delivery Checkout
                        </span>
                        <h1 className="mt-1 font-serif-sc text-2xl font-medium uppercase tracking-wide text-[#121212] sm:text-3xl">
                            Complete Your Order
                        </h1>
                    </div>
                    <Link
                        href={backHref}
                        className="text-xs font-medium uppercase tracking-[0.14em] text-[#4b4b4b] transition-colors hover:text-[#C5A059]"
                    >
                        ← {hasDirectItem ? "Back to Product" : "Continue Shopping"}
                    </Link>
                </div>

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                    {/* Order Summary Column */}
                    <aside className="border border-[#EAE5DB] bg-white p-5 sm:p-6 lg:col-span-5">
                        <h2 className="border-b border-[#ededed] pb-3 font-serif-sc text-lg font-semibold uppercase tracking-wider text-[#121212]">
                            Order Summary
                        </h2>

                        <div className="divide-y divide-[#ededed]">
                            {activeItems.map((item) => (
                                <div key={item.id} className="flex gap-4 py-4">
                                    <div className="relative h-24 w-20 shrink-0 overflow-hidden border border-[#ededed] bg-[#f5f5f5]">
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
                                                <p className="text-sm font-semibold text-[#121212]">
                                                    {item.title}
                                                </p>
                                                <p className="mt-1 text-xs text-[#666666]">
                                                    সাইজ:{" "}
                                                    <span className="font-semibold text-[#C5A059]">
                                                        {item.size}
                                                    </span>
                                                </p>
                                            </div>
                                            {isCartMode && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeCartItem(item.id)}
                                                    className="cursor-pointer text-[11px] text-[#8f8f8f] hover:text-red-600"
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </div>

                                        <div className="mt-3 flex items-center justify-between">
                                            <div className="flex h-9 w-28 items-center justify-between border border-[#ededed] px-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        hasDirectItem
                                                            ? setDirectQty((q) => Math.max(1, q - 1))
                                                            : updateCartQty(item.id, item.qty - 1)
                                                    }
                                                    className="cursor-pointer text-base text-[#8f8f8f] hover:text-[#121212]"
                                                    aria-label="Decrease quantity"
                                                >
                                                    -
                                                </button>
                                                <span className="text-xs font-semibold text-[#121212]">
                                                    {item.qty}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        hasDirectItem
                                                            ? setDirectQty((q) => q + 1)
                                                            : updateCartQty(item.id, item.qty + 1)
                                                    }
                                                    className="cursor-pointer text-base text-[#8f8f8f] hover:text-[#121212]"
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

                        <div className="mt-3 space-y-2.5 border-t border-[#ededed] pt-4 text-xs text-[#4b4b4b]">
                            <div className="flex justify-between">
                                <span>সাবটোটাল (Subtotal)</span>
                                <span className="font-medium text-[#121212]">
                                    ৳{subtotal.toLocaleString()}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span>ডেলিভারি চার্জ (Delivery Charge)</span>
                                {qualifiesForFreeDelivery ? (
                                    <span className="flex items-center gap-1.5">
                                        <span className="text-[#8f8f8f] line-through">
                                            ৳{standardDeliveryCharge}
                                        </span>
                                        <span className="font-bold text-[#C5A059]">ফ্রি (০৳)</span>
                                    </span>
                                ) : (
                                    <span className="font-medium text-[#121212]">
                                        ৳{deliveryCharge}
                                    </span>
                                )}
                            </div>
                            {qualifiesForFreeDelivery && (
                                <p className="font-bengali text-[11px] font-medium text-[#C5A059]">
                                    ✓ ৳৩,৯৯৯+ অর্ডারে ফ্রি হোম ডেলিভারি প্রযোজ্য হয়েছে!
                                </p>
                            )}
                            <div className="flex justify-between border-t border-[#ededed] pt-3 text-base font-bold text-[#121212]">
                                <span>সর্বমোট (Total)</span>
                                <span className="text-[#C5A059]">৳{total.toLocaleString()}</span>
                            </div>
                        </div>
                    </aside>

                    {/* Customer Details Form Column */}
                    <section className="border border-[#EAE5DB] bg-white p-5 sm:p-7 lg:col-span-7">
                        <h2 className="border-b border-[#ededed] pb-3 font-serif-sc text-lg font-semibold uppercase tracking-wider text-[#121212]">
                            Customer Details
                        </h2>

                        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-5">
                            <div className="hidden" aria-hidden="true">
                                <input
                                    type="text"
                                    name="website_hp"
                                    tabIndex={-1}
                                    autoComplete="off"
                                    value={honeypot}
                                    onChange={(e) => setHoneypot(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#121212]">
                                    আপনার নাম (FULL NAME) *
                                </label>
                                <input
                                    required
                                    type="text"
                                    placeholder="e.g. মোঃ তানভীর আহমেদ"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="h-11 w-full border border-[#ededed] bg-[#fafafa] px-3.5 text-sm text-[#121212] outline-none transition-colors focus:border-[#C5A059] focus:bg-white"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#121212]">
                                    মোবাইল নম্বর (PHONE NUMBER) *
                                </label>
                                <input
                                    required
                                    type="tel"
                                    placeholder="01XXXXXXXXX"
                                    value={phone}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setPhone(val);
                                        captureAbandonedLead(val);
                                    }}
                                    onBlur={() => captureAbandonedLead(phone)}
                                    className="h-11 w-full border border-[#ededed] bg-[#fafafa] px-3.5 text-sm text-[#121212] outline-none transition-colors focus:border-[#C5A059] focus:bg-white"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#121212]">
                                    ডেলিভারি এলাকা (DELIVERY AREA) *
                                </label>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <label
                                        className={`flex cursor-pointer items-center justify-between border p-3.5 text-xs transition-all ${deliveryArea === "inside"
                                                ? "border-[#C5A059] bg-[#C5A059]/10 font-semibold text-[#121212]"
                                                : "border-[#ededed] bg-[#fafafa] text-[#4b4b4b] hover:border-[#C5A059]/50"
                                            }`}
                                    >
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="radio"
                                                name="deliveryArea"
                                                checked={deliveryArea === "inside"}
                                                onChange={() => setDeliveryArea("inside")}
                                                className="accent-[#C5A059]"
                                            />
                                            ঢাকার ভেতরে
                                        </span>
                                        <span className="font-bold text-[#C5A059]">
                                            {qualifiesForFreeDelivery ? "ফ্রি (০৳)" : "৳80"}
                                        </span>
                                    </label>

                                    <label
                                        className={`flex cursor-pointer items-center justify-between border p-3.5 text-xs transition-all ${deliveryArea === "outside"
                                                ? "border-[#C5A059] bg-[#C5A059]/10 font-semibold text-[#121212]"
                                                : "border-[#ededed] bg-[#fafafa] text-[#4b4b4b] hover:border-[#C5A059]/50"
                                            }`}
                                    >
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="radio"
                                                name="deliveryArea"
                                                checked={deliveryArea === "outside"}
                                                onChange={() => setDeliveryArea("outside")}
                                                className="accent-[#C5A059]"
                                            />
                                            ঢাকার বাইরে
                                        </span>
                                        <span className="font-bold text-[#C5A059]">
                                            {qualifiesForFreeDelivery ? "ফ্রি (০৳)" : "৳110"}
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#121212]">
                                    সম্পূর্ণ ঠিকানা (FULL DELIVERY ADDRESS) *
                                </label>
                                <textarea
                                    required
                                    rows={3}
                                    placeholder="বাড়ি নম্বর, রোড নম্বর, এলাকা, জেলা"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    className="w-full border border-[#ededed] bg-[#fafafa] px-3.5 py-2.5 text-sm text-[#121212] outline-none transition-colors focus:border-[#C5A059] focus:bg-white"
                                />
                            </div>

                            {errorMessage && (
                                <p className="border-l-2 border-red-600 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                                    {errorMessage}
                                </p>
                            )}

                            <div>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex min-h-[50px] w-full cursor-pointer items-center justify-center bg-[#121212] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#C5A059] hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isSubmitting
                                        ? "অর্ডার প্রক্রিয়াধীন..."
                                        : "অর্ডার নিশ্চিত করুন (CONFIRM ORDER)"}
                                </button>
                                <p className="mt-2.5 text-center font-bengali text-xs text-[#666666]">
                                    এক টাকাও অগ্রিম ছাড়া ডেলিভারিম্যানের সামনে চেক করে পেমেন্ট করুন
                                </p>
                            </div>
                        </form>
                    </section>
                </div>
            </div>
        </main>
    );
}

export default function CheckoutPage() {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-[#FAF8F5] text-xs uppercase tracking-widest text-[#8f8f8f]">
                    Loading Checkout...
                </main>
            }
        >
            <CheckoutContent />
        </Suspense>
    );
}
