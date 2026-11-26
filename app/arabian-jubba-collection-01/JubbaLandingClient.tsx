"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { ShopProduct } from "@/data/shopProducts";
import { getMetaBrowserContext } from "@/lib/metaPixel";
import { getSizeHelperText } from "@/lib/sizeHelper";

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
    { size: "52 - S", height: `৫'২" – ৫'৪"`, length: `৫২"`, chest: `৪১"`, sleeve: `২৩.৫"`, fit: "Slim" },
    { size: "52 - M", height: `৫'২" – ৫'৪"`, length: `৫২"`, chest: `৪৩"`, sleeve: `২৩.৫"`, fit: "Regular" },
    { size: "52 - L", height: `৫'২" – ৫'৪"`, length: `৫২"`, chest: `৪৫"`, sleeve: `২৩.৫"`, fit: "Loose", tierEnd: true },
    { size: "54 - S", height: `৫'৫" – ৫'৭"`, length: `৫৪"`, chest: `৪১"`, sleeve: `২৫"`, fit: "Slim" },
    { size: "54 - M", height: `৫'৫" – ৫'৭"`, length: `৫৪"`, chest: `৪৩"`, sleeve: `২৫"`, fit: "Regular" },
    { size: "54 - L", height: `৫'৫" – ৫'৭"`, length: `৫৪"`, chest: `৪৫"`, sleeve: `২৫"`, fit: "Loose", tierEnd: true },
    { size: "56 - S", height: `৫'৮" – ৫'১০"`, length: `৫৬"`, chest: `৪১"`, sleeve: `২৬"`, fit: "Slim" },
    { size: "56 - M", height: `৫'৮" – ৫'১০"`, length: `৫৬"`, chest: `৪৩"`, sleeve: `২৬"`, fit: "Regular" },
    { size: "56 - L", height: `৫'৮" – ৫'১০"`, length: `৫৬"`, chest: `৪৫"`, sleeve: `২৬"`, fit: "Loose" },
];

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
        image: product.frontImage || "/products/jubba-black-front.jpg",
        size: getDefaultSizeForProduct(product),
        qty: 1,
    };
}

