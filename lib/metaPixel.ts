// lib/metaPixel.ts
export interface MetaBrowserContext {
    fbp?: string;
    fbc?: string;
    externalId?: string;
    sourceUrl?: string;
}

const EXTERNAL_ID_KEY = "nusrat_external_id";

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

function getOrCreateExternalId(): string | undefined {
    if (typeof window === "undefined") return undefined;
    try {
        const existing = window.localStorage.getItem(EXTERNAL_ID_KEY);
        if (existing) return existing;

        const generated =
            typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                ? crypto.randomUUID()
                : `nus_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        window.localStorage.setItem(EXTERNAL_ID_KEY, generated);
        return generated;
    } catch {
        return undefined;
    }
}

export function getMetaBrowserContext(): MetaBrowserContext {
    if (typeof window === "undefined") return {};

    const fbp = getCookieValue("_fbp");
    let fbc = getCookieValue("_fbc");

    if (!fbc) {
        const fbclid = new URLSearchParams(window.location.search).get("fbclid");
        if (fbclid) {
            fbc = `fb.1.${Date.now()}.${fbclid}`;
        }
    }

    return {
        fbp,
        fbc,
        externalId: getOrCreateExternalId(),
        sourceUrl: window.location.href,
    };
}

export function syncMetaAdvancedMatching(params: {
    phone?: string;
    name?: string;
    email?: string;
    city?: string;
    isInsideDhaka?: boolean;
    externalId?: string;
}) {
    if (typeof window === "undefined") return;
    const pixelId = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
    const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
    if (!fbq || !pixelId) return;

    const userData: Record<string, string> = { country: "bd" };

    if (params.phone) {
        const digits = params.phone.replace(/\D/g, "");
        if (digits.length >= 10) {
            userData.ph = digits.startsWith("880")
                ? digits
                : digits.startsWith("0")
                    ? "88" + digits
                    : "880" + digits;
        }
    }

    if (params.name) {
        const firstName = params.name.trim().split(/\s+/)[0];
        if (firstName) userData.fn = firstName.toLowerCase();
    }

    if (params.email && params.email.includes("@")) {
        userData.em = params.email.trim().toLowerCase();
    }

    if (params.city) {
        userData.ct = params.city.trim().toLowerCase();
    } else if (params.isInsideDhaka) {
        userData.ct = "dhaka";
    }

    if (params.externalId) {
        userData.external_id = params.externalId;
    }

    fbq("init", pixelId, userData);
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
