// lib/supabaseAdmin.ts
import crypto from "crypto";

function getSupabaseConfig() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return null;
    return { url, serviceKey };
}

function normalizePhoneCandidates(input: string): string[] {
    const digits = input.replace(/\D/g, "");
    const candidates = new Set<string>();
    if (digits.length >= 10) {
        if (digits.startsWith("880") && digits.length === 13) {
            candidates.add(digits);
            candidates.add(`0${digits.slice(3)}`);
        } else if (digits.startsWith("01") && digits.length === 11) {
            candidates.add(digits);
            candidates.add(`88${digits}`);
        } else {
            candidates.add(digits);
        }
    }
    return Array.from(candidates);
}

export interface VerifiedOrderMatch {
    isVerified: boolean;
    product?: string | null;
    size?: string | null;
}

export async function checkVerifiedOrder(
    contactOrOrder: string
): Promise<VerifiedOrderMatch> {
    const config = getSupabaseConfig();
    if (!config) return { isVerified: false };

    const trimmed = contactOrOrder.trim();
    if (!trimmed) return { isVerified: false };

    try {
        const headers = {
            apikey: config.serviceKey,
            Authorization: `Bearer ${config.serviceKey}`,
        };

        const queryOrder = async (filter: string): Promise<VerifiedOrderMatch | null> => {
            let res = await fetch(
                `${config.url}/rest/v1/orders?${filter}&select=id,status,product_name,size&limit=1`,
                { headers, cache: "no-store" }
            );
            if (!res.ok) {
                // Fallback if orders table does not have product_name/size columns
                res = await fetch(
                    `${config.url}/rest/v1/orders?${filter}&select=id,status&limit=1`,
                    { headers, cache: "no-store" }
                );
            }
            if (!res.ok) return null;
            const rows = (await res.json()) as Array<{
                id: string;
                status?: string;
                product_name?: string | null;
                size?: string | null;
            }>;
            if (rows.length > 0 && rows[0].status?.toLowerCase() !== "rejected") {
                return {
                    isVerified: true,
                    product: rows[0].product_name || null,
                    size: rows[0].size || null,
                };
            }
            return null;
        };

        // Check by Order ID (e.g. NP-2984)
        if (/^NP-\d+/i.test(trimmed)) {
            const match = await queryOrder(
                `order_number=ilike.${encodeURIComponent(trimmed)}`
            );
            if (match) return match;
        }

        // Check by Phone Number
        const phoneCandidates = normalizePhoneCandidates(trimmed);
        for (const phone of phoneCandidates) {
            const match = await queryOrder(`phone=eq.${encodeURIComponent(phone)}`);
            if (match) return match;
        }
    } catch {
        // If orders table doesn't exist or differs, fail safely as unverified
    }

    return { isVerified: false };
}

export async function uploadReviewPhoto(file: File): Promise<string | null> {
    const config = getSupabaseConfig();
    if (!config) return null;

    if (!file.type.startsWith("image/")) {
        throw new Error("Only image files are allowed.");
    }
    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Photo size must be 5MB or less.");
    }

    const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "jpg";
    const fileName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const res = await fetch(
        `${config.url}/storage/v1/object/review-photos/${fileName}`,
        {
            method: "POST",
            headers: {
                apikey: config.serviceKey,
                Authorization: `Bearer ${config.serviceKey}`,
                "Content-Type": file.type || "image/jpeg",
                "x-upsert": "true",
            },
            body: arrayBuffer,
        }
    );

    if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Photo upload failed (${res.status}): ${errText.slice(0, 200)}`);
    }

    return `${config.url}/storage/v1/object/public/review-photos/${fileName}`;
}

export interface SupabaseReviewRow {
    id: string;
    created_at: string;
    name: string;
    rating: number;
    title: string | null;
    product: string | null;
    size: string | null;
    comment: string;
    photo_url: string | null;
    is_verified: boolean;
}

export async function fetchApprovedReviews(): Promise<SupabaseReviewRow[]> {
    const config = getSupabaseConfig();
    if (!config) return [];

    const res = await fetch(
        `${config.url}/rest/v1/reviews?status=eq.approved&order=created_at.desc&select=id,created_at,name,rating,title,product,size,comment,photo_url,is_verified`,
        {
            headers: {
                apikey: config.serviceKey,
                Authorization: `Bearer ${config.serviceKey}`,
            },
            cache: "no-store",
        }
    );

    if (!res.ok) {
        return [];
    }

    return (await res.json()) as SupabaseReviewRow[];
}

export async function insertPendingReview(input: {
    name: string;
    contact_or_order: string;
    rating: number;
    title: string | null;
    product: string | null;
    size: string | null;
    comment: string;
    photo_url: string | null;
    is_verified: boolean;
}): Promise<{ id: string } | null> {
    const config = getSupabaseConfig();
    if (!config) return null;

    const res = await fetch(`${config.url}/rest/v1/reviews`, {
        method: "POST",
        headers: {
            apikey: config.serviceKey,
            Authorization: `Bearer ${config.serviceKey}`,
            "Content-Type": "application/json",
            Prefer: "return=representation",
        },
        body: JSON.stringify({
            ...input,
            status: "pending",
        }),
    });

    if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Supabase insert failed (${res.status}): ${errText.slice(0, 200)}`);
    }

    const rows = (await res.json()) as Array<{ id: string }>;
    return rows[0] || null;
}

export async function updateReviewModerationStatus(
    reviewId: string,
    updates: { status: "approved" | "rejected"; is_verified?: boolean }
): Promise<boolean> {
    const config = getSupabaseConfig();
    if (!config) return false;

    const res = await fetch(
        `${config.url}/rest/v1/reviews?id=eq.${encodeURIComponent(reviewId)}`,
        {
            method: "PATCH",
            headers: {
                apikey: config.serviceKey,
                Authorization: `Bearer ${config.serviceKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(updates),
        }
    );

    return res.ok;
}
