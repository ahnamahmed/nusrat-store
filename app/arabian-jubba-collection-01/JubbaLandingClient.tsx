"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MetaPixelScript } from "@/components/MetaPixelScript";
import { optimizeSanityUrl } from "@/lib/sanityImage";
import { ShopProduct } from "@/data/shopProducts";
import { getMetaBrowserContext, syncMetaAdvancedMatching } from "@/lib/metaPixel";
import { getSizeHelperText } from "@/lib/sizeHelper";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import {
    recordOrderSubmissionTimestamp,
    validateCheckoutSubmission,
} from "@/lib/checkoutProtection";
import { useAbandonedCheckout } from "@/hooks/useAbandonedCheckout";

interface JubbaLandingClientProps {
    initialProducts: ShopProduct[];
}

interface OrderItemRow {
    rowId: string;
    productId: string;
    productSlug: string;
    title: string;
    price: number;
    image: string;
    size: string;
    qty: number;
}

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

const DEFAULT_JUBBA_SIZES = [
    "52 - S",
    "52 - M",
    "52 - L",
    "54 - S",
    "54 - M",
    "54 - L",
    "56 - S",
    "56 - M",
    "56 - L",
];

const FREE_DELIVERY_THRESHOLD = 3999;

const JUBBA_SIZE_GUIDE_ROWS = [
    { size: "52 - S", height: `৫'২" – ৫'৪"`, length: `৫২"`, chest: `৪২"`, sleeve: `২৩.৫"`, fit: "Slim" },
    { size: "52 - M", height: `৫'২" – ৫'৪"`, length: `৫২"`, chest: `৪৪"`, sleeve: `২৩.৫"`, fit: "Regular" },
    { size: "52 - L", height: `৫'২" – ৫'৪"`, length: `৫২"`, chest: `৪৬"`, sleeve: `২৩.৫"`, fit: "Loose", tierEnd: true },
    { size: "54 - S", height: `৫'৫" – ৫'৭"`, length: `৫৪"`, chest: `৪২"`, sleeve: `২৫"`, fit: "Slim" },
    { size: "54 - M", height: `৫'৫" – ৫'৭"`, length: `৫৪"`, chest: `৪৪"`, sleeve: `২৫"`, fit: "Regular" },
    { size: "54 - L", height: `৫'৫" – ৫'৭"`, length: `৫৪"`, chest: `৪৬"`, sleeve: `২৫"`, fit: "Loose", tierEnd: true },
    { size: "56 - S", height: `৫'৮" – ৫'১০"`, length: `৫৬"`, chest: `৪২"`, sleeve: `২৬"`, fit: "Slim" },
    { size: "56 - M", height: `৫'৮" – ৫'১০"`, length: `৫৬"`, chest: `৪৪"`, sleeve: `২৬"`, fit: "Regular" },
    { size: "56 - L", height: `৫'৮" – ৫'১০"`, length: `৫৬"`, chest: `৪৬"`, sleeve: `২৬"`, fit: "Loose" },
];

function normalizeSizeKey(size: string): string {
    return size
        .trim()
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/\s*-\s*/g, " - ")
        .replace(/\s+/g, " ")
        .toUpperCase();
}

const JUBBA_SIZE_FALLBACK_MAP: Record<string, { height: string; fit: string }> = {
    "52 - S": { height: `৫'২" – ৫'৪"`, fit: "Slim" },
    "52 - M": { height: `৫'২" – ৫'৪"`, fit: "Regular" },
    "52 - L": { height: `৫'২" – ৫'৪"`, fit: "Loose" },
    "54 - S": { height: `৫'৫" – ৫'৭"`, fit: "Slim" },
    "54 - M": { height: `৫'৫" – ৫'৭"`, fit: "Regular" },
    "54 - L": { height: `৫'৫" – ৫'৭"`, fit: "Loose" },
    "56 - S": { height: `৫'৮" – ৫'১০"`, fit: "Slim" },
    "56 - M": { height: `৫'৮" – ৫'১০"`, fit: "Regular" },
    "56 - L": { height: `৫'৮" – ৫'১০"`, fit: "Loose" },
};

const JUBBA_SIZE_GUIDE_BY_SIZE = new Map(
    JUBBA_SIZE_GUIDE_ROWS.map((row) => [normalizeSizeKey(row.size), row])
);

function getColorLabel(name: string): string {
    const cleaned = name
        .replace(/nusrat/gi, "")
        .replace(/arabian/gi, "")
        .replace(/jubba/gi, "")
        .replace(/thobe/gi, "")
        .replace(/^[\s\-–]+/, "")
        .trim();
    return cleaned || name;
}

function getJubbaTierBadge(
    name: string,
    slug: string
): { label: string; className: string } | null {
    const haystack = `${name} ${slug}`.toLowerCase();
    if (haystack.includes("ash grey") || haystack.includes("sand beige")) {
        return {
            label: "BEST SELLER",
            className:
                "bg-gold text-[#121212] border border-gold-dark/20 shadow-sm",
        };
    }
    if (
        haystack.includes("charcoal black") ||
        haystack.includes("pure white") ||
        haystack.includes("cream")
    ) {
        return {
            label: "POPULAR",
            className:
                "bg-[#121212]/90 text-gold border border-gold/50",
        };
    }
    if (haystack.includes("deep teal") || haystack.includes("sand stone") || haystack.includes("navy blue") || haystack.includes("brown")) {
        return {
            label: "SIGNATURE",
            className:
                "bg-[#121212]/75 text-white/95 border border-white/15",
        };
    }
    return null;
}

function getProductSizes(product?: ShopProduct): string[] {
    if (product?.sizes && product.sizes.length > 0) {
        return product.sizes.map(String);
    }
    return DEFAULT_JUBBA_SIZES;
}

function getDefaultSizeForProduct(product?: ShopProduct): string {
    const sizes = getProductSizes(product);
    return sizes.includes("54 - M") ? "54 - M" : sizes[0] || "54 - M";
}

function buildRowFromProduct(product: ShopProduct, rowId: string): OrderItemRow {
    return {
        rowId,
        productId: product._id || product.slug,
        productSlug: product.slug,
        title: product.name,
        price: product.price || 2350,
        image: product.frontImage || "/products/jubba-black-front.webp",
        size: getDefaultSizeForProduct(product),
        qty: 1,
    };
}

