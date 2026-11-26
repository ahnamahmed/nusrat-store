// lib/metaPixel.ts
export interface MetaBrowserContext {
    fbp?: string;
    fbc?: string;
    sourceUrl?: string;
}

function getCookieValue(name: string): string | undefined {
    if (typeof document === "undefined") return undefined;
    const prefix = `${name}=`;
    const cookies = document.cookie.split(";");
    for (const rawCookie of cookies) {
        const cookie = rawCookie.trim();
        if (cookie.startsWith(prefix)) {
            const value = cookie.slice(prefix.length);
            return value ? decodeURIComponent(value) : undefined;
        }
    }
    return undefined;
}

export function getMetaBrowserContext(): MetaBrowserContext {
    if (typeof window === "undefined") return {};
    return {
        fbp: getCookieValue("_fbp"),
        fbc: getCookieValue("_fbc"),
        sourceUrl: window.location.href,
    };
}

export function fireInitiateCheckout(params: {
    contentName: string;
    value: number;
    eventId?: string;
}) {
    if (typeof window === "undefined") return;
    const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
    if (!fbq) return;

    const eventData = {
        content_name: params.contentName,
        currency: "BDT",
        value: params.value,
    };

    if (params.eventId) {
        fbq("track", "InitiateCheckout", eventData, { eventID: params.eventId });
    } else {
        fbq("track", "InitiateCheckout", eventData);
    }
}

export function fireAddToCart(params: {
    contentIds: string[];
    contentName: string;
    value: number;
}) {
    if (typeof window === "undefined") return;
    const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
    if (!fbq) return;

    fbq("track", "AddToCart", {
        content_ids: params.contentIds,
        content_name: params.contentName,
        content_type: "product",
        currency: "BDT",
        value: params.value,
    });
}