export default function JubbaLandingClient({ initialProducts }: JubbaLandingClientProps) {
    const products = initialProducts;
    const formRef = useRef<HTMLDivElement>(null);
    const abandonedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hasFiredPurchaseRef = useRef(false);
    const lastViewedIdRef = useRef<string | null>(null);
    const rowCounterRef = useRef(1);

    const [orderItems, setOrderItems] = useState<OrderItemRow[]>(() =>
        products[0] ? [buildRowFromProduct(products[0], "row-1")] : []
    );
    const [hasInteractedWithItems, setHasInteractedWithItems] = useState(false);
    const [deliveryArea, setDeliveryArea] = useState<"inside" | "outside">("inside");

    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [customerAddress, setCustomerAddress] = useState("");
    const [honeypot, setHoneypot] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderSnapshot | null>(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [hasTrackedCheckout, setHasTrackedCheckout] = useState(false);
    const [hasCapturedAbandoned, setHasCapturedAbandoned] = useState(false);
    const [newsletterEmail, setNewsletterEmail] = useState("");
    const [newsletterStatus, setNewsletterStatus] = useState<
        "idle" | "loading" | "success" | "error"
    >("idle");

    const primaryItem = orderItems[0];
    const totalQty = orderItems.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const qualifiesForFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
    const standardDeliveryCharge = deliveryArea === "inside" ? 70 : 130;
    const deliveryCharge = qualifiesForFreeDelivery ? 0 : standardDeliveryCharge;
    const grandTotal = subtotal + deliveryCharge;

    const latestLeadRef = useRef({
        name: customerName,
        address: customerAddress,
        color: orderItems.map((i) => `${i.title} (${i.size} × ${i.qty})`).join(", "),
        size: primaryItem?.size || "",
        hasCaptured: hasCapturedAbandoned,
        isComplete: Boolean(confirmedOrder),
    });

    useEffect(() => {
        latestLeadRef.current = {
            name: customerName,
            address: customerAddress,
            color: orderItems.map((i) => `${i.title} (${i.size} × ${i.qty})`).join(", "),
            size: primaryItem?.size || "",
            hasCaptured: hasCapturedAbandoned,
            isComplete: Boolean(confirmedOrder),
        };
    }, [
        customerName,
        customerAddress,
        orderItems,
        primaryItem?.size,
        hasCapturedAbandoned,
        confirmedOrder,
    ]);

    useEffect(() => {
        return () => {
            if (abandonedTimerRef.current) clearTimeout(abandonedTimerRef.current);
        };
    }, []);

    // Fire ViewContent only when viewing a different Jubba color
    useEffect(() => {
        if (!primaryItem) return;
        const viewedId = primaryItem.productId || primaryItem.productSlug;
        if (!viewedId || lastViewedIdRef.current === viewedId) return;

        const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
        if (!fbq) return;

        lastViewedIdRef.current = viewedId;
        fbq("track", "ViewContent", {
            content_ids: [viewedId],
            content_name: primaryItem.title,
            content_type: "product",
            currency: "BDT",
            value: primaryItem.price,
        });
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

    const syncPixelAdvancedMatching = (data: {
        phone?: string;
        name?: string;
        email?: string;
        isInsideDhaka?: boolean;
    }) => {
        const pixelId = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
        const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
        if (typeof window === "undefined" || !fbq || !pixelId) return;

        const userData: Record<string, string> = { country: "bd" };

        if (data.phone) {
            const digits = data.phone.replace(/\D/g, "");
            if (digits.length >= 10) {
                const formatted = digits.startsWith("880")
                    ? digits
                    : digits.startsWith("0")
                        ? "88" + digits
                        : "880" + digits;
                userData.ph = formatted;
            }
        }

        if (data.name) {
            const parts = data.name.trim().split(/\s+/);
            if (parts[0]) userData.fn = parts[0].toLowerCase();
            if (parts.length > 1) userData.ln = parts[parts.length - 1].toLowerCase();
        }

        if (data.email && data.email.includes("@")) {
            userData.em = data.email.trim().toLowerCase();
        }

        if (data.isInsideDhaka) {
            userData.ct = "dhaka";
        }

        fbq("init", pixelId, userData);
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

    const sendAbandonedRequest = async (cleanPhone: string) => {
        const latest = latestLeadRef.current;
        if (latest.hasCaptured || latest.isComplete) return;

        setHasCapturedAbandoned(true);
        try {
            await fetch("/api/abandoned", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    phone: cleanPhone,
                    name: latest.name,
                    address: latest.address,
                    color: latest.color,
                    size: latest.size,
                    source: "arabian-jubba-landing",
                }),
            });
        } catch (err) {
            console.error("Failed to log abandoned lead:", err);
        }
    };

    const captureAbandonedLead = (phoneValue: string) => {
        const cleanPhone = phoneValue.replace(/\D/g, "").replace(/^88/, "");
        const phoneRegex = /^01[3-9]\d{8}$/;

        if (phoneRegex.test(cleanPhone) && !hasCapturedAbandoned && !confirmedOrder) {
            syncPixelAdvancedMatching({
                phone: cleanPhone,
                name: customerName,
                isInsideDhaka: deliveryArea === "inside",
            });

            if (abandonedTimerRef.current) clearTimeout(abandonedTimerRef.current);
            abandonedTimerRef.current = setTimeout(() => {
                sendAbandonedRequest(cleanPhone);
            }, 20000);
        }
    };

    const handlePhoneBlur = () => {
        captureAbandonedLead(customerPhone);
    };

    const handleNewsletterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newsletterEmail.trim()) return;

        setNewsletterStatus("loading");
        try {
            const res = await fetch("/api/newsletter", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: newsletterEmail.trim(),
                    source: "arabian-jubba-landing",
                    subscribedAt: new Date().toLocaleString("en-US", {
                        timeZone: "Asia/Dhaka",
                    }),
                }),
            });

            if (res.ok) {
                setNewsletterStatus("success");
                syncPixelAdvancedMatching({ email: newsletterEmail });
                setNewsletterEmail("");
                const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
                if (fbq) {
                    fbq("track", "Subscribe", { value: 0, currency: "BDT" });
                }
            } else {
                setNewsletterStatus("error");
            }
        } catch {
            setNewsletterStatus("error");
        }
    };

    const handleOrderSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (orderItems.length === 0) return;

        setIsSubmitting(true);
        setErrorMessage("");

        const cleanPhone = customerPhone.replace(/\D/g, "").replace(/^88/, "");
        const phoneRegex = /^01[3-9]\d{8}$/;

        if (!phoneRegex.test(cleanPhone)) {
            setErrorMessage("অনুগ্রহ করে একটি সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017xxxxxxxx)");
            setIsSubmitting(false);
            return;
        }

        try {
            const { fbp, fbc, sourceUrl } = getMetaBrowserContext();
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
                if (abandonedTimerRef.current) clearTimeout(abandonedTimerRef.current);

                const orderNumber: string =
                    data?.order_number || `NP-${Math.floor(1000 + Math.random() * 9000)}`;

                syncPixelAdvancedMatching({
                    phone: cleanPhone,
                    name: customerName,
                    isInsideDhaka: deliveryArea === "inside",
                });

                const contentIds = Array.from(
                    new Set(orderItems.map((item) => item.productId || item.productSlug))
                );

                const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
                if (!hasFiredPurchaseRef.current && fbq) {
                    hasFiredPurchaseRef.current = true;
                    fbq(
                        "track",
                        "Purchase",
                        {
                            content_ids: contentIds,
                            content_name: summaryName,
                            content_type: "product",
                            num_items: totalQty,
                            contents: orderItems.map((i) => ({
                                id: i.productId || i.productSlug,
                                quantity: i.qty,
                                item_price: i.price,
                            })),
                            currency: "BDT",
                            value: grandTotal,
                        },
                        { eventID: orderNumber }
                    );
                }

                setConfirmedOrder({
                    orderNumber,
                    items: itemsPayload,
                    deliveryArea,
                    deliveryCharge,
                    total: grandTotal,
                });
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

    const heroImage = "/products/jubba-cover.jpeg";

    return (
        <div className="min-h-screen bg-[#FCFAF6] font-bengali text-[#121212] selection:bg-gold selection:text-black">
            {process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID && (
                <>
                    <Script id="meta-pixel-init" strategy="afterInteractive">
                        {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID}');
              fbq('track', 'PageView');
            `}
                    </Script>
                    <noscript>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            height="1"
                            width="1"
                            style={{ display: "none" }}
                            src={`https://www.facebook.com/tr?id=${process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID}&ev=PageView&noscript=1`}
                            alt=""
                        />
                    </noscript>
                </>
            )}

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
                                প্রিমিয়াম অ্যারাবিয়ান জুব্বা <br />
                                <span className="text-gold">নিখুঁত অ্যারাবিয়ান কাট ও আভিজাত্যের ছোঁয়া</span>
                            </h1>
                            <p className="mt-1.5 text-xs text-[#666666]">
                                Breathable Fabric • Minimal Collar Stitching • Wrinkle-Free Finish
                            </p>

                            <div className="relative mt-4 aspect-square w-full max-w-[300px] overflow-hidden rounded-xl border border-gold/30 bg-white p-2 shadow-md">
                                <div className="relative h-full w-full overflow-hidden rounded-lg">
                                    <Image
                                        src={heroImage}
                                        alt={primaryItem?.title || "Nusrat Arabian Jubba"}
                                        fill
                                        priority
                                        sizes="300px"
                                        quality={90}
                                        className="object-cover object-top"
                                    />
                                </div>
                            </div>

                            <p className="mt-3 rounded-full border border-gold/40 bg-gold/10 px-4 py-1 text-[11px] font-semibold text-gold">
                                ২টি জুব্বা অর্ডারে সারাদেশে ফ্রি হোম ডেলিভারি!
                            </p>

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
                                কেন নুসরাতের অ্যারাবিয়ান জুব্বা আলাদা?
                            </h2>
                            <p className="mt-1 text-[11px] text-[#777777]">
                                প্রতিটি জুব্বা নিজস্ব দক্ষ কারিগর দ্বারা নিখুঁত অ্যারাবিয়ান কাটে তৈরি করা হয়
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
                                        আসল অ্যারাবিয়ান প্যাটার্নে তৈরি, যা আপনাকে দেবে রাজকীয় ও পরিপাটি লুক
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
                                আমাদের এক্সক্লুসিভ অ্যারাবিয়ান জুব্বা কালেকশন
                            </h2>
                            <p className="mt-1 text-[11px] text-[#777777]">
                                একসাথে একাধিক কালার ও সাইজ বেছে নিয়ে অর্ডার করতে পারবেন
                            </p>

                            <div className="mt-5 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                                {products.map((prod, idx) => (
                                    <div
                                        key={prod.slug}
                                        className="flex flex-col overflow-hidden rounded-lg border border-[#ededed] bg-white shadow-2xs transition-all hover:border-gold"
                                    >
                                        <div className="relative aspect-[4/5] w-full bg-[#f7f7f7]">
                                            <span className="absolute top-2.5 right-2.5 z-10 rounded bg-[#121212] px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                                                Color {String(idx + 1).padStart(2, "0")}
                                            </span>
                                            <Image
                                                src={prod.frontImage}
                                                alt={prod.name}
                                                fill
                                                sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                                                quality={90}
                                                className="object-cover object-top"
                                            />
                                        </div>
                                        <div className="flex flex-1 flex-col justify-between p-3.5">
                                            <div>
                                                <h3 className="text-xs font-bold text-[#121212]">
                                                    {prod.name}
                                                </h3>
                                                <div className="mt-1 flex items-baseline gap-2">
                                                    <span className="text-base font-bold text-gold">
                                                        ৳{prod.price.toLocaleString()}
                                                    </span>
                                                    {prod.originalPrice && (
                                                        <span className="text-[11px] text-[#8f8f8f] line-through">
                                                            ৳{prod.originalPrice.toLocaleString()}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleSelectFromCard(prod)}
                                                className="mt-3 w-full cursor-pointer rounded border border-gold bg-gold py-2 text-[11px] font-bold uppercase tracking-wider text-[#121212] hover:bg-gold-hover hover:text-white"
                                            >
                                                Select / Order This Color
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* Arabian Jubba Size Guide Section */}
                        <section className="w-full">
                            <div className="mx-auto max-w-3xl rounded-2xl border border-[#ededed] bg-white p-2.5 shadow-sm sm:p-8">
                                <div className="text-center">
                                    <h2 className="text-xl font-bold text-[#121212] sm:text-2xl">
                                        অ্যারাবিয়ান জুব্বা সাইজ গাইড (Size Guide)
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
                            <div className="border-b border-[#ededed] pb-3 text-center">
                                <h2 className="text-lg font-bold uppercase tracking-wider text-gold sm:text-2xl">
                                    অর্ডার করতে ফর্মটি পূরণ করুন
                                </h2>
                                <p className="mt-1 text-[11px] text-[#777777]">
                                    একই অর্ডারে একাধিক কালার ও ভিন্ন সাইজ যোগ করতে পারবেন
                                </p>
                            </div>

                            <form onSubmit={handleOrderSubmit} onFocus={trackInitiateCheckout} className="mt-5 flex flex-col gap-6">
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
                                    {/* Left Column: Dynamic Order Items */}
                                    <div className="flex flex-col gap-3 border-b border-[#ededed] pb-5 lg:col-span-6 lg:border-b-0 lg:border-r lg:pr-5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                                                আপনার নির্বাচিত জুব্বা ({totalQty} টি)
                                            </span>
                                            <span className="text-[11px] font-semibold text-gold">
                                                Subtotal: ৳{subtotal.toLocaleString()}
                                            </span>
                                        </div>

                                        <div className="flex flex-col gap-3">
                                            {orderItems.map((row, idx) => {
                                                const rowProduct = products.find(
                                                    (p) => p.slug === row.productSlug
                                                );
                                                const rowSizes = getProductSizes(rowProduct);
                                                const rowSizeHelper = getSizeHelperText(row.size);

                                                return (
                                                    <div
                                                        key={row.rowId}
                                                        className="rounded-lg border border-[#EAE5DB] bg-[#FAF8F5] p-3"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="flex items-center gap-2.5">
                                                                <div className="relative h-11 w-9 shrink-0 overflow-hidden rounded border border-[#ededed] bg-white">
                                                                    <Image
                                                                        src={row.image}
                                                                        alt={row.title}
                                                                        fill
                                                                        sizes="36px"
                                                                        className="object-cover object-top"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#666666]">
                                                                        জুব্বা #{idx + 1} — কালার নির্বাচন করুন
                                                                    </p>
                                                                    <p className="text-xs font-bold text-[#121212]">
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
                                                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#dedede] bg-white text-sm font-bold text-[#777777] hover:border-red-300 hover:text-red-600"
                                                                >
                                                                    ×
                                                                </button>
                                                            )}
                                                        </div>

                                                        {/* Color Swatch / Thumbnail Pills */}
                                                        <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                                                                        className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] transition-all ${isColorActive
                                                                            ? "border-gold bg-gold/15 font-bold text-[#121212] ring-1 ring-gold"
                                                                            : "border-[#dedede] bg-white text-[#4b4b4b] hover:border-gold/60"
                                                                            }`}
                                                                    >
                                                                        <span className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full border border-[#ededed] bg-[#f5f5f5]">
                                                                            <Image
                                                                                src={p.frontImage}
                                                                                alt={getColorLabel(p.name)}
                                                                                fill
                                                                                sizes="20px"
                                                                                className="object-cover object-top"
                                                                            />
                                                                        </span>
                                                                        <span>{getColorLabel(p.name)}</span>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>

                                                        {/* Clickable Size Buttons */}
                                                        <div className="mt-3">
                                                            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#666666]">
                                                                সাইজ নির্বাচন করুন:
                                                            </label>
                                                            <div className="grid grid-cols-3 gap-1.5">
                                                                {rowSizes.map((s) => {
                                                                    const isSizeActive = row.size === s;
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
                                                                            className={`cursor-pointer rounded border py-1.5 text-center text-xs transition-all ${isSizeActive
                                                                                ? "border-[#121212] bg-[#121212] font-bold text-white"
                                                                                : "border-[#dedede] bg-white text-[#121212] hover:border-gold"
                                                                                }`}
                                                                        >
                                                                            {s}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>

                                                        {/* Quantity Stepper & Line Subtotal */}
                                                        <div className="mt-3 flex items-center justify-between border-t border-[#EAE5DB] pt-2.5">
                                                            <div className="flex h-8 items-center justify-between rounded border border-[#dedede] bg-white px-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleRowQtyChange(row.rowId, -1)
                                                                    }
                                                                    className="cursor-pointer px-1.5 text-sm font-bold text-[#121212] hover:text-gold"
                                                                >
                                                                    -
                                                                </button>
                                                                <span className="px-2 text-xs font-bold text-[#121212]">
                                                                    {row.qty}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleRowQtyChange(row.rowId, 1)
                                                                    }
                                                                    className="cursor-pointer px-1.5 text-sm font-bold text-[#121212] hover:text-gold"
                                                                >
                                                                    +
                                                                </button>
                                                            </div>
                                                            <span className="text-xs font-bold text-gold">
                                                                ৳{(row.price * row.qty).toLocaleString()}
                                                            </span>
                                                        </div>

                                                        {rowSizeHelper && (
                                                            <p className="mt-2 border-l-2 border-gold bg-white px-2 py-1 text-[10px] text-[#333333]">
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
                                            className="w-full cursor-pointer rounded-lg border-2 border-dashed border-gold/70 bg-[#FAF8F5] px-3 py-2.5 text-xs font-bold text-[#121212] transition-colors hover:bg-gold/10"
                                        >
                                            + আরও একটি জুব্বা / ভিন্ন সাইজ যোগ করুন (Add Another Color or Size)
                                        </button>
                                    </div>

                                    {/* Right Column: Customer Info & Totals */}
                                    <div className="flex flex-col gap-3.5 lg:col-span-6">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                                            বিলিং ও ডেলিভারির তথ্য
                                        </span>

                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-[#4b4b4b]">
                                                আপনার নাম *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={customerName}
                                                onChange={(e) => setCustomerName(e.target.value)}
                                                placeholder="আপনার পুরো নাম লিখুন"
                                                className="h-10 w-full rounded border border-[#ededed] bg-[#fafafa] px-3 text-xs text-[#121212] outline-none focus:border-gold focus:bg-white"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-[#4b4b4b]">
                                                মোবাইল নম্বর *
                                            </label>
                                            <input
                                                type="tel"
                                                required
                                                value={customerPhone}
                                                onFocus={trackInitiateCheckout}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setCustomerPhone(val);
                                                    captureAbandonedLead(val);
                                                }}
                                                onBlur={handlePhoneBlur}
                                                placeholder="017XXXXXXXX"
                                                className="w-full rounded border border-[#ededed] bg-[#fafafa] px-3.5 py-2.5 text-xs text-[#121212] placeholder:text-[#9b9b9b] transition-colors focus:border-gold focus:bg-white focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-[#4b4b4b]">
                                                সম্পূর্ণ ডেলিভারি ঠিকানা *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={customerAddress}
                                                onChange={(e) => setCustomerAddress(e.target.value)}
                                                placeholder="বাসা নম্বর, রোড, এলাকা, জেলা"
                                                className="h-10 w-full rounded border border-[#ededed] bg-[#fafafa] px-3 text-xs text-[#121212] outline-none focus:border-gold focus:bg-white"
                                            />
                                        </div>

                                        <div className="flex flex-col gap-1 pt-1">
                                            <label className="text-[11px] font-medium text-[#4b4b4b]">
                                                ডেলিভারি এলাকা
                                            </label>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setDeliveryArea("inside")}
                                                    className={`cursor-pointer rounded border p-2 text-center text-xs transition-all ${deliveryArea === "inside"
                                                        ? "border-gold bg-gold/15 font-bold text-[#121212] ring-1 ring-gold"
                                                        : "border-[#ededed] bg-[#fafafa] text-[#4b4b4b]"
                                                        }`}
                                                >
                                                    <div>ঢাকা সিটির ভেতরে</div>
                                                    <div className="font-bold text-gold">
                                                        {qualifiesForFreeDelivery ? "ফ্রি (০৳)" : "৳৭০"}
                                                    </div>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeliveryArea("outside")}
                                                    className={`cursor-pointer rounded border p-2 text-center text-xs transition-all ${deliveryArea === "outside"
                                                        ? "border-gold bg-gold/15 font-bold text-[#121212] ring-1 ring-gold"
                                                        : "border-[#ededed] bg-[#fafafa] text-[#4b4b4b]"
                                                        }`}
                                                >
                                                    <div>ঢাকা সিটির বাইরে</div>
                                                    <div className="font-bold text-gold">
                                                        {qualifiesForFreeDelivery ? "ফ্রি (০৳)" : "৳১৩০"}
                                                    </div>
                                                </button>
                                            </div>
                                        </div>

                                        <div className="rounded border border-gold/30 bg-gold/10 p-2.5 text-[11px] text-[#4b4b4b]">
                                            <span className="font-bold text-[#121212]">পেমেন্ট পদ্ধতি:</span> ক্যাশ অন ডেলিভারি (সাথে সহজ সাইজ এক্সচেঞ্জ সুবিধা)
                                        </div>

                                        <div className="space-y-1.5 rounded border border-[#ededed] bg-[#fafafa] p-3 text-xs">
                                            <div className="flex justify-between text-[#777777]">
                                                <span>সাবটোটাল ({totalQty} টি জুব্বা):</span>
                                                <span>৳{subtotal.toLocaleString()}</span>
                                            </div>
                                            <div className="flex items-center justify-between text-[#777777]">
                                                <span>ডেলিভারি চার্জ:</span>
                                                {qualifiesForFreeDelivery ? (
                                                    <span className="flex items-center gap-1.5">
                                                        <span className="text-[#999999] line-through">
                                                            ৳{standardDeliveryCharge}
                                                        </span>
                                                        <span className="font-bold text-gold">ফ্রি (০৳)</span>
                                                    </span>
                                                ) : (
                                                    <span>৳{deliveryCharge}</span>
                                                )}
                                            </div>
                                            {qualifiesForFreeDelivery ? (
                                                <p className="text-[11px] font-semibold text-gold">
                                                    ✓ ৳৩,৯৯৯+ অর্ডারে ফ্রি হোম ডেলিভারি প্রযোজ্য হয়েছে!
                                                </p>
                                            ) : (
                                                <p className="text-[11px] font-semibold text-gold">
                                                    আরও ১টি জুব্বা যোগ করলেই ডেলিভারি চার্জ সম্পূর্ণ ফ্রি! (Free Delivery on ৳3,999+)
                                                </p>
                                            )}
                                            <div className="flex justify-between border-t border-[#ededed] pt-1.5 text-xs font-bold text-[#121212]">
                                                <span>সর্বমোট প্রদেয় (COD):</span>
                                                <span className="text-sm text-gold">
                                                    ৳{grandTotal.toLocaleString()}
                                                </span>
                                            </div>
                                        </div>

                                        {errorMessage && (
                                            <p className="text-xs text-red-500">{errorMessage}</p>
                                        )}

                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="mt-1 flex h-12 w-full cursor-pointer items-center justify-center rounded border border-gold bg-gold text-xs font-bold uppercase tracking-wider text-[#121212] shadow-md transition-all hover:bg-gold-hover hover:text-white disabled:opacity-50"
                                        >
                                            {isSubmitting
                                                ? "প্রসেসিং হচ্ছে..."
                                                : `অর্ডার কনফার্ম করুন • ৳${grandTotal.toLocaleString()}`}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </section>
                    </div>
                )}
            </main>

            {/* Newsletter Subscription Section */}
            <section className="border-t border-[#ededed] bg-[#FAF8F5] px-4 py-8 text-center">
                <div className="mx-auto max-w-md">
                    <h4 className="text-sm font-bold uppercase tracking-wider text-[#121212]">
                        নতুন অফার ও কালেকশনের আপডেট পান
                    </h4>
                    <p className="mt-1 text-[11px] text-[#666666]">
                        আমাদের এক্সক্লুসিভ ডিসকাউন্ট ও নতুন অ্যারাবিয়ান জুব্বা লঞ্চের নোটিফিকেশন পেতে ইমেইল সাবস্ক্রাইব করুন
                    </p>
                    <form onSubmit={handleNewsletterSubmit} className="mt-3.5 flex gap-2">
                        <input
                            type="email"
                            required
                            value={newsletterEmail}
                            onChange={(e) => setNewsletterEmail(e.target.value)}
                            placeholder="আপনার ইমেইল অ্যাড্রেস লিখুন"
                            className="h-9 flex-1 rounded border border-[#dedede] bg-white px-3 text-xs text-[#121212] outline-none focus:border-gold"
                        />
                        <button
                            type="submit"
                            disabled={newsletterStatus === "loading"}
                            className="h-9 cursor-pointer rounded border border-gold bg-gold px-4 text-xs font-bold uppercase tracking-wider text-[#121212] transition-all hover:bg-gold-hover hover:text-white disabled:opacity-50"
                        >
                            {newsletterStatus === "loading" ? "..." : "যুক্ত হোন"}
                        </button>
                    </form>
                    {newsletterStatus === "success" && (
                        <p className="mt-2 text-xs font-semibold text-gold">
                            ✓ ধন্যবাদ! আপনার ইমেইল সফলভাবে যুক্ত হয়েছে।
                        </p>
                    )}
                    {newsletterStatus === "error" && (
                        <p className="mt-2 text-xs text-red-500">
                            সাবস্ক্রাইব করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।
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
            <a
                href={`https://wa.me/8801869493334?text=${encodeURIComponent(
                    `আসসালামু আলাইকুম, আমি Nusrat Arabian Jubba (${primaryItem?.title || "Arabian Jubba"} - সাইজ: ${primaryItem?.size || "54 - M"}) সম্পর্কে জানতে চাই।`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Inquiry"
                onClick={() => {
                    const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
                    if (fbq) {
                        fbq("track", "Contact", {
                            content_name: primaryItem?.title || "Arabian Jubba",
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
        </div>
    );
}