export default function JubbaLandingClient({ initialProducts }: JubbaLandingClientProps) {
    const products = initialProducts;
    const formRef = useRef<HTMLDivElement>(null);
    const lastViewedIdRef = useRef<string | null>(null);
    const rowCounterRef = useRef(1);

    const [orderItems, setOrderItems] = useState<OrderItemRow[]>(() =>
        products[0] ? [buildRowFromProduct(products[0], "row-1")] : []
    );
    const [hasInteractedWithItems, setHasInteractedWithItems] = useState(false);
    const [hasSelectedColor, setHasSelectedColor] = useState(false);
    const [hasSelectedSize, setHasSelectedSize] = useState(false);
    const [deliveryArea, setDeliveryArea] = useState<"inside" | "outside">("inside");

    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customerAddress, setCustomerAddress] = useState("");
    const [honeypot, setHoneypot] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderSnapshot | null>(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [hasTrackedCheckout, setHasTrackedCheckout] = useState(false);
    const [newsletterPhone, setNewsletterPhone] = useState("");
    const [newsletterError, setNewsletterError] = useState("");
    const [newsletterStatus, setNewsletterStatus] = useState<
        "idle" | "loading" | "success" | "error"
    >("idle");

    const primaryItem = orderItems[0];
    const totalQty = orderItems.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const qualifiesForFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
    const standardDeliveryCharge = deliveryArea === "inside" ? 80 : 110;
    const deliveryCharge = qualifiesForFreeDelivery ? 0 : standardDeliveryCharge;
    const grandTotal = subtotal + deliveryCharge;

    // Fire ViewContent only when viewing a different Jubba color
    useEffect(() => {
        if (!primaryItem) return;
        const viewedId = primaryItem.productId || primaryItem.productSlug;
        if (!viewedId || lastViewedIdRef.current === viewedId) return;

        const fireViewContent = () => {
            const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
            if (!fbq) return false;

            lastViewedIdRef.current = viewedId;
            fbq("track", "ViewContent", {
                content_ids: [viewedId],
                content_name: primaryItem.title,
                content_type: "product",
                currency: "BDT",
                value: primaryItem.price,
            });
            return true;
        };

        if (fireViewContent()) return;

        let attempts = 0;
        const maxAttempts = 15;
        const timer = window.setInterval(() => {
            attempts += 1;
            if (fireViewContent() || attempts >= maxAttempts) {
                window.clearInterval(timer);
            }
        }, 200);

        return () => window.clearInterval(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [primaryItem?.productId]);

    const nextRowId = () => {
        rowCounterRef.current += 1;
        return `row-${rowCounterRef.current}`;
    };

    const handleSelectFromCard = (product: ShopProduct) => {
        setOrderItems((prev) => {
            if (!hasInteractedWithItems && prev.length === 1) {
                return [buildRowFromProduct(product, prev[0].rowId)];
            }

            const defaultSize = getDefaultSizeForProduct(product);
            const existingIdx = prev.findIndex(
                (row) => row.productSlug === product.slug && row.size === defaultSize
            );
            if (existingIdx >= 0) {
                const updated = [...prev];
                updated[existingIdx] = {
                    ...updated[existingIdx],
                    qty: updated[existingIdx].qty + 1,
                };
                return updated;
            }

            return [...prev, buildRowFromProduct(product, nextRowId())];
        });
        setHasInteractedWithItems(true);
        setHasSelectedColor(true);
        formRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleAddRow = () => {
        if (products.length === 0) return;
        const nextProduct =
            products[orderItems.length % products.length] || products[0];
        setOrderItems((prev) => [...prev, buildRowFromProduct(nextProduct, nextRowId())]);
        setHasInteractedWithItems(true);
    };

    const handleRowProductChange = (rowId: string, newSlug: string) => {
        const target = products.find((p) => p.slug === newSlug);
        if (!target) return;

        setHasInteractedWithItems(true);
        setHasSelectedColor(true);
        setOrderItems((prev) =>
            prev.map((row) => {
                if (row.rowId !== rowId) return row;
                const targetSizes = getProductSizes(target);
                const nextSize = targetSizes.includes(row.size)
                    ? row.size
                    : getDefaultSizeForProduct(target);
                return {
                    ...row,
                    productId: target._id || target.slug,
                    productSlug: target.slug,
                    title: target.name,
                    price: target.price || 2350,
                    image: target.frontImage || row.image,
                    size: nextSize,
                };
            })
        );
    };

    const handleRowSizeChange = (rowId: string, newSize: string) => {
        setHasInteractedWithItems(true);
        setHasSelectedSize(true);
        setOrderItems((prev) =>
            prev.map((row) => (row.rowId === rowId ? { ...row, size: newSize } : row))
        );
    };

    const handleRowQtyChange = (rowId: string, delta: number) => {
        setHasInteractedWithItems(true);
        setOrderItems((prev) =>
            prev.map((row) =>
                row.rowId === rowId
                    ? { ...row, qty: Math.max(1, row.qty + delta) }
                    : row
            )
        );
    };

    const handleRemoveRow = (rowId: string) => {
        setHasInteractedWithItems(true);
        setOrderItems((prev) =>
            prev.length > 1 ? prev.filter((row) => row.rowId !== rowId) : prev
        );
    };

    const scrollToProducts = () => {
        document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth" });
    };

    const trackInitiateCheckout = () => {
        if (!hasTrackedCheckout && orderItems.length > 0 && typeof window !== "undefined") {
            const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
            if (fbq) {
                const contentIds = Array.from(
                    new Set(orderItems.map((item) => item.productId || item.productSlug))
                );
                const contentName =
                    orderItems.length === 1
                        ? orderItems[0].title
                        : `${orderItems[0].title} (+${orderItems.length - 1} more)`;

                fbq("track", "InitiateCheckout", {
                    content_ids: contentIds,
                    content_name: contentName,
                    content_type: "product",
                    num_items: totalQty,
                    contents: orderItems.map((i) => ({
                        id: i.productId || i.productSlug,
                        quantity: i.qty,
                        item_price: i.price,
                    })),
                    currency: "BDT",
                    value: grandTotal,
                });
                setHasTrackedCheckout(true);
            }
        }
    };

    const { captureAbandonedLead, cancelAbandonedCapture } = useAbandonedCheckout({
        snapshot: {
            name: customerName,
            address: customerAddress,
            color: orderItems.map((i) => `${i.title} (${i.size} × ${i.qty})`).join(", "),
            size: primaryItem?.size || "",
            isComplete: Boolean(confirmedOrder),
        },
        source: "arabian-jubba-landing",
        delayMs: 20000,
        onValidPhone: (cleanPhone) => {
            const { externalId } = getMetaBrowserContext();
            syncMetaAdvancedMatching({
                phone: cleanPhone,
                name: customerName,
                isInsideDhaka: deliveryArea === "inside",
                externalId,
            });
            trackInitiateCheckout();
        },
    });

    const handlePhoneBlur = () => {
        captureAbandonedLead(customerPhone);
    };

    const handleNewsletterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const cleaned = newsletterPhone.trim().replace(/[\s-]/g, "");
        if (!/^(?:\+?880|0)1[3-9]\d{8}$/.test(cleaned)) {
            setNewsletterError("সঠিক ১১ ডিজিটের WhatsApp নম্বর দিন (যেমন: 017XXXXXXXX)");
            setNewsletterStatus("error");
            return;
        }

        const normalizedPhone = cleaned.startsWith("+880")
            ? cleaned.slice(1)
            : cleaned.startsWith("880")
                ? cleaned
                : `88${cleaned}`;

        setNewsletterError("");
        setNewsletterStatus("loading");
        try {
            const eventId =
                typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                    ? `lead_${crypto.randomUUID()}`
                    : `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            const { fbp, fbc, externalId, sourceUrl } = getMetaBrowserContext();

            const res = await fetch("/api/newsletter", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    phone: normalizedPhone,
                    source: "arabian-jubba-collection-01",
                    eventId,
                    fbp,
                    fbc,
                    external_id: externalId,
                    sourceUrl,
                }),
            });

            if (res.ok) {
                setNewsletterStatus("success");
                syncMetaAdvancedMatching({ phone: normalizedPhone, externalId });
                setNewsletterPhone("");
                const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
                if (fbq) {
                    fbq(
                        "track",
                        "Lead",
                        { content_name: "WhatsApp Collection Alert" },
                        { eventID: eventId }
                    );
                }
            } else {
                setNewsletterError("সাবস্ক্রাইব করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।");
                setNewsletterStatus("error");
            }
        } catch {
            setNewsletterError("সাবস্ক্রাইব করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।");
            setNewsletterStatus("error");
        }
    };

    const handleOrderSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (orderItems.length === 0) return;

        setIsSubmitting(true);
        setErrorMessage("");

        const validation = validateCheckoutSubmission({
            phone: customerPhone,
            name: customerName,
            address: customerAddress,
            honeypot,
        });

        if (!validation.ok) {
            if (!validation.isBot) {
                setErrorMessage(validation.error);
            }
            setIsSubmitting(false);
            return;
        }

        const { cleanPhone } = validation;

        try {
            const { fbp, fbc, externalId, sourceUrl } = getMetaBrowserContext();
            const itemsPayload = orderItems.map((item) => ({
                slug: item.productSlug,
                title: item.title,
                size: item.size,
                qty: item.qty,
                price: item.price,
            }));

            const summaryName =
                orderItems.length === 1
                    ? orderItems[0].title
                    : `${orderItems[0].title} (+${orderItems.length - 1} more)`;

            const payload = {
                productName: summaryName,
                productSlug: orderItems[0].productSlug,
                size: orderItems[0].size,
                quantity: totalQty,
                price: orderItems[0].price,
                items: itemsPayload,
                deliveryCharge,
                delivery_charge: deliveryCharge,
                total: grandTotal,
                total_amount: grandTotal,
                customer: {
                    name: customerName,
                    phone: cleanPhone,
                    address: customerAddress,
                    area: deliveryArea === "inside" ? "Inside Dhaka" : "Outside Dhaka",
                },
                fbp,
                fbc,
                external_id: externalId,
                sourceUrl,
                website_hp: honeypot,
                source: "arabian-jubba-landing",
            };

            const res = await fetch("/api/order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json().catch(() => ({}));

            if (res.ok) {
                cancelAbandonedCapture();
                recordOrderSubmissionTimestamp();

                const orderNumber: string =
                    data?.order_number || `NP-${Math.floor(1000 + Math.random() * 9000)}`;

                syncMetaAdvancedMatching({
                    phone: cleanPhone,
                    name: customerName,
                    isInsideDhaka: deliveryArea === "inside",
                    externalId,
                });

                setConfirmedOrder({
                    orderNumber,
                    items: itemsPayload,
                    deliveryArea,
                    deliveryCharge,
                    total: grandTotal,
                });
                window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
                setErrorMessage(
                    data?.error ||
                    data?.message ||
                    "অর্ডার সম্পন্ন করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।"
                );
            }
        } catch {
            setErrorMessage("নেটওয়ার্ক সমস্যা। দয়া করে ইন্টারনেট সংযোগ চেক করুন।");
        } finally {
            setIsSubmitting(false);
        }
    };

    const heroImage = "/products/jubba-cover.webp";

    return (
        <div className="min-h-screen bg-[#FCFAF6] font-bengali text-[#121212] selection:bg-gold selection:text-black">
            <MetaPixelScript />

            <div className="sticky top-0 z-50 w-full">
                <AnnouncementBar />
            </div>

            <main className="mx-auto max-w-[920px] px-3.5 py-6 sm:px-6 sm:py-10">
                {confirmedOrder ? (
                    <div className="my-10 border-2 border-gold bg-white p-6 text-center shadow-lg sm:p-8">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/15 text-2xl text-gold">
                            ✓
                        </div>
                        <h1 className="mt-4 text-xl font-bold text-[#121212] sm:text-2xl">
                            আপনার অর্ডারটি সফল হয়েছে!
                        </h1>
                        <p className="mt-1.5 text-xs text-[#4b4b4b] sm:text-sm">
                            ধন্যবাদ <strong>{customerName}</strong>! আমাদের প্রতিনিধি খুব দ্রুত কল করে অর্ডার কনফার্ম করবেন।
                        </p>
                        <div className="mt-4 inline-block rounded border border-gold/40 bg-[#FAF8F5] px-4 py-1.5 text-xs font-bold text-[#121212]">
                            Order ID: <span className="text-gold">{confirmedOrder.orderNumber}</span>
                        </div>

                        <div className="mx-auto mt-5 max-w-md space-y-2 rounded border border-[#ededed] bg-[#fafafa] p-4 text-left text-xs leading-relaxed">
                            {confirmedOrder.items.map((item, idx) => (
                                <div key={`${item.title}-${item.size}-${idx}`} className="flex justify-between gap-3">
                                    <span>
                                        <strong>{item.title}</strong> ({item.size}) × {item.qty}
                                    </span>
                                    <span className="shrink-0 font-semibold">
                                        ৳{(item.price * item.qty).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                            <div className="border-t border-[#ededed] pt-2">
                                ডেলিভারি: <strong>{confirmedOrder.deliveryArea === "inside" ? "ঢাকা সিটি" : "ঢাকার বাইরে"}</strong>{" "}
                                ({confirmedOrder.deliveryCharge === 0 ? "ফ্রি ০৳" : `৳${confirmedOrder.deliveryCharge}`})
                            </div>
                            <p className="pt-1 text-xs font-bold text-gold">
                                সর্বমোট প্রদেয়: ৳{confirmedOrder.total.toLocaleString()} (ক্যাশ অন ডেলিভারি)
                            </p>
                        </div>

                        <Link
                            href="/"
                            className="mt-5 inline-block rounded bg-gold px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#121212] hover:bg-gold-hover hover:text-white"
                        >
                            হোমপেজে ফিরে যান
                        </Link>
                    </div>
                ) : (
                    <div className="flex flex-col gap-8 sm:gap-12">
                        {/* Hero Announcement */}
                        <section className="flex flex-col items-center text-center">
                            <span className="rounded-full border border-gold/40 bg-gold/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">
                                NUSRAT ARABIAN JUBBA COLLECTION
                            </span>
                            <h1 className="mt-3 text-xl font-bold leading-snug text-[#121212] sm:text-3xl">
                                প্রিমিয়াম এরাবিয়ান জুব্বা <br />
                                <span className="text-gold">নিখুঁত এরাবিয়ান কাট ও কলার স্টিচিং</span>
                            </h1>
                            <p className="mt-1.5 text-xs text-[#666666]">
                                Breathable Fabric • Minimal Collar Stitching • Wrinkle-Free Finish
                            </p>

                            <div className="relative mt-4 aspect-3/4 w-full max-w-[300px] overflow-hidden rounded-xl border border-gold/30 bg-white p-2 shadow-md">
                                <div className="relative h-full w-full overflow-hidden rounded-lg">
                                    <Image
                                        src={heroImage}
                                        alt={primaryItem?.title || "Nusrat Arabian Jubba"}
                                        fill
                                        priority
                                        sizes="300px"
                                        quality={90}
                                        className="object-cover object-center"
                                    />
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={scrollToProducts}
                                className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-full border border-gold bg-gold px-6 py-2 text-[11px] font-bold uppercase tracking-wider text-[#121212] shadow-xs transition-all hover:bg-gold-hover hover:text-white"
                            >
                                ৯টি এক্সক্লুসিভ কালার দেখুন
                            </button>
                        </section>

                        {/* Why Us Cards */}
                        <section className="flex flex-col items-center text-center">
                            <h2 className="text-lg font-bold text-[#121212] sm:text-2xl">
                                কেন নুসরাতের এরাবিয়ান জুব্বা আলাদা?
                            </h2>
                            <p className="mt-1 text-[11px] text-[#777777]">
                                প্রতিটি জুব্বা নিজস্ব দক্ষ কারিগর দ্বারা নিখুঁত এরাবিয়ান কাটে তৈরি করা হয়
                            </p>

                            <div className="mt-5 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="flex flex-col items-center rounded-lg border border-gold/20 bg-white p-4 shadow-2xs">
                                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#B6893B]/25 bg-[#FAF6EE] text-[#B6893B]">
                                        <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                            <path d="M3 8c3-2 6 2 9 0s6 2 9 0" />
                                            <path d="M3 12c3-2 6 2 9 0s6 2 9 0" />
                                            <path d="M3 16c3-2 6 2 9 0s6 2 9 0" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xs font-bold text-[#121212]">Breathable Fabric</h3>
                                    <p className="mt-1 text-[11px] leading-relaxed text-[#666666]">
                                        সফট ও রিঙ্কেল-ফ্রি প্রিমিয়াম ফেব্রিক যা সারাদিনের আরামদায়ক পরিধান নিশ্চিত করে
                                    </p>
                                </div>

                                <div className="flex flex-col items-center rounded-lg border border-gold/20 bg-white p-4 shadow-2xs">
                                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#B6893B]/25 bg-[#FAF6EE] text-[#B6893B]">
                                        <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                            <path d="M8 4h8l4 4-2.5 2.5L16 9v11H8V9l-1.5 1.5L4 8l4-4z" />
                                            <path d="M12 4v6" />
                                            <circle cx="12" cy="7.5" r="0.6" fill="currentColor" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xs font-bold text-[#121212]">Precise Arabian Cut</h3>
                                    <p className="mt-1 text-[11px] leading-relaxed text-[#666666]">
                                        আসল এরাবিয়ান প্যাটার্নে তৈরি, যা আপনাকে দেবে রাজকীয় ও পরিপাটি লুক
                                    </p>
                                </div>

                                <div className="flex flex-col items-center rounded-lg border border-gold/20 bg-white p-4 shadow-2xs">
                                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#B6893B]/25 bg-[#FAF6EE] text-[#B6893B]">
                                        <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                            <circle cx="6" cy="6" r="3" />
                                            <circle cx="6" cy="18" r="3" />
                                            <line x1="20" y1="4" x2="8.12" y2="15.88" />
                                            <line x1="14.47" y1="14.48" x2="20" y2="20" />
                                            <line x1="8.12" y1="8.12" x2="12" y2="12" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xs font-bold text-[#121212]">Fine Finishing</h3>
                                    <p className="mt-1 text-[11px] leading-relaxed text-[#666666]">
                                        মিনিমাল কলার স্টিচিং, নিখুঁত সেলাই ও প্রিমিয়াম ফিনিশিং
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* 9-Color Sanity Jubba Showcase */}
                        <section id="products-section" className="flex flex-col items-center scroll-mt-6">
                            <h2 className="text-lg font-bold text-[#121212] sm:text-2xl">
                                আমাদের এক্সক্লুসিভ এরাবিয়ান জুব্বা কালেকশন
                            </h2>
                            <p className="mt-1 text-[11px] text-[#777777]">
                                জুব্বার আসল ছবি ও সাইজ বেছে নিয়ে অর্ডার করতে পারবেন
                            </p>

                            <div className="mt-5 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                                {products.map((prod) => {
                                    const badge = getJubbaTierBadge(prod.name, prod.slug);
                                    return (
                                        <div
                                            key={prod.slug}
                                            className="flex flex-col overflow-hidden rounded-lg border border-[#ededed] bg-white shadow-2xs transition-all hover:border-gold"
                                        >
                                            <div className="relative aspect-[4/5] w-full bg-[#f7f7f7]">
                                                {badge && (
                                                    <span
                                                        className={`absolute top-2.5 right-2.5 z-10 rounded px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badge.className}`}
                                                    >
                                                        {badge.label}
                                                    </span>
                                                )}
                                                <Image
                                                    src={optimizeSanityUrl(prod.frontImage, 800)}
                                                    alt={prod.name}
                                                    fill
                                                    sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                                                    quality={90}
                                                    className="object-cover object-top"
                                                />
                                            </div>
                                            <div className="flex flex-1 flex-col justify-between p-4">
                                                <div>
                                                    <h3 className="text-sm font-bold leading-snug text-[#121212]">
                                                        {prod.name}
                                                    </h3>
                                                    <div className="mt-1.5 flex items-baseline gap-2">
                                                        <span className="text-lg font-extrabold text-gold">
                                                            ৳{prod.price.toLocaleString()}
                                                        </span>
                                                        {prod.originalPrice && (
                                                            <span className="text-xs font-medium text-[#8f8f8f] line-through">
                                                                ৳{prod.originalPrice.toLocaleString()}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectFromCard(prod)}
                                                    className="mt-3.5 w-full cursor-pointer rounded border border-gold bg-gold py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#121212] shadow-sm transition-all hover:bg-gold-hover hover:text-white"
                                                >
                                                    Select / Order This Color
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                        {/* Arabian Jubba Size Guide Section */}
                        <section className="w-full">
                            <div className="mx-auto max-w-3xl rounded-2xl border border-[#ededed] bg-white p-2.5 shadow-sm sm:p-8">
                                <div className="text-center">
                                    <h2 className="text-xl font-bold text-[#121212] sm:text-2xl">
                                        এরাবিয়ান জুব্বা সাইজ গাইড (Size Guide)
                                    </h2>
                                    <p className="mt-1.5 text-xs text-[#666666] sm:text-sm">
                                        আপনার <strong className="font-semibold text-[#121212]">উচ্চতা</strong> এবং{" "}
                                        <strong className="font-semibold text-[#121212]">বুকের মাপ</strong> অনুযায়ী পারফেক্ট সাইজ বেছে নিন
                                    </p>
                                </div>

                                <div className="mt-5 w-full sm:mt-6">
                                    <table className="w-full border-collapse text-center">
                                        <thead>
                                            <tr className="bg-[#B6893B] text-[10px] font-bold leading-tight text-white sm:text-xs">
                                                <th className="px-1 py-2 first:rounded-l-lg last:rounded-r-lg sm:px-3 sm:py-3">সাইজ</th>
                                                <th className="px-1 py-2 first:rounded-l-lg last:rounded-r-lg sm:px-3 sm:py-3">
                                                    উচ্চতা{" "}
                                                    <span className="block text-[8.5px] font-normal opacity-90 sm:inline sm:text-xs">
                                                        (Height)
                                                    </span>
                                                </th>
                                                <th className="px-1 py-2 first:rounded-l-lg last:rounded-r-lg sm:px-3 sm:py-3">
                                                    লম্বা{" "}
                                                    <span className="block text-[8.5px] font-normal opacity-90 sm:inline sm:text-xs">
                                                        (Length)
                                                    </span>
                                                </th>
                                                <th className="px-1 py-2 first:rounded-l-lg last:rounded-r-lg sm:px-3 sm:py-3">
                                                    বুক{" "}
                                                    <span className="block text-[8.5px] font-normal opacity-90 sm:inline sm:text-xs">
                                                        (Chest)
                                                    </span>
                                                </th>
                                                <th className="px-1 py-2 first:rounded-l-lg last:rounded-r-lg sm:px-3 sm:py-3">
                                                    হাতা{" "}
                                                    <span className="block text-[8.5px] font-normal opacity-90 sm:inline sm:text-xs">
                                                        (Sleeve)
                                                    </span>
                                                </th>
                                                <th className="px-1 py-2 first:rounded-l-lg last:rounded-r-lg sm:px-3 sm:py-3">ফিটিং</th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-[#333333]">
                                            {JUBBA_SIZE_GUIDE_ROWS.map((row, idx) => {
                                                const isLast = idx === JUBBA_SIZE_GUIDE_ROWS.length - 1;
                                                const borderClass = row.tierEnd
                                                    ? "border-b-2 border-[#E8E2D5]"
                                                    : isLast
                                                        ? ""
                                                        : "border-b border-[#F2EFE9]";

                                                return (
                                                    <tr
                                                        key={row.size}
                                                        className={`transition-colors hover:bg-[#FAF8F5] ${borderClass}`}
                                                    >
                                                        <td className="px-1 py-2 sm:px-3 sm:py-3">
                                                            <span className="inline-block whitespace-nowrap rounded-md bg-[#121212] px-1.5 py-0.5 text-[10px] font-bold text-white sm:px-3 sm:py-1 sm:text-xs">
                                                                {row.size}
                                                            </span>
                                                        </td>
                                                        <td className="whitespace-nowrap px-1 py-2 text-[10.5px] font-medium sm:px-3 sm:py-3 sm:text-xs">{row.height}</td>
                                                        <td className="whitespace-nowrap px-1 py-2 text-[10.5px] sm:px-3 sm:py-3 sm:text-xs">{row.length}</td>
                                                        <td className="whitespace-nowrap px-1 py-2 text-[10.5px] sm:px-3 sm:py-3 sm:text-xs">{row.chest}</td>
                                                        <td className="whitespace-nowrap px-1 py-2 text-[10.5px] sm:px-3 sm:py-3 sm:text-xs">{row.sleeve}</td>
                                                        <td className="whitespace-nowrap px-1 py-2 text-[10.5px] font-medium text-[#121212] sm:px-3 sm:py-3 sm:text-xs">{row.fit}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </section>

                        {/* Multi-Item Order Form Section */}
                        <section ref={formRef} className="rounded-xl border border-gold/60 bg-white p-4 shadow-xl sm:p-7">
                            <div className="border-b border-[#ededed] pb-4 text-center">
                                <h2 className="text-xl font-bold tracking-wide text-gold sm:text-2xl">
                                    অর্ডার করতে ফর্মটি পূরণ করুন
                                </h2>
                                <p className="mt-1 text-sm text-[#4b4b4b]">
                                    একই অর্ডারে একাধিক কালার ও ভিন্ন সাইজ যোগ করতে পারবেন
                                </p>
                                <a
                                    href="tel:+8801869493334"
                                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gold/40 bg-[#FAF8F5] px-4 py-2.5 text-sm font-medium text-[#121212] transition-colors hover:border-gold hover:bg-gold/10 sm:w-auto"
                                >
                                    <svg
                                        className="h-4 w-4 shrink-0 text-gold"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                    </svg>
                                    <span>
                                        ফর্ম পূরণ করতে সমস্যা হলে সরাসরি কল করে অর্ডার দিন:{" "}
                                        <span className="font-bold text-[#121212] underline decoration-gold underline-offset-2">
                                            01869-493334
                                        </span>
                                    </span>
                                </a>
                            </div>

                            <form onSubmit={handleOrderSubmit} className="mt-6 flex flex-col gap-6">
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

                                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                                    {/* ধাপ ১: কালার ও সাইজ বেছে নিন */}
                                    <div className="flex flex-col gap-4 rounded-xl border border-[#EAE5DB] bg-[#FAF8F5] p-4 sm:p-5 lg:col-span-6">
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE5DB] pb-3">
                                            <div className="flex items-center gap-2.5">
                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#121212] text-sm font-bold text-gold">
                                                    ১
                                                </span>
                                                <h3 className="text-base font-bold text-[#121212]">
                                                    কালার ও সাইজ বেছে নিন
                                                </h3>
                                            </div>
                                            <span className="text-sm font-bold text-gold">
                                                মোট মূল্য: ৳{subtotal.toLocaleString()}
                                            </span>
                                        </div>

                                        <div className="flex flex-col gap-3.5">
                                            {orderItems.map((row, idx) => {
                                                const rowProduct = products.find(
                                                    (p) => p.slug === row.productSlug
                                                );
                                                const rowSizes = getProductSizes(rowProduct);
                                                const rowSizeHelper = getSizeHelperText(row.size);

                                                return (
                                                    <div
                                                        key={row.rowId}
                                                        className="rounded-xl border border-[#EAE5DB] bg-white p-3.5 shadow-sm"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="flex items-center gap-3">
                                                                <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded border border-[#ededed] bg-white">
                                                                    <Image
                                                                        src={optimizeSanityUrl(row.image, 160)}
                                                                        alt={row.title}
                                                                        fill
                                                                        sizes="44px"
                                                                        className="object-cover object-top"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <p className="text-xs font-semibold text-[#555555]">
                                                                        জুব্বা #{idx + 1} — কালার নির্বাচন করুন
                                                                    </p>
                                                                    <p className="text-sm font-bold text-[#121212]">
                                                                        {getColorLabel(row.title)}{" "}
                                                                        <span className="text-gold">• ৳{row.price.toLocaleString()}</span>
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            {orderItems.length > 1 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveRow(row.rowId)}
                                                                    aria-label="Remove item"
                                                                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#dedede] bg-[#FAF8F5] text-base font-bold text-[#555555] hover:border-red-300 hover:text-red-600"
                                                                >
                                                                    ×
                                                                </button>
                                                            )}
                                                        </div>

                                                        {/* Color Swatch / Thumbnail Pills */}
                                                        <div className="mt-3 flex flex-wrap gap-2">
                                                            {products.map((p) => {
                                                                const isColorActive = p.slug === row.productSlug;
                                                                return (
                                                                    <button
                                                                        key={p.slug}
                                                                        type="button"
                                                                        onClick={() =>
                                                                            handleRowProductChange(
                                                                                row.rowId,
                                                                                p.slug
                                                                            )
                                                                        }
                                                                        className={`flex cursor-pointer items-center gap-2 rounded-full border px-2.5 py-1.5 text-[13px] transition-all ${isColorActive
                                                                            ? "border-gold bg-gold/15 font-bold text-[#121212] ring-1 ring-gold"
                                                                            : "border-[#dedede] bg-white font-medium text-[#333333] hover:border-gold/60"
                                                                            }`}
                                                                    >
                                                                        <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#ededed] bg-[#f5f5f5]">
                                                                            <Image
                                                                                src={optimizeSanityUrl(p.frontImage, 160)}
                                                                                alt={getColorLabel(p.name)}
                                                                                fill
                                                                                sizes="32px"
                                                                                className="object-cover object-top"
                                                                            />
                                                                        </span>
                                                                        <span>{getColorLabel(p.name)}</span>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>

                                                        {/* Clickable Self-Explanatory Size Buttons */}
                                                        <div className="mt-4">
                                                            <label className="mb-2 block text-sm font-semibold text-[#121212]">
                                                                সাইজ নির্বাচন করুন (উচ্চতা ও ফিট দেখে নিন):
                                                            </label>
                                                            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                                                                {rowSizes.map((s) => {
                                                                    const isSizeActive = row.size === s;
                                                                    const displaySize = s.trim().replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ");
                                                                    const normalizedKey = normalizeSizeKey(s);
                                                                    const sizeInfo =
                                                                        JUBBA_SIZE_GUIDE_BY_SIZE.get(normalizedKey) ??
                                                                        JUBBA_SIZE_FALLBACK_MAP[normalizedKey];
                                                                    const heightText = sizeInfo
                                                                        ? sizeInfo.height.replace(/\s*–\s*/g, "–")
                                                                        : "";
                                                                    return (
                                                                        <button
                                                                            key={s}
                                                                            type="button"
                                                                            onClick={() =>
                                                                                handleRowSizeChange(
                                                                                    row.rowId,
                                                                                    s
                                                                                )
                                                                            }
                                                                            className={`flex h-full min-h-[64px] w-full cursor-pointer flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center transition-all sm:px-3 ${isSizeActive
                                                                                ? "border-[#121212] bg-[#121212] text-white shadow-sm"
                                                                                : "border-[#dedede] bg-[#FAF8F5] text-[#121212] hover:border-gold"
                                                                                }`}
                                                                        >
                                                                            <span className="text-xs font-bold leading-tight sm:text-sm">
                                                                                {displaySize}
                                                                            </span>
                                                                            {sizeInfo && (
                                                                                <>
                                                                                    <span
                                                                                        className={`mt-1 whitespace-normal text-center text-[10px] font-medium leading-tight tracking-tight sm:text-xs ${isSizeActive
                                                                                            ? "text-gold"
                                                                                            : "text-[#555555]"
                                                                                            }`}
                                                                                    >
                                                                                        {heightText}
                                                                                    </span>
                                                                                    <span
                                                                                        className={`whitespace-normal text-center text-[10px] font-medium leading-tight tracking-tight sm:text-xs ${isSizeActive
                                                                                            ? "text-white/85"
                                                                                            : "text-[#666666]"
                                                                                            }`}
                                                                                    >
                                                                                        {sizeInfo.fit}
                                                                                    </span>
                                                                                </>
                                                                            )}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>

                                                        {/* Quantity Stepper & Line Subtotal */}
                                                        <div className="mt-3.5 flex items-center justify-between border-t border-[#EAE5DB] pt-3">
                                                            <div className="flex h-10 items-center justify-between rounded-lg border border-[#dedede] bg-[#FAF8F5] px-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleRowQtyChange(row.rowId, -1)
                                                                    }
                                                                    aria-label="Decrease quantity"
                                                                    className="cursor-pointer px-2.5 text-base font-bold text-[#121212] hover:text-gold"
                                                                >
                                                                    -
                                                                </button>
                                                                <span className="px-3 text-sm font-bold text-[#121212]">
                                                                    {row.qty}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleRowQtyChange(row.rowId, 1)
                                                                    }
                                                                    aria-label="Increase quantity"
                                                                    className="cursor-pointer px-2.5 text-base font-bold text-[#121212] hover:text-gold"
                                                                >
                                                                    +
                                                                </button>
                                                            </div>
                                                            <span className="text-sm font-bold text-gold">
                                                                ৳{(row.price * row.qty).toLocaleString()}
                                                            </span>
                                                        </div>

                                                        {rowSizeHelper && (
                                                            <p className="mt-2.5 border-l-2 border-gold bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-medium text-[#222222]">
                                                                {rowSizeHelper}
                                                            </p>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleAddRow}
                                            className="h-12 w-full cursor-pointer rounded-lg border-2 border-dashed border-gold/80 bg-white px-4 text-sm font-bold text-[#121212] transition-colors hover:bg-gold/10"
                                        >
                                            + আরও ১টি জুব্বা যোগ করুন
                                        </button>
                                    </div>

                                    {/* Right Column: ধাপ ২ ও ধাপ ৩ */}
                                    <div className="flex flex-col gap-5 lg:col-span-6">
                                        {/* ধাপ ২: আপনার নাম, মোবাইল ও ঠিকানা দিন */}
                                        <div className="flex flex-col gap-4 rounded-xl border border-[#EAE5DB] bg-[#FAF8F5] p-4 sm:p-5">
                                            <div className="flex items-center gap-2.5 border-b border-[#EAE5DB] pb-3">
                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#121212] text-sm font-bold text-gold">
                                                    ২
                                                </span>
                                                <h3 className="text-base font-bold text-[#121212]">
                                                    আপনার নাম, মোবাইল ও ঠিকানা দিন
                                                </h3>
                                            </div>

                                            <div>
                                                <label className="mb-1.5 block text-sm font-semibold text-[#121212]">
                                                    আপনার নাম *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={customerName}
                                                    onChange={(e) => setCustomerName(e.target.value)}
                                                    placeholder="আপনার পুরো নাম লিখুন"
                                                    className="h-12 w-full rounded-lg border border-[#d4d4d4] bg-white px-3.5 text-base text-[#121212] placeholder:text-sm placeholder:text-[#767676] outline-none transition-colors focus:border-gold"
                                                />
                                            </div>

                                            <div>
                                                <label className="mb-1.5 block text-sm font-semibold text-[#121212]">
                                                    মোবাইল নম্বর *
                                                </label>
                                                <input
                                                    type="tel"
                                                    required
                                                    value={customerPhone}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        setCustomerPhone(val);
                                                        captureAbandonedLead(val);
                                                    }}
                                                    onBlur={handlePhoneBlur}
                                                    placeholder="017XXXXXXXX"
                                                    className="h-12 w-full rounded-lg border border-[#d4d4d4] bg-white px-3.5 text-base text-[#121212] placeholder:text-sm placeholder:text-[#767676] outline-none transition-colors focus:border-gold"
                                                />
                                            </div>

                                            <div>
                                                <label className="mb-1.5 block text-sm font-semibold text-[#121212]">
                                                    সম্পূর্ণ ডেলিভারি ঠিকানা *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={customerAddress}
                                                    onChange={(e) => setCustomerAddress(e.target.value)}
                                                    placeholder="বাসা নম্বর, রোড, এলাকা, জেলা"
                                                    className="h-12 w-full rounded-lg border border-[#d4d4d4] bg-white px-3.5 text-base text-[#121212] placeholder:text-sm placeholder:text-[#767676] outline-none transition-colors focus:border-gold"
                                                />
                                            </div>

                                            <div className="flex flex-col gap-2 pt-1">
                                                <label className="text-sm font-semibold text-[#121212]">
                                                    ডেলিভারি এলাকা বেছে নিন
                                                </label>
                                                <div className="grid grid-cols-2 gap-2.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeliveryArea("inside")}
                                                        className={`cursor-pointer rounded-lg border px-3 py-3 text-center text-sm transition-all ${deliveryArea === "inside"
                                                            ? "border-gold bg-gold/15 font-bold text-[#121212] ring-1 ring-gold"
                                                            : "border-[#d4d4d4] bg-white font-medium text-[#333333]"
                                                            }`}
                                                    >
                                                        <div>ঢাকা সিটির ভেতরে</div>
                                                        <div className="mt-0.5 text-base font-bold text-gold">
                                                            {qualifiesForFreeDelivery ? "ফ্রি (০৳)" : "৳৮০"}
                                                        </div>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeliveryArea("outside")}
                                                        className={`cursor-pointer rounded-lg border px-3 py-3 text-center text-sm transition-all ${deliveryArea === "outside"
                                                            ? "border-gold bg-gold/15 font-bold text-[#121212] ring-1 ring-gold"
                                                            : "border-[#d4d4d4] bg-white font-medium text-[#333333]"
                                                            }`}
                                                    >
                                                        <div>ঢাকা সিটির বাইরে</div>
                                                        <div className="mt-0.5 text-base font-bold text-gold">
                                                            {qualifiesForFreeDelivery ? "ফ্রি (০৳)" : "৳১১০"}
                                                        </div>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* ধাপ ৩: বিল ও অর্ডার কনফার্মেশন */}
                                        <div className="flex flex-col gap-3.5 rounded-xl border border-[#EAE5DB] bg-[#FAF8F5] p-4 sm:p-5">
                                            <div className="flex items-center gap-2.5 border-b border-[#EAE5DB] pb-3">
                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#121212] text-sm font-bold text-gold">
                                                    ৩
                                                </span>
                                                <h3 className="text-base font-bold text-[#121212]">
                                                    বিল ও অর্ডার কনফার্মেশন
                                                </h3>
                                            </div>

                                            <div className="rounded-lg border border-gold/30 bg-gold/10 px-3.5 py-2.5 text-sm text-[#121212]">
                                                <span className="font-bold">পেমেন্ট পদ্ধতি:</span> ক্যাশ অন ডেলিভারি (হাতে পেয়ে খুলে দেখে পেমেন্ট করুন)
                                            </div>

                                            <div className="space-y-2 rounded-lg border border-[#EAE5DB] bg-white p-3.5 text-sm">
                                                <div className="space-y-1.5 border-b border-[#ededed] pb-2.5">
                                                    {orderItems.map((item) => (
                                                        <div
                                                            key={item.rowId}
                                                            className="flex items-center justify-between gap-2 text-sm text-[#333333]"
                                                        >
                                                            <span className="truncate">
                                                                {getColorLabel(item.title)} ({item.size}) × {item.qty}
                                                            </span>
                                                            <span className="shrink-0 font-semibold text-[#121212]">
                                                                ৳{(item.price * item.qty).toLocaleString()}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="flex justify-between text-[#4b4b4b]">
                                                    <span>মোট মূল্য ({totalQty} টি জুব্বা):</span>
                                                    <span className="font-semibold text-[#121212]">
                                                        ৳{subtotal.toLocaleString()}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between text-[#4b4b4b]">
                                                    <span>ডেলিভারি চার্জ:</span>
                                                    {qualifiesForFreeDelivery ? (
                                                        <span className="flex items-center gap-1.5">
                                                            <span className="text-[#888888] line-through">
                                                                ৳{standardDeliveryCharge}
                                                            </span>
                                                            <span className="font-bold text-gold">ফ্রি (০৳)</span>
                                                        </span>
                                                    ) : (
                                                        <span className="font-semibold text-[#121212]">
                                                            ৳{deliveryCharge}
                                                        </span>
                                                    )}
                                                </div>
                                                {qualifiesForFreeDelivery ? (
                                                    <p className="text-sm font-semibold text-gold">
                                                        ✓ ২টি জুব্বার অর্ডারে ফ্রি হোম ডেলিভারি প্রযোজ্য হয়েছে!
                                                    </p>
                                                ) : (
                                                    <p className="text-sm font-semibold text-gold">
                                                        ২টি নিলেই ডেলিভারি ফ্রি!
                                                    </p>
                                                )}
                                                <div className="flex items-center justify-between border-t border-[#ededed] pt-2.5 text-base font-bold text-[#121212]">
                                                    <span>সর্বমোট প্রদেয়:</span>
                                                    <span className="text-lg text-gold">
                                                        ৳{grandTotal.toLocaleString()}
                                                    </span>
                                                </div>
                                            </div>

                                            {errorMessage && (
                                                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
                                                    {errorMessage}
                                                </p>
                                            )}

                                            <button
                                                type="submit"
                                                disabled={isSubmitting}
                                                className="mt-1 flex h-14 w-full cursor-pointer items-center justify-center rounded-lg border border-gold bg-gold text-[16px] font-bold tracking-wide text-[#121212] shadow-md transition-all hover:bg-gold-hover hover:text-white disabled:opacity-50"
                                            >
                                                {isSubmitting
                                                    ? "অর্ডার প্রক্রিয়াকরণ হচ্ছে..."
                                                    : `অর্ডার কনফার্ম করুন • ৳${grandTotal.toLocaleString()}`}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </section>
                    </div>
                )}
            </main>

            {/* WhatsApp Updates Subscription Section */}
            <section className="border-t border-[#ededed] bg-[#FAF8F5] px-4 py-8 text-center">
                <div className="mx-auto max-w-md">
                    <h4 className="text-sm font-bold tracking-wide text-[#121212]">
                        নতুন কালেকশন ও অফারের আপডেট পান WhatsApp-এ
                    </h4>
                    <p className="mt-1 text-xs text-[#666666]">
                        আমাদের এক্সক্লুসিভ ডিসকাউন্ট ও নতুন জুব্বা লঞ্চের নোটিফিকেশন পেতে আপনার WhatsApp নম্বর দিন
                    </p>
                    <form onSubmit={handleNewsletterSubmit} className="mt-3.5 flex gap-2">
                        <input
                            type="tel"
                            required
                            value={newsletterPhone}
                            onChange={(e) => {
                                setNewsletterPhone(e.target.value);
                                if (newsletterError) setNewsletterError("");
                            }}
                            placeholder="01XXXXXXXXX"
                            className="h-10 flex-1 rounded border border-[#dedede] bg-white px-3 text-sm text-[#121212] outline-none focus:border-gold"
                        />
                        <button
                            type="submit"
                            disabled={newsletterStatus === "loading"}
                            className="h-10 cursor-pointer rounded border border-gold bg-gold px-4 text-xs font-bold tracking-wider text-[#121212] transition-all hover:bg-gold-hover hover:text-white disabled:opacity-50"
                        >
                            {newsletterStatus === "loading" ? "..." : "যুক্ত হোন"}
                        </button>
                    </form>
                    {newsletterStatus === "success" && (
                        <div className="mt-3 rounded-lg border border-gold/40 bg-white p-3 text-center">
                            <p className="text-xs font-semibold text-[#121212]">
                                ✓ ধন্যবাদ! আপডেট পেতে নিচের বাটনে ক্লিক করে WhatsApp-এ একটি &ldquo;Hi&rdquo; পাঠান:
                            </p>
                            <a
                                href="https://wa.me/8801869493334?text=Hi%20Nusrat"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded border border-gold bg-gold px-4 py-2 text-xs font-bold text-[#121212] transition-colors hover:bg-gold-hover hover:text-white"
                            >
                                WhatsApp-এ &ldquo;Hi&rdquo; পাঠান →
                            </a>
                        </div>
                    )}
                    {newsletterStatus === "error" && (
                        <p className="mt-2 text-xs text-red-500">
                            {newsletterError || "সাবস্ক্রাইব করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।"}
                        </p>
                    )}
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-[#ededed] bg-white px-4 py-6 text-center">
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[#4b4b4b]">
                    <Link href="/privacy-policy" className="transition-colors hover:text-gold">
                        Privacy Policy
                    </Link>
                    <span aria-hidden="true">•</span>
                    <Link href="/terms-and-conditions" className="transition-colors hover:text-gold">
                        Terms &amp; Conditions
                    </Link>
                    <span aria-hidden="true">•</span>
                    <Link href="/returns-and-exchanges" className="transition-colors hover:text-gold">
                        Return &amp; Refund
                    </Link>
                </div>
                <p className="mt-2 text-xs text-[#666666]">
                    সরাসরি যোগাযোগের জন্য কল করুন:{" "}
                    <a
                        href="tel:+8801869493334"
                        className="font-semibold text-[#B6893B] underline transition-colors hover:text-gold"
                    >
                        +8801869493334
                    </a>
                </p>
            </footer>

            {/* Floating WhatsApp Contact Button */}
            {(() => {
                const selectedColorLabel = primaryItem ? getColorLabel(primaryItem.title) : "";
                const selectedSizeLabel = primaryItem?.size || "";

                let whatsappMessage = "আসসালামু আলাইকুম, আমি Nusrat Arabian Jubba সম্পর্কে জানতে চাই।";
                if (hasSelectedColor && hasSelectedSize && selectedColorLabel && selectedSizeLabel) {
                    whatsappMessage = `আসসালামু আলাইকুম, আমি Nusrat Arabian Jubba (কালার: ${selectedColorLabel}, সাইজ: ${selectedSizeLabel}) সম্পর্কে জানতে চাই।`;
                } else if (hasSelectedColor && selectedColorLabel) {
                    whatsappMessage = `আসসালামু আলাইকুম, আমি Nusrat Arabian Jubba (কালার: ${selectedColorLabel}) সম্পর্কে জানতে চাই।`;
                } else if (hasSelectedSize && selectedSizeLabel) {
                    whatsappMessage = `আসসালামু আলাইকুম, আমি Nusrat Arabian Jubba (সাইজ: ${selectedSizeLabel}) সম্পর্কে জানতে চাই।`;
                }

                return (
                    <a
                        href={`https://wa.me/8801869493334?text=${encodeURIComponent(whatsappMessage)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="WhatsApp Inquiry"
                        onClick={() => {
                            const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
                            if (fbq) {
                                fbq("track", "Contact", {
                                    content_name:
                                        hasSelectedColor && primaryItem?.title
                                            ? primaryItem.title
                                            : "Nusrat Arabian Jubba",
                                    content_category: "WhatsApp Inquiry",
                                });
                            }
                        }}
                        className="fixed bottom-5 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(37,211,102,0.45)] ring-2 ring-white transition-transform hover:scale-105 hover:bg-[#20bd5a] active:scale-95 sm:bottom-6 sm:right-6 sm:h-auto sm:w-auto sm:gap-2.5 sm:px-5 sm:py-3.5"
                    >
                        <svg className="h-7 w-7 fill-current sm:h-6 sm:w-6" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .11 5.36.11 11.95c0 2.1.55 4.16 1.6 5.97L0 24l6.25-1.64a11.9 11.9 0 0 0 5.81 1.49h.01c6.59 0 11.95-5.36 11.95-11.95 0-3.19-1.24-6.19-3.5-8.42ZM12.07 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.71.97.99-3.62-.24-.37a9.87 9.87 0 0 1-1.52-5.24c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.9-9.91 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
                        </svg>
                        <span className="hidden text-xs font-bold tracking-wide sm:inline">
                            সাহায্য লাগবে? WhatsApp করুন
                        </span>
                    </a>
                );
            })()}
        </div>
    );
}
